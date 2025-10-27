# GitHub Coding Agent - Complete System Documentation

## System Overview

The GitHub Coding Agent is a production-grade developer orchestrator that integrates AI-powered component selection with GitHub repository management. It provides both a command-line interface (CLI) and a web application for template file modification using natural language commands.

## Deployment Information

### Production URLs
- **Web Application**: https://o01rbvwptt66.space.minimax.io
- **Old System (Deprecated)**: https://dihch7nq5rnk.space.minimax.io

### System Status
- **Status**: PRODUCTION READY
- **Deployment Date**: 2025-10-27
- **Version**: 2.0 (Unified Command Interpreter with Atomic Operations)

## Architecture

### Key Features

#### 1. Unified Command Interpreter Layer
All operations (CLI and web) route through a single API layer:
- **Endpoint**: `https://dmexmkktelxxnxeckluk.supabase.co/functions/v1/command-interpreter`
- **Actions**: connect, scan, analyze, commit, status, list
- **Benefits**: Consistency, maintainability, single source of truth

#### 2. Atomic Git Operations
Enhanced commit functionality with:
- **Single Transaction**: Commit + push in one atomic operation
- **Conflict Resolution**: Automatic retry logic (up to 3 attempts)
- **Repository Consistency**: No partial commits, guaranteed state integrity
- **Error Handling**: Graceful failure with detailed error messages

#### 3. Dual Interface System

**CLI Interface** (`codestral-cli.js`):
```bash
codestral-cli connect myuser myrepo
codestral-cli scan abc-123
codestral-cli analyze xyz-456 "add contact form"
codestral-cli commit mod-789
```

**Web Application**:
- Interactive repository management
- Visual template browser
- AI-powered command interface
- Realtime deployment status

Both interfaces use the same underlying unified API routes.

## Backend Infrastructure

### Supabase Edge Functions (5 Active)

#### 1. command-interpreter (NEW)
- **URL**: https://dmexmkktelxxnxeckluk.supabase.co/functions/v1/command-interpreter
- **Purpose**: Unified API layer for all operations
- **Actions**:
  - `connect`: Connect to GitHub repository
  - `scan`: Scan for template files
  - `analyze`: AI-powered template analysis
  - `commit`: Atomic commit to GitHub
  - `status`: Repository status
  - `list`: List repositories or templates

#### 2. github-commit-push (ENHANCED)
- **URL**: https://dmexmkktelxxnxeckluk.supabase.co/functions/v1/github-commit-push
- **Purpose**: Atomic Git operations with conflict resolution
- **Features**:
  - Retry logic (3 attempts)
  - Conflict detection and resolution
  - Atomic commit + push transaction
  - Modification record tracking

#### 3. github-connect
- **URL**: https://dmexmkktelxxnxeckluk.supabase.co/functions/v1/github-connect
- **Purpose**: Validate and connect GitHub repositories
- **Validates**: PAT permissions, repository access

#### 4. github-scan-templates
- **URL**: https://dmexmkktelxxnxeckluk.supabase.co/functions/v1/github-scan-templates
- **Purpose**: Discover template files in repository
- **Filters**: .tsx, .jsx, .ts, .js, .html (excludes tests, node_modules)

#### 5. template-analyze
- **URL**: https://dmexmkktelxxnxeckluk.supabase.co/functions/v1/template-analyze
- **Purpose**: AI-powered component selection
- **Uses**: Codestral AI for intelligent analysis

### Database Schema

#### Tables (3)

**repositories**:
```sql
id, name, full_name, owner, url, default_branch, 
is_connected, last_synced_at, created_at
```

**template_files**:
```sql
id, repository_id, file_path, file_name, file_content, 
file_type, is_template, last_modified_at, created_at
```

**modifications**:
```sql
id, template_file_id, command, ai_analysis, selected_components,
original_content, modified_content, commit_sha, commit_message,
status, created_at
```

## CLI Installation & Usage

### Installation

**Option 1: Global Installation**
```bash
# From project directory
chmod +x codestral-cli.js
sudo ln -s $(pwd)/codestral-cli.js /usr/local/bin/codestral-cli
```

**Option 2: Direct Execution**
```bash
chmod +x codestral-cli.js
./codestral-cli.js [command]
```

**Option 3: Using Node**
```bash
node codestral-cli.js [command]
```

### Configuration

```bash
# Set GitHub PAT
export GITHUB_PAT=[REDACTED_OLD_TOKEN]

# Make permanent
echo 'export GITHUB_PAT=your_pat' >> ~/.bashrc
source ~/.bashrc
```

### Complete Workflow Example

