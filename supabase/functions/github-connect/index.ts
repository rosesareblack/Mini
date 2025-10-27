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
        const { repoOwner, repoName, githubPat } = await req.json();

        if (!repoOwner || !repoName || !githubPat) {
            throw new Error('Repository owner, name, and GitHub PAT are required');
        }

        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !serviceRoleKey) {
            throw new Error('Missing Supabase configuration');
        }

        // Verify GitHub access
        const repoResponse = await fetch(`https://api.github.com/repos/${repoOwner}/${repoName}`, {
            headers: {
                'Authorization': `Bearer ${githubPat}`,
                'Accept': 'application/vnd.github.v3+json',
                'User-Agent': 'AI-Component-Agent'
            }
        });

        if (!repoResponse.ok) {
            const errorData = await repoResponse.json();
            throw new Error(`GitHub API error: ${errorData.message || 'Failed to access repository'}`);
        }

        const repoData = await repoResponse.json();

        // Save repository to database
        const insertResponse = await fetch(`${supabaseUrl}/rest/v1/repositories`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey,
                'Content-Type': 'application/json',
                'Prefer': 'return=representation'
            },
            body: JSON.stringify({
                name: repoData.name,
                full_name: repoData.full_name,
                owner: repoData.owner.login,
                url: repoData.html_url,
                default_branch: repoData.default_branch,
                is_connected: true,
                last_synced_at: new Date().toISOString()
            })
        });

        if (!insertResponse.ok) {
            const errorText = await insertResponse.text();
            throw new Error(`Database insert failed: ${errorText}`);
        }

        const savedRepo = await insertResponse.json();

        return new Response(JSON.stringify({
            data: {
                repository: savedRepo[0],
                githubData: {
                    name: repoData.name,
                    fullName: repoData.full_name,
                    defaultBranch: repoData.default_branch,
                    private: repoData.private,
                    description: repoData.description
                },
                message: 'Successfully connected to repository'
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('GitHub connect error:', error);

        const errorResponse = {
            error: {
                code: 'GITHUB_CONNECT_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});
