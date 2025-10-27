# Codestral CLI - Developer Guide

## Installation

### Option 1: Global Installation (Recommended)
```bash
# Make the CLI executable
chmod +x codestral-cli.js

# Create a symbolic link
sudo ln -s $(pwd)/codestral-cli.js /usr/local/bin/codestral-cli

# Or copy to a directory in your PATH
sudo cp codestral-cli.js /usr/local/bin/codestral-cli
```

### Option 2: Direct Execution
```bash
# Make executable
chmod +x codestral-cli.js

# Run directly
./codestral-cli.js [command] [options]
```

### Option 3: Using Node directly
```bash
node codestral-cli.js [command] [options]
```

## Configuration

### Set GitHub Personal Access Token
```bash
export GITHUB_PAT=your_github_personal_access_token
```

To make it permanent, add to your `~/.bashrc` or `~/.zshrc`:
```bash
echo 'export GITHUB_PAT=your_github_pat' >> ~/.bashrc
source ~/.bashrc
```

## Commands

### 1. Connect to a Repository
```bash
codestral-cli connect <owner> <repo>
```

Example:
```bash
codestral-cli connect myusername my-react-app
```

Output:
```
Connecting to myusername/my-react-app...
Success! Repository connected:
  Repository ID: abc-123-def-456
  Full Name: myusername/my-react-app
  Default Branch: main
```

### 2. Scan Repository for Templates
```bash
codestral-cli scan <repo-id>
```

Example:
```bash
codestral-cli scan abc-123-def-456
```

Output:
```
Scanning myusername/my-react-app for template files...
Success! Template files found:
  Files Saved: 15
    - src/App.tsx
    - src/components/Header.tsx
    - src/pages/Home.tsx
    ... and 12 more
```

### 3. Analyze Template with AI
```bash
codestral-cli analyze <template-id> "<command>"
```

Example:
```bash
codestral-cli analyze xyz-789-abc "add a contact form section with name, email, and message fields"
```

Output:
```
Analyzing template: src/pages/Contact.tsx
Command: "add a contact form section with name, email, and message fields"

AI Analysis:
  User wants to add a contact form with input fields for name, email, and message

Selected Components:
  - Form: Form component with validation support
  - Input: Text input fields
  - Textarea: Multi-line text input for messages
  - Button: Submit button for the form

Reasoning:
  The form component provides structure and validation, inputs capture name and email, textarea allows longer messages, and button enables form submission

Modification ID: mod-456-def-789

Next step: codestral-cli commit mod-456-def-789
```

### 4. Commit Changes to GitHub
```bash
codestral-cli commit <modification-id>
```

Example:
```bash
codestral-cli commit mod-456-def-789
```

Output:
```
Committing changes to myusername/my-react-app...
File: src/pages/Contact.tsx

Success! Changes committed:
  Commit SHA: a1b2c3d4e5f6
  Commit URL: https://github.com/myusername/my-react-app/commit/a1b2c3d4e5f6
  Branch: main
```

### 5. List Resources
```bash
# List repositories
codestral-cli list repositories

# List templates
codestral-cli list templates
```

Example output:
```
Listing repositories...

Connected Repositories:
  - myusername/my-react-app (ID: abc-123-def-456)
    Branch: main
    Last synced: 2025-10-27T19:45:00Z
```

### 6. Check Repository Status
```bash
codestral-cli status <repo-id>
```

Example:
```bash
codestral-cli status abc-123-def-456
```

Output:
```
Fetching repository status...

Repository Status:
  Name: myusername/my-react-app
  Branch: main
  Connected: Yes
  Last Synced: 2025-10-27T19:45:00Z

Recent Modifications:
  - add contact form section (committed)
    Created: 10/27/2025, 7:45:00 PM
  - create hero section with CTA (committed)
    Created: 10/27/2025, 7:30:00 PM
```

## Workflow Example

Complete workflow to modify a template:

```bash
# 1. Set your GitHub PAT
export GITHUB_PAT=ghp_xxxxxxxxxxxxxxxxxxxx

# 2. Connect to your repository
codestral-cli connect myusername my-react-app

# 3. Scan for templates (use the repo ID from step 2)
codestral-cli scan abc-123-def-456

# 4. List templates to find the one you want to modify
codestral-cli list templates

# 5. Analyze a template with your command (use template ID from list)
codestral-cli analyze xyz-789-abc "add pricing table with three tiers"

# 6. Commit the changes (use modification ID from step 5)
codestral-cli commit mod-456-def-789

# 7. Check status
codestral-cli status abc-123-def-456
```

## Features

### Unified Command Interpreter
All CLI commands use the same API layer as the web interface, ensuring consistency and reliability.

### Atomic Git Operations
Commits and pushes are performed as a single atomic operation with:
- Automatic conflict detection
- Retry logic (up to 3 attempts)
- Repository state consistency guarantees

### AI-Powered Analysis
Uses Codestral AI to:
- Understand natural language commands
- Select appropriate shadcn components
- Generate modification instructions
- Create code snippets

### Vercel Integration
After committing changes:
1. GitHub receives the commit
2. Vercel webhook is triggered automatically
3. Your site is deployed with the changes

## Troubleshooting

### Error: GITHUB_PAT environment variable not set
```bash
export GITHUB_PAT=your_github_personal_access_token
```

### Error: Repository not found
Make sure you've connected to the repository first:
```bash
codestral-cli connect <owner> <repo>
```

### Error: Template file not found
Scan the repository to discover templates:
```bash
codestral-cli scan <repo-id>
```

### Commit Conflict
The CLI automatically retries commits up to 3 times. If conflicts persist:
1. Pull latest changes from GitHub
2. Re-scan the repository
3. Try the modification again

## Advanced Usage

### Using with Different Branches
The system uses the default branch automatically. To work with different branches, modify the repository's default branch setting or update the branch parameter in the web interface.

### Batch Operations
You can script multiple operations:

```bash
#!/bin/bash
REPO_ID="abc-123-def-456"

# Scan repository
codestral-cli scan $REPO_ID

# Get template IDs and analyze multiple templates
codestral-cli analyze template-1 "add hero section"
codestral-cli analyze template-2 "add contact form"
codestral-cli analyze template-3 "add pricing table"
```

## Support

For issues or questions:
1. Check the troubleshooting section above
2. Review the REFACTORING_SUMMARY.md documentation
3. Contact your development team

## License

MIT License - See LICENSE file for details
