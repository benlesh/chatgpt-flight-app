# OpenSky Network API Client

A comprehensive TypeScript wrapper for the OpenSky Network REST API, providing access to real-time and historical air traffic data.

## Overview

The OpenSky Network API provides access to live airspace information for research and non-commercial purposes. This module wraps all important API endpoints with proper TypeScript types, authentication handling, and error management.

## Installation

The module is part of this project. Import it as follows:

```typescript
import { OpenSkyApi } from './utils/opensky-api.js';
import type { StateVector, Flight, Track } from '../../types/opensky.js';
```

## Authentication

The OpenSky API supports multiple authentication methods:

### OAuth2 Client Credentials Flow (Recommended)

For accounts created after March 2025, OAuth2 is required:

1. Log in to your OpenSky account at https://opensky-network.org
2. Create an API client to obtain your `client_id` and `client_secret`
3. Pass these credentials when creating the API client:

```typescript
const api = new OpenSkyApi({
  clientId: process.env.OPENSKY_CLIENT_ID,
  clientSecret: process.env.OPENSKY_CLIENT_SECRET
});
```

### Legacy Basic Authentication (Deprecated)

For accounts created before March 2025, you can use username/password:

```typescript
const api = new OpenSkyApi({
  username: process.env.OPENSKY_USERNAME,
  password: process.env.OPENSKY_PASSWORD
});
```

**Note:** This method is being phased out in favor of OAuth2.

### Anonymous Access

Limited functionality is available without authentication:
- Access to `/states/all` endpoint with 10-second time resolution
- Limit of 400 API credits per day

```typescript
const api = new OpenSkyApi(); // No credentials needed
```

## API Methods

### `getAllStates(options?)`

Retrieves state vectors for all aircraft. This endpoint does not require authentication, but authenticated requests have higher rate limits and better time resolution.

**Parameters:**
- `options.time?` - Unix timestamp (seconds). Only retrieve state vectors for aircrafts at this time
- `options.icao24?` - Array of ICAO24 transponder addresses
- `options.serials?` - Array of sensor serial numbers
- `options.bbox?` - Bounding box coordinates `[minLatitude, minLongitude, maxLatitude, maxLongitude]`

**Returns:** `Promise<StatesResponse>`

**Example:**
```typescript
// Get all states
const states = await api.getAllStates();

// Get states at specific time
const states = await api.getAllStates({ time: 1517227200 });

// Get states for specific aircraft
const states = await api.getAllStates({ icao24: ['abc123', 'def456'] });

// Get states within bounding box
const states = await api.getAllStates({
  bbox: [45.0, 5.0, 50.0, 10.0] // [minLat, minLon, maxLat, maxLon]
});
```

### `getOwnStates(options?)`

Retrieves state vectors for aircrafts tracked by your own sensors. **Requires authentication.**

**Parameters:**
- `options.time?` - Unix timestamp (seconds)
- `options.icao24?` - Array of ICAO24 transponder addresses
- `options.serials?` - Array of sensor serial numbers

**Returns:** `Promise<StatesResponse>`

**Example:**
```typescript
const ownStates = await api.getOwnStates();
```

### `getAllFlights(options)`

Retrieves flights for a given time interval. **Requires authentication.**

**Parameters:**
- `options.begin` - Start time as Unix timestamp (seconds) - **Required**
- `options.end` - End time as Unix timestamp (seconds) - **Required**
- `options.icao24?` - Array of ICAO24 transponder addresses

**Returns:** `Promise<FlightsResponse>`

**Example:**
```typescript
const begin = Math.floor(Date.now() / 1000) - 3600; // 1 hour ago
const end = Math.floor(Date.now() / 1000);
const flights = await api.getAllFlights({ begin, end });
```

### `getFlightsByAircraft(options)`

Retrieves flights for a specific aircraft. **Requires authentication.**

**Parameters:**
- `options.begin` - Start time as Unix timestamp (seconds) - **Required**
- `options.end` - End time as Unix timestamp (seconds) - **Required**
- `options.icao24` - ICAO24 transponder address - **Required**

**Returns:** `Promise<FlightsResponse>`

**Example:**
```typescript
const flights = await api.getFlightsByAircraft({
  begin: begin,
  end: end,
  icao24: 'abc123'
});
```

### `getTrack(options)`

Retrieves the track for a specific aircraft at a given time. **Requires authentication.**

**Parameters:**
- `options.icao24` - ICAO24 transponder address - **Required**
- `options.time?` - Unix timestamp (seconds). Only retrieve tracks for aircrafts at this time

**Returns:** `Promise<TrackResponse>`

**Example:**
```typescript
const track = await api.getTrack({
  icao24: 'abc123',
  time: Math.floor(Date.now() / 1000)
});
```

### `clearAuthCache()`

Clears the cached access token, forcing re-authentication on next request. Useful if you need to refresh credentials or handle token revocation.

**Example:**
```typescript
api.clearAuthCache();
```

## Type Definitions

All TypeScript types are exported from `../../types/opensky.js`:

- `StateVector` - Represents the state of an aircraft at a given time
- `StatesResponse` - Response from states endpoints
- `Flight` - Flight information
- `FlightsResponse` - Response from flights endpoints
- `Track` - Track information for an aircraft
- `TrackPoint` - A position point in a track
- `TrackResponse` - Response from tracks endpoint
- `OpenSkyApiConfig` - Configuration options for the API client
- `OpenSkyApiError` - Error response from the API

## Error Handling

The API client throws `OpenSkyApiError` for API errors:

```typescript
import { OpenSkyApi, OpenSkyApiError } from './utils/opensky-api.js';

try {
  const states = await api.getAllStates();
} catch (error) {
  if (error instanceof OpenSkyApiError) {
    console.error(`API Error: ${error.message}`);
    console.error(`Status: ${error.status}`);
    console.error(`Error Code: ${error.error}`);
  }
}
```

## Rate Limits

- **Anonymous:** 400 API credits per day
- **Authenticated:** Higher limits (check your account for details)

The API client automatically handles OAuth2 token refresh, so you don't need to worry about token expiration for authenticated requests.

## Configuration Options

When creating an `OpenSkyApi` instance, you can provide the following configuration:

```typescript
interface OpenSkyApiConfig {
  clientId?: string;           // OAuth2 client ID
  clientSecret?: string;        // OAuth2 client secret
  username?: string;            // Legacy username (deprecated)
  password?: string;            // Legacy password (deprecated)
  baseUrl?: string;            // Base URL (defaults to https://opensky-network.org/api)
  tokenUrl?: string;           // OAuth2 token endpoint
  timeout?: number;            // Request timeout in milliseconds (defaults to 30000)
}
```

## Environment Variables

It's recommended to store credentials in environment variables:

```bash
# .env file
OPENSKY_CLIENT_ID=your_client_id
OPENSKY_CLIENT_SECRET=your_client_secret
```

Then use them in your code:

```typescript
const api = new OpenSkyApi({
  clientId: process.env.OPENSKY_CLIENT_ID,
  clientSecret: process.env.OPENSKY_CLIENT_SECRET
});
```

## References

- [OpenSky Network API Documentation](https://openskynetwork.github.io/opensky-api/)
- [OpenSky Network Data API](https://opensky-network.org/data/api)
- [OpenSky Network FAQ](https://opensky-network.org/about/faq)
