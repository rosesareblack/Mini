#!/usr/bin/env node

/**
 * Codestral CLI - GitHub Coding Agent Command Line Interface
 * 
 * Usage:
 *   codestral-cli connect <owner> <repo>
 *   codestral-cli scan <repo-id>
 *   codestral-cli analyze <template-id> "<command>"
 *   codestral-cli commit <modification-id>
 *   codestral-cli list [repositories|templates]
 *   codestral-cli status <repo-id>
 */

const SUPABASE_URL = 'https://dmexmkktelxxnxeckluk.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtZXhta2t0ZWx4eG54ZWNrbHVrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE1Mjk5MjgsImV4cCI6MjA3NzEwNTkyOH0.CiMnJHWNuzqW3q5Y_XQeo-hZz9b7doV95kjFcLF0Wl4';

const args = process.argv.slice(2);

if (args.length === 0) {
    showHelp();
    process.exit(0);
}

const command = args[0];

// Execute command
(async () => {
    try {
        switch (command) {
            case 'connect':
                await handleConnect(args);
                break;
            case 'scan':
                await handleScan(args);
                break;
            case 'analyze':
                await handleAnalyze(args);
                break;
            case 'commit':
                await handleCommit(args);
                break;
            case 'list':
                await handleList(args);
                break;
            case 'status':
                await handleStatus(args);
                break;
            case 'help':
            case '--help':
            case '-h':
                showHelp();
                break;
            default:
                console.error(`Unknown command: ${command}`);
                showHelp();
                process.exit(1);
        }
    } catch (error) {
        console.error('Error:', error.message);
        process.exit(1);
    }
})();

function showHelp() {
    console.log(`
Codestral CLI - GitHub Coding Agent

Usage:
  codestral-cli <command> [options]

Commands:
  connect <owner> <repo>           Connect to a GitHub repository
  scan <repo-id>                   Scan repository for template files
  analyze <template-id> "<cmd>"    Analyze template with AI command
  commit <modification-id>         Commit changes to GitHub
  list [repositories|templates]    List repositories or template files
  status <repo-id>                 Show repository status

Environment Variables:
  GITHUB_PAT                       GitHub Personal Access Token (required)

Examples:
  export GITHUB_PAT=ghp_xxxxxxxxxxxx
  codestral-cli connect myusername myrepo
  codestral-cli scan abc-123-def
  codestral-cli analyze xyz-456 "add contact form section"
  codestral-cli list repositories
  codestral-cli status abc-123-def

For more information, visit: https://github.com/codestral-agent
`);
}

async function callCommandInterpreter(action, params) {
    const response = await fetch(`${SUPABASE_URL}/functions/v1/command-interpreter`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({
            command: 'cli',
            action,
            params
        })
    });

    if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Request failed');
    }

    return await response.json();
}

async function handleConnect(args) {
    if (args.length < 3) {
        console.error('Usage: codestral-cli connect <owner> <repo>');
        process.exit(1);
    }

    const [, repoOwner, repoName] = args;
    const githubPat = process.env.GITHUB_PAT;

    if (!githubPat) {
        console.error('Error: GITHUB_PAT environment variable not set');
        console.log('Set it with: export GITHUB_PAT=your_github_pat');
        process.exit(1);
    }

    console.log(`Connecting to ${repoOwner}/${repoName}...`);

    const result = await callCommandInterpreter('connect', {
        repoOwner,
        repoName,
        githubPat
    });

    console.log('Success! Repository connected:');
    console.log(`  Repository ID: ${result.data.result.data.repository.id}`);
    console.log(`  Full Name: ${result.data.result.data.githubData.fullName}`);
    console.log(`  Default Branch: ${result.data.result.data.githubData.defaultBranch}`);
}

async function handleScan(args) {
    if (args.length < 2) {
        console.error('Usage: codestral-cli scan <repo-id>');
        process.exit(1);
    }

    const [, repositoryId] = args;
    const githubPat = process.env.GITHUB_PAT;

    if (!githubPat) {
        console.error('Error: GITHUB_PAT environment variable not set');
        process.exit(1);
    }

    // Fetch repository details first
    const repoResponse = await fetch(`${SUPABASE_URL}/rest/v1/repositories?id=eq.${repositoryId}`, {
        headers: {
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'apikey': SUPABASE_ANON_KEY
        }
    });

    const repos = await repoResponse.json();
    if (!repos || repos.length === 0) {
        throw new Error('Repository not found');
    }

    const repo = repos[0];

    console.log(`Scanning ${repo.full_name} for template files...`);

    const result = await callCommandInterpreter('scan', {
        repositoryId,
        repoOwner: repo.owner,
        repoName: repo.name,
        githubPat,
        branch: repo.default_branch
    });

    console.log('Success! Template files found:');
    console.log(`  Files Saved: ${result.data.result.data.filesSaved}`);
    result.data.result.data.files.slice(0, 10).forEach(file => {
        console.log(`    - ${file.path}`);
    });
    if (result.data.result.data.files.length > 10) {
        console.log(`    ... and ${result.data.result.data.files.length - 10} more`);
    }
}

