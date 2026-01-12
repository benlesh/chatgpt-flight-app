/**
 * OpenSky Network API Client
 * 
 * A comprehensive TypeScript wrapper for the OpenSky Network REST API.
 * Provides access to real-time and historical air traffic data.
 * 
 * @see https://openskynetwork.github.io/opensky-api/
 * @see https://opensky-network.org/data/api
 * 
 * ## Authentication
 * 
 * The OpenSky API supports multiple authentication methods:
 * 
 * ### OAuth2 Client Credentials Flow (Recommended)
 * 
 * For accounts created after March 2025, OAuth2 is required:
 * 
 * 1. Log in to your OpenSky account at https://opensky-network.org
 * 2. Create an API client to obtain your `client_id` and `client_secret`
 * 3. Pass these credentials when creating the API client:
 * 
 * ```typescript
 * const api = new OpenSkyApi({
 *   clientId: 'your_client_id',
 *   clientSecret: 'your_client_secret'
 * });
 * ```
 * 
 * ### Legacy Basic Authentication (Deprecated)
 * 
 * For accounts created before March 2025, you can use username/password:
 * 
 * ```typescript
 * const api = new OpenSkyApi({
 *   username: 'your_username',
 *   password: 'your_password'
 * });
 * ```
 * 
 * ### Anonymous Access
 * 
 * Limited functionality is available without authentication:
 * - Access to `/states/all` endpoint with 10-second time resolution
 * - Limit of 400 API credits per day
 * 
 * ```typescript
 * const api = new OpenSkyApi(); // No credentials needed
 * ```
 * 
 * ## Usage Examples
 * 
 * ### Get All State Vectors
 * 
 * ```typescript
 * const api = new OpenSkyApi();
 * const states = await api.getAllStates();
 * console.log(`Found ${states.states?.length || 0} aircraft`);
 * ```
 * 
 * ### Get States with Options
 * 
 * ```typescript
 * const states = await api.getAllStates({
 *   time: Math.floor(Date.now() / 1000),
 *   icao24: ['abc123', 'def456'],
 *   bbox: [45.0, 5.0, 50.0, 10.0] // [minLat, minLon, maxLat, maxLon]
 * });
 * ```
 * 
 * ### Get Own State Vectors (Requires Authentication)
 * 
 * ```typescript
 * const api = new OpenSkyApi({
 *   clientId: 'your_client_id',
 *   clientSecret: 'your_client_secret'
 * });
 * const ownStates = await api.getOwnStates();
 * ```
 * 
 * ### Get Flights
 * 
 * ```typescript
 * const begin = Math.floor(Date.now() / 1000) - 3600; // 1 hour ago
 * const end = Math.floor(Date.now() / 1000);
 * const flights = await api.getAllFlights({ begin, end });
 * ```
 * 
 * ### Get Flights for Specific Aircraft
 * 
 * ```typescript
 * const flights = await api.getFlightsByAircraft({
 *   begin: begin,
 *   end: end,
 *   icao24: 'abc123'
 * });
 * ```
 * 
 * ### Get Track for Aircraft
 * 
 * ```typescript
 * const track = await api.getTrack({
 *   icao24: 'abc123',
 *   time: Math.floor(Date.now() / 1000)
 * });
 * ```
 * 
 * ## Rate Limits
 * 
 * - Anonymous: 400 API credits per day
 * - Authenticated: Higher limits (check your account for details)
 * 
 * ## Error Handling
 * 
 * The API client throws `OpenSkyApiError` for API errors:
 * 
 * ```typescript
 * try {
 *   const states = await api.getAllStates();
 * } catch (error) {
 *   if (error instanceof OpenSkyApiError) {
 *     console.error(`API Error: ${error.message}`);
 *   }
 * }
 * ```
 */

import type { SetRequired } from 'type-fest';
import type {
  OpenSkyApiConfig,
  StatesResponse,
  StatesOptions,
  FlightsResponse,
  FlightsOptions,
  TrackResponse,
  TrackOptions,
  OAuthTokenResponse,
  OpenSkyApiError as OpenSkyApiErrorType,
} from '../../types/opensky.js';

/**
 * Custom error class for OpenSky API errors
 */
export class OpenSkyApiError extends Error {
  readonly status?: number;
  readonly error?: string;