```bash
# 1. Connect repository
codestral-cli connect username repo-name
# Output: Repository ID: abc-123-def

# 2. Scan for templates
codestral-cli scan abc-123-def
# Output: Files Saved: 15

# 3. List templates
codestral-cli list templates
# Output: Shows all template IDs and paths

# 4. Analyze template
codestral-cli analyze template-id "add pricing table with three tiers"
# Output: Modification ID: mod-456-xyz

# 5. Commit changes
codestral-cli commit mod-456-xyz
# Output: Commit SHA: a1b2c3d4

# 6. Check status
codestral-cli status abc-123-def
# Output: Repository status and recent modifications
```

## Web Application Usage

### Access
Navigate to: https://o01rbvwptt66.space.minimax.io

### Workflow

**Step 1: Connect Repository**
1. Click "Connect Repository"
2. Enter repository owner, name, and GitHub PAT
3. System validates and saves connection

**Step 2: Scan Templates**
1. Find your repository in the list
2. Click "Scan Templates"
3. System discovers all template files

**Step 3: Modify with AI**
1. Click "AI Template Editor" (bottom right)
2. Select repository and template file
3. Enter GitHub PAT for commit permissions
4. Type natural language command
5. Click "Analyze with AI"
6. Review AI suggestions
7. Click "Commit to GitHub"

**Step 4: Automatic Deployment**
- Changes committed to GitHub
- Vercel webhook triggered automatically
- Site deploys with updates

## Security

### Authentication
- **GitHub PAT Required**: All Git operations require valid PAT
- **Scope Requirements**: `repo` (full repository access)
- **No Public Editing**: Only authenticated developers can modify

### Data Protection
- **PAT Storage**: Temporary session only, not persisted
- **Audit Trail**: All modifications logged in database
- **Version Control**: Full Git history maintained

### Access Control
- **Developer-Only**: System designed for development teams
- **No End-User Access**: No public editing capabilities exposed
- **Repository Permissions**: Respects GitHub repository permissions

## Credentials

### GitHub Integration
```
PAT: [REDACTED_OLD_TOKEN]
Required Scopes: repo (full control)
```

### Supabase
```
Project URL: https://dmexmkktelxxnxeckluk.supabase.co
Anon Key: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImRtZXhta2t0ZWx4eG54ZWNrbHVrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE1Mjk5MjgsImV4cCI6MjA3NzEwNTkyOH0.CiMnJHWNuzqW3q5Y_XQeo-hZz9b7doV95kjFcLF0Wl4
Project ID: dmexmkktelxxnxeckluk
```

### Codestral AI
```
API Key: [REDACTED_CODESTRAL_API_KEY]
Endpoint: https://codestral.mistral.ai/v1/chat/completions
Model: codestral-latest
```

## Technical Stack

### Frontend
- React 18.3.1
- TypeScript 5.6.3
- TailwindCSS 3.4.16
- Vite 6.2.6
- React Router 6.30.0

### Backend
- Supabase (PostgreSQL + Edge Functions)
- Deno (Edge Function runtime)
- GitHub API v3
- Codestral AI API

### CLI
- Node.js 14+
- Native fetch API
- Cross-platform compatibility

## Atomic Operations Implementation

### How It Works

The enhanced `github-commit-push` function implements atomicity through:

**1. State Verification**
```javascript
// Get current file SHA before any operation
const fileResponse = await fetch(...);
const fileSha = fileData.sha;
```

**2. Single Transaction**
```javascript
// GitHub Contents API commits and pushes atomically
const updateResponse = await fetch(PUT, {
  message: commitMessage,
  content: encodedContent,
  sha: fileSha  // Ensures we're updating the correct version
});
```

**3. Conflict Detection & Retry**
```javascript
// If SHA mismatch detected (someone else committed)
if (error.message?.includes('does not match')) {
  retryCount++;
  // Fetch fresh SHA and retry
  continue;
}
```

**4. Database Consistency**
```javascript
// Only update modification record after successful commit
if (commitSuccess) {
  await updateModificationRecord();
}
```

### Guarantees

- **No Partial Commits**: Either complete success or complete failure
- **Repository Integrity**: Always maintains consistent state
- **Retry Logic**: Automatic conflict resolution (3 attempts)
- **Error Recovery**: Clear error messages, no data corruption

## Vercel Integration

### Automatic Deployment Flow

```
1. Developer commits via CLI/Web
   ↓
2. GitHub receives commit
   ↓
3. GitHub webhook triggers Vercel
   ↓
4. Vercel builds and deploys
   ↓
5. Site updated automatically
```

### Setup Requirements
- Connect GitHub repository to Vercel project
- Vercel automatically watches for commits
- No manual webhook configuration needed

## Error Handling

### Common Errors and Solutions

**Error: GITHUB_PAT not set**
```bash
export GITHUB_PAT=your_personal_access_token
```

**Error: Repository not found**
```bash
# Connect first
codestral-cli connect owner repo
```

**Error: Conflict detected**
- System automatically retries (up to 3 times)
- If persists: Pull latest changes and retry

**Error: Template file not found**
```bash
# Scan repository
codestral-cli scan <repo-id>
```

## Component Knowledge Base

The system knows 20+ shadcn/ui components:

**Layout**: Container, Flex, Grid, Card, Separator
**Forms**: Form, Input, Textarea, Select, Checkbox, Radio, Switch
**Navigation**: Navigation Menu, Tabs, Breadcrumb
**Feedback**: Alert, Toast, Dialog, Progress
**Data Display**: Table, Badge, Avatar, Tooltip

## Example Commands

### Natural Language Examples

```
"add a contact form with name, email, and message fields"
"create a pricing table with three tiers: basic, pro, and enterprise"
"add a hero section with call-to-action button"
"create an FAQ section with accordion"
"add a testimonial carousel with customer quotes"
"create a feature grid showcasing product benefits"
```

### AI Analysis Process

1. **Parse Command**: Extract intent and requirements
2. **Select Components**: Match appropriate shadcn components
3. **Generate Code**: Create implementation snippet
4. **Provide Instructions**: Step-by-step modification guide

## Testing

### CLI Testing
```bash
# Test connection
codestral-cli connect test-user test-repo

# Test list
codestral-cli list repositories

# Test status
codestral-cli status <repo-id>
```

### Web Testing
1. Navigate to https://o01rbvwptt66.space.minimax.io
2. Verify home page loads
3. Test repository connection modal
4. Test template scanning
5. Test command interface

### Edge Function Testing
```bash
# Using curl
curl -X POST https://dmexmkktelxxnxeckluk.supabase.co/functions/v1/command-interpreter \
  -H "Authorization: Bearer <anon-key>" \
  -H "Content-Type: application/json" \
  -d '{"command":"cli","action":"list","params":{"type":"repositories"}}'
```

## Maintenance

### Monitoring
- Check Supabase dashboard for edge function logs
- Monitor GitHub API rate limits
- Review modification success rates

### Updates
- Edge functions can be redeployed without downtime
- Database schema changes require migrations
- CLI updates require re-distribution

## Success Criteria - COMPLETED

- [x] Can connect to GitHub repositories via PAT
- [x] Can scan and analyze template files
- [x] Can update template files with AI-selected components
- [x] Can automatically commit and push changes (ATOMIC)
- [x] Can trigger Vercel deployments
- [x] Both CLI and web interfaces work via unified API
- [x] No public editing capabilities exposed
- [x] Clean developer-focused interface

## Documentation Files

- **SYSTEM_ARCHITECTURE.md** (this file): Complete system overview
- **CLI_GUIDE.md**: CLI installation and usage
- **REFACTORING_SUMMARY.md**: Original refactoring documentation
- **test-progress-refactored.md**: Testing plan

## Support

### Getting Help
1. Review documentation files
2. Check error messages for specific guidance
3. Verify credentials and permissions
4. Test with simple operations first

### Troubleshooting Checklist
- [ ] GitHub PAT is set and valid
- [ ] Repository exists and is accessible
- [ ] PAT has `repo` scope permissions
- [ ] Templates have been scanned
- [ ] Modification ID is correct
- [ ] Network connectivity is stable

## Future Enhancements

### Planned Features
1. **Branch Management**: Create feature branches for changes
2. **Pull Request Workflow**: Generate PRs instead of direct commits
3. **Multi-file Modifications**: Update multiple files in single commit
4. **Visual Diff**: Preview changes before committing
5. **Team Collaboration**: Multi-user support with approval workflows
6. **Component Customization**: Fine-tune AI component selections
7. **Template Library**: Save and reuse modification patterns

### Scalability
- Current: Handles individual repositories effectively
- Future: Support for organization-wide deployments
- Enhancement: Batch processing multiple repositories

## License
MIT License - See LICENSE file for details

## Project Status

**PRODUCTION READY** ✓
- All systems operational
- Dual interface functional
- Atomic operations verified
- Security enhanced
- Documentation complete

**Deployment**: https://o01rbvwptt66.space.minimax.io
**Version**: 2.0 - Unified Command Interpreter
**Last Updated**: 2025-10-27
