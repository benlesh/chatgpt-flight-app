# Tools Reference Guide

Quick reference for tools, integrations, and resources available for ChatGPT Apps development.

## Official OpenAI Tools

### ChatGPT Apps SDK

**Package**: `@modelcontextprotocol/sdk`  
**Documentation**: [ChatGPT Apps SDK](https://developers.openai.com/apps-sdk/)  
**Installation**: `npm install @modelcontextprotocol/sdk`

The official SDK for building MCP servers and ChatGPT Apps.

### MCP Inspector

**Command**: `npx @modelcontextprotocol/inspector@latest`  
**Documentation**: [Quickstart Guide](https://developers.openai.com/apps-sdk/quickstart)  
**Purpose**: Test and debug MCP servers locally

Usage:
```bash
npx @modelcontextprotocol/inspector@latest http://localhost:3000/mcp
```

## Development Tools

### ngrok

**Website**: [ngrok.com](https://ngrok.com)  
**Purpose**: Expose local servers to HTTPS  
**Installation**: `npm install -g ngrok` or download from website

Usage:
```bash
ngrok http 3000
```

Provides a public HTTPS URL for your local server.

### Cloudflare Tunnel

**Website**: [Cloudflare Tunnel](https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/)  
**Purpose**: Alternative to ngrok for exposing local servers  
**Installation**: Download from Cloudflare

Usage:
```bash
cloudflared tunnel --url http://localhost:3000
```

## MCP Server Platforms

### MCPKit

**Website**: [MCPKit Blueprint](https://openai.com/solutions/blueprints/mcpkit/)  
**Type**: Reference implementation  
**Use Case**: Learning and building custom MCP servers

OpenAI's sample repository with best practices and patterns.

### Zapier MCP

**Website**: [Zapier MCP](https://zapier.com/mcp/chatgpt)  
**Integrations**: 8,000+  
**Use Case**: Quick integration with existing services

Connect ChatGPT to thousands of services without building APIs.

### Pipedream MCP

**Website**: [Pipedream MCP](https://pipedream.com/docs/connect/mcp/)  
**Tools**: 10,000+ pre-built tools  
**Use Case**: Production applications with extensive API coverage

Managed infrastructure with OAuth and credential storage.

### viaSocket MCP

**Website**: [viaSocket MCP](https://viasocket.com/mcp/openai)  
**Use Case**: Simple integrations with built-in authentication

Easy setup for CRM, marketing, and project management tools.

### PluggedIn-App

**Website**: [PluggedIn-App GitHub](https://github.com/VeriTeknik/pluggedin-app)  
**Type**: Self-hostable management interface  
**Use Case**: Managing multiple MCP servers

Unified interface for discovering and managing MCP servers.

## Testing Tools

### MCP Inspector

**Command**: `npx @modelcontextprotocol/inspector@latest`  
**Documentation**: [Quickstart Guide](https://developers.openai.com/apps-sdk/quickstart)

Test MCP servers locally before connecting to ChatGPT.

### Postman / Insomnia

**Purpose**: API testing and debugging  
**Use Case**: Test HTTP endpoints and MCP server endpoints

Useful for testing `/mcp` endpoint directly.

## Deployment Platforms

### Vercel

**Website**: [vercel.com](https://vercel.com)  
**Best For**: Node.js/TypeScript servers  
**Features**: Automatic HTTPS, easy Git integration

### Railway

**Website**: [railway.app](https://railway.app)  
**Best For**: Simple deployments  
**Features**: Good defaults, easy configuration

### Fly.io

**Website**: [fly.io](https://fly.io)  
**Best For**: Various runtimes  
**Features**: Global deployment, good performance

### AWS / GCP / Azure

**Best For**: Enterprise deployments  
**Features**: Full control, scalability

## Documentation Resources

### Official Documentation

- [ChatGPT Apps SDK](https://developers.openai.com/apps-sdk/) - Main documentation
- [Quickstart Guide](https://developers.openai.com/apps-sdk/quickstart) - Getting started
- [MCP Server Concepts](https://developers.openai.com/apps-sdk/concepts/mcp-server) - Core concepts
- [Building MCP Servers](https://developers.openai.com/apps-sdk/build/mcp-server) - Implementation guide
- [Deploy & Connect](https://developers.openai.com/apps-sdk/deploy/connect-chatgpt) - Deployment guide
- [App Submission Guidelines](https://developers.openai.com/apps-sdk/app-submission-guidelines) - Submission requirements
- [Developer Mode Guide](https://platform.openai.com/docs/guides/developer-mode) - Developer Mode setup
- [MCP Overview](https://platform.openai.com/docs/mcp/overview) - MCP protocol overview

### Community Resources

- [Introducing Apps in ChatGPT](https://openai.com/index/introducing-apps-in-chatgpt/) - Announcement and overview
- [MCPKit Blueprint](https://openai.com/solutions/blueprints/mcpkit/) - Reference implementation

## TypeScript/JavaScript Tools

### TypeScript

**Website**: [typescriptlang.org](https://www.typescriptlang.org)  
**Purpose**: Type-safe JavaScript  
**Installation**: `npm install -D typescript`

### tsx

**Package**: `tsx`  
**Purpose**: Run TypeScript directly  
**Installation**: `npm install -D tsx`

Usage:
```bash
tsx src/server.ts
```

### Vitest / Jest

**Purpose**: Testing framework  
**Installation**: `npm install -D vitest` or `npm install -D jest`

## Package Managers

### npm

**Website**: [npmjs.com](https://www.npmjs.com)  
**Default**: Comes with Node.js

### pnpm

**Website**: [pnpm.io](https://pnpm.io)  
**Benefits**: Faster, disk-efficient

### yarn

**Website**: [yarnpkg.com](https://yarnpkg.com)  
**Benefits**: Alternative package manager

## Version Control

### Git

**Website**: [git-scm.com](https://git-scm.com)  
**Purpose**: Version control

### GitHub / GitLab / Bitbucket

**Purpose**: Git hosting and collaboration

## Monitoring & Analytics

### Sentry

**Website**: [sentry.io](https://sentry.io)  
**Purpose**: Error tracking and monitoring

### Datadog / New Relic

**Purpose**: Application performance monitoring

### LogRocket

**Purpose**: Session replay and logging

## Authentication Services

### Auth0

**Website**: [auth0.com](https://auth0.com)  
**Purpose**: Authentication as a service

### Clerk

**Website**: [clerk.com](https://clerk.com)  
**Purpose**: User authentication and management

### Supabase Auth

**Website**: [supabase.com](https://supabase.com)  
**Purpose**: Open-source authentication

## Database Options

### PostgreSQL

**Purpose**: Relational database  
**Hosting**: Supabase, Railway, Neon, etc.

### MongoDB

**Purpose**: NoSQL database  
**Hosting**: MongoDB Atlas

### Redis

**Purpose**: Caching and sessions  
**Hosting**: Upstash, Redis Cloud

## Quick Command Reference

### Installation Commands

```bash
# Install MCP SDK
npm install @modelcontextprotocol/sdk

# Install TypeScript
npm install -D typescript @types/node

# Install development tools
npm install -D tsx vitest

# Install ngrok globally
npm install -g ngrok
```

### Development Commands

```bash
# Run server in development mode
npm run dev

# Build TypeScript
npm run build

# Run tests
npm test

# Test MCP server
npx @modelcontextprotocol/inspector@latest http://localhost:3000/mcp
```

### Deployment Commands

```bash
# Expose local server
ngrok http 3000

# Or with Cloudflare
cloudflared tunnel --url http://localhost:3000
```

## Tool Selection Guide

### For Learning
- **MCPKit** - Reference implementation
- **Official Documentation** - Comprehensive guides

### For Quick Prototyping
- **Zapier MCP** - Pre-built integrations
- **Pipedream MCP** - Extensive tool library

### For Production
- **Pipedream** - Managed infrastructure
- **Custom MCP Server** - Full control

### For Management
- **PluggedIn-App** - Server management interface

### For Testing
- **MCP Inspector** - Local testing
- **ngrok/Cloudflare** - HTTPS tunneling

## Additional Resources

- [CHATGPT_APPS_GUIDE.md](./CHATGPT_APPS_GUIDE.md) - Comprehensive guide
- [MCP_SERVERS.md](./MCP_SERVERS.md) - MCP server details
- [SETUP_COMMANDS.md](./SETUP_COMMANDS.md) - Detailed CLI commands
- [DEVELOPMENT_WORKFLOW.md](./DEVELOPMENT_WORKFLOW.md) - Development practices

## Getting Help

- Review [official documentation](https://developers.openai.com/apps-sdk/)
- Check [DEVELOPMENT_WORKFLOW.md](./DEVELOPMENT_WORKFLOW.md) for common issues
- Test with MCP Inspector before deployment
- Review server logs for debugging
