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
        const { command, action, params } = await req.json();

        if (!command || !action) {
            throw new Error('Command and action are required');
        }

        const supabaseUrl = Deno.env.get('SUPABASE_URL');
        const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');

        if (!supabaseUrl || !serviceRoleKey) {
            throw new Error('Missing Supabase configuration');
        }

        // Unified command interpreter - routes commands to appropriate handlers
        let result;

        switch (action) {
            case 'connect':
                // Connect to GitHub repository
                result = await handleConnect(params, supabaseUrl, serviceRoleKey);
                break;

            case 'scan':
                // Scan repository for template files
                result = await handleScan(params, supabaseUrl, serviceRoleKey);
                break;

            case 'analyze':
                // Analyze template with AI
                result = await handleAnalyze(params, supabaseUrl, serviceRoleKey);
                break;

            case 'commit':
                // Commit changes to GitHub (atomic)
                result = await handleCommit(params, supabaseUrl, serviceRoleKey);
                break;

            case 'status':
                // Get repository and modification status
                result = await handleStatus(params, supabaseUrl, serviceRoleKey);
                break;

            case 'list':
                // List repositories or templates
                result = await handleList(params, supabaseUrl, serviceRoleKey);
                break;

            default:
                throw new Error(`Unknown action: ${action}`);
        }

        return new Response(JSON.stringify({
            data: {
                command,
                action,
                result,
                timestamp: new Date().toISOString()
            }
        }), {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });

    } catch (error) {
        console.error('Command interpreter error:', error);

        const errorResponse = {
            error: {
                code: 'COMMAND_FAILED',
                message: error.message
            }
        };

        return new Response(JSON.stringify(errorResponse), {
            status: 500,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }
});

// Handler functions for each action type

async function handleConnect(params: any, supabaseUrl: string, serviceRoleKey: string) {
    const { repoOwner, repoName, githubPat } = params;

    // Call github-connect function
    const response = await fetch(`${supabaseUrl}/functions/v1/github-connect`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ repoOwner, repoName, githubPat })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Connection failed');
    }

    return await response.json();
}

async function handleScan(params: any, supabaseUrl: string, serviceRoleKey: string) {
    const { repositoryId, repoOwner, repoName, githubPat, branch } = params;

    // Call github-scan-templates function
    const response = await fetch(`${supabaseUrl}/functions/v1/github-scan-templates`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ repositoryId, repoOwner, repoName, githubPat, branch })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Scan failed');
    }

    return await response.json();
}

async function handleAnalyze(params: any, supabaseUrl: string, serviceRoleKey: string) {
    const { command, templateFileId, fileContent } = params;

    // Call template-analyze function
    const response = await fetch(`${supabaseUrl}/functions/v1/template-analyze`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ command, templateFileId, fileContent })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Analysis failed');
    }

    return await response.json();
}

async function handleCommit(params: any, supabaseUrl: string, serviceRoleKey: string) {
    const { repoOwner, repoName, githubPat, filePath, fileContent, commitMessage, branch, modificationId } = params;

    // Call github-commit-push function
    const response = await fetch(`${supabaseUrl}/functions/v1/github-commit-push`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ repoOwner, repoName, githubPat, filePath, fileContent, commitMessage, branch, modificationId })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Commit failed');
    }

    return await response.json();
}

async function handleStatus(params: any, supabaseUrl: string, serviceRoleKey: string) {
    const { repositoryId } = params;

    // Fetch repository and recent modifications
    const [repoResponse, modsResponse] = await Promise.all([
        fetch(`${supabaseUrl}/rest/v1/repositories?id=eq.${repositoryId}`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey
            }
        }),
        fetch(`${supabaseUrl}/rest/v1/modifications?order=created_at.desc&limit=10`, {
            headers: {
                'Authorization': `Bearer ${serviceRoleKey}`,
                'apikey': serviceRoleKey
            }
        })
    ]);

    const repository = await repoResponse.json();
    const modifications = await modsResponse.json();

    return {
        repository: repository[0] || null,
        recentModifications: modifications || []
    };
}

async function handleList(params: any, supabaseUrl: string, serviceRoleKey: string) {
    const { type } = params;

    let endpoint = '';
    if (type === 'repositories') {
        endpoint = `${supabaseUrl}/rest/v1/repositories?order=created_at.desc`;
    } else if (type === 'templates') {
        endpoint = `${supabaseUrl}/rest/v1/template_files?order=file_path`;
    } else {
        throw new Error(`Unknown list type: ${type}`);
    }

    const response = await fetch(endpoint, {
        headers: {
            'Authorization': `Bearer ${serviceRoleKey}`,
            'apikey': serviceRoleKey
        }
    });

    return await response.json();
}
