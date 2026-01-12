# Quick Start Guide

Get up and running with ChatGPT Apps development in minutes. This guide provides the fastest path to creating your first MCP server and connecting it to ChatGPT.

## Prerequisites

- Node.js 18+ installed ([download](https://nodejs.org/))
- A ChatGPT account (Pro, Plus, Business, Enterprise, or Education)
- Basic familiarity with terminal/command line

## Step 1: Enable Developer Mode (2 minutes)

1. Open [ChatGPT](https://chat.openai.com) in your browser
2. Click your profile → **Settings**
3. Navigate to **Apps & Connectors** → **Advanced settings**
4. Toggle **Developer Mode** to ON
5. You should see a "Create" button appear

**Reference**: [Official Developer Mode Guide](https://platform.openai.com/docs/guides/developer-mode)

## Step 2: Install Dependencies (1 minute)

```bash
# Install the official MCP SDK and Zod for schema validation
npm install @modelcontextprotocol/sdk zod

# Install TypeScript and development tools
npm install -D typescript @types/node tsx
```

## Step 3: Create Your MCP Server (5 minutes)

Create a basic server file `src/mcp-server/server.ts`:

```typescript
import { createServer, ServerResponse, IncomingMessage } from 'node:http';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';

const server = new McpServer({
  name: 'flight-app',
  version: '1.0.0',
});

// Register a tool using the modern registerTool API
server.registerTool('search_flights', {
  title: 'Search Flights',
  description: 'Search for available flights',
  inputSchema: z.object({
    origin: z.string().describe('Departure airport code'),
    destination: z.string().describe('Arrival airport code'),
    date: z.string().describe('Departure date (YYYY-MM-DD)'),
  }),
}, async ({ origin, destination, date }) => {
  // Your flight search logic here
  return {
    content: [{
      type: 'text',
      text: `Searching flights from ${origin} to ${destination} on ${date}`,
    }],
  };
});

async function main() {
  const transport = new StreamableHTTPServerTransport();

  await server.connect(transport);

  const httpServer = createServer(async (req, res) => {
    if (!req.url) {
      error404(res);
      return;
    }

    const url = new URL(req.url);

    if (url.pathname === '/mcp') {
      await transport.handleRequest(req, res);
    } else {
      error404(res);
    }
  });

  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  httpServer.listen(port, () => {
    console.error(`Flight app MCP server running on http://localhost:${port}/mcp`);
  });
}

main().catch(console.error);

function error404(res: ServerResponse<IncomingMessage> & {
  req: IncomingMessage;
}) {
  res.writeHead(404);
  res.end('Not Found');
}
```

## Step 4: Test Locally (2 minutes)

Start your server and test it:

```bash
# Start your server (make sure you have a dev script in package.json)
# For example: "dev": "tsx src/mcp-server/server.ts"
npm run dev
```

Your server should be running on `http://localhost:3000/mcp`. You can test it with curl:

```bash
# Test the MCP endpoint
curl http://localhost:3000/mcp
```

Or use MCP Inspector with HTTP transport (if supported) or test directly in ChatGPT after exposing it.

**Reference**: [Quickstart Guide](https://developers.openai.com/apps-sdk/quickstart)

## Step 5: Expose Your Server (3 minutes)

Since ChatGPT requires HTTPS, expose your local server:

### Option A: Using ngrok

```bash
# Install ngrok (if not already installed)
npm install -g ngrok

# Start your server on port 3000
# Then in another terminal:
ngrok http 3000
```

Copy the HTTPS URL (e.g., `https://abc123.ngrok.app`)

### Option B: Using Cloudflare Tunnel

```bash
# Install cloudflared
# Then run:
cloudflared tunnel --url http://localhost:3000
```

## Step 6: Connect to ChatGPT (2 minutes)

1. In ChatGPT, go to **Settings** → **Connectors** → **Create**
2. Fill in the form:
   - **Connector name**: "Flight App"
   - **Description**: "Search and book flights"
   - **Connector URL**: `https://abc123.ngrok.app/mcp` (your ngrok URL + `/mcp`)
3. Click **Create**
4. If successful, you'll see your tools listed

**Reference**: [Deploy & Connect Guide](https://developers.openai.com/apps-sdk/deploy/connect-chatgpt)

## Step 7: Test in ChatGPT (1 minute)

1. Open a new chat in ChatGPT
2. Click the **More** menu (three dots)
3. Select your "Flight App" connector
4. Try: "Search for flights from JFK to LAX on 2024-06-15"
5. ChatGPT should use your tool!

## Common Issues

### Server Not Found

- Ensure your server is running
- Check the URL includes `/mcp` endpoint
- Verify ngrok/Cloudflare tunnel is active

### Tools Not Appearing

- Refresh the connector in ChatGPT settings
- Check server logs for errors
- Verify tool definitions match MCP schema

### Connection Errors

- Ensure Developer Mode is enabled
- Check that your server supports HTTPS
- Verify CORS headers are set correctly

## Next Steps

Now that you have a basic server running:

1. **Add More Tools**: See [Building MCP Servers](https://developers.openai.com/apps-sdk/build/mcp-server) for advanced patterns
2. **Add Authentication**: Implement OAuth or API keys (see [MCP Server Concepts](https://developers.openai.com/apps-sdk/concepts/mcp-server))
3. **Create Components**: Add interactive React components (see [Apps SDK Documentation](https://developers.openai.com/apps-sdk/))
4. **Follow Best Practices**: Read [DEVELOPMENT_WORKFLOW.md](./DEVELOPMENT_WORKFLOW.md)
5. **Review Security**: Check [SECURITY_CHECKLIST.md](./SECURITY_CHECKLIST.md)

## Additional Resources

- [ChatGPT Apps SDK Documentation](https://developers.openai.com/apps-sdk/)
- [CHATGPT_APPS_GUIDE.md](./CHATGPT_APPS_GUIDE.md) - Comprehensive guide
- [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md) - Project organization
- [SETUP_COMMANDS.md](./SETUP_COMMANDS.md) - CLI commands reference
- [DEVELOPMENT_WORKFLOW.md](./DEVELOPMENT_WORKFLOW.md) - Development practices

## Getting Help

- Review the [official documentation](https://developers.openai.com/apps-sdk/)
- Check [DEVELOPMENT_WORKFLOW.md](./DEVELOPMENT_WORKFLOW.md) for common issues
- Test with MCP Inspector before connecting to ChatGPT
- Review server logs for error messages

Happy building! 🚀