  constructor(message: string, status?: number, error?: string) {
    super(message);
    this.name = 'OpenSkyApiError';
    this.status = status;
    this.error = error;
    Error.captureStackTrace(this, OpenSkyApiError);
  }
}

/**
 * OpenSky Network API Client
 * 
 * Provides methods to interact with the OpenSky Network REST API.
 * Handles authentication, token management, and API requests.
 */
export class OpenSkyApi {
  private readonly config: Required<Pick<OpenSkyApiConfig, 'baseUrl' | 'tokenUrl' | 'timeout'>> &
    Pick<OpenSkyApiConfig, 'clientId' | 'clientSecret' | 'username' | 'password'>;
  private accessToken: string | null = null;
  private tokenExpiresAt: number = 0;

  /**
   * Creates a new OpenSky API client
   * 
   * @param config - Configuration options for the API client
   * 
   * @example
   * ```typescript
   * // Anonymous access
   * const api = new OpenSkyApi();
   * 
   * // OAuth2 authentication
   * const api = new OpenSkyApi({
   *   clientId: 'your_client_id',
   *   clientSecret: 'your_client_secret'
   * });
   * 
   * // Legacy basic auth (deprecated)
   * const api = new OpenSkyApi({
   *   username: 'your_username',
   *   password: 'your_password'
   * });
   * ```
   */
  constructor(config: OpenSkyApiConfig = {}) {
    this.config = {
      baseUrl: config.baseUrl || 'https://opensky-network.org/api',
      tokenUrl:
        config.tokenUrl ||
        'https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token',
      timeout: config.timeout || 30000,
      clientId: config.clientId,
      clientSecret: config.clientSecret,
      username: config.username,
      password: config.password,
    };
  }

  /**
   * Authenticates with the OpenSky API using OAuth2 client credentials flow
   * 
   * @returns Promise that resolves to the access token
   * @throws {OpenSkyApiError} If authentication fails
   * 
   * @private
   */
  private async authenticate(): Promise<string> {
    if (!this.config.clientId || !this.config.clientSecret) {
      throw new OpenSkyApiError(
        'OAuth2 credentials (clientId and clientSecret) are required for authentication'
      );
    }

    // Check if we have a valid cached token
    if (this.accessToken && Date.now() < this.tokenExpiresAt) {
      return this.accessToken;
    }

    try {
      const params = new URLSearchParams({
        grant_type: 'client_credentials',
        client_id: this.config.clientId,
        client_secret: this.config.clientSecret,
      });

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

      const response = await fetch(this.config.tokenUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: params.toString(),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error');
        throw new OpenSkyApiError(
          `Authentication failed: ${errorText}`,
          response.status,
          'authentication_failed'
        );
      }

      const tokenData = (await response.json()) as OAuthTokenResponse;
      this.accessToken = tokenData.access_token;
      // Set expiration time to 90% of the actual expiration to account for clock skew
      this.tokenExpiresAt = Date.now() + (tokenData.expires_in * 900);

      return this.accessToken;
    } catch (error) {
      if (error instanceof OpenSkyApiError) {
        throw error;
      }
      if (error instanceof Error && error.name === 'AbortError') {
        throw new OpenSkyApiError('Authentication request timed out', 408, 'timeout');
      }
      throw new OpenSkyApiError(
        `Authentication failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        undefined,
        'authentication_error'
      );
    }
  }

  /**
   * Makes an authenticated request to the OpenSky API
   * 
   * @param endpoint - API endpoint path (e.g., '/states/all')
   * @param options - Request options including query parameters
   * @param requireAuth - Whether authentication is required (default: false)
   * @returns Promise that resolves to the API response
   * @throws {OpenSkyApiError} If the request fails
   * 
   * @private
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {},
    requireAuth = false
  ): Promise<T> {
    const url = new URL(endpoint, this.config.baseUrl);

    const headers: HeadersInit = {
      'Accept': 'application/json',
      ...options.headers,
    };

    // Add authentication if required or if credentials are provided
    if (requireAuth || this.config.clientId || this.config.username) {
      if (this.config.clientId && this.config.clientSecret) {
        // OAuth2 authentication
        const token = await this.authenticate();
        headers['Authorization'] = `Bearer ${token}`;
      } else if (this.config.username && this.config.password) {
        // Legacy basic authentication
        const credentials = Buffer.from(
          `${this.config.username}:${this.config.password}`
        ).toString('base64');
        headers['Authorization'] = `Basic ${credentials}`;
      } else if (requireAuth) {
        throw new OpenSkyApiError(
          'Authentication credentials are required for this endpoint'
        );
      }
    }

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

      const response = await fetch(url.toString(), {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        let errorMessage = `API request failed with status ${response.status}`;
        let errorData: OpenSkyApiErrorType | null = null;

        try {
          errorData = (await response.json()) as OpenSkyApiErrorType;
          errorMessage = errorData.message || errorData.error || errorMessage;
        } catch {
          // If response is not JSON, use status text
          errorMessage = response.statusText || errorMessage;
        }

        throw new OpenSkyApiError(errorMessage, response.status, errorData?.error);
      }

      return (await response.json()) as T;
    } catch (error) {
      if (error instanceof OpenSkyApiError) {
        throw error;
      }
      if (error instanceof Error && error.name === 'AbortError') {
        throw new OpenSkyApiError('Request timed out', 408, 'timeout');
      }
      throw new OpenSkyApiError(
        `Request failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
        undefined,
        'request_error'
      );
    }
  }

