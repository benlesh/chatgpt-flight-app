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

server.registerTool('get_flights_near_me', {
    title: 'Get Flights Near Location',
    description: 'Get flights near a specified location (city/state or zip code)',
    inputSchema: z.object({
        location: z.string().describe('Location as city/state (e.g., "New York, NY") or zip code (e.g., "90210")'),
        radius: z.number().optional().describe('Search radius in kilometers (default: 50)'),
    }),
}, async ({ location, radius = 50 }) => {
    try {
        // Geocode the location to get coordinates
        const coords = await geocodeLocation(location);
        
        // Calculate bounding box from coordinates and radius
        const bbox = calculateBoundingBox(coords.lat, coords.lon, radius);
        
        // Initialize OpenSky API client
        const api = new OpenSkyApi();
        
        // Get all states within the bounding box
        const statesResponse = await api.getAllStates({ bbox });
        
        // Filter out invalid states (null coordinates or on ground)
        const validFlights = (statesResponse.states || []).filter(
            (state: StateVector) =>
                state.latitude !== null &&
                state.longitude !== null &&
                !state.onGround
        );
        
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
        return {
            content: [{
                type: 'text',
                text: `Error retrieving flight data: ${errorMessage}`,
            }],
        };
    }
})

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