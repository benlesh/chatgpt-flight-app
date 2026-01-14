import React, { useEffect, useState, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import type { LatLngBoundsExpression } from 'leaflet';
// Note: Leaflet CSS is loaded via CDN in the HTML wrapper, so we don't import it here

// Fix for default marker icons in react-leaflet
// Use CDN URLs to avoid bundling issues
import L from 'leaflet';

// Set default icon using CDN URLs (only used as fallback if no icon is specified)
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Only set default if no icon is provided - custom icons will override this
L.Marker.prototype.options.icon = DefaultIcon;

/**
 * ADS-B Emitter Category enum based on OpenSky Network API
 * @see https://openskynetwork.github.io/opensky-api/
 */
enum Category {
  NoInformation = 0,
  NoAdsBEmitterCategory = 1,
  Light = 2,
  Small = 3,
  Large = 4,
  HighVortexLarge = 5,
  Heavy = 6,
  HighPerformance = 7,
  Rotorcraft = 8,
  Glider = 9,
  LighterThanAir = 10,
  Parachutist = 11,
  Ultralight = 12,
  Reserved = 13,
  UnmannedAerialVehicle = 14,
  Space = 15,
  SurfaceEmergencyVehicle = 16,
  SurfaceServiceVehicle = 17,
  PointObstacle = 18,
  ClusterObstacle = 19,
  LineObstacle = 20,
}

interface Flight {
  lat: number;
  lon: number;
  callsign: string;
  altitude: string;
  velocity: string;
  originCountry: string;
  heading: number | null;
  category: number | null; // ADS-B Emitter Category (0-20)
}

// Flight category colors
const FLIGHT_COLORS = {
  BLUE: '#0066ff',   // Passenger/light aircraft
  RED: '#ff0000',    // Commercial/large aircraft
  GREEN: '#00ff00',  // Military/high performance
} as const;

// Color mapping based on OpenSky API category
// Category mapping: 0-1=blue, 2-3=blue (light/small), 4-6=red (large/heavy), 7+=green (high performance/military)
const categoryColors: Record<Category, string> = {
  [Category.NoInformation]: FLIGHT_COLORS.BLUE,
  [Category.NoAdsBEmitterCategory]: FLIGHT_COLORS.BLUE,
  [Category.Light]: FLIGHT_COLORS.BLUE,
  [Category.Small]: FLIGHT_COLORS.BLUE,
  [Category.Large]: FLIGHT_COLORS.RED,
  [Category.HighVortexLarge]: FLIGHT_COLORS.RED,
  [Category.Heavy]: FLIGHT_COLORS.RED,
  [Category.HighPerformance]: FLIGHT_COLORS.GREEN,
  [Category.Rotorcraft]: FLIGHT_COLORS.GREEN,
  [Category.Glider]: FLIGHT_COLORS.BLUE,
  [Category.LighterThanAir]: FLIGHT_COLORS.BLUE,
  [Category.Parachutist]: FLIGHT_COLORS.BLUE,
  [Category.Ultralight]: FLIGHT_COLORS.BLUE,
  [Category.Reserved]: FLIGHT_COLORS.BLUE,
  [Category.UnmannedAerialVehicle]: FLIGHT_COLORS.GREEN,
  [Category.Space]: FLIGHT_COLORS.GREEN,
  [Category.SurfaceEmergencyVehicle]: FLIGHT_COLORS.BLUE,
  [Category.SurfaceServiceVehicle]: FLIGHT_COLORS.BLUE,
  [Category.PointObstacle]: FLIGHT_COLORS.BLUE,
  [Category.ClusterObstacle]: FLIGHT_COLORS.BLUE,
  [Category.LineObstacle]: FLIGHT_COLORS.BLUE,
};

/**
 * Gets color for a given category number
 * 
 * @param category - ADS-B Emitter Category (0-20), null, or undefined
 * @returns Color hex code
 */
function getCategoryColor(category: number | null | undefined): string {
  if (category === null || category === undefined || category < 0 || category > 20) {
    return FLIGHT_COLORS.BLUE; // Default to blue for unknown/null/undefined categories
  }
  return categoryColors[category as Category] || FLIGHT_COLORS.BLUE;
}

/**
 * Creates a custom triangle icon for flight markers
 * 
 * @param heading - Aircraft heading in degrees (0-360, clockwise from north), null, or undefined
 * @param category - ADS-B Emitter Category (0-20), null, or undefined
 * @returns Leaflet DivIcon with triangle SVG
 */
function createTriangleIcon(heading: number | null | undefined, category: number | null | undefined): L.DivIcon {
  const width = 16;
  const height = 20; // 25% longer than width (16 * 1.25 = 20)
  const color = getCategoryColor(category);
  const rotation = heading ?? 0;
  
  // Create SVG triangle pointing upward (north), then rotate it
  // Transform origin is at base center (anchor point) so rotation happens around the map point
  // According to Leaflet docs, L.divIcon creates a div with the specified HTML content
  // The div will have the className and size specified
  const svgHtml = `<div style="display: block; transform: rotate(${rotation}deg); transform-origin: ${width/2}px ${height}px;width: ${width}px; height: ${height}px;"><svg width="${width}" height="${height}"><polygon points="0,${height} ${width/2},0 ${width},${height}" fill="${color}" stroke="none" /></svg></div>`;
  
  console.log('svgHtml', svgHtml);

  const icon = L.divIcon({
    html: svgHtml,
    iconSize: [width, height],
    iconAnchor: [width / 2, height], // Anchor at base center
    popupAnchor: [0, -10], // Popup appears above the triangle
    className: 'flight-marker-icon',
  });

  return icon;
}

interface FlightMapProps {
  flights: Flight[];
}

// Component for individual flight marker with memoized icon
function FlightMarker({ flight }: { flight: Flight }) {
  const icon = useMemo(
    () => createTriangleIcon(flight.heading, flight.category),
    [flight.heading, flight.category]
  );
  
  return (
    <Marker 
      position={[flight.lat, flight.lon]} 
      icon={icon}
    >
      <Popup>
        <div>
          <strong>{flight.callsign || 'Unknown'}</strong>
          <br />
          Country: {flight.originCountry}
          <br />
          Altitude: {flight.altitude}
          <br />
          Speed: {flight.velocity}
          {flight.heading !== null && (
            <>
              <br />
              Heading: {Math.round(flight.heading)}°
            </>
          )}
        </div>
      </Popup>
    </Marker>
  );
}

// Component to fit map bounds when flights change
function MapBounds({ bounds }: { bounds: LatLngBoundsExpression | null }) {
  const map = useMap();
  
  useEffect(() => {
    if (bounds) {
      map.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [map, bounds]);
  
  return null;
}

export function FlightMap({ flights }: FlightMapProps) {
  const [bounds, setBounds] = useState<LatLngBoundsExpression | null>(null);
  const [center, setCenter] = useState<[number, number]>([0, 0]);
  const [zoom, setZoom] = useState(2);

  useEffect(() => {
    if (flights.length === 0) {
      return;
    }

    if (flights.length === 1) {
      const flight = flights[0];
      setCenter([flight.lat, flight.lon]);
      setZoom(10);
      setBounds(null);
    } else {
      // Calculate bounds for multiple flights
      const lats = flights.map(f => f.lat);
      const lons = flights.map(f => f.lon);
      const minLat = Math.min(...lats);
      const maxLat = Math.max(...lats);
      const minLon = Math.min(...lons);
      const maxLon = Math.max(...lons);
      
      setBounds([[minLat, minLon], [maxLat, maxLon]]);
      setCenter([(minLat + maxLat) / 2, (minLon + maxLon) / 2]);
      setZoom(2);
    }
  }, [flights]);

  if (flights.length === 0) {
    return (
      <div style={{ 
        padding: '20px', 
        textAlign: 'center',
        fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", "Oxygen", "Ubuntu", "Cantarell", "Fira Sans", "Droid Sans", "Helvetica Neue", sans-serif'
      }}>
        <p>No flights to display on the map.</p>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: '100vh' }}>
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ width: '100%', height: '100%' }}
        scrollWheelZoom={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />
        {bounds && <MapBounds bounds={bounds} />}
        {flights.map((flight, index) => (
          <FlightMarker key={index} flight={flight} />
        ))}
      </MapContainer>
    </div>
  );
}
