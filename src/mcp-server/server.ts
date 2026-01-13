import 'dotenv/config';
import { createServer, ServerResponse, IncomingMessage } from 'node:http';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { z } from 'zod';
import { OpenSkyApi } from './utils/opensky-api.js';
import { geocodeLocation, calculateBoundingBox, GeocodingError } from './utils/geocoding.js';
import type { StateVector } from '../types/opensky.js';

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

server.registerTool('get_flights_near_me', {
    title: 'Get Flights Near Location',
    description: 'Get flights near a specified location (city/state or zip code)',
    inputSchema: z.object({
        location: z.string().describe('Location as city/state (e.g., "New York, NY") or zip code (e.g., "90210")'),
        radius: z.number().optional().describe('Search radius in kilometers (default: 50)'),
    }),
}, async ({ location, radius = 50 }) => {
    console.error('=== Tool: get_flights_near_me ===');
    console.error('Location:', location);
    console.error('Radius:', radius);
    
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
        
        // Format flight information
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
        
        return {
            content: [{
                type: 'text',
                text: `Found ${validFlights.length} flight(s) within ${radius}km of ${location} (${coords.lat.toFixed(4)}, ${coords.lon.toFixed(4)}):\n\n${flightList}${moreText}`,
            }],
        };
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

    console.error('>>>', req.method, req.url);
    console.error('>>> Headers:', JSON.stringify(req.headers, null, 2));
    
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
        console.error('Error handling MCP request:', error);
        if (error instanceof Error) {
          console.error('Error stack:', error.stack);
        }
        if (!res.headersSent) {
          res.writeHead(500, { 'Content-Type': 'text/plain' });
          res.end('Internal Server Error');
        }
      }
    } else {
      console.error('>>> 404 - pathname not /mcp');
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