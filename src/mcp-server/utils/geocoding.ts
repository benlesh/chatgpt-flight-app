/**
 * Geocoding utilities for converting location strings to coordinates
 * 
 * Uses Nominatim (OpenStreetMap) API for geocoding - free, no API key required.
 * 
 * IMPORTANT: Nominatim requires:
 * - A valid User-Agent header identifying your application
 * - A valid contact email (set NOMINATIM_CONTACT_EMAIL env var)
 * - Rate limiting: max 1 request per second
 * 
 * @see https://nominatim.org/release-docs/develop/api/Overview/
 * @see https://operations.osmfoundation.org/policies/nominatim/
 */

/**
 * Geocoding result containing latitude and longitude coordinates
 */
export interface GeocodingResult {
  lat: number;
  lon: number;
}

/**
 * Geocoding error class
 */
export class GeocodingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'GeocodingError';
    Error.captureStackTrace(this, GeocodingError);
  }
}

/**
 * Rate limiter for Nominatim API (max 1 request per second)
 */
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL_MS = 1000; // 1 second

/**
 * Ensures we respect Nominatim's rate limit of 1 request per second
 */
async function rateLimit(): Promise<void> {
  const now = Date.now();
  const timeSinceLastRequest = now - lastRequestTime;
  
  if (timeSinceLastRequest < MIN_REQUEST_INTERVAL_MS) {
    const waitTime = MIN_REQUEST_INTERVAL_MS - timeSinceLastRequest;
    await new Promise((resolve) => setTimeout(resolve, waitTime));
  }
  
  lastRequestTime = Date.now();
}

/**
 * Gets the User-Agent string for Nominatim requests
 * 
 * Nominatim requires a valid User-Agent that identifies your application
 * and includes contact information. Set NOMINATIM_CONTACT_EMAIL env var
 * to provide your contact email.
 */
function getUserAgent(): string {
  // return 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36';

  const contactEmail = process.env.NOMINATIM_CONTACT_EMAIL || 'ben@benlesh.com';
  // Use a more descriptive User-Agent format that Nominatim prefers
  return `ChatGPT-Flight-App/1.0.0 (https://github.com/benlesh/chatgpt-flight-app; ${contactEmail})`;
}

/**
 * Geocodes a location string (city/state or zip code) to latitude/longitude coordinates
 * 
 * Uses Nominatim (OpenStreetMap) API. Rate limit: max 1 request per second.
 * 
 * @param location - Location string (e.g., "New York, NY", "90210", "San Francisco, California")
 * @returns Promise that resolves to coordinates
 * @throws {GeocodingError} If geocoding fails or location is not found
 * 
 * @example
 * ```typescript
 * const coords = await geocodeLocation("New York, NY");
 * console.log(coords.lat, coords.lon);
 * ```
 */
export async function geocodeLocation(location: string): Promise<GeocodingResult> {
  if (!location || location.trim().length === 0) {
    throw new GeocodingError('Location cannot be empty');
  }

  // Respect Nominatim's rate limit (1 request per second)
  await rateLimit();

  const encodedLocation = encodeURIComponent(location.trim());
  const url = `https://nominatim.openstreetmap.org/search?q=${encodedLocation}&format=json&limit=1`;

  try {
    const response = await fetch(url, {
      headers: {
        'User-Agent': getUserAgent(),
        'Accept': 'application/json',
        'Accept-Language': 'en',
      },
    });

    if (!response.ok) {
      // Provide more helpful error messages for common status codes
      if (response.status === 403) {
        throw new GeocodingError(
          'Geocoding API request forbidden (403). Please ensure NOMINATIM_CONTACT_EMAIL environment variable is set to a valid email address.'
        );
      }
      if (response.status === 429) {
        throw new GeocodingError(
          'Geocoding API rate limit exceeded. Please wait a moment and try again.'
        );
      }
      throw new GeocodingError(
        `Geocoding API request failed with status ${response.status}`
      );
    }

    const data = (await response.json()) as Array<{
      lat: string;
      lon: string;
      display_name?: string;
    }>;

    if (!data || data.length === 0) {
      throw new GeocodingError(
        `Could not find location: "${location}". Please try a different format (e.g., "City, State" or zip code).`
      );
    }

    const result = data[0];
    const lat = parseFloat(result.lat);
    const lon = parseFloat(result.lon);

    if (isNaN(lat) || isNaN(lon)) {
      throw new GeocodingError('Invalid coordinates returned from geocoding service');
    }

    return { lat, lon };
  } catch (error) {
    if (error instanceof GeocodingError) {
      throw error;
    }
    if (error instanceof Error && error.name === 'AbortError') {
      throw new GeocodingError('Geocoding request timed out');
    }
    throw new GeocodingError(
      `Geocoding failed: ${error instanceof Error ? error.message : 'Unknown error'}`
    );
  }
}

/**
 * Calculates a bounding box around a center point with a given radius
 * 
 * Uses a simple approximation: 1 degree latitude ≈ 111 km
 * Longitude varies by latitude, so we use the latitude-adjusted value.
 * 
 * @param lat - Center latitude in decimal degrees
 * @param lon - Center longitude in decimal degrees
 * @param radiusKm - Radius in kilometers
 * @returns Bounding box as [minLat, minLon, maxLat, maxLon] for OpenSky API
 * 
 * @example
 * ```typescript
 * const bbox = calculateBoundingBox(40.7128, -74.0060, 50);
 * // Returns bounding box for 50km radius around NYC
 * ```
 */
export function calculateBoundingBox(
  lat: number,
  lon: number,
  radiusKm: number
): [number, number, number, number] {
  if (radiusKm <= 0) {
    throw new Error('Radius must be greater than 0');
  }

  // Approximate: 1 degree latitude ≈ 111 km
  const latDelta = radiusKm / 111.0;
  
  // Longitude delta varies by latitude
  // At the equator: 1 degree ≈ 111 km
  // At latitude lat: 1 degree ≈ 111 km * cos(lat)
  const lonDelta = radiusKm / (111.0 * Math.cos((lat * Math.PI) / 180.0));

  const minLat = lat - latDelta;
  const maxLat = lat + latDelta;
  const minLon = lon - lonDelta;
  const maxLon = lon + lonDelta;

  // Clamp to valid ranges
  const clampedMinLat = Math.max(-90, Math.min(90, minLat));
  const clampedMaxLat = Math.max(-90, Math.min(90, maxLat));
  const clampedMinLon = Math.max(-180, Math.min(180, minLon));
  const clampedMaxLon = Math.max(-180, Math.min(180, maxLon));

  return [clampedMinLat, clampedMinLon, clampedMaxLat, clampedMaxLon];
}
