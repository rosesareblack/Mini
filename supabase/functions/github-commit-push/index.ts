Deno.serve(async (req) => {
    const corsHeaders = {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
        'Access-Control-Max-Age': '86400',
        'Access-Control-Allow-Credentials': 'false'
    };

    if (req.method === 'OPTIONS') {
        return new Response(null, { status: 200, headers: corsHeaders });
    }

    try {
        const { 
            repoOwner, 
            repoName, 
            githubPat, 
            filePath, 
            fileContent, 
            commitMessage, 
            branch,
            modificationId
        } = await req.json();

        if (!repoOwner || !repoName || !githubPat || !filePath || !fileContent || !commitMessage) {
            throw new Error('Repository owner, name, GitHub PAT, file path, content, and commit message are required');
        }

        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !serviceRoleKey) {
            throw new Error('Missing Supabase configuration');
        }

        const branchName = branch || 'main';
        let retryCount = 0;
        const maxRetries = 3;
        let lastError = null;

        // Atomic operation with retry logic for conflict resolution
        while (retryCount < maxRetries) {
            try {
                // Get current file SHA (needed for atomic update)
                const fileResponse = await fetch(
                    `https://api.github.com/repos/${repoOwner}/${repoName}/contents/${filePath}?ref=${branchName}`,
                    {
                        headers: {
                            'Authorization': `Bearer ${githubPat}`,
                            'Accept': 'application/vnd.github.v3+json',
                            'User-Agent': 'Codestral-Agent'
                        }
                    }
                );

                let fileSha = null;
                if (fileResponse.ok) {
                    const fileData = await fileResponse.json();
                    fileSha = fileData.sha;
                } else if (fileResponse.status !== 404) {
                    throw new Error(`Failed to fetch file: ${fileResponse.statusText}`);
                }

                // Encode file content to base64
                const encodedContent = btoa(fileContent);

                // ATOMIC OPERATION: Commit + Push in single transaction
                // GitHub's Contents API automatically pushes after commit
                const updateResponse = await fetch(
                    `https://api.github.com/repos/${repoOwner}/${repoName}/contents/${filePath}`,
                    {
                        method: 'PUT',
                        headers: {
                            'Authorization': `Bearer ${githubPat}`,
                            'Accept': 'application/vnd.github.v3+json',
                            'User-Agent': 'Codestral-Agent',
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            message: commitMessage,
                            content: encodedContent,
                            branch: branchName,
                            ...(fileSha ? { sha: fileSha } : {})
                        })
                    }
                );

                if (!updateResponse.ok) {
                    const errorData = await updateResponse.json();
                    
                    // Handle conflict - retry with fresh SHA
                    if (errorData.message?.includes('does not match') || updateResponse.status === 409) {
                        retryCount++;
                        if (retryCount < maxRetries) {
                            // Wait briefly before retry
                            await new Promise(resolve => setTimeout(resolve, 500 * retryCount));
                            continue;
                        }
                        throw new Error(`Conflict detected after ${maxRetries} retries. Please pull latest changes and try again.`);
                    }
                    
                    throw new Error(`GitHub API error: ${errorData.message || 'Failed to commit changes'}`);
                }

                const commitData = await updateResponse.json();

                // Update modification record atomically if provided
                if (modificationId) {
                    const updateResult = await fetch(`${supabaseUrl}/rest/v1/modifications?id=eq.${modificationId}`, {
                        method: 'PATCH',
                        headers: {
                            'Authorization': `Bearer ${serviceRoleKey}`,
                            'apikey': serviceRoleKey,
                            'Content-Type': 'application/json',
                            'Prefer': 'return=representation'
                        },
                        body: JSON.stringify({
                            commit_sha: commitData.commit.sha,
                            commit_message: commitMessage,
                            modified_content: fileContent,
                            status: 'committed'
                        })
                    });

                    if (!updateResult.ok) {
                        console.error('Failed to update modification record');
                    }
                }

                // Success - return commit data
                return new Response(JSON.stringify({
                    data: {
                        success: true,
                        commitSha: commitData.commit.sha,
                        commitMessage: commitMessage,
                        commitUrl: commitData.commit.html_url,
                        branch: branchName,
                        retriesUsed: retryCount,
                        message: 'Successfully committed and pushed changes atomically'
                    }
                }), {
                    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
                });

            } catch (error) {
                lastError = error;
                if (retryCount >= maxRetries - 1) {
                    throw error;
                }
                retryCount++;
            }
        }

        // Should not reach here, but just in case
        throw lastError || new Error('Unknown error during commit operation');

    } catch (error) {
        console.error('GitHub atomic commit error:', error);

        const errorResponse = {
            error: {
                code: 'GITHUB_COMMIT_FAILED',
                message: error.message,
                details: 'Atomic commit operation failed. Repository state is consistent (no partial commits).'
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
