import { useState, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Leaflet default marker icon issue
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
import iconRetina from 'leaflet/dist/images/marker-icon-2x.png';

const DefaultIcon = L.icon({
  iconUrl: icon,
  iconRetinaUrl: iconRetina,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

export interface Location {
  lat: number;
  lng: number;
  address: string;
  name?: string;
}

interface LocationPickerProps {
  label: string;
  value: Location | null;
  onChange: (location: Location) => void;
  placeholder?: string;
  useCurrentLocation?: boolean;
  icon?: string;
}

const defaultCenter = {
  lat: 40.7128,
  lng: -74.0060
};

// Component to handle map clicks
function MapClickHandler({ onLocationSelect }: { onLocationSelect: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    },
  });
  return null;
}

// Component to recenter map
function MapRecenter({ center }: { center: { lat: number; lng: number } }) {
  const map = useMap();
  useEffect(() => {
    map.setView([center.lat, center.lng], map.getZoom());
  }, [center.lat, center.lng, map]);
  return null;
}

// Reverse geocode using OpenStreetMap Nominatim
async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
      {
        headers: {
          'User-Agent': 'MiniUber/1.0'
        }
      }
    );
    const data = await response.json();
    return data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  } catch (error) {
    console.error('Reverse geocode error:', error);
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
}

