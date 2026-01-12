# ChatGPT Apps Development Guide

## Introduction

ChatGPT Apps allow developers to extend ChatGPT's functionality by creating custom applications that integrate directly into the ChatGPT interface. These apps are built using the [ChatGPT Apps SDK](https://developers.openai.com/apps-sdk/), which is based on the Model Context Protocol (MCP), an open specification for connecting large language models to external tools and resources.

For more information about ChatGPT Apps, see the [official introduction](https://openai.com/index/introducing-apps-in-chatgpt/).

## What is the Model Context Protocol (MCP)?

The [Model Context Protocol (MCP)](https://developers.openai.com/apps-sdk/concepts/mcp-server) is an open specification that enables large language model clients like ChatGPT to connect with external tools and data sources. MCP servers expose tools that ChatGPT can invoke during conversations, allowing for dynamic, context-aware interactions.

### Key Concepts

- **MCP Server**: A backend service that exposes tools and resources to ChatGPT
- **Tools**: Functions that ChatGPT can call, defined with JSON Schema for inputs and outputs
- **Components**: Interactive React components that can be rendered within ChatGPT's interface
- **Authentication**: OAuth 2.1 or API key-based authentication for secure access

## Architecture Overview

### How MCP Servers Work

1. **Tool Advertisement**: Your MCP server advertises available tools with their JSON Schema contracts
2. **Tool Invocation**: ChatGPT selects and calls tools based on user intent
3. **Result Processing**: Tools execute actions and return results with optional metadata
4. **Component Rendering**: Tools can return interactive React components for enhanced UI

For detailed information on building MCP servers, see the [official guide](https://developers.openai.com/apps-sdk/build/mcp-server).

### Communication Flow

```
ChatGPT Client → MCP Server → External APIs/Services
                ↓
         Returns Results/Components
```

Your MCP server must be:
- Accessible over HTTPS
- Capable of handling SSE (Server-Sent Events) and streaming HTTP
- Properly authenticated (OAuth 2.1 or API keys)

## Getting Started

### Prerequisites

- Node.js 18+ or Python 3.8+
- A ChatGPT account with Developer Mode access (Pro, Plus, Business, Enterprise, or Education)
- Basic understanding of web APIs and authentication

### Quick Start

1. **Enable Developer Mode** in ChatGPT (see [Developer Mode Guide](https://platform.openai.com/docs/guides/developer-mode))
2. **Set up your MCP server** following the [Quickstart Guide](https://developers.openai.com/apps-sdk/quickstart)
3. **Test locally** using MCP Inspector
4. **Deploy and connect** your app to ChatGPT (see [Deploy & Connect Guide](https://developers.openai.com/apps-sdk/deploy/connect-chatgpt))

For detailed step-by-step instructions, see [QUICK_START.md](./QUICK_START.md).

## Available MCP Servers and Tools

### MCPKit (OpenAI's Reference Implementation)

[MCPKit](https://openai.com/solutions/blueprints/mcpkit/) is OpenAI's sample repository that provides a proven foundation for building MCP servers. It includes:

- Reference implementation aligned with the official MCP specification
- Custom authentication and access controls
- Optimized for ChatGPT integration
- Best practices for security and data access

**When to use**: Start here if you're building your first MCP server or need a reference implementation.

### Zapier MCP

[Zapier's MCP server](https://zapier.com/mcp/chatgpt) provides access to over 8,000 integrations without building your own APIs. Features include:

- Pre-built integrations with popular services
- Secure, scoped access by default
- Works across development tools (Cursor, Claude, etc.)

**When to use**: When you need quick integration with existing services without building custom connectors.

### Pipedream MCP

[Pipedream's MCP server](https://pipedream.com/docs/connect/mcp/) offers:

- Access to 10,000+ pre-built tools
- Fully-managed OAuth with secure credential storage
- Comprehensive API coverage

**When to use**: When you need extensive API coverage and managed authentication.

### viaSocket MCP

[viaSocket's MCP server](https://viasocket.com/mcp/openai) provides:

- Built-in authentication
- Easy connection to various applications
- Support for CRM, marketing tools, and project management software

**When to use**: When you need quick setup with built-in authentication.

### PluggedIn-App

[PluggedIn-App](https://github.com/VeriTeknik/pluggedin-app) is a self-hostable web interface for:

- Discovering and managing MCP servers
- Document management and versioning
- Advanced filtering and search across 1,500+ MCP-compatible tools

**When to use**: When you need a management interface for multiple MCP servers.

For more details on each option, see [MCP_SERVERS.md](./MCP_SERVERS.md).

## Authentication and Security

### Authentication Methods

MCP servers support two authentication methods:

1. **OAuth 2.1**: Recommended for user-facing apps with dynamic client registration
2. **API Keys**: Suitable for service-to-service authentication

See the [MCP Server Concepts guide](https://developers.openai.com/apps-sdk/concepts/mcp-server) for detailed authentication setup.

### Security Best Practices

1. **Prompt Injection Prevention**: Be vigilant against malicious inputs that could manipulate model behavior
   - Sanitize and validate all inputs
   - Avoid including sensitive information in tool definitions
   - See [MCP Security Overview](https://platform.openai.com/docs/mcp/overview) for details

2. **Trusted Connections**: Only connect to MCP servers from trusted sources
   - Verify server authenticity before connecting
   - Avoid using unofficial servers that may proxy requests without authorization

3. **Data Access Control**: Implement proper access controls
   - Use MCP authorization specifications
   - Control what data tools can access
   - Implement rate limiting and monitoring

For a comprehensive security checklist, see [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md).

## Testing and Deployment

### Local Testing

Use the MCP Inspector to test your server locally:

```bash
npx @modelcontextprotocol/inspector@latest http://localhost:<port>/mcp
```

This opens a browser interface where you can test tool calls and view responses. See the [Quickstart Guide](https://developers.openai.com/apps-sdk/quickstart) for more details.

### Exposing Local Servers

For local development, use tunneling services to expose your server:

- **ngrok**: `ngrok http <port>`
- **Cloudflare Tunnel**: Alternative tunneling solution

See [SETUP_COMMANDS.md](./SETUP_COMMANDS.md) for detailed setup instructions.

### Deployment

1. **Deploy your MCP server** to a hosting platform (Vercel, Railway, etc.)
2. **Ensure HTTPS** is enabled
3. **Connect to ChatGPT** using the [Deploy & Connect guide](https://developers.openai.com/apps-sdk/deploy/connect-chatgpt)
4. **Test thoroughly** before submitting for review

### App Submission

Before submitting your app to the ChatGPT App Directory, ensure it meets the [App Submission Guidelines](https://developers.openai.com/apps-sdk/app-submission-guidelines):

- **Accuracy**: Results align with user input
- **Error Handling**: Clear messaging for errors
- **Stability**: Low latency and consistent behavior
- **Naming**: Clear, descriptive tool names and descriptions

## Development Workflow

For detailed development practices and workflows, see [DEVELOPMENT_WORKFLOW.md](./DEVELOPMENT_WORKFLOW.md).

## Additional Resources

- [ChatGPT Apps SDK Documentation](https://developers.openai.com/apps-sdk/)
- [MCP Overview](https://platform.openai.com/docs/mcp/overview)
- [Developer Mode Guide](https://platform.openai.com/docs/guides/developer-mode)
- [Tools Reference](./TOOLS_REFERENCE.md)
- [Project Structure Guide](./PROJECT_STRUCTURE.md)

## Next Steps

1. Read [QUICK_START.md](./QUICK_START.md) for fast setup
2. Review [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md) for project organization
3. Follow [DEVELOPMENT_WORKFLOW.md](./DEVELOPMENT_WORKFLOW.md) for development practices
4. Check [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md) before deployment
