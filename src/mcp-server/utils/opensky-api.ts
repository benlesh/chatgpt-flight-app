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
  StateVector,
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
    // Ensure baseUrl ends with / for proper URL resolution
    const baseUrl = config.baseUrl || 'https://opensky-network.org/api';
    const normalizedBaseUrl = baseUrl.endsWith('/') ? baseUrl : `${baseUrl}/`;
    
    this.config = {
      baseUrl: normalizedBaseUrl,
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
      console.error('=== Authentication Error ===');
      console.error('Missing credentials - Client ID:', !!this.config.clientId, 'Client Secret:', !!this.config.clientSecret);
      throw new OpenSkyApiError(
        'OAuth2 credentials (clientId and clientSecret) are required for authentication'
      );
    }

    // Check if we have a valid cached token
    if (this.accessToken && Date.now() < this.tokenExpiresAt) {
      console.error('Using cached authentication token');
      return this.accessToken;
    }

    console.error('=== Authenticating with OpenSky ===');
    console.error('Token URL:', this.config.tokenUrl);
    console.error('Client ID:', this.config.clientId.substring(0, 10) + '...');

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

      console.error('Auth response status:', response.status, response.statusText);
      console.error('Auth response headers:', JSON.stringify(Object.fromEntries(response.headers.entries()), null, 2));

      if (!response.ok) {
        const errorText = await response.text().catch(() => 'Unknown error');
        console.error('=== Authentication Failed ===');
        console.error('Status:', response.status);
        console.error('Response:', errorText);
        console.error('============================');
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

      console.error('Authentication successful');
      console.error('Token expires in:', tokenData.expires_in, 'seconds');
      console.error('===========================');

      return this.accessToken;
    } catch (error) {
      console.error('=== Authentication Exception ===');
      console.error('Error type:', error instanceof Error ? error.constructor.name : typeof error);
      console.error('Error message:', error instanceof Error ? error.message : String(error));
      if (error instanceof Error && error.stack) {
        console.error('Stack:', error.stack);
      }
      console.error('================================');
      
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
      'User-Agent': 'OpenSky-API-Client/1.0.0 (https://github.com/benlesh/chatgpt-flight-app)',
      ...options.headers,
    };

    // Log request details
    console.error('=== OpenSky API Request ===');
    console.error('URL:', url.toString());
    console.error('Method:', options.method || 'GET');
    console.error('Require Auth:', requireAuth);
    console.error('Has Client ID:', !!this.config.clientId);
    console.error('Has Client Secret:', !!this.config.clientSecret);
    console.error('Client ID value:', this.config.clientId ? `"${this.config.clientId.substring(0, 10)}..."` : 'undefined');
    console.error('Client Secret value:', this.config.clientSecret ? `"${this.config.clientSecret.substring(0, 10)}..."` : 'undefined');
    console.error('Has Username:', !!this.config.username);
    console.error('Has Password:', !!this.config.password);

    // Add authentication if required or if credentials are provided
    const shouldAuthenticate = requireAuth || (this.config.clientId && this.config.clientSecret) || (this.config.username && this.config.password);
    console.error('Should authenticate:', shouldAuthenticate);
    
    if (shouldAuthenticate) {
      if (this.config.clientId && this.config.clientSecret) {
        // OAuth2 authentication
        console.error('>>> Attempting OAuth2 authentication...');
        try {
          const token = await this.authenticate();
          console.error('>>> OAuth2 authentication successful');
          console.error('Auth token obtained (first 20 chars):', token.substring(0, 20));
          headers['Authorization'] = `Bearer ${token}`;
        } catch (authError) {
          console.error('>>> OAuth2 authentication failed:', authError instanceof Error ? authError.message : String(authError));
          throw authError;
        }
      } else if (this.config.username && this.config.password) {
        // Legacy basic authentication
        console.error('Using Basic authentication');
        const credentials = Buffer.from(
          `${this.config.username}:${this.config.password}`
        ).toString('base64');
        headers['Authorization'] = `Basic ${credentials}`;
      } else if (requireAuth) {
        console.error('ERROR: Authentication required but credentials missing');
        console.error('Client ID present:', !!this.config.clientId);
        console.error('Client Secret present:', !!this.config.clientSecret);
        console.error('Username present:', !!this.config.username);
        console.error('Password present:', !!this.config.password);
        throw new OpenSkyApiError(
          'Authentication credentials are required for this endpoint'
        );
      }
    } else {
      console.error('>>> Making anonymous request (no authentication)');
      console.error('Reason: requireAuth=false, and no valid credentials found');
    }

    // Log request headers (without sensitive data)
    const logHeaders: Record<string, string> = {};
    for (const [key, value] of Object.entries(headers)) {
      if (key.toLowerCase() === 'authorization') {
        logHeaders[key] = typeof value === 'string' ? value.substring(0, 30) + '...' : '[hidden]';
      } else {
        logHeaders[key] = String(value);
      }
    }
    console.error('Request headers:', JSON.stringify(logHeaders, null, 2));

    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.config.timeout);

      const response = await fetch(url.toString(), {
        ...options,
        headers,
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      console.error('Response status:', response.status, response.statusText);
      console.error('Response headers:', JSON.stringify(Object.fromEntries(response.headers.entries()), null, 2));

      if (!response.ok) {
        let errorMessage = `API request failed with status ${response.status}`;
        let errorData: OpenSkyApiErrorType | null = null;
        let responseText = '';

        try {
          responseText = await response.text();
          console.error('=== Response Body (Raw) ===');
          console.error(responseText);
          console.error('===========================');
          
          if (responseText) {
            try {
              errorData = JSON.parse(responseText) as OpenSkyApiErrorType;
              errorMessage = errorData.message || errorData.error || errorMessage;
            } catch {
              // Not JSON, use as-is
              errorMessage = responseText || response.statusText || errorMessage;
            }
          }
        } catch (parseError) {
          console.error('Error reading response body:', parseError);
          errorMessage = response.statusText || errorMessage;
        }

        console.error('=== OpenSky API Error ===');
        console.error('Status:', response.status);
        console.error('Status Text:', response.statusText);
        console.error('Message:', errorMessage);
        console.error('Error data:', errorData);
        console.error('Request URL:', url.toString());
        console.error('Request Method:', options.method || 'GET');
        console.error('Has Authorization Header:', !!headers['Authorization']);
        if (headers['Authorization']) {
          console.error('Authorization Header (first 30 chars):', String(headers['Authorization']).substring(0, 30) + '...');
        }
        if (response.status === 403) {
          console.error('>>> 403 FORBIDDEN - Possible causes:');
          console.error('   - Invalid or expired OAuth2 token');
          console.error('   - Missing or incorrect credentials');
          console.error('   - Rate limit exceeded');
          console.error('   - IP address blocked');
          console.error('   - Endpoint requires authentication but token missing');
        }
        console.error('========================');

        throw new OpenSkyApiError(errorMessage, response.status, errorData?.error);
      }

      const responseData = await response.json() as T;
      console.error('Request successful');
      
      // Log response data structure for debugging
      if (endpoint.includes('states/all') || endpoint.includes('states/own')) {
        console.error('=== Raw Response Data Structure ===');
        console.error('Response type:', typeof responseData);
        console.error('Response keys:', Object.keys(responseData as any));
        const statesResp = responseData as any;
        if (statesResp.states) {
          console.error('States array length:', statesResp.states.length);
          console.error('States is array?', Array.isArray(statesResp.states));
          if (statesResp.states.length > 0) {
            const firstState = statesResp.states[0];
            console.error('First state type:', typeof firstState);
            console.error('First state is array?', Array.isArray(firstState));
            console.error('First state:', JSON.stringify(firstState, null, 2));
            if (Array.isArray(firstState)) {
              console.error('First state array length:', firstState.length);
              console.error('First state array contents:', firstState);
            } else if (typeof firstState === 'object' && firstState !== null) {
              console.error('First state object keys:', Object.keys(firstState));
            }
          }
        }
        console.error('===================================');
      }
      
      console.error('=======================');
      return responseData;
    } catch (error) {
      console.error('=== Request Exception ===');
      console.error('Error type:', error instanceof Error ? error.constructor.name : typeof error);
      console.error('Error message:', error instanceof Error ? error.message : String(error));
      if (error instanceof Error && error.stack) {
        console.error('Stack:', error.stack);
      }
      console.error('==========================');
      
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
   * Parses a state vector array into a StateVector object
   * 
   * The OpenSky API returns state vectors as arrays with 17 elements (or 18 with category):
   * [icao24, callsign, origin_country, time_position, last_contact, longitude, 
   *  latitude, baro_altitude, on_ground, velocity, true_track, vertical_rate, 
   *  sensors, geo_altitude, squawk, spi, position_source, category?]
   * 
   * @param stateArray - Array representation of a state vector
   * @returns Parsed StateVector object
   * @private
   */
  private parseStateVector(stateArray: unknown[]): StateVector {
    // Handle both array format (from API) and already-parsed object format
    if (!Array.isArray(stateArray)) {
      // Already an object, return as-is (shouldn't happen but handle gracefully)
      return stateArray as StateVector;
    }

    // Parse array format according to OpenSky API specification
    // Array indices: 0=icao24, 1=callsign, 2=origin_country, 3=time_position,
    // 4=last_contact, 5=longitude, 6=latitude, 7=baro_altitude, 8=on_ground,
    // 9=velocity, 10=true_track, 11=vertical_rate, 12=sensors, 13=geo_altitude,
    // 14=squawk, 15=spi, 16=position_source, 17=category (if available)
    return {
      icao24: String(stateArray[0] || ''),
      callsign: stateArray[1] ? String(stateArray[1]).trim() || null : null,
      originCountry: String(stateArray[2] || ''),
      timePosition: typeof stateArray[3] === 'number' ? stateArray[3] : null,
      lastContact: Number(stateArray[4]) || 0,
      longitude: typeof stateArray[5] === 'number' ? stateArray[5] : null,
      latitude: typeof stateArray[6] === 'number' ? stateArray[6] : null,
      baroAltitude: typeof stateArray[7] === 'number' ? stateArray[7] : null,
      onGround: Boolean(stateArray[8]),
      velocity: typeof stateArray[9] === 'number' ? stateArray[9] : null,
      trueTrack: typeof stateArray[10] === 'number' ? stateArray[10] : null,
      verticalRate: typeof stateArray[11] === 'number' ? stateArray[11] : null,
      sensors: Array.isArray(stateArray[12]) ? stateArray[12] as number[] : null,
      geoAltitude: typeof stateArray[13] === 'number' ? stateArray[13] : null,
      squawk: stateArray[14] ? String(stateArray[14]) : null,
      spi: Boolean(stateArray[15]),
      positionSource: Number(stateArray[16]) || 0,
      category: typeof stateArray[17] === 'number' ? stateArray[17] : null,
    };
  }

  /**
   * Parses a StatesResponse, converting array-format state vectors to objects
   * 
   * @param response - Raw API response (may have array or object format states)
   * @returns Parsed StatesResponse with StateVector objects
   * @private
   */
  private parseStatesResponse(response: any): StatesResponse {
    if (!response.states || !Array.isArray(response.states)) {
      return {
        time: response.time || 0,
        states: null,
      };
    }

    // Check if states are already objects or arrays
    const firstState = response.states[0];
    const needsParsing = Array.isArray(firstState);

    console.error('=== Parsing States Response ===');
    console.error('Total states:', response.states.length);
    console.error('Needs parsing (array format)?', needsParsing);
    if (needsParsing && response.states.length > 0) {
      console.error('Sample raw array state:', JSON.stringify(firstState));
    }

    const parsedStates = needsParsing
      ? response.states.map((state: unknown[]) => this.parseStateVector(state))
      : response.states;

    if (parsedStates.length > 0) {
      console.error('Sample parsed state:', JSON.stringify(parsedStates[0], null, 2));
      console.error('Sample parsed state callsign:', parsedStates[0].callsign);
      console.error('Sample parsed state baroAltitude:', parsedStates[0].baroAltitude);
      console.error('Sample parsed state velocity:', parsedStates[0].velocity);
    }
    console.error('============================');

    return {
      time: response.time || 0,
      states: parsedStates,
    };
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
    const endpoint = `states/all${queryString ? `?${queryString}` : ''}`;

    const rawResponse = await this.request<any>(endpoint);
    return this.parseStatesResponse(rawResponse);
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
    const endpoint = `states/own${queryString ? `?${queryString}` : ''}`;

    const rawResponse = await this.request<any>(endpoint, {}, true);
    return this.parseStatesResponse(rawResponse);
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
    const endpoint = `flights/all?${queryString}`;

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
    const endpoint = `tracks/all?${queryString}`;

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
