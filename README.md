# ChatGPT Flight App

A ChatGPT App that provides flight tracking capabilities using the Model Context Protocol (MCP). This app allows ChatGPT to search for flights near any location using real-time flight data from the OpenSky Network.

## Overview

This project is a ChatGPT App built using the [ChatGPT Apps SDK](https://developers.openai.com/apps-sdk/), which is based on the Model Context Protocol (MCP). The app exposes tools that ChatGPT can invoke to search for flights near specified locations.

## Prerequisites

- **Node.js 18+** ([download](https://nodejs.org/))
- **pnpm** package manager ([install](https://pnpm.io/installation))
- **ChatGPT account** (Pro, Plus, Business, Enterprise, or Education)
- **Tunneling service** (for local development):
  - [ngrok](https://ngrok.com/download) or
  - [cloudflared](https://developers.cloudflare.com/cloudflare-one/connections/connect-apps/install-and-setup/installation/)

## Installation

1. Clone the repository:
```bash
git clone https://github.com/benlesh/chatgpt-flight-app.git
cd chatgpt-flight-app
```

2. Install dependencies:
```bash
pnpm install
```

3. (Optional) Create a `.env` file for environment variables:
```bash
PORT=3000
OPENSKY_CLIENT_ID=<clientid>
OPENSKY_CLIENT_SECRET=<secret>
NOMINATIM_CONTACT_EMAIL=<your-email@example.com>
```

**Note:** `NOMINATIM_CONTACT_EMAIL` is required for the Nominatim geocoding service. Nominatim's usage policy requires a valid contact email in the User-Agent header. Set this to your email address to avoid 403 errors.

## Development Process

### Quick Start

The easiest way to start developing is to use the automated development command:

```bash
pnpm dev
```

This single command will:
1. Start the MCP server in watch mode (auto-reloads on file changes)
2. Wait for the server to be ready
3. Automatically detect and start a tunnel (ngrok or cloudflared)
4. Display the tunnel URL for ChatGPT connector setup

### Step-by-Step Development Workflow

#### 1. Enable Developer Mode in ChatGPT

Before you can connect your local app to ChatGPT, you need to enable Developer Mode:

1. Open [ChatGPT](https://chat.openai.com) in your browser
2. Click your profile → **Settings**
3. Navigate to **Apps & Connectors** → **Advanced settings**
4. Toggle **Developer Mode** to ON
5. You should see a "Create" button appear

**Reference**: [Official Developer Mode Guide](https://platform.openai.com/docs/guides/developer-mode)

#### 2. Start Development Server with Tunnel

Run the automated development command:

```bash
pnpm dev
```

This will:
- Start the server on `http://localhost:3000` (or your custom PORT)
- Automatically detect if you have ngrok or cloudflared installed
- Start a tunnel and display the HTTPS URL
- Show you the ChatGPT connector URL (e.g., `https://abc123.ngrok.app/mcp`)

**Note**: If no tunneling service is found, the script will provide installation commands for your system (brew or apt-get).

#### 3. Connect to ChatGPT

1. In ChatGPT, go to **Settings** → **Connectors** → **Create**
2. Fill in the form:
   - **Connector name**: "Flight App" (or your preferred name)
   - **Description**: "Search for flights near any location"
   - **Connector URL**: Use the tunnel URL displayed by `pnpm dev` + `/mcp`
     - Example: `https://abc123.ngrok.app/mcp`
3. Click **Create**
4. If successful, you'll see your tools listed

#### 4. Test in ChatGPT

1. Open a new chat in ChatGPT
2. Click the **More** menu (three dots)
3. Select your "Flight App" connector
4. Try asking: "Find flights near New York, NY"
5. ChatGPT should use your tool to search for flights!

### Available Scripts

| Command | Description |
|---------|-------------|
| `pnpm dev` | Start development server with automatic tunnel (recommended) |
| `pnpm dev:server` | Start only the development server (no tunnel) |
| `pnpm start` | Start the server in production mode |
| `pnpm build` | Compile TypeScript to JavaScript |
| `pnpm tunnel` | Start only the tunnel (requires server to be running separately) |
| `pnpm check:tunnel` | Check which tunneling service is available |
| `pnpm test:mcp` | Test the MCP server with MCP Inspector |

### Custom Port

You can run the server on a custom port:

```bash
PORT=8000 pnpm dev
```

The PORT environment variable will be automatically propagated to all child processes (server, tunnel, and wait scripts).

### Testing Locally

Before connecting to ChatGPT, you can test your MCP server locally using MCP Inspector:

```bash
# Terminal 1: Start the server
pnpm dev:server

# Terminal 2: Test with MCP Inspector
pnpm test:mcp
```

This opens a browser interface where you can:
- View available tools
- Test tool calls
- Inspect responses
- Debug issues

## Project Structure

```
chatgpt-flight-app/
├── src/
│   ├── mcp-server/
│   │   ├── server.ts          # Main MCP server entry point
│   │   └── utils/              # Utility functions
│   │       ├── opensky-api.ts # OpenSky API client
│   │       └── geocoding.ts   # Geocoding utilities
│   └── types/                  # TypeScript type definitions
├── scripts/                    # Development automation scripts
│   ├── dev-with-tunnel.ts     # Main dev script (server + tunnel)
│   ├── start-tunnel.ts        # Tunnel management
│   ├── wait-for-server.ts     # Server readiness check
│   └── detect-tunnel.ts       # Tunnel service detection
├── package.json
└── README.md
```

## Troubleshooting

### Server Not Starting

- Check if port 3000 (or your custom PORT) is already in use
- Verify Node.js version: `node --version` (should be 18+)
- Check for TypeScript errors: `pnpm build`

### Tunnel Not Starting

- Verify tunneling service is installed: `pnpm check:tunnel`
- If not installed, the script will show installation commands
- For ngrok: Make sure you're authenticated (`ngrok config add-authtoken <token>`)

### Tools Not Appearing in ChatGPT

- Ensure Developer Mode is enabled
- Verify the connector URL includes `/mcp` endpoint
- Check that the tunnel is still running
- Refresh the connector in ChatGPT settings
- Check server logs for errors

### Connection Errors

- Ensure the tunnel is active and showing an HTTPS URL
- Verify the server is running: `curl http://localhost:3000/mcp`
- Check firewall settings
- Make sure CORS headers are set correctly (handled by MCP SDK)

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| `PORT` | Server port | `3000` |
| `TIMEOUT` | Server readiness timeout (ms) | `30000` |

## Additional Resources

- [ChatGPT Apps SDK Documentation](https://developers.openai.com/apps-sdk/)
- [MCP Server Concepts](https://developers.openai.com/apps-sdk/concepts/mcp-server)
- [Building MCP Servers](https://developers.openai.com/apps-sdk/build/mcp-server)
- [Deploy & Connect](https://developers.openai.com/apps-sdk/deploy/connect-chatgpt)
- [Developer Mode Guide](https://platform.openai.com/docs/guides/developer-mode)

## Documentation

- [QUICK_START.md](./QUICK_START.md) - Fast setup guide
- [DEVELOPMENT_WORKFLOW.md](./DEVELOPMENT_WORKFLOW.md) - Detailed development practices
- [PROJECT_STRUCTURE.md](./PROJECT_STRUCTURE.md) - Project organization
- [CHATGPT_APPS_GUIDE.md](./CHATGPT_APPS_GUIDE.md) - Comprehensive guide

## License

Private