// Forward geocode using OpenStreetMap Nominatim
async function forwardGeocode(query: string): Promise<Array<{ lat: number; lng: number; display_name: string }>> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`,
      {
        headers: {
          'User-Agent': 'MiniUber/1.0'
        }
      }
    );
    const data = await response.json();
    return data.map((item: { lat: string; lon: string; display_name: string }) => ({
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      display_name: item.display_name
    }));
  } catch (error) {
    console.error('Forward geocode error:', error);
    return [];
  }
}

export default function LocationPicker({
  label,
  value,
  onChange,
  placeholder = 'Search for a location...',
  useCurrentLocation = false,
  icon: iconEmoji = '📍'
}: LocationPickerProps) {
  const [showMap, setShowMap] = useState(false);
  const [searchValue, setSearchValue] = useState(value?.address || '');
  const [mapCenter, setMapCenter] = useState(defaultCenter);
  const [markerPosition, setMarkerPosition] = useState<{ lat: number; lng: number } | null>(
    value ? { lat: value.lat, lng: value.lng } : null
  );
  const [searchResults, setSearchResults] = useState<Array<{ lat: number; lng: number; display_name: string }>>([]);
  const [showResults, setShowResults] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Get current location on mount if requested
  useEffect(() => {
    if (useCurrentLocation && navigator.geolocation && !value) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          
          setMapCenter({ lat, lng });
          setMarkerPosition({ lat, lng });
          
          // Reverse geocode to get address
          const address = await reverseGeocode(lat, lng);
          const loc: Location = {
            lat,
            lng,
            address,
            name: 'Current Location'
          };
          onChange(loc);
          setSearchValue(address);
        },
        (error) => {
          console.error('Error getting location:', error);
        },
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
      );
    }
  }, [useCurrentLocation]);

  // Update search value when value prop changes
  useEffect(() => {
    if (value?.address && value.address !== searchValue) {
      setSearchValue(value.address);
    }
  }, [value?.address]);

  // Handle search input with debounce
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const query = e.target.value;
    setSearchValue(query);
    setShowResults(true);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (query.length >= 3) {
      searchTimeoutRef.current = setTimeout(async () => {
        setIsLoading(true);
        const results = await forwardGeocode(query);
        setSearchResults(results);
        setIsLoading(false);
      }, 500);
    } else {
      setSearchResults([]);
    }
  };

  // Handle selecting a search result
  const handleSelectResult = (result: { lat: number; lng: number; display_name: string }) => {
    const loc: Location = {
      lat: result.lat,
      lng: result.lng,
      address: result.display_name,
      name: result.display_name.split(',')[0]
    };
    onChange(loc);
    setSearchValue(result.display_name);
    setMapCenter({ lat: result.lat, lng: result.lng });
    setMarkerPosition({ lat: result.lat, lng: result.lng });
    setShowResults(false);
    setSearchResults([]);
  };

  // Handle map click
  const handleMapClick = async (lat: number, lng: number) => {
    setMarkerPosition({ lat, lng });
    const address = await reverseGeocode(lat, lng);
    const loc: Location = {
      lat,
      lng,
      address,
      name: address.split(',')[0]
    };
    onChange(loc);
    setSearchValue(address);
  };

  // Get current location
  const useMyLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          
          setMapCenter({ lat, lng });
          setMarkerPosition({ lat, lng });
          
          const address = await reverseGeocode(lat, lng);
          const loc: Location = {
            lat,
            lng,
            address,
            name: 'Current Location'
          };
          onChange(loc);
          setSearchValue(address);
        },
        (error) => {
          console.error('Error getting location:', error);
        }
      );
    }
  };

  return (
    <div className="location-picker" style={{ marginBottom: '16px' }}>
      <label className="form-label">{label}</label>
      
      <div className="location-input-wrapper" style={{ position: 'relative' }}>
        <span className="location-icon" style={{ 
          position: 'absolute', 
          left: '12px', 
          top: '50%', 
          transform: 'translateY(-50%)',
          zIndex: 1
        }}>
          {iconEmoji}
        </span>
        <input
          ref={inputRef}
          type="text"
          className="form-input"
          value={searchValue}
          onChange={handleSearchChange}
          onFocus={() => setShowResults(true)}
          onBlur={() => setTimeout(() => setShowResults(false), 200)}
          placeholder={placeholder}
          style={{ paddingLeft: '40px' }}
        />
        
        {/* Search results dropdown */}
        {showResults && searchResults.length > 0 && (
          <div className="search-results" style={{
            position: 'absolute',
            top: '100%',
            left: 0,
            right: 0,
            background: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
            zIndex: 1000,
            maxHeight: '200px',
            overflowY: 'auto'
          }}>
            {searchResults.map((result, index) => (
              <div
                key={index}
                className="search-result-item"
                onClick={() => handleSelectResult(result)}
                style={{
                  padding: '10px 12px',
                  cursor: 'pointer',
                  borderBottom: index < searchResults.length - 1 ? '1px solid #f3f4f6' : 'none',
                  fontSize: '13px',
                  color: '#374151'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.background = '#f9fafb')}
                onMouseLeave={(e) => (e.currentTarget.style.background = 'white')}
              >
                📍 {result.display_name}
              </div>
            ))}
          </div>
        )}
        
        {isLoading && (
          <div style={{
            position: 'absolute',
            right: '12px',
            top: '50%',
            transform: 'translateY(-50%)'
          }}>
            <div className="spinner" style={{ width: '16px', height: '16px' }}></div>
          </div>
        )}
      </div>

      {/* Action buttons */}
      <div className="location-actions" style={{ 
        display: 'flex', 
        gap: '8px', 
        marginTop: '8px' 
      }}>
        <button
          type="button"
          className="btn-secondary"
          onClick={useMyLocation}
          style={{ flex: 1, padding: '8px', fontSize: '12px' }}
        >
          📍 Use My Location
        </button>
        <button
          type="button"
          className="btn-secondary"
          onClick={() => setShowMap(!showMap)}
          style={{ flex: 1, padding: '8px', fontSize: '12px' }}
        >
          🗺️ {showMap ? 'Hide Map' : 'Pick on Map'}
        </button>
      </div>

      {/* Map */}
      {showMap && (
        <div style={{ 
          marginTop: '12px', 
          borderRadius: '12px', 
          overflow: 'hidden',
          border: '1px solid #e5e7eb'
        }}>
          <MapContainer
            center={[mapCenter.lat, mapCenter.lng]}
            zoom={14}
            style={{ height: '250px', width: '100%' }}
          >
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <MapClickHandler onLocationSelect={handleMapClick} />
            <MapRecenter center={mapCenter} />
            {markerPosition && (
              <Marker position={[markerPosition.lat, markerPosition.lng]} />
            )}
          </MapContainer>
          <p style={{ 
            fontSize: '11px', 
            color: '#6b7280', 
            padding: '8px', 
            margin: 0,
            background: '#f9fafb',
            textAlign: 'center'
          }}>
            Click on the map to select location
          </p>
        </div>
      )}
    </div>
  );
}