  /**
   * Builds query string parameters from options object
   * 
   * @param options - Options object with query parameters
   * @returns URLSearchParams object
   * 
   * @private
   */
  private buildQueryParams(options: Record<string, unknown>): URLSearchParams {
    const params = new URLSearchParams();

    for (const [key, value] of Object.entries(options)) {
      if (value !== undefined && value !== null) {
        if (Array.isArray(value)) {
          for (const item of value) {
            params.append(key, String(item));
          }
        } else {
          params.set(key, String(value));
        }
      }
    }

    return params;
  }

  /**
   * Retrieves state vectors for all aircraft
   * 
   * This endpoint does not require authentication, but authenticated requests
   * have higher rate limits and better time resolution.
   * 
   * @param options - Query options (time, icao24, serials, bbox)
   * @returns Promise that resolves to states response
   * @throws {OpenSkyApiError} If the request fails
   * 
   * @example
   * ```typescript
   * // Get all states
   * const states = await api.getAllStates();
   * 
   * // Get states at specific time
   * const states = await api.getAllStates({ time: 1517227200 });
   * 
   * // Get states for specific aircraft
   * const states = await api.getAllStates({ icao24: ['abc123', 'def456'] });
   * 
   * // Get states within bounding box
   * const states = await api.getAllStates({
   *   bbox: [45.0, 5.0, 50.0, 10.0] // [minLat, minLon, maxLat, maxLon]
   * });
   * ```
   * 
   * @see https://openskynetwork.github.io/opensky-api/rest.html#all-state-vectors
   */
  async getAllStates(options: StatesOptions = {}): Promise<StatesResponse> {
    const params: Record<string, unknown> = {};

    if (options.time !== undefined) {
      params.time = options.time;
    }
    if (options.icao24 && options.icao24.length > 0) {
      params.icao24 = options.icao24;
    }
    if (options.serials && options.serials.length > 0) {
      params.serials = options.serials;
    }
    if (options.bbox && options.bbox.length === 4) {
      params.lamin = options.bbox[0];
      params.lomin = options.bbox[1];
      params.lamax = options.bbox[2];
      params.lomax = options.bbox[3];
    }

    const queryString = this.buildQueryParams(params).toString();
    const endpoint = `/states/all${queryString ? `?${queryString}` : ''}`;

    return this.request<StatesResponse>(endpoint);
  }

