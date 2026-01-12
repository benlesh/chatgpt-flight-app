# MCP Servers Reference Guide

This guide provides detailed information about available MCP (Model Context Protocol) servers and when to use each one for your ChatGPT Apps development.

## Overview

MCP servers act as bridges between ChatGPT and external tools, APIs, and data sources. They expose tools that ChatGPT can invoke during conversations. For more information on MCP concepts, see the [official MCP Server Concepts guide](https://developers.openai.com/apps-sdk/concepts/mcp-server).

## MCPKit (OpenAI's Reference Implementation)

**Website**: [MCPKit Blueprint](https://openai.com/solutions/blueprints/mcpkit/)  
**Type**: Reference implementation and starter template

### Description

MCPKit is OpenAI's sample repository designed to help teams securely connect their data with ChatGPT or other MCP clients. It provides a proven foundation aligned with the official MCP specification.

### Key Features

- **Reference Implementation**: Aligned with the official MCP specification
- **Custom Authentication**: OAuth and API key support following MCP authorization specs
- **Optimized for ChatGPT**: Designed specifically for ChatGPT integration
- **Security Best Practices**: Includes recommended security patterns
- **Data Access Control**: Custom authentication and access controls

### When to Use

- ✅ Building your first MCP server
- ✅ Need a reference implementation to learn from
- ✅ Want to follow OpenAI's recommended patterns
- ✅ Building a custom MCP server from scratch
- ✅ Need guidance on authentication and security

### Setup Process

1. Prepare your data source (vector stores, files, databases, S3, APIs)
2. Clone the MCPKit repository
3. Add entitlements and update tool actions
4. Configure error handling
5. Validate using MCP Inspector
6. Register your app in ChatGPT Developer Mode

### Resources

- [MCPKit Blueprint](https://openai.com/solutions/blueprints/mcpkit/)
- [Building MCP Servers Guide](https://developers.openai.com/apps-sdk/build/mcp-server)

## Zapier MCP

**Website**: [Zapier MCP for ChatGPT](https://zapier.com/mcp/chatgpt)  
**Type**: Third-party integration platform

### Description

Zapier's MCP server provides access to over 8,000 integrations without requiring you to build or host your own APIs. It enables ChatGPT to interact with thousands of services through a single connection.

### Key Features

- **8,000+ Integrations**: Pre-built connections to popular services
- **No API Building Required**: Connect once, access many services
- **Secure Access**: Scoped access by default
- **Cross-Platform**: Works with Cursor, Claude, and other MCP clients
- **Managed Authentication**: Handles OAuth flows automatically

### When to Use

- ✅ Need quick integration with existing services
- ✅ Don't want to build custom API connectors
- ✅ Require access to multiple popular services
- ✅ Want managed authentication handling
- ✅ Need rapid prototyping with existing tools

### Integration Steps

1. Sign up for Zapier MCP
2. Connect your desired services
3. Configure the MCP server endpoint in ChatGPT
4. Start using integrations in ChatGPT conversations

### Resources

- [Zapier MCP Documentation](https://zapier.com/mcp/chatgpt)

## Pipedream MCP

**Website**: [Pipedream MCP Documentation](https://pipedream.com/docs/connect/mcp/)  
**Type**: Third-party integration and automation platform

### Description

Pipedream offers a dedicated MCP server that enables AI assistants to securely access and interact with thousands of APIs through a standardized communication protocol.

### Key Features

- **10,000+ Pre-built Tools**: Extensive library of API integrations
- **Fully-Managed OAuth**: Secure credential storage and management
- **API Coverage**: Comprehensive coverage of popular APIs
- **Developer-Friendly**: Official MCP SDKs with CI/CD support
- **Scaling and Monitoring**: Built-in tools for managing performance

### When to Use

- ✅ Need extensive API coverage
- ✅ Want managed OAuth and credential storage
- ✅ Require scaling and monitoring tools
- ✅ Building production applications
- ✅ Need CI/CD integration support

### Integration Steps

1. Set up Pipedream account
2. Configure MCP server
3. Connect desired APIs and services
4. Deploy and connect to ChatGPT

### Resources

- [Pipedream MCP Documentation](https://pipedream.com/docs/connect/mcp/)

## viaSocket MCP

**Website**: [viaSocket MCP for OpenAI](https://viasocket.com/mcp/openai)  
**Type**: Third-party integration platform

### Description

viaSocket provides an MCP server that allows AI assistants to connect with various applications, including ChatGPT. It features built-in authentication and supports a wide range of applications.

### Key Features

- **Built-in Authentication**: Simplified auth setup
- **Wide Application Support**: CRM, marketing tools, project management
- **Easy Connection**: Simple setup process
- **Secure Connections**: Built-in security features

### When to Use

- ✅ Need quick setup with built-in authentication
- ✅ Working with CRM or marketing tools
- ✅ Want simplified integration process
- ✅ Require project management integrations

### Resources

- [viaSocket MCP Documentation](https://viasocket.com/mcp/openai)

## PluggedIn-App

**Website**: [PluggedIn-App GitHub](https://github.com/VeriTeknik/pluggedin-app)  
**Type**: Self-hostable management interface

### Description

PluggedIn-App is a unified, self-hostable web interface for discovering, configuring, and managing MCP servers. It brings together AI tools, workspaces, prompts, and logs from multiple MCP sources.

### Key Features

- **MCP Server Hub**: Connect to 1,500+ MCP-compatible tools
- **Document Management**: Git-style versioning and semantic search
- **Advanced Filtering**: Multi-select filtering and smart search
- **Auto-Discovery**: Automatic discovery from GitHub and npm
- **Interactive Playground**: Test models (Claude, GPT-4, Gemini)
- **Unified Interface**: Single interface for multiple MCP sources

### When to Use

- ✅ Managing multiple MCP servers
- ✅ Need a management interface
- ✅ Want document versioning and search
- ✅ Require advanced filtering and discovery
- ✅ Self-hosting preferred

### Setup

1. Clone the repository
2. Configure environment variables
3. Deploy (Docker, Vercel, etc.)
4. Connect your MCP servers

### Resources

- [PluggedIn-App GitHub Repository](https://github.com/VeriTeknik/pluggedin-app)

## Comparison Matrix

| Feature | MCPKit | Zapier | Pipedream | viaSocket | PluggedIn-App |
|--------|--------|--------|-----------|-----------|---------------|
| **Type** | Reference | Integration | Integration | Integration | Management |
| **Integrations** | Custom | 8,000+ | 10,000+ | Various | 1,500+ tools |
| **Authentication** | Custom | Managed | Managed | Built-in | Self-hosted |
| **Best For** | Learning | Quick setup | Production | Simple auth | Management |
| **Hosting** | Self-host | Managed | Managed | Managed | Self-host |

## Choosing the Right MCP Server

### For Learning and First Projects
**Recommendation**: Start with **MCPKit** to understand MCP fundamentals and best practices.

### For Rapid Prototyping
**Recommendation**: Use **Zapier** or **Pipedream** for quick access to existing integrations.

### For Production Applications
**Recommendation**: Consider **Pipedream** for managed infrastructure, or build custom with **MCPKit** patterns.

### For Multiple Server Management
**Recommendation**: Use **PluggedIn-App** to manage and discover MCP servers.

### For Simple Integrations
**Recommendation**: **viaSocket** offers the simplest setup with built-in authentication.

## Building Your Own MCP Server

If none of the existing options meet your needs, you can build a custom MCP server. See:

- [Building MCP Servers Guide](https://developers.openai.com/apps-sdk/build/mcp-server)
- [MCP Server Concepts](https://developers.openai.com/apps-sdk/concepts/mcp-server)
- [MCPKit Blueprint](https://openai.com/solutions/blueprints/mcpkit/) for reference patterns

## Additional Resources

- [ChatGPT Apps SDK Documentation](https://developers.openai.com/apps-sdk/)
- [MCP Overview](https://platform.openai.com/docs/mcp/overview)
- [Development Workflow Guide](./DEVELOPMENT_WORKFLOW.md)
- [Tools Reference](./TOOLS_REFERENCE.md)
