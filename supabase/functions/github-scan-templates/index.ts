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
        const { repositoryId, repoOwner, repoName, githubPat, branch } = await req.json();

        if (!repositoryId || !repoOwner || !repoName || !githubPat) {
            throw new Error('Repository ID, owner, name, and GitHub PAT are required');
        }

        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !serviceRoleKey) {
            throw new Error('Missing Supabase configuration');
        }

        const branchName = branch || 'main';

        // Get repository tree from GitHub
        const treeResponse = await fetch(
            `https://api.github.com/repos/${repoOwner}/${repoName}/git/trees/${branchName}?recursive=1`,
            {
                headers: {
                    'Authorization': `Bearer ${githubPat}`,
                    'Accept': 'application/vnd.github.v3+json',
                    'User-Agent': 'AI-Component-Agent'
                }
            }
        );

        if (!treeResponse.ok) {
            const errorData = await treeResponse.json();
            throw new Error(`GitHub API error: ${errorData.message || 'Failed to fetch repository tree'}`);
        }

        const treeData = await treeResponse.json();

        // Filter for template files (React/TypeScript/HTML/JSX)
        const templateExtensions = ['.tsx', '.jsx', '.ts', '.js', '.html'];
        const templateFiles = treeData.tree.filter((item: any) => 
            item.type === 'blob' && 
            templateExtensions.some(ext => item.path.endsWith(ext)) &&
            !item.path.includes('node_modules') &&
            !item.path.includes('.test.') &&
            !item.path.includes('.spec.')
        );

        // Fetch file contents for each template file
        const fileDataPromises = templateFiles.map(async (file: any) => {
            const contentResponse = await fetch(
                `https://api.github.com/repos/${repoOwner}/${repoName}/contents/${file.path}?ref=${branchName}`,
                {
                    headers: {
                        'Authorization': `Bearer ${githubPat}`,
                        'Accept': 'application/vnd.github.v3+json',
                        'User-Agent': 'AI-Component-Agent'
                    }
                }
            );

            if (contentResponse.ok) {
                const contentData = await contentResponse.json();
                const decodedContent = atob(contentData.content.replace(/\n/g, ''));
                
                return {
                    repository_id: repositoryId,
                    file_path: file.path,
                    file_name: file.path.split('/').pop(),
                    file_content: decodedContent,
                    file_type: file.path.split('.').pop(),
                    is_template: true,
                    last_modified_at: new Date().toISOString()
                };
            }
            return null;
        });

        const fileData = (await Promise.all(fileDataPromises)).filter(f => f !== null);

        // Save template files to database
        if (fileData.length > 0) {
            const insertResponse = await fetch(`${supabaseUrl}/rest/v1/template_files`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${serviceRoleKey}`,
                    'apikey': serviceRoleKey,
                    'Content-Type': 'application/json',
                    'Prefer': 'return=representation'
                },
                body: JSON.stringify(fileData)
            });

            if (!insertResponse.ok) {
                const errorText = await insertResponse.text();
                throw new Error(`Database insert failed: ${errorText}`);
            }
        }

        return new Response(JSON.stringify({
            data: {
                filesFound: templateFiles.length,
                filesSaved: fileData.length,
                files: fileData.map(f => ({
                    path: f.file_path,
                    name: f.file_name,
                    type: f.file_type
                })),
                message: `Successfully scanned ${fileData.length} template files`
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('GitHub scan templates error:', error);

        const errorResponse = {
            error: {
                code: 'GITHUB_SCAN_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
