import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import type { LatLngBoundsExpression } from 'leaflet';
// Note: Leaflet CSS is loaded via CDN in the HTML wrapper, so we don't import it here

// Fix for default marker icons in react-leaflet
// Use CDN URLs to avoid bundling issues
import L from 'leaflet';

// Set default icon using CDN URLs
const DefaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

L.Marker.prototype.options.icon = DefaultIcon;

interface Flight {
  lat: number;
  lon: number;
  callsign: string;
  altitude: string;
  velocity: string;
  originCountry: string;
}

interface FlightMapProps {
  flights: Flight[];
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
          <Marker key={index} position={[flight.lat, flight.lon]}>
            <Popup>
              <div>
                <strong>{flight.callsign || 'Unknown'}</strong>
                <br />
                Country: {flight.originCountry}
                <br />
                Altitude: {flight.altitude}
                <br />
                Speed: {flight.velocity}
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
