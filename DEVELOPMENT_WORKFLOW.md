# Development Workflow Guide

This guide covers the practical development workflow for building ChatGPT Apps, from initial setup through deployment and submission.

## Table of Contents

1. [Enabling Developer Mode](#enabling-developer-mode)
2. [Local Development Setup](#local-development-setup)
3. [Testing Your MCP Server](#testing-your-mcp-server)
4. [Deployment Process](#deployment-process)
5. [App Submission](#app-submission)
6. [Common Pitfalls and Solutions](#common-pitfalls-and-solutions)

## Enabling Developer Mode

Developer Mode provides full MCP client support for all tools, both read and write operations. This is essential for testing and developing ChatGPT Apps.

### Prerequisites

Developer Mode is available to:
- Pro accounts
- Plus accounts
- Business accounts
- Enterprise accounts
- Education accounts

### Steps to Enable

1. Open ChatGPT in your web browser
2. Navigate to **Settings** → **Apps & Connectors** → **Advanced settings**
3. Toggle **Developer Mode** to ON
4. You should now see a "Create" button under Settings → Apps & Connectors

### What Developer Mode Enables

- Full MCP client support for all tools
- Ability to create and test custom connectors
- Access to read and write operations
- Testing capabilities before public submission

**Important**: Developer Mode is powerful but can pose security risks if not configured correctly. Always connect only to trusted MCP servers.

For detailed information, see the [official Developer Mode Guide](https://platform.openai.com/docs/guides/developer-mode).

## Local Development Setup

### 1. Install Dependencies

Install the official MCP SDK:

```bash
npm install @modelcontextprotocol/sdk
```

For Python projects:

```bash
pip install mcp
```

See [SETUP_COMMANDS.md](./SETUP_COMMANDS.md) for detailed installation instructions.

### 2. Set Up Your MCP Server

Create your MCP server following the [Building MCP Servers guide](https://developers.openai.com/apps-sdk/build/mcp-server).

Key requirements:
- Server must be accessible over HTTPS
- Support SSE (Server-Sent Events) and streaming HTTP
- Implement proper authentication (OAuth 2.1 or API keys)
- Define tools with JSON Schema

### 3. Expose Local Server to Internet

Since ChatGPT requires HTTPS access, you need to expose your local server:

#### Using ngrok

1. Install ngrok: `npm install -g ngrok` or download from [ngrok.com](https://ngrok.com)
2. Start your local server on a port (e.g., `http://localhost:3000`)
3. Expose it: `ngrok http 3000`
4. Copy the HTTPS URL (e.g., `https://abc123.ngrok.app`)

#### Using Cloudflare Tunnel

1. Install Cloudflare Tunnel
2. Configure and run: `cloudflared tunnel --url http://localhost:3000`
3. Use the provided HTTPS URL

See [SETUP_COMMANDS.md](./SETUP_COMMANDS.md) for detailed setup instructions.

### 4. Configure Your Server

Ensure your server:
- Has a `/mcp` endpoint
- Returns proper MCP protocol responses
- Handles CORS correctly
- Implements authentication

## Testing Your MCP Server

### Using MCP Inspector

The MCP Inspector is the official tool for testing MCP servers locally:

```bash
npx @modelcontextprotocol/inspector@latest http://localhost:<port>/mcp
```

This opens a browser interface where you can:
- View available tools
- Test tool calls
- Inspect responses
- Debug issues

For more details, see the [Quickstart Guide](https://developers.openai.com/apps-sdk/quickstart).

### Testing Checklist

- [ ] Server starts without errors
- [ ] `/mcp` endpoint is accessible
- [ ] Tools are properly listed
- [ ] Tool calls return expected results
- [ ] Error handling works correctly
- [ ] Authentication is functioning
- [ ] Components render correctly (if applicable)

### Connecting to ChatGPT

1. Ensure Developer Mode is enabled
2. Go to **Settings** → **Connectors** → **Create**
3. Enter connector details:
   - **Connector name**: User-facing title
   - **Description**: What your connector does
   - **Connector URL**: Your public `/mcp` endpoint (e.g., `https://abc123.ngrok.app/mcp`)
4. Click **Create**
5. If successful, you'll see a list of tools your server offers

### Testing in ChatGPT

1. Open a new chat in ChatGPT
2. Click the **More** menu (three dots)
3. Select your connector
4. Prompt ChatGPT to use your tools
5. Verify responses and behavior

## Deployment Process

### 1. Choose a Hosting Platform

Popular options:
- **Vercel**: Great for Node.js/TypeScript servers
- **Railway**: Simple deployment with good defaults
- **Fly.io**: Good for various runtimes
- **AWS/GCP/Azure**: For enterprise deployments

### 2. Deploy Your Server

1. Push your code to a Git repository
2. Connect your hosting platform to the repository
3. Configure environment variables
4. Set up HTTPS (usually automatic on modern platforms)
5. Deploy

### 3. Update ChatGPT Connection

1. Update your connector URL to point to the production server
2. Test the connection
3. Verify all tools work correctly

For detailed deployment instructions, see the [Deploy & Connect guide](https://developers.openai.com/apps-sdk/deploy/connect-chatgpt).

## App Submission

Before submitting your app to the ChatGPT App Directory, ensure it meets all requirements.

### Submission Requirements

Review the [App Submission Guidelines](https://developers.openai.com/apps-sdk/app-submission-guidelines) for complete details. Key requirements include:

#### Accuracy and Relevance
- ✅ Results align with user input
- ✅ Tools provide accurate information
- ✅ Error cases are handled gracefully

#### Error Handling
- ✅ Clear error messages
- ✅ Fallback behaviors for failures
- ✅ User-friendly error communication

#### Stability and Responsiveness
- ✅ Low latency (< 2 seconds for most operations)
- ✅ Consistent behavior
- ✅ Reliable uptime
- ✅ Proper rate limiting

#### Naming and Descriptions
- ✅ Clear, descriptive tool names
- ✅ Accurate tool descriptions
- ✅ Human-readable names (not technical IDs)

### Pre-Submission Checklist

- [ ] Thoroughly tested in Developer Mode
- [ ] All tools work correctly
- [ ] Error handling is robust
- [ ] Performance meets requirements
- [ ] Security best practices followed (see [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md))
- [ ] Documentation is complete
- [ ] App name and descriptions are clear
- [ ] Screenshots/videos prepared (if required)

### Submission Process

1. Ensure your app meets all guidelines
2. Prepare submission materials (description, screenshots, etc.)
3. Submit through the official process
4. Wait for review
5. Address any feedback
6. Publish when approved

## Common Pitfalls and Solutions

### Issue: Server Not Accessible

**Problem**: ChatGPT can't connect to your MCP server.

**Solutions**:
- Ensure server is running and accessible over HTTPS
- Check firewall settings
- Verify the `/mcp` endpoint exists
- Test with MCP Inspector first
- Verify CORS headers are correct

### Issue: Authentication Failures

**Problem**: Authentication errors when ChatGPT tries to use tools.

**Solutions**:
- Verify OAuth flow is implemented correctly
- Check API keys are valid
- Ensure authentication headers are properly set
- Review [MCP Server Concepts](https://developers.openai.com/apps-sdk/concepts/mcp-server) for auth patterns

### Issue: Tools Not Appearing

**Problem**: Tools don't show up in ChatGPT after connecting.

**Solutions**:
- Verify tool definitions use correct JSON Schema
- Check that tools are properly exported
- Ensure server returns tools in `/mcp` endpoint
- Refresh the connector in ChatGPT settings
- Check server logs for errors

### Issue: Slow Response Times

**Problem**: Tool calls take too long.

**Solutions**:
- Optimize API calls (use caching where appropriate)
- Implement proper timeout handling
- Consider async operations for long-running tasks
- Monitor and optimize database queries
- Use connection pooling

### Issue: Components Not Rendering

**Problem**: React components don't render in ChatGPT.

**Solutions**:
- Verify component structure matches requirements
- Check that components are properly serialized
- Ensure React version compatibility
- Review component examples in documentation
- Test components independently first

### Issue: Prompt Injection Vulnerabilities

**Problem**: Security concerns with user inputs.

**Solutions**:
- Sanitize all user inputs
- Validate inputs against schemas
- Avoid including sensitive data in tool definitions
- Implement proper access controls
- Review [MCP Security Overview](https://platform.openai.com/docs/mcp/overview)

## Best Practices

1. **Start Small**: Build and test one tool at a time
2. **Test Locally First**: Use MCP Inspector before connecting to ChatGPT
3. **Monitor Logs**: Keep detailed logs for debugging
4. **Handle Errors Gracefully**: Always provide clear error messages
5. **Follow Security Guidelines**: Review [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md) regularly
6. **Document Everything**: Keep clear documentation of your tools and APIs
7. **Version Control**: Use Git for all code changes
8. **Test Edge Cases**: Test error conditions and boundary cases

## Additional Resources

- [ChatGPT Apps SDK Documentation](https://developers.openai.com/apps-sdk/)
- [Quickstart Guide](https://developers.openai.com/apps-sdk/quickstart)
- [Building MCP Servers](https://developers.openai.com/apps-sdk/build/mcp-server)
- [Deploy & Connect](https://developers.openai.com/apps-sdk/deploy/connect-chatgpt)
- [App Submission Guidelines](https://developers.openai.com/apps-sdk/app-submission-guidelines)
- [Developer Mode Guide](https://platform.openai.com/docs/guides/developer-mode)
- [QUICK_START.md](./QUICK_START.md) - Fast setup guide
- [SETUP_COMMANDS.md](./SETUP_COMMANDS.md) - CLI commands reference
