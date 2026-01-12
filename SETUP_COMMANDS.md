# Setup Commands Reference

Complete reference for CLI tools, installation commands, and setup instructions for ChatGPT Apps development.

## Table of Contents

1. [Prerequisites](#prerequisites)
2. [MCP SDK Installation](#mcp-sdk-installation)
3. [Development Tools](#development-tools)
4. [Testing Tools](#testing-tools)
5. [Tunneling Services](#tunneling-services)
6. [Environment Setup](#environment-setup)
7. [Project Initialization](#project-initialization)

## Prerequisites

### Node.js Installation

**Check if installed:**
```bash
node --version
npm --version
```

**Install Node.js:**
- Download from [nodejs.org](https://nodejs.org/)
- Or use a version manager:
  - **nvm** (Node Version Manager): `nvm install 18`
  - **fnm** (Fast Node Manager): `fnm install 18`

**Recommended Version**: Node.js 18+ or 20+

### Python (Alternative)

If using Python instead of TypeScript:

**Check if installed:**
```bash
python --version
pip --version
```

**Install Python:**
- Download from [python.org](https://www.python.org/)
- Python 3.8+ required

## MCP SDK Installation

### TypeScript/JavaScript (Recommended)

**Install official MCP SDK:**
```bash
npm install @modelcontextprotocol/sdk
```

**Install with TypeScript support:**
```bash
npm install @modelcontextprotocol/sdk
npm install -D typescript @types/node
```

**Verify installation:**
```bash
npm list @modelcontextprotocol/sdk
```

**Reference**: [Building MCP Servers Guide](https://developers.openai.com/apps-sdk/build/mcp-server)

### Python

**Install MCP SDK:**
```bash
pip install mcp
```

**Or with requirements.txt:**
```bash
pip install -r requirements.txt
```

## Development Tools

### TypeScript Setup

**Install TypeScript:**
```bash
npm install -D typescript
```

**Initialize TypeScript config:**
```bash
npx tsc --init
```

**Install TypeScript execution tool (tsx):**
```bash
npm install -D tsx
```

**Run TypeScript files directly:**
```bash
npx tsx src/server.ts
```

### Package.json Setup

**Initialize new project:**
```bash
npm init -y
```

**Add module type (required for MCP servers):**
Edit `package.json` and add:
```json
{
  "type": "module"
}
```

**Add development scripts:**
```json
{
  "scripts": {
    "dev": "tsx watch src/mcp-server/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "test": "vitest"
  }
}
```

### Development Dependencies

**Install common dev dependencies:**
```bash
npm install -D typescript @types/node tsx vitest @vitest/ui
```

**Install build tools:**
```bash
npm install -D @typescript-eslint/eslint-plugin @typescript-eslint/parser
```

## Testing Tools

### MCP Inspector

**Install and run MCP Inspector:**
```bash
npx @modelcontextprotocol/inspector@latest http://localhost:3000/mcp
```

**For stdio servers:**
```bash
npx @modelcontextprotocol/inspector@latest stdio -- node dist/server.js
```

**Reference**: [Quickstart Guide](https://developers.openai.com/apps-sdk/quickstart)

### Testing Framework

**Install Vitest:**
```bash
npm install -D vitest @vitest/ui
```

**Run tests:**
```bash
npm test
```

**Run tests in watch mode:**
```bash
npm test -- --watch
```

**Run tests with UI:**
```bash
npm test -- --ui
```

## Tunneling Services

### ngrok

**Install ngrok globally:**
```bash
npm install -g ngrok
```

**Or download from**: [ngrok.com/download](https://ngrok.com/download)

**Sign up and get auth token:**
1. Create account at [ngrok.com](https://ngrok.com)
2. Get auth token from dashboard
3. Configure: `ngrok config add-authtoken YOUR_TOKEN`

**Expose local server:**
```bash
ngrok http 3000
```

**Expose with custom domain (paid):**
```bash
ngrok http 3000 --domain=your-domain.ngrok.io
```

**View ngrok dashboard:**
Open `http://localhost:4040` in browser

**Reference**: [ngrok Documentation](https://ngrok.com/docs)

### Cloudflare Tunnel

**Install cloudflared:**

**macOS:**
```bash
brew install cloudflare/cloudflare/cloudflared
```

**Linux:**
```bash
# Download from Cloudflare
wget https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64
chmod +x cloudflared-linux-amd64
sudo mv cloudflared-linux-amd64 /usr/local/bin/cloudflared
```

**Windows:**
Download from [Cloudflare releases](https://github.com/cloudflare/cloudflared/releases)

**Expose local server:**
```bash
cloudflared tunnel --url http://localhost:3000
```

**Reference**: [Cloudflare Tunnel Docs](https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/)

### LocalTunnel (Alternative)

**Install:**
```bash
npm install -g localtunnel
```

**Usage:**
```bash
lt --port 3000
```

## Environment Setup

### Environment Variables

**Create .env file:**
```bash
touch .env
```

**Example .env contents:**
```env
# Server Configuration
PORT=3000
NODE_ENV=development

# MCP Server
MCP_SERVER_URL=http://localhost:3000/mcp

# Authentication
OAUTH_CLIENT_ID=your_client_id
OAUTH_CLIENT_SECRET=your_client_secret

# API Keys
FLIGHT_API_KEY=your_api_key
```

**Create .env.example:**
```bash
cp .env .env.example
# Then remove actual values from .env.example
```

**Load environment variables:**

**Using dotenv (Node.js):**
```bash
npm install dotenv
```

In your code:
```typescript
import 'dotenv/config';
```

**Using --env-file flag:**
```bash
node --env-file=.env dist/server.js
```

### Git Configuration

**Create .gitignore:**
```bash
cat > .gitignore << EOF
# Dependencies
node_modules/
dist/
build/

# Environment
.env
.env.local
.env.*.local

# Logs
*.log
npm-debug.log*

# IDE
.vscode/
.idea/
*.swp
*.swo

# OS
.DS_Store
Thumbs.db
EOF
```

## Project Initialization

### Complete Setup Script

**Create a new ChatGPT App project:**

```bash
# Create project directory
mkdir chatgpt-flight-app
cd chatgpt-flight-app

# Initialize npm
npm init -y

# Add module type
npm pkg set type=module

# Install MCP SDK
npm install @modelcontextprotocol/sdk

# Install dev dependencies
npm install -D typescript @types/node tsx vitest

# Initialize TypeScript
npx tsc --init

# Create directory structure
mkdir -p src/mcp-server/{tools,components,handlers,utils}
mkdir -p src/types
mkdir -p tests
mkdir -p docs

# Create .env.example
cat > .env.example << EOF
PORT=3000
NODE_ENV=development
MCP_SERVER_URL=http://localhost:3000/mcp
EOF

# Create basic server file
cat > src/mcp-server/server.ts << 'EOF'
import { Server } from '@modelcontextprotocol/sdk/server/index.js';

const server = new Server(
  {
    name: 'flight-app',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Server implementation here
EOF

# Add scripts to package.json
npm pkg set scripts.dev="tsx watch src/mcp-server/server.ts"
npm pkg set scripts.build="tsc"
npm pkg set scripts.start="node dist/server.js"
npm pkg set scripts.test="vitest"
```

### Verify Installation

**Check all installations:**
```bash
# Check Node.js
node --version

# Check npm
npm --version

# Check TypeScript
npx tsc --version

# Check MCP SDK
npm list @modelcontextprotocol/sdk

# Check ngrok (if installed)
ngrok version

# Check cloudflared (if installed)
cloudflared --version
```

## Common Commands Cheat Sheet

### Development

```bash
# Start development server
npm run dev

# Build project
npm run build

# Run production server
npm start

# Run tests
npm test
```

### Testing MCP Server

```bash
# Test with MCP Inspector (HTTP)
npx @modelcontextprotocol/inspector@latest http://localhost:3000/mcp

# Test with MCP Inspector (stdio)
npx @modelcontextprotocol/inspector@latest stdio -- node dist/server.js
```

### Tunneling

```bash
# ngrok
ngrok http 3000

# Cloudflare Tunnel
cloudflared tunnel --url http://localhost:3000

# LocalTunnel
lt --port 3000
```

### Package Management

```bash
# Install package
npm install package-name

# Install dev dependency
npm install -D package-name

# Update packages
npm update

# Check for vulnerabilities
npm audit

# Fix vulnerabilities
npm audit fix
```

## Troubleshooting

### Port Already in Use

**Find process using port:**
```bash
# Linux/macOS
lsof -i :3000

# Windows
netstat -ano | findstr :3000
```

**Kill process:**
```bash
# Linux/macOS
kill -9 <PID>

# Windows
taskkill /PID <PID> /F
```

### Module Not Found Errors

**Clear cache and reinstall:**
```bash
rm -rf node_modules package-lock.json
npm install
```

### TypeScript Errors

**Check TypeScript config:**
```bash
npx tsc --showConfig
```

**Verify tsconfig.json:**
Ensure `"module": "ESNext"` and `"moduleResolution": "node"` are set.

## Additional Resources

- [ChatGPT Apps SDK Documentation](https://developers.openai.com/apps-sdk/)
- [Quickstart Guide](https://developers.openai.com/apps-sdk/quickstart)
- [Building MCP Servers](https://developers.openai.com/apps-sdk/build/mcp-server)
- [QUICK_START.md](./QUICK_START.md) - Fast setup guide
- [DEVELOPMENT_WORKFLOW.md](./DEVELOPMENT_WORKFLOW.md) - Development practices
- [TOOLS_REFERENCE.md](./TOOLS_REFERENCE.md) - Tools overview

## Next Steps

After setup:

1. Review [QUICK_START.md](./QUICK_START.md) for getting started
2. Follow [DEVELOPMENT_WORKFLOW.md](./DEVELOPMENT_WORKFLOW.md) for development practices
3. Check [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md) for project organization
4. Review [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md) before deployment
