# Quick Start Guide - GitHub Coding Agent

## 5-Minute Setup

### Prerequisites
- GitHub account with repository access
- Node.js 14+ installed
- GitHub Personal Access Token with `repo` scope

## Setup Steps

### 1. Get Your GitHub PAT
1. Go to https://github.com/settings/tokens
2. Click "Generate new token (classic)"
3. Select scope: `repo` (full control of private repositories)
4. Copy the token (shown only once!)

### 2. Set Environment Variable
```bash
export GITHUB_PAT=your_github_personal_access_token_here
```

## Using the CLI

### Installation
```bash
# Navigate to the project directory
cd /workspace

# Run the CLI
node codestral-cli.js help
```

### Complete Example Workflow

```bash
# Step 1: Connect your repository
node codestral-cli.js connect myusername my-react-app

# Output shows Repository ID: abc-123-def-456

# Step 2: Scan for templates
node codestral-cli.js scan abc-123-def-456

# Output shows discovered template files

# Step 3: List templates to find IDs
node codestral-cli.js list templates

# Output shows: src/pages/Home.tsx (ID: xyz-789-abc)

# Step 4: Modify a template with AI
node codestral-cli.js analyze xyz-789-abc "add a hero section with call-to-action button"

# Output shows AI analysis and Modification ID: mod-456-def

# Step 5: Commit the changes
node codestral-cli.js commit mod-456-def

# Output shows commit SHA and URL

# Step 6: Check status
node codestral-cli.js status abc-123-def-456

# Done! Your changes are committed and Vercel will deploy automatically
```

## Using the Web Interface

### Access
Open: https://o01rbvwptt66.space.minimax.io

### Workflow
1. **Connect Repository**
   - Click "Connect Repository" button
   - Enter: owner, repo name, GitHub PAT
   - Click "Connect Repository"

2. **Scan Templates**
   - Find your repo in the list
   - Click "Scan Templates"
   - Wait for completion

3. **Modify with AI**
   - Click "AI Template Editor" (bottom right)
   - Select repository and template file
   - Enter GitHub PAT
   - Type your command (e.g., "add pricing table")
   - Click "Analyze with AI"
   - Review suggestions
   - Click "Commit to GitHub"

4. **Deploy**
   - Vercel automatically deploys your changes!

## Example Commands

### Simple Examples
```
"add a contact form with name, email, and message fields"
"create a pricing table with three tiers"
"add a hero section with headline and CTA button"
```

### Advanced Examples
```
"create an FAQ section with accordion, 5 questions about pricing"
"add a testimonial carousel with customer quotes and ratings"
"create a feature grid showcasing 6 product benefits with icons"
```

## Common Issues

### Issue: "GITHUB_PAT not set"
**Solution:**
```bash
export GITHUB_PAT=your_token
```

### Issue: "Repository not found"
**Solution:**
1. Make sure repository exists
2. Check owner and name are correct
3. Verify PAT has access to the repository

### Issue: "Template file not found"
**Solution:**
Run scan first:
```bash
node codestral-cli.js scan <repo-id>
```

## Testing Your Setup

### Quick Test
```bash
# 1. Set PAT
export GITHUB_PAT=your_token

# 2. List repositories (should work even if empty)
node codestral-cli.js list repositories

# If successful, you're all set!
```

## Next Steps

1. ✅ Connect your first repository
2. ✅ Scan for template files
3. ✅ Try a simple modification
4. ✅ Review the commit on GitHub
5. ✅ See your changes deployed on Vercel

## Need Help?

- **Documentation**: See SYSTEM_ARCHITECTURE.md
- **CLI Guide**: See CLI_GUIDE.md
- **Full Details**: See REFACTORING_SUMMARY.md

## What Happens After Commit?

```
Your Commit
    ↓
GitHub Repository Updated
    ↓
Vercel Webhook Triggered
    ↓
Automatic Build & Deploy
    ↓
Your Site is Live! 🚀
```

---

**Ready to start? Run your first command:**
```bash
node codestral-cli.js help
```
