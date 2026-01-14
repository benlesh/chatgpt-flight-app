/**
 * Type definitions for the OpenSky Network API
 * 
 * @see https://openskynetwork.github.io/opensky-api/
 */

/**
 * State vector representing the state of an aircraft at a given time
 * 
 * @see https://openskynetwork.github.io/opensky-api/rest.html#state-vectors
 */
export interface StateVector {
  /** Unique ICAO 24-bit address of the transponder in hex string representation */
  icao24: string;
  /** Callsign of the vehicle (8 chars). Can be null if no callsign has been received */
  callsign: string | null;
  /** Country name inferred from the ICAO 24-bit address */
  originCountry: string;
  /** Unix timestamp (seconds) for the last position update */
  timePosition: number | null;
  /** Unix timestamp (seconds) for the last update in general */
  lastContact: number;
  /** WGS-84 longitude in decimal degrees. Can be null */
  longitude: number | null;
  /** WGS-84 latitude in decimal degrees. Can be null */
  latitude: number | null;
  /** Barometric altitude in meters. Can be null */
  baroAltitude: number | null;
  /** Boolean indicating whether the aircraft is on ground */
  onGround: boolean;
  /** Velocity over ground in m/s. Can be null */
  velocity: number | null;
  /** True track in decimal degrees clockwise from north (0-360). Can be null */
  trueTrack: number | null;
  /** Vertical rate in m/s. A positive value indicates that the airplane is climbing, a negative value indicates that it descends. Can be null */
  verticalRate: number | null;
  /** IDs of the receivers which contributed to this state vector */
  sensors: number[] | null;
  /** Geometric altitude in meters. Can be null */
  geoAltitude: number | null;
  /** The transponder code aka Squawk. Can be null */
  squawk: string | null;
  /** Whether flight status indicates special purpose indicator */
  spi: boolean;
  /** Origin of this state's position */
  positionSource: number;
  /** ADS-B Emitter Category (0-20). Can be null if not available */
  category: number | null;
}

/**
 * Response from the states/all endpoint
 */
export interface StatesResponse {
  /** Unix timestamp (seconds) for which the state vectors in this response are valid */
  time: number;
  /** Array of state vectors */
  states: StateVector[] | null;
}

/**
 * Flight information
 * 
 * @see https://openskynetwork.github.io/opensky-api/rest.html#flights
 */
export interface Flight {
  /** Unique ICAO 24-bit address of the transponder in hex string representation */
  icao24: string;
  /** First seen as Unix timestamp (seconds since epoch) */
  firstSeen: number;
  /** ICAO code of the estimated departure airport. Can be null if the airport could not be identified */
  estDepartureAirport: string | null;
  /** Last seen as Unix timestamp (seconds since epoch) */
  lastSeen: number;
  /** ICAO code of the estimated arrival airport. Can be null if the airport could not be identified */
  estArrivalAirport: string | null;
  /** Callsign of the vehicle (8 chars). Can be null if no callsign has been received */
  callsign: string | null;
  /** Estimated departure time as Unix timestamp (seconds since epoch) */
  estDepartureAirportHorizDistance: number | null;
  /** Estimated arrival time as Unix timestamp (seconds since epoch) */
  estArrivalAirportHorizDistance: number | null;
  /** Estimated departure time as Unix timestamp (seconds since epoch) */
  estDepartureAirportVertDistance: number | null;
  /** Estimated arrival time as Unix timestamp (seconds since epoch) */
  estArrivalAirportVertDistance: number | null;
  /** Departure airport candidates */
  departureAirportCandidatesCount: number;
  /** Arrival airport candidates */
  arrivalAirportCandidatesCount: number;
}

/**
 * Response from flights endpoints
 */
export interface FlightsResponse {
  flights: Flight[];
}

/**
 * Track point representing a position at a specific time
 */
export interface TrackPoint {
  /** Unix timestamp (seconds since epoch) */
  time: number;
  /** WGS-84 latitude in decimal degrees */
  latitude: number | null;
  /** WGS-84 longitude in decimal degrees */
  longitude: number | null;
  /** Barometric altitude in meters */
  baroAltitude: number | null;
  /** True track in decimal degrees clockwise from north (0-360) */
  trueTrack: number | null;
  /** Boolean indicating whether the aircraft is on ground */
  onGround: boolean;
}

/**
 * Track information for an aircraft
 * 
 * @see https://openskynetwork.github.io/opensky-api/rest.html#tracks
 */
export interface Track {
  /** Unique ICAO 24-bit address of the transponder in hex string representation */
  icao24: string;
  /** Start time as Unix timestamp (seconds since epoch) */
  startTime: number;
  /** End time as Unix timestamp (seconds since epoch) */
  endTime: number;
  /** Array of track points */
  path: TrackPoint[];
}

/**
 * Response from tracks endpoint
 */
export interface TrackResponse {
  /** Unix timestamp (seconds since epoch) for which the track is valid */
  time: number;
  /** Track information */
  track: Track | null;
}

/**
 * Options for querying states
 */
export interface StatesOptions {
  /** Unix timestamp (seconds since epoch). Only retrieve state vectors for aircrafts at this time */
  time?: number;
  /** Array of ICAO24 transponder addresses. Only retrieve state vectors for aircrafts with these addresses */
  icao24?: string[];
  /** Array of serial numbers. Only retrieve state vectors for aircrafts seen by these sensors */
  serials?: number[];
  /** Bounding box coordinates [minLatitude, minLongitude, maxLatitude, maxLongitude] */
  bbox?: [number, number, number, number];
}

/**
 * Options for querying flights
 */
export interface FlightsOptions {
  /** Start time as Unix timestamp (seconds since epoch) */
  begin: number;
  /** End time as Unix timestamp (seconds since epoch) */
  end: number;
  /** Array of ICAO24 transponder addresses. Only retrieve flights for aircrafts with these addresses */
  icao24?: string[];
}

/**
 * Options for querying tracks
 */
export interface TrackOptions {
  /** Unique ICAO 24-bit address of the transponder in hex string representation */
  icao24: string;
  /** Unix timestamp (seconds since epoch). Only retrieve tracks for aircrafts at this time */
  time?: number;
}

/**
 * OAuth2 token response
 */
export interface OAuthTokenResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
  scope?: string;
}

/**
 * Configuration options for the OpenSky API client
 */
export interface OpenSkyApiConfig {
  /** OAuth2 client ID (required for authenticated requests) */
  clientId?: string;
  /** OAuth2 client secret (required for authenticated requests) */
  clientSecret?: string;
  /** Legacy username (deprecated, only for accounts created before March 2025) */
  username?: string;
  /** Legacy password (deprecated, only for accounts created before March 2025) */
  password?: string;
  /** Base URL for the API (defaults to https://opensky-network.org/api) */
  baseUrl?: string;
  /** OAuth2 token endpoint (defaults to https://auth.opensky-network.org/auth/realms/opensky-network/protocol/openid-connect/token) */
  tokenUrl?: string;
  /** Timeout for API requests in milliseconds (defaults to 30000) */
  timeout?: number;
}

/**
 * Error response from the API
 */
export interface OpenSkyApiError {
  error: string;
  message?: string;
  status?: number;
}
