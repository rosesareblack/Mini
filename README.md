# AI Development Assistant

A GitHub-integrated coding agent that uses Codestral AI to analyze templates and automatically deploy shadcn components.

## Features

- **GitHub Integration**: Connect to repositories via Personal Access Token
- **AI Component Selection**: Uses Codestral AI to intelligently select shadcn components
- **Template Analysis**: Scans and analyzes template files in repositories
- **Atomic Git Operations**: Commit and push as single transaction
- **Dual Interface**: CLI commands and web interface
- **Vercel Integration**: Automatic deployment triggers

## Quick Start

### CLI Usage
```bash
# Install dependencies
npm install

# Use CLI
node codestral-cli.js connect <owner> <repo>
node codestral-cli.js scan <repo-id>
node codestral-cli.js analyze <template-id> "<command>"
```

### Web Interface
Visit the deployed application and use the interactive interface.

## Project Structure

- `ai-component-deployer/` - React frontend application
- `supabase/` - Backend edge functions and database schema
- `codestral-cli.js` - Command line interface
- `docs/` - Documentation and guides

## Technology Stack

- **Frontend**: React + Vite + TypeScript + Tailwind CSS
- **Backend**: Supabase (Edge Functions, Database, Auth)
- **AI**: Codestral (Mistral AI)
- **Deployment**: Vercel integration

## Development

```bash
# Frontend
cd ai-component-deployer
npm install
npm run dev

# Deploy to Supabase
supabase functions deploy

# Use CLI
node codestral-cli.js help
```

## License

MIT