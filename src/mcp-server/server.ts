import 'dotenv/config';
import { createServer, ServerResponse, IncomingMessage } from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { OpenSkyApi } from './utils/opensky-api.js';
import { geocodeLocation, calculateBoundingBox, GeocodingError } from './utils/geocoding.js';
import type { StateVector } from '../types/opensky.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Helper function to get base URL from tunnel file or environment
function getBaseUrl(): string {
  // Check environment variable first
  if (process.env.BASE_URL) {
    return process.env.BASE_URL;
  }
  
  // Try to read from tunnel URL file
  const tunnelUrlFile = join(process.cwd(), '.tunnel-url');
  if (existsSync(tunnelUrlFile)) {
    try {
      const tunnelUrl = readFileSync(tunnelUrlFile, 'utf-8').trim();
      if (tunnelUrl) {
        return tunnelUrl;
      }
    } catch (error) {
      console.error('Error reading tunnel URL file:', error);
    }
  }
  
  return '';
}

const server = new McpServer({
  name: 'flight-app',
  version: '1.0.0',
});

// Initialize OpenSky API client with OAuth2 credentials from environment variables
console.error('=== Initializing OpenSky API Client ===');
console.error('OPENSKY_CLIENT_ID present:', !!process.env.OPENSKY_CLIENT_ID);
console.error('OPENSKY_CLIENT_SECRET present:', !!process.env.OPENSKY_CLIENT_SECRET);
if (process.env.OPENSKY_CLIENT_ID) {
  console.error('OPENSKY_CLIENT_ID (first 10 chars):', process.env.OPENSKY_CLIENT_ID.substring(0, 10) + '...');
}
if (process.env.OPENSKY_CLIENT_SECRET) {
  console.error('OPENSKY_CLIENT_SECRET (first 10 chars):', process.env.OPENSKY_CLIENT_SECRET.substring(0, 10) + '...');
}
console.error('========================================');

const openskyApi = new OpenSkyApi({
  clientId: process.env.OPENSKY_CLIENT_ID,
  clientSecret: process.env.OPENSKY_CLIENT_SECRET,
});

// Register the flight map component as a resource
// According to OpenAI Apps SDK, components should be registered as resources with mimeType "text/html+skybridge"
// Read the HTML wrapper that loads the bundled React component
const componentHtmlPath = join(__dirname, 'components', 'flight-map-wrapper.html');
const componentHtmlTemplate = existsSync(componentHtmlPath)
  ? readFileSync(componentHtmlPath, 'utf-8')
  : '<html><body><div id="root"></div><script src="{{BASE_URL}}/components/flight-map.js"></script></body></html>';

// Register the flight map component as a resource
// According to OpenAI Apps SDK, use ui://widget/ scheme for component resources
server.registerResource(
  'flight-map',
  'ui://widget/flight-map.html',
  {
    mimeType: 'text/html+skybridge',
    description: 'Interactive map showing flight locations',
  },
  async () => {
    // Get the base URL (from tunnel or environment) and inject it into the HTML
    const baseUrl = getBaseUrl();
    // Ensure base URL doesn't have trailing slash for clean path construction
    const cleanBaseUrl = baseUrl ? baseUrl.replace(/\/$/, '') : '';
    // Replace placeholder with actual base URL
    // If no base URL is available, the placeholder will be empty, making it a relative path
    // However, ChatGPT needs an absolute URL, so we should log a warning if base URL is missing
    const componentHtml = componentHtmlTemplate.replace('{{BASE_URL}}', cleanBaseUrl);
    
    if (!cleanBaseUrl) {
      console.error('⚠️  WARNING: No base URL available for component. Component may not load correctly.');
      console.error('   Set BASE_URL environment variable or ensure tunnel URL file exists.');
    } else {
      console.error(`✅ Component HTML will load JS from: ${cleanBaseUrl}/components/flight-map.js`);
    }
    
    return {
      contents: [
        {
          uri: 'ui://widget/flight-map.html',
          mimeType: 'text/html+skybridge',
          text: componentHtml,
        },
      ],
    };
  }
);