async function handleAnalyze(args) {
    if (args.length < 3) {
        console.error('Usage: codestral-cli analyze <template-id> "<command>"');
        process.exit(1);
    }

    const [, templateFileId, userCommand] = args;

    // Fetch template file content
    const templateResponse = await fetch(`${SUPABASE_URL}/rest/v1/template_files?id=eq.${templateFileId}`, {
        headers: {
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'apikey': SUPABASE_ANON_KEY
        }
    });

    const templates = await templateResponse.json();
    if (!templates || templates.length === 0) {
        throw new Error('Template file not found');
    }

    const template = templates[0];

    console.log(`Analyzing template: ${template.file_path}`);
    console.log(`Command: "${userCommand}"`);

    const result = await callCommandInterpreter('analyze', {
        command: userCommand,
        templateFileId,
        fileContent: template.file_content
    });

    console.log('\nAI Analysis:');
    console.log(`  ${result.data.result.data.analysis}`);
    console.log('\nSelected Components:');
    result.data.result.data.selectedComponents.forEach(comp => {
        console.log(`  - ${comp.name}: ${comp.description}`);
    });
    console.log('\nReasoning:');
    console.log(`  ${result.data.result.data.reasoning}`);
    console.log('\nModification ID:', result.data.result.data.modificationId);
    console.log('\nNext step: codestral-cli commit', result.data.result.data.modificationId);
}

async function handleCommit(args) {
    if (args.length < 2) {
        console.error('Usage: codestral-cli commit <modification-id>');
        process.exit(1);
    }

    const [, modificationId] = args;
    const githubPat = process.env.GITHUB_PAT;

    if (!githubPat) {
        console.error('Error: GITHUB_PAT environment variable not set');
        process.exit(1);
    }

    // Fetch modification details
    const modResponse = await fetch(`${SUPABASE_URL}/rest/v1/modifications?id=eq.${modificationId}`, {
        headers: {
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'apikey': SUPABASE_ANON_KEY
        }
    });

    const mods = await modResponse.json();
    if (!mods || mods.length === 0) {
        throw new Error('Modification not found');
    }

    const mod = mods[0];

    // Fetch template file
    const templateResponse = await fetch(`${SUPABASE_URL}/rest/v1/template_files?id=eq.${mod.template_file_id}`, {
        headers: {
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'apikey': SUPABASE_ANON_KEY
        }
    });

    const templates = await templateResponse.json();
    const template = templates[0];

    // Fetch repository
    const repoResponse = await fetch(`${SUPABASE_URL}/rest/v1/repositories?id=eq.${template.repository_id}`, {
        headers: {
            'Authorization': `Bearer ${SUPABASE_ANON_KEY}`,
            'apikey': SUPABASE_ANON_KEY
        }
    });

    const repos = await repoResponse.json();
    const repo = repos[0];

    console.log(`Committing changes to ${repo.full_name}...`);
    console.log(`File: ${template.file_path}`);

    const result = await callCommandInterpreter('commit', {
        repoOwner: repo.owner,
        repoName: repo.name,
        githubPat,
        filePath: template.file_path,
        fileContent: mod.modified_content || template.file_content,
        commitMessage: `AI Modification: ${mod.command}`,
        branch: repo.default_branch,
        modificationId
    });

    console.log('\nSuccess! Changes committed:');
    console.log(`  Commit SHA: ${result.data.result.data.commitSha}`);
    console.log(`  Commit URL: ${result.data.result.data.commitUrl}`);
    console.log(`  Branch: ${result.data.result.data.branch}`);
}

async function handleList(args) {
    const type = args[1] || 'repositories';

    if (type !== 'repositories' && type !== 'templates') {
        console.error('Usage: codestral-cli list [repositories|templates]');
        process.exit(1);
    }

    console.log(`Listing ${type}...`);

    const result = await callCommandInterpreter('list', { type });

    if (type === 'repositories') {
        console.log('\nConnected Repositories:');
        result.data.result.forEach(repo => {
            console.log(`  - ${repo.full_name} (ID: ${repo.id})`);
            console.log(`    Branch: ${repo.default_branch}`);
            console.log(`    Last synced: ${repo.last_synced_at || 'Never'}`);
        });
    } else {
        console.log('\nTemplate Files:');
        result.data.result.slice(0, 20).forEach(template => {
            console.log(`  - ${template.file_path} (ID: ${template.id})`);
        });
        if (result.data.result.length > 20) {
            console.log(`  ... and ${result.data.result.length - 20} more`);
        }
    }
}

async function handleStatus(args) {
    if (args.length < 2) {
        console.error('Usage: codestral-cli status <repo-id>');
        process.exit(1);
    }

    const [, repositoryId] = args;

    console.log('Fetching repository status...');

    const result = await callCommandInterpreter('status', { repositoryId });

    const repo = result.data.result.repository;
    const mods = result.data.result.recentModifications;

    console.log('\nRepository Status:');
    console.log(`  Name: ${repo.full_name}`);
    console.log(`  Branch: ${repo.default_branch}`);
    console.log(`  Connected: ${repo.is_connected ? 'Yes' : 'No'}`);
    console.log(`  Last Synced: ${repo.last_synced_at || 'Never'}`);

    console.log('\nRecent Modifications:');
    if (mods.length === 0) {
        console.log('  No modifications yet');
    } else {
        mods.forEach(mod => {
            console.log(`  - ${mod.command} (${mod.status})`);
            console.log(`    Created: ${new Date(mod.created_at).toLocaleString()}`);
        });
    }
}