  /**
   * Retrieves state vectors for aircrafts tracked by your own sensors
   * 
   * This endpoint requires authentication.
   * 
   * @param options - Query options (time, icao24, serials)
   * @returns Promise that resolves to states response
   * @throws {OpenSkyApiError} If the request fails or authentication is missing
   * 
   * @example
   * ```typescript
   * const api = new OpenSkyApi({
   *   clientId: 'your_client_id',
   *   clientSecret: 'your_client_secret'
   * });
   * const ownStates = await api.getOwnStates();
   * ```
   * 
   * @see https://openskynetwork.github.io/opensky-api/rest.html#own-state-vectors
   */
  async getOwnStates(options: Omit<StatesOptions, 'bbox'> = {}): Promise<StatesResponse> {
    const params: Record<string, unknown> = {};

    if (options.time !== undefined) {
      params.time = options.time;
    }
    if (options.icao24 && options.icao24.length > 0) {
      params.icao24 = options.icao24;
    }
    if (options.serials && options.serials.length > 0) {
      params.serials = options.serials;
    }

    const queryString = this.buildQueryParams(params).toString();
    const endpoint = `/states/own${queryString ? `?${queryString}` : ''}`;

    return this.request<StatesResponse>(endpoint, {}, true);
  }

  /**
   * Retrieves flights for a given time interval
   * 
   * This endpoint requires authentication.
   * 
   * @param options - Query options (begin, end, icao24)
   * @returns Promise that resolves to flights response
   * @throws {OpenSkyApiError} If the request fails or authentication is missing
   * 
   * @example
   * ```typescript
   * const begin = Math.floor(Date.now() / 1000) - 3600; // 1 hour ago
   * const end = Math.floor(Date.now() / 1000);
   * const flights = await api.getAllFlights({ begin, end });
   * ```
   * 
   * @see https://openskynetwork.github.io/opensky-api/rest.html#all-flights
   */
  async getAllFlights(options: FlightsOptions): Promise<FlightsResponse> {
    if (!options.begin || !options.end) {
      throw new OpenSkyApiError('begin and end timestamps are required');
    }

    const params: Record<string, unknown> = {
      begin: options.begin,
      end: options.end,
    };

    if (options.icao24 && options.icao24.length > 0) {
      params.icao24 = options.icao24;
    }

    const queryString = this.buildQueryParams(params).toString();
    const endpoint = `/flights/all?${queryString}`;

    return this.request<FlightsResponse>(endpoint, {}, true);
  }

  /**
   * Retrieves flights for a specific aircraft
   * 
   * This endpoint requires authentication.
   * 
   * @param options - Query options (begin, end, icao24)
   * @returns Promise that resolves to flights response
   * @throws {OpenSkyApiError} If the request fails or authentication is missing
   * 
   * @example
   * ```typescript
   * const flights = await api.getFlightsByAircraft({
   *   begin: begin,
   *   end: end,
   *   icao24: 'abc123'
   * });
   * ```
   * 
   * @see https://openskynetwork.github.io/opensky-api/rest.html#flights-by-aircraft
   */
  async getFlightsByAircraft(options: SetRequired<FlightsOptions, 'icao24'>): Promise<FlightsResponse> {
    if (!options.icao24) {
      throw new OpenSkyApiError('icao24 is required for flights by aircraft');
    }

    return this.getAllFlights(options);
  }

  /**
   * Retrieves the track for a specific aircraft at a given time
   * 
   * This endpoint requires authentication.
   * 
   * @param options - Query options (icao24, time)
   * @returns Promise that resolves to track response
   * @throws {OpenSkyApiError} If the request fails or authentication is missing
   * 
   * @example
   * ```typescript
   * const track = await api.getTrack({
   *   icao24: 'abc123',
   *   time: Math.floor(Date.now() / 1000)
   * });
   * ```
   * 
   * @see https://openskynetwork.github.io/opensky-api/rest.html#track-by-aircraft
   */
  async getTrack(options: TrackOptions): Promise<TrackResponse> {
    if (!options.icao24) {
      throw new OpenSkyApiError('icao24 is required for track retrieval');
    }

    const params: Record<string, unknown> = {
      icao24: options.icao24,
    };

    if (options.time !== undefined) {
      params.time = options.time;
    }

    const queryString = this.buildQueryParams(params).toString();
    const endpoint = `/tracks/all?${queryString}`;

    return this.request<TrackResponse>(endpoint, {}, true);
  }

  /**
   * Clears the cached access token, forcing re-authentication on next request
   * 
   * Useful if you need to refresh credentials or handle token revocation.
   * 
   * @example
   * ```typescript
   * api.clearAuthCache();
   * ```
   */
  clearAuthCache(): void {
    this.accessToken = null;
    this.tokenExpiresAt = 0;
  }
}