server.registerTool('get_flights_near_me', {
    title: 'Get Flights Near Location',
    description: 'Get flights near a specified location (city/state or zip code)',
    inputSchema: z.object({
        location: z.string().describe('Location as city/state (e.g., "New York, NY") or zip code (e.g., "90210")'),
        radius: z.number().optional().describe('Search radius in kilometers (default: 50)'),
    }),
    _meta: {
        'openai/outputTemplate': 'ui://widget/flight-map.html',
    },
}, async ({ location, radius = 50 }) => {
    console.error('=== Tool: get_flights_near_me CALLED ===');
    console.error('Location:', location);
    console.error('Radius:', radius);
    console.error('Timestamp:', new Date().toISOString());
    
    try {
        // Geocode the location to get coordinates
        console.error('>>> Geocoding location...');
        const coords = await geocodeLocation(location);
        console.error('>>> Geocoding successful:', coords);
        
        // Calculate bounding box from coordinates and radius
        const bbox = calculateBoundingBox(coords.lat, coords.lon, radius);
        console.error('>>> Bounding box:', bbox);
        
        // Get all states within the bounding box using authenticated API client
        console.error('>>> Calling OpenSky API getAllStates...');
        const statesResponse = await openskyApi.getAllStates({ bbox });
        console.error('>>> OpenSky API call successful');
        
        // Log raw response structure
        console.error('=== OpenSky API Response Structure ===');
        console.error('Response time:', statesResponse.time);
        console.error('States array length:', statesResponse.states?.length || 0);
        console.error('States is null?', statesResponse.states === null);
        console.error('States is array?', Array.isArray(statesResponse.states));
        
        // Log first few raw state vectors to see their structure
        if (statesResponse.states && statesResponse.states.length > 0) {
            console.error('=== Sample Raw State Vectors (first 3) ===');
            for (let i = 0; i < Math.min(3, statesResponse.states.length); i++) {
                const state = statesResponse.states[i];
                console.error(`State ${i}:`, JSON.stringify(state, null, 2));
                console.error(`State ${i} type:`, Array.isArray(state) ? 'array' : typeof state);
                if (Array.isArray(state)) {
                    console.error(`State ${i} array length:`, state.length);
                    console.error(`State ${i} array contents:`, state);
                } else if (typeof state === 'object' && state !== null) {
                    console.error(`State ${i} object keys:`, Object.keys(state));
                    console.error(`State ${i} callsign:`, (state as any).callsign);
                    console.error(`State ${i} baroAltitude:`, (state as any).baroAltitude);
                    console.error(`State ${i} velocity:`, (state as any).velocity);
                }
            }
            console.error('==========================================');
        }
        
        // Filter out invalid states (null coordinates or on ground)
        const validFlights = (statesResponse.states || []).filter(
            (state: StateVector) => {
                const isValid = state.latitude !== null &&
                    state.longitude !== null &&
                    !state.onGround;
                
                // Log why flights are being filtered out
                if (!isValid && statesResponse.states && statesResponse.states.indexOf(state) < 3) {
                    const idx = statesResponse.states.indexOf(state);
                    console.error(`=== Filtering out state ${idx} ===`);
                    console.error('Latitude:', state.latitude);
                    console.error('Longitude:', state.longitude);
                    console.error('On ground:', state.onGround);
                    console.error('Full state:', JSON.stringify(state, null, 2));
                }
                
                return isValid;
            }
        );

        // wee
        
        console.error('=== After Filtering ===');
        console.error('Valid flights count:', validFlights.length);
        if (validFlights.length > 0) {
            console.error('=== Sample Valid Flight (first) ===');
            const sampleFlight = validFlights[0];
            console.error('Sample flight:', JSON.stringify(sampleFlight, null, 2));
            console.error('Sample flight callsign:', sampleFlight.callsign);
            console.error('Sample flight baroAltitude:', sampleFlight.baroAltitude);
            console.error('Sample flight velocity:', sampleFlight.velocity);
            console.error('Sample flight originCountry:', sampleFlight.originCountry);
            console.error('=====================================');
        }
        
        // Format response
        if (validFlights.length === 0) {
            return {
                content: [{
                    type: 'text',
                    text: `No flights found within ${radius}km of ${location} (${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}).`,
                }],
            };
        }
        
        // Format flight information for text display
        const flightList = validFlights
            .slice(0, 50) // Limit to first 50 flights for readability
            .map((flight: StateVector) => {
                const callsign = flight.callsign || 'Unknown';
                const altitude = flight.baroAltitude !== null 
                    ? `${Math.round(flight.baroAltitude)}m` 
                    : 'Unknown';
                const velocity = flight.velocity !== null 
                    ? `${Math.round(flight.velocity * 3.6)} km/h` 
                    : 'Unknown';
                
                return `- ${callsign} (${flight.originCountry}): Altitude ${altitude}, Speed ${velocity}`;
            })
            .join('\n');
        
        const moreText = validFlights.length > 50 
            ? `\n\n(Showing first 50 of ${validFlights.length} flights)` 
            : '';

        // Format flight data for map component
        const flightData = validFlights.map((flight: StateVector) => {
            const callsign = flight.callsign || 'Unknown';
            const altitude = flight.baroAltitude !== null 
                ? `${Math.round(flight.baroAltitude)}m` 
                : 'Unknown';
            const velocity = flight.velocity !== null 
                ? `${Math.round(flight.velocity * 3.6)} km/h` 
                : 'Unknown';
            
            return {
                lat: flight.latitude!,
                lon: flight.longitude!,
                callsign,
                altitude,
                velocity,
                originCountry: flight.originCountry,
                heading: flight.trueTrack, // Heading in degrees (0-360, clockwise from north)
                category: flight.category, // ADS-B Emitter Category (0-20)
            };
        });

        // rebuild

        // Validate flight data
        const validFlightData = flightData.filter(f => 
            typeof f.lat === 'number' && 
            typeof f.lon === 'number' && 
            !isNaN(f.lat) && 
            !isNaN(f.lon)
        );
        
        console.error('=== Preparing Component Response ===');
        console.error('Flight data count:', validFlightData.length);
        console.error('Sample flight data:', validFlightData.length > 0 ? JSON.stringify(validFlightData[0], null, 2) : 'none');
        
        // According to OpenAI Apps SDK:
        // 1. Return structuredContent - this becomes window.openai.toolOutput in the component
        // 2. Include _meta["openai/outputTemplate"] in the response to reference the component resource
        // 3. The response should include structuredContent with the data for the component
        const response = {
            content: [
                {
                    type: 'text' as const,
                    text: `Found ${validFlights.length} flight(s) within ${radius}km of ${location} (${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}):\n\n${flightList}${moreText}`,
                },
            ],
            structuredContent: {
                flights: validFlightData,
            },
            _meta: {
                'openai/outputTemplate': 'ui://widget/flight-map.html',
            },
        } as any; // structuredContent and _meta are OpenAI Apps SDK extensions not in base MCP types
        
        console.error('=== Returning Response ===');
        console.error('Response has structuredContent:', !!(response as any).structuredContent);
        console.error('Response has _meta:', !!(response as any)._meta);
        console.error('Flight data in structuredContent:', (response as any).structuredContent.flights.length);
        
        return response;
    } catch (error) {
        // Log detailed error information for debugging
        console.error('=== Tool Error ===');
        console.error('Error type:', error instanceof Error ? error.constructor.name : typeof error);
        console.error('Error message:', error instanceof Error ? error.message : String(error));
        
        if (error instanceof Error && 'status' in error) {
            console.error('HTTP Status:', (error as { status?: number }).status);
        }
        
        if (error instanceof Error && 'error' in error) {
            console.error('Error code:', (error as { error?: string }).error);
        }
        
        if (error instanceof Error && error.stack) {
            console.error('Stack trace:', error.stack);
        }
        
        console.error('Full error object:', JSON.stringify(error, Object.getOwnPropertyNames(error), 2));
        console.error('==================');
        
        if (error instanceof GeocodingError) {
            return {
                content: [{
                    type: 'text',
                    text: `Error: ${error.message}`,
                }],
            };
        }
        
        // Handle OpenSky API errors
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        const statusCode = error instanceof Error && 'status' in error 
            ? ` (HTTP ${(error as { status?: number }).status})` 
            : '';
        
        return {
            content: [{
                type: 'text',
                text: `Error retrieving flight data: ${errorMessage}${statusCode}`,
            }],
        };
    }
})

