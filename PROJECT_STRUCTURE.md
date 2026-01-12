# Project Structure Guide

This document outlines the recommended project structure for ChatGPT Apps development. Following this structure will help maintain organization and make it easier for AI assistants to understand and work with your codebase.

## Recommended Directory Structure

```
chatgpt-flight-app/
├── src/
│   ├── mcp-server/              # MCP server implementation
│   │   ├── server.ts            # Main server entry point
│   │   ├── tools/               # Tool definitions
│   │   │   ├── index.ts         # Tool exports
│   │   │   ├── flight-search.ts # Example: Flight search tool
│   │   │   └── booking.ts       # Example: Booking tool
│   │   ├── components/          # React components for interactive UI
│   │   │   ├── FlightResults.tsx
│   │   │   └── BookingForm.tsx
│   │   ├── handlers/            # Tool handlers/implementations
│   │   │   ├── flight-handlers.ts
│   │   │   └── booking-handlers.ts
│   │   └── utils/               # Utility functions
│   │       ├── validation.ts
│   │       └── api-client.ts
│   ├── types/                   # TypeScript type definitions
│   │   ├── mcp.ts               # MCP protocol types
│   │   ├── flight.ts            # Flight-related types
│   │   └── index.ts
│   └── config/                  # Configuration files
│       ├── server.config.ts
│       └── auth.config.ts
├── docs/                        # Documentation
│   ├── CHATGPT_APPS_GUIDE.md
│   ├── MCP_SERVERS.md
│   ├── DEVELOPMENT_WORKFLOW.md
│   └── ...
├── tests/                       # Test files
│   ├── unit/
│   ├── integration/
│   └── fixtures/
├── scripts/                     # Build and utility scripts
│   ├── build.ts
│   └── deploy.ts
├── .env.example                 # Example environment variables
├── .gitignore
├── .cursorrules                 # Cursor AI assistant rules
├── package.json
├── tsconfig.json
└── README.md
```

## Directory Descriptions

### `/src/mcp-server/`

The core MCP server implementation. This directory contains all server-related code.

**Key Files:**
- `server.ts`: Main server entry point that sets up the MCP server, registers tools, and starts the HTTP server
- Should expose the `/mcp` endpoint required by ChatGPT
- Handles authentication and request routing

**Reference**: See [Building MCP Servers](https://developers.openai.com/apps-sdk/build/mcp-server) for implementation details.

### `/src/mcp-server/tools/`

Tool definitions following MCP specifications. Each tool file should:

- Define the tool with JSON Schema for inputs/outputs
- Export tool metadata and handler functions
- Follow naming conventions (clear, descriptive names)

**Example Structure:**
```typescript
// tools/flight-search.ts
export const flightSearchTool = {
  name: "search_flights",
  description: "Search for available flights",
  inputSchema: {
    // JSON Schema definition
  },
  handler: async (params) => {
    // Tool implementation
  }
};
```

### `/src/mcp-server/components/`

React components that can be returned by tools for interactive UI in ChatGPT.

**Requirements:**
- Must be serializable for MCP transport
- Self-contained (no external state dependencies)
- Properly typed with TypeScript
- Tested independently

**Reference**: See the [Apps SDK Documentation](https://developers.openai.com/apps-sdk/) for component patterns.

### `/src/mcp-server/handlers/`

Implementation logic for tools. Separates tool definitions from business logic.

**Benefits:**
- Cleaner separation of concerns
- Easier testing
- Reusable logic across tools

### `/src/mcp-server/utils/`

Shared utility functions used across the server.

**Common Utilities:**
- Input validation
- API client wrappers
- Error formatting
- Data transformation

### `/src/types/`

TypeScript type definitions for the project.

**Key Types:**
- MCP protocol types
- Domain-specific types (flights, bookings, etc.)
- API response types
- Tool parameter types

### `/src/config/`

Configuration files for server settings, authentication, etc.

**Best Practices:**
- Use environment variables for sensitive config
- Provide `.env.example` file
- Type-safe configuration objects

### `/docs/`

Project documentation. See other documentation files for details.

### `/tests/`

Test files organized by type:
- `unit/`: Unit tests for individual functions/components
- `integration/`: Integration tests for tool flows
- `fixtures/`: Test data and mocks

## File Naming Conventions

### TypeScript Files
- Use kebab-case for file names: `flight-search.ts`
- Use PascalCase for component files: `FlightResults.tsx`
- Use camelCase for utility files: `apiClient.ts`

### Tool Files
- Name tools descriptively: `search-flights.ts`, `book-flight.ts`
- Avoid generic names: `tool1.ts`, `handler.ts`

### Component Files
- Match component name: `FlightResults.tsx` exports `FlightResults`
- Use descriptive names that indicate purpose

## Package.json Structure

Your `package.json` should include:

```json
{
  "name": "chatgpt-flight-app",
  "version": "1.0.0",
  "type": "module",
  "scripts": {
    "dev": "tsx watch src/mcp-server/server.ts",
    "build": "tsc",
    "start": "node dist/server.js",
    "test": "vitest",
    "test:mcp": "npx @modelcontextprotocol/inspector@latest http://localhost:3000/mcp"
  },
  "dependencies": {
    "@modelcontextprotocol/sdk": "^1.0.0",
    // ... other dependencies
  },
  "devDependencies": {
    "@types/node": "^20.0.0",
    "typescript": "^5.0.0",
    "tsx": "^4.0.0",
    // ... other dev dependencies
  }
}
```

**Important**: Include `"type": "module"` for ES modules support, which is required for MCP servers.

## Environment Variables

Create a `.env.example` file:

```env
# Server Configuration
PORT=3000
NODE_ENV=development

# MCP Server
MCP_SERVER_URL=http://localhost:3000/mcp

# Authentication
OAUTH_CLIENT_ID=your_client_id
OAUTH_CLIENT_SECRET=your_client_secret

# API Keys (example)
FLIGHT_API_KEY=your_api_key
```

Never commit `.env` files - use `.env.example` as a template.

## TypeScript Configuration

Your `tsconfig.json` should include:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ESNext",
    "moduleResolution": "node",
    "lib": ["ES2022"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist", "tests"]
}
```

## Import Organization

Organize imports in this order:

1. External dependencies
2. Internal modules from other directories
3. Relative imports
4. Type imports (using `type` keyword)

**Example:**
```typescript
// External
import { Server } from '@modelcontextprotocol/sdk';
import express from 'express';

// Internal - other directories
import { FlightSearchTool } from '../tools/flight-search';
import { validateInput } from '../utils/validation';

// Relative
import { handler } from './handlers';

// Types
import type { ToolDefinition } from '../types/mcp';
```

## Best Practices

### Code Organization

1. **Keep files focused**: Each file should have a single, clear purpose
2. **Group related functionality**: Keep related tools/components together
3. **Use index files**: Export from index files for cleaner imports
4. **Separate concerns**: Keep tool definitions, handlers, and utilities separate

### Tool Organization

1. **One tool per file**: Makes it easier to find and maintain tools
2. **Group by domain**: Flight-related tools together, booking tools together
3. **Shared utilities**: Extract common logic to utility files

### Component Organization

1. **Self-contained**: Components shouldn't depend on external state
2. **Props interface**: Define clear TypeScript interfaces for props
3. **Documentation**: Include JSDoc comments explaining component purpose

## Migration from Existing Projects

If you have an existing project:

1. Create the new directory structure
2. Move files to appropriate locations
3. Update imports throughout the codebase
4. Update build configuration if needed
5. Test thoroughly after migration

## Additional Resources

- [ChatGPT Apps SDK Documentation](https://developers.openai.com/apps-sdk/)
- [Building MCP Servers](https://developers.openai.com/apps-sdk/build/mcp-server)
- [MCP Server Concepts](https://developers.openai.com/apps-sdk/concepts/mcp-server)
- [DEVELOPMENT_WORKFLOW.md](./DEVELOPMENT_WORKFLOW.md) - Development practices
- [.cursorrules](./.cursorrules) - AI assistant guidelines

## Questions?

Refer to:
- [CHATGPT_APPS_GUIDE.md](./CHATGPT_APPS_GUIDE.md) for general guidance
- [QUICK_START.md](./QUICK_START.md) for setup instructions
- [DEVELOPMENT_WORKFLOW.md](./DEVELOPMENT_WORKFLOW.md) for development practices