async function main() {
  const transport = new StreamableHTTPServerTransport();

  await server.connect(transport);

  const httpServer = createServer(async (req, res) => {
    // Add error handler for unhandled errors
    req.on('error', (error) => {
      console.error('Request error:', error);
      if (!res.headersSent) {
        res.writeHead(500);
        res.end('Internal Server Error');
      }
    });

    res.on('error', (error) => {
      console.error('Response error:', error);
    });

    if (!req.url) {
      error404(res);
      return;
    }

    // Handle both relative paths and full URLs (from proxies/tunnels)
    let pathname: string;
    if (req.url.startsWith('http://') || req.url.startsWith('https://')) {
      // Full URL (from proxy/tunnel)
      const url = new URL(req.url);
      pathname = url.pathname;
    } else {
      // Relative path - extract pathname before query string
      const pathPart = req.url.split('?')[0];
      pathname = pathPart;
    }

    console.error('>>> Parsed pathname:', pathname);

    if (pathname === '/mcp') {
      // Handle OPTIONS preflight requests
      if (req.method === 'OPTIONS') {
        console.error('>>> Handling OPTIONS preflight');
        res.writeHead(200, {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Accept',
          'Access-Control-Max-Age': '86400',
        });
        res.end();
        return;
      }

      try {
        console.error('>>> Handling MCP request');
        await transport.handleRequest(req, res);
        console.error('>>> MCP request handled successfully');
      } catch (error) {
        console.error('=== Error handling MCP request ===');
        console.error('Error:', error);
        if (error instanceof Error) {
          console.error('Error name:', error.name);
          console.error('Error message:', error.message);
          console.error('Error stack:', error.stack);
        }
        console.error('Response headers sent:', res.headersSent);
        console.error('===============================');
        if (!res.headersSent) {
          res.writeHead(500, { 'Content-Type': 'text/plain' });
          res.end('Internal Server Error');
        }
      }
    } else if (pathname === '/components/flight-map.js') {
      // Serve the bundled React component JavaScript
      console.error('>>> Serving bundled component JS');
      // Use __dirname-relative path for consistency with HTML file resolution
      const componentJsPath = join(__dirname, '..', '..', 'dist', 'components', 'flight-map.js');
      if (existsSync(componentJsPath)) {
        try {
          const componentJs = readFileSync(componentJsPath, 'utf-8');
          res.writeHead(200, {
            'Content-Type': 'application/javascript',
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'public, max-age=3600',
          });
          res.end(componentJs);
        } catch (error) {
          console.error('Error reading component JS:', error);
          res.writeHead(500, { 'Content-Type': 'text/plain' });
          res.end('Error loading component');
        }
      } else {
        console.error('Component JS not found at:', componentJsPath);
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        res.end('Component not built. Run: npm run build:component');
      }
    } else if (pathname === '/components/flight-map.html' || pathname === '/widget/flight-map.html') {
      // Serve the component HTML wrapper (in case ChatGPT tries to fetch it via HTTP GET)
      console.error('>>> Serving component HTML wrapper');
      const baseUrl = getBaseUrl();
      const cleanBaseUrl = baseUrl ? baseUrl.replace(/\/$/, '') : '';
      const componentHtml = componentHtmlTemplate.replace('{{BASE_URL}}', cleanBaseUrl);
      
      res.writeHead(200, {
        'Content-Type': 'text/html+skybridge',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=3600',
      });
      res.end(componentHtml);
    } else if (pathname === '/') {
      // Handle root path request (ChatGPT might probe this)
      console.error('>>> Root path requested, returning simple response');
      res.writeHead(200, {
        'Content-Type': 'text/plain',
        'Access-Control-Allow-Origin': '*',
      });
      res.end('Flight App MCP Server - Use /mcp endpoint');
    } else {
      console.error('>>> 404 - pathname not /mcp, /components/flight-map.js, or /');
      error404(res);
    }
  });

  const port = process.env.PORT ? parseInt(process.env.PORT, 10) : 3000;
  const host = process.env.HOST || '0.0.0.0'; // Listen on all interfaces for tunnel compatibility
  httpServer.listen(port, host, () => {
    console.error(`Flight app MCP server running on http://${host}:${port}/mcp`);
  });
}

main().catch(console.error);

function error404(res: ServerResponse<IncomingMessage> & {
    req: IncomingMessage;
}) {
  res.writeHead(404);
  res.end('Not Found');
}