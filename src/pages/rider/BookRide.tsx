import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useNotifications } from '../../context/NotificationContext';
import Layout from '../../components/layout/Layout';
import { Ride, NearbyDriver } from '../../types';
import { requestRide, getNearbyDrivers, getRide, cancelRide, calculateDistance } from '../../services/api';
import websocketService, { RideUpdateMessage } from '../../services/websocket';
import toast from '../../utils/toast';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import { PaymentModal } from '../../components/payment/PaymentForm';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import '../../components/payment/payment.css';
import './rider.css';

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

// Custom icons for pickup (green) and destination (red)
const PickupIcon = L.icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

const DestinationIcon = L.icon({
  iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41]
});

L.Marker.prototype.options.icon = DefaultIcon;

// Location interface
interface Location {
  lat: number;
  lng: number;
  address: string;
  name?: string;
}

// Reverse geocode using OpenStreetMap Nominatim
async function reverseGeocode(lat: number, lng: number): Promise<string> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`,
      { headers: { 'User-Agent': 'MiniUber/1.0' } }
    );
    const data = await response.json();
    return data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  } catch (error) {
    return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
  }
}

// Forward geocode using OpenStreetMap Nominatim
async function forwardGeocode(query: string): Promise<Array<{ lat: number; lng: number; display_name: string }>> {
  try {
    const response = await fetch(
      `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&limit=5`,
      { headers: { 'User-Agent': 'MiniUber/1.0' } }
    );
    const data = await response.json();
    return data.map((item: { lat: string; lon: string; display_name: string }) => ({
      lat: parseFloat(item.lat),
      lng: parseFloat(item.lon),
      display_name: item.display_name
    }));
  } catch (error) {
    return [];
  }
}

const PRESET_LOCATIONS = [
  { name: 'Times Square', address: 'Manhattan, NY 10036', lat: 40.7580, lng: -73.9855 },
  { name: 'Central Park', address: 'New York, NY 10024', lat: 40.7829, lng: -73.9654 },
  { name: 'JFK Airport', address: 'Queens, NY 11430', lat: 40.6413, lng: -73.7781 },
  { name: 'Brooklyn Bridge', address: 'New York, NY 10038', lat: 40.7061, lng: -73.9969 },
  { name: 'Empire State Building', address: '350 5th Ave, NY 10118', lat: 40.7484, lng: -73.9857 },
];

const RIDE_OPTIONS = [
  { id: 'economy', name: 'UberX', icon: '🚗', desc: 'Affordable, everyday rides', multiplier: 1.0, time: '3 min' },
  { id: 'comfort', name: 'Comfort', icon: '🚙', desc: 'Newer cars with extra legroom', multiplier: 1.3, time: '5 min' },
  { id: 'xl', name: 'UberXL', icon: '🚐', desc: 'Affordable rides for groups up to 6', multiplier: 1.5, time: '7 min' },
  { id: 'premium', name: 'Black', icon: '🚘', desc: 'Premium rides in luxury cars', multiplier: 2.0, time: '10 min' },
];

export default function BookRide() {
  const navigate = useNavigate();
  const location = useLocation();
  const { auth } = useAuth();
  const { addNotification } = useNotifications();
  
  const [step, setStep] = useState<'location' | 'options' | 'searching' | 'matched' | 'riding'>('location');
  const [pickupLocation, setPickupLocation] = useState<Location | null>(null);
  const [destinationLocation, setDestinationLocation] = useState<Location | null>(null);
  const [selectedOption, setSelectedOption] = useState(RIDE_OPTIONS[0].id);
  const [nearbyDrivers, setNearbyDrivers] = useState<NearbyDriver[]>([]);
  const [currentRide, setCurrentRide] = useState<Ride | null>(null);
  const [loading, setLoading] = useState(false);
  const [useLeafletMaps, setUseLeafletMaps] = useState(true);
  
  // Map selection mode: null = view only, 'pickup' = selecting pickup, 'destination' = selecting destination
  const [mapSelectionMode, setMapSelectionMode] = useState<'pickup' | 'destination' | null>(null);
  const [mapCenter, setMapCenter] = useState({ lat: 40.7128, lng: -74.0060 });
  
  // Search state
  const [pickupSearch, setPickupSearch] = useState('');
  const [destinationSearch, setDestinationSearch] = useState('');
  const [searchResults, setSearchResults] = useState<Array<{ lat: number; lng: number; display_name: string }>>([]);
  const [activeSearchField, setActiveSearchField] = useState<'pickup' | 'destination' | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const searchTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  
  // Track which status we've already shown toast for (prevents repeated toasts)
  const lastToastedStatusRef = useRef<string | null>(null);
  
  // Payment state
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentCompleted, setPaymentCompleted] = useState(false);

  // Fetch nearby drivers
  useEffect(() => {
    const fetchDrivers = async () => {
      try {
        if (pickupLocation) {
          const drivers = await getNearbyDrivers({
            latitude: pickupLocation.lat,
            longitude: pickupLocation.lng,
            radiusKm: 5
          });
          setNearbyDrivers(drivers as NearbyDriver[]);
        }
      } catch (err) {
        console.error('Failed to fetch drivers:', err);
      }
    };
    fetchDrivers();
  }, [pickupLocation]);

  // Poll ride status when searching/riding
  // Also subscribe to WebSocket for real-time updates
  useEffect(() => {
    if (!currentRide) return;
    
    // Subscribe to WebSocket updates for this ride
    const unsubscribe = websocketService.subscribeToRide(currentRide.id, (msg: RideUpdateMessage) => {
      console.log('Received WebSocket update:', msg);
      // Refresh ride data when we get a WebSocket update
      getRide(currentRide.id).then((updatedRide) => {
        setCurrentRide(updatedRide);
        handleRideStatusChange(updatedRide);
      }).catch(console.error);
    });
    
    // Also poll as fallback if WebSocket isn't connected
    const pollInterval = setInterval(async () => {
      try {
        const updatedRide = await getRide(currentRide.id);
        setCurrentRide(updatedRide);
        handleRideStatusChange(updatedRide);
      } catch (err) {
        console.error('Failed to poll ride:', err);
      }
    }, 3000);

    return () => {
      unsubscribe();
      clearInterval(pollInterval);
    };
  }, [currentRide?.id, navigate]);
  
  const handleRideStatusChange = (updatedRide: Ride) => {
    // Prevent showing toast/notification multiple times for the same status
    const statusKey = `${updatedRide.id}_${updatedRide.status}`;
    const alreadyToasted = lastToastedStatusRef.current === statusKey;
    
    if (updatedRide.status === 'ACCEPTED' || updatedRide.status === 'DRIVER_ARRIVED') {
      setStep('matched');
      // Show notification and toast when driver accepts (only once)
      if (updatedRide.status === 'ACCEPTED' && !alreadyToasted) {
        lastToastedStatusRef.current = statusKey;
        toast.ride.accepted();
        addNotification({
          type: 'ride_accepted',
          title: '✅ Driver Accepted!',
          message: `${updatedRide.driverName || 'Your driver'} is on the way to pick you up!`,
          data: { rideId: updatedRide.id }
        });
      }
    } else if (updatedRide.status === 'IN_PROGRESS' || updatedRide.status === 'STARTED') {
      setStep('riding');
      // Show "Enjoy your ride" message to rider (only once)
      if (!alreadyToasted) {
        lastToastedStatusRef.current = statusKey;
        toast.ride.startedForRider();
        addNotification({
          type: 'ride_started',
          title: '🚗 Ride Started!',
          message: 'Your ride has started. Enjoy your trip!',
          data: { rideId: updatedRide.id }
        });
      }
    } else if (updatedRide.status === 'COMPLETED') {
      if (!alreadyToasted) {
        lastToastedStatusRef.current = statusKey;
        addNotification({
          type: 'ride_completed',
          title: '🎉 Ride Completed!',
          message: `Your ride to ${updatedRide.destination} is complete. Thanks for riding!`,
          data: { rideId: updatedRide.id }
        });
      }
      // Pass paymentCompleted state to RideComplete page
      navigate('/ride-complete', { 
        state: { 
          ride: updatedRide,
          paymentCompleted: paymentCompleted 
        } 
      });
    } else if (updatedRide.status === 'CANCELLED') {
      setStep('location');
      setCurrentRide(null);
      if (!alreadyToasted) {
        lastToastedStatusRef.current = statusKey;
        toast.ride.cancelled();
      }
    }
  };

  const handleConfirmPickup = () => {
    if (!destinationLocation) {
      toast.showWarning('Please select a destination');
      return;
    }
    if (!pickupLocation) {
      toast.showWarning('Please select a pickup location');
      return;
    }
    setStep('options');
  };

  const handleRequestRide = async () => {
    // Validate max distance (30 km limit)
    if (pickupLocation && destinationLocation) {
      const distance = calculateDistance(
        pickupLocation.lat,
        pickupLocation.lng,
        destinationLocation.lat,
        destinationLocation.lng
      );
      if (distance > 30) {
        toast.showWarning(`Distance of ${distance.toFixed(1)} km exceeds maximum limit of 30 km. Please choose a closer destination.`);
        return;
      }
    }
    
    setLoading(true);
    
    try {
      const ride = await requestRide({
        riderId: auth.userId!,
        pickup: pickupLocation?.address || 'Pickup Location',
        destination: destinationLocation?.address || 'Destination',
        pickupLatitude: pickupLocation?.lat,
        pickupLongitude: pickupLocation?.lng,
        destinationLatitude: destinationLocation?.lat,
        destinationLongitude: destinationLocation?.lng,
      });
      
      setCurrentRide(ride);
      setStep('searching');
      toast.ride.requested();
    } catch (err) {
      toast.ride.error(err instanceof Error ? err.message : 'Failed to request ride');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRide = async () => {
    if (!currentRide) return;
    
    try {
      await cancelRide(currentRide.id);
      setCurrentRide(null);
      setStep('location');
      toast.ride.cancelled();
    } catch (err) {
      toast.ride.error(err instanceof Error ? err.message : 'Failed to cancel ride');
    }
  };

  const selectedRideOption = RIDE_OPTIONS.find(o => o.id === selectedOption)!;

  // Map click handler component
  function MapClickHandler() {
    useMapEvents({
      click: async (e) => {
        if (!mapSelectionMode) return;
        
        const { lat, lng } = e.latlng;
        const address = await reverseGeocode(lat, lng);
        const loc: Location = {
          lat,
          lng,
          address,
          name: address.split(',')[0]
        };
        
        if (mapSelectionMode === 'pickup') {
          setPickupLocation(loc);
          setPickupSearch(address);
        } else {
          setDestinationLocation(loc);
          setDestinationSearch(address);
        }
        
        // Clear selection mode after picking
        setMapSelectionMode(null);
      },
    });
    return null;
  }

  // Component to recenter map
  function MapRecenter({ center }: { center: { lat: number; lng: number } }) {
    const map = useMap();
    useEffect(() => {
      map.setView([center.lat, center.lng], 14);
    }, [center.lat, center.lng, map]);
    return null;
  }

  // Handle search input
  const handleSearchChange = (field: 'pickup' | 'destination', query: string) => {
    if (field === 'pickup') {
      setPickupSearch(query);
    } else {
      setDestinationSearch(query);
    }
    setActiveSearchField(field);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    if (query.length >= 3) {
      searchTimeoutRef.current = setTimeout(async () => {
        setIsSearching(true);
        const results = await forwardGeocode(query);
        setSearchResults(results);
        setIsSearching(false);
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
    
    if (activeSearchField === 'pickup') {
      setPickupLocation(loc);
      setPickupSearch(result.display_name);
    } else {
      setDestinationLocation(loc);
      setDestinationSearch(result.display_name);
    }
    
    setMapCenter({ lat: result.lat, lng: result.lng });
    setSearchResults([]);
    setActiveSearchField(null);
  };

  // Get current location
  const useMyLocation = (field: 'pickup' | 'destination') => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;
          
          const address = await reverseGeocode(lat, lng);
          const loc: Location = {
            lat,
            lng,
            address,
            name: 'Current Location'
          };
          
          if (field === 'pickup') {
            setPickupLocation(loc);
            setPickupSearch(address);
          } else {
            setDestinationLocation(loc);
            setDestinationSearch(address);
          }
          
          setMapCenter({ lat, lng });
        },
        (error) => {
          console.error('Error getting location:', error);
          toast.showError('Could not get your location');
        }
      );
    }
  };

  // Calculate map center based on selected locations
  const displayCenter = pickupLocation 
    ? { lat: pickupLocation.lat, lng: pickupLocation.lng }
    : destinationLocation 
      ? { lat: destinationLocation.lat, lng: destinationLocation.lng }
      : mapCenter;

  return (
    <Layout title="Book a Ride" subtitle="Choose your pickup and destination">
      {/* Single Interactive Map */}
      <div style={{ 
        height: mapSelectionMode ? '300px' : '200px', 
        borderRadius: '16px', 
        overflow: 'hidden', 
        marginBottom: '16px',
        border: mapSelectionMode ? '3px solid #06C167' : '1px solid #e5e7eb',
        transition: 'all 0.3s ease',
        position: 'relative',
        zIndex: 1  /* Keep map below navbar */
      }}>
        {/* Selection Mode Banner */}
        {mapSelectionMode && (
          <div style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            background: mapSelectionMode === 'pickup' ? '#06C167' : '#ef4444',
            color: 'white',
            padding: '10px 16px',
            zIndex: 10,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            fontWeight: 600
          }}>
            <span>
              {mapSelectionMode === 'pickup' ? '📍 Tap map to select PICKUP location' : '🎯 Tap map to select DESTINATION'}
            </span>
            <button 
              onClick={() => setMapSelectionMode(null)}
              style={{ 
                background: 'rgba(255,255,255,0.2)', 
                border: 'none', 
                color: 'white', 
                padding: '4px 12px', 
                borderRadius: '4px',
                cursor: 'pointer'
              }}
            >
              Cancel
            </button>
          </div>
        )}
        
        <MapContainer
          center={[displayCenter.lat, displayCenter.lng]}
          zoom={14}
          style={{ height: '100%', width: '100%', zIndex: 1 }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <MapClickHandler />
          <MapRecenter center={displayCenter} />
          
          {/* Pickup marker (green) */}
          {pickupLocation && (
            <Marker 
              position={[pickupLocation.lat, pickupLocation.lng]} 
              icon={PickupIcon}
            />
          )}
          
          {/* Destination marker (red) */}
          {destinationLocation && (
            <Marker 
              position={[destinationLocation.lat, destinationLocation.lng]} 
              icon={DestinationIcon}
            />
          )}
        </MapContainer>
        
        {/* Location summary overlay */}
        {!mapSelectionMode && (pickupLocation || destinationLocation) && (
          <div style={{
            position: 'absolute',
            bottom: '8px',
            left: '8px',
            right: '8px',
            background: 'rgba(255,255,255,0.95)',
            padding: '8px 12px',
            borderRadius: '8px',
            fontSize: '12px',
            fontWeight: 500,
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            zIndex: 1000,
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <div>
              {pickupLocation && (
                <span style={{ color: '#06C167' }}>
                  📍 {pickupLocation.name || pickupLocation.address?.split(',')[0]}
                </span>
              )}
              {pickupLocation && destinationLocation && (
                <span style={{ margin: '0 8px', color: '#9ca3af' }}>→</span>
              )}
              {destinationLocation && (
                <span style={{ color: '#ef4444' }}>
                  🎯 {destinationLocation.name || destinationLocation.address?.split(',')[0]}
                </span>
              )}
            </div>
            {nearbyDrivers.length > 0 && (
              <span style={{ color: '#06C167', fontSize: '11px' }}>{nearbyDrivers.length} drivers nearby</span>
            )}
          </div>
        )}
      </div>

      {/* Location Selection Step */}
      {step === 'location' && (
        <div className="content-card">
          <div className="content-card-body">
            {/* Toggle between Map and Preset locations */}
            <div className="location-mode-toggle" style={{ marginBottom: '16px', display: 'flex', gap: '8px' }}>
              <button 
                className={`btn-secondary ${useLeafletMaps ? 'active' : ''}`}
                onClick={() => setUseLeafletMaps(true)}
                style={{ flex: 1, padding: '8px', fontSize: '13px' }}
              >
                🗺️ Use Map
              </button>
              <button 
                className={`btn-secondary ${!useLeafletMaps ? 'active' : ''}`}
                onClick={() => setUseLeafletMaps(false)}
                style={{ flex: 1, padding: '8px', fontSize: '13px' }}
              >
                📋 Preset Locations
              </button>
            </div>

            {useLeafletMaps ? (
              <>
                {/* Pickup Location Input */}
                <div className="form-group" style={{ marginBottom: '16px', position: 'relative' }}>
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: '#06C167' }}>📍</span> Pickup Location
                    {pickupLocation && <span style={{ color: '#06C167', fontSize: '12px' }}>✓</span>}
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      className="form-input"
                      value={pickupSearch}
                      onChange={(e) => handleSearchChange('pickup', e.target.value)}
                      onFocus={() => setActiveSearchField('pickup')}
                      placeholder="Search pickup location..."
                      style={{ flex: 1 }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => useMyLocation('pickup')}
                      style={{ flex: 1, padding: '8px', fontSize: '12px' }}
                    >
                      📍 My Location
                    </button>
                    <button
                      type="button"
                      className={`btn-secondary ${mapSelectionMode === 'pickup' ? 'active' : ''}`}
                      onClick={() => setMapSelectionMode(mapSelectionMode === 'pickup' ? null : 'pickup')}
                      style={{ 
                        flex: 1, 
                        padding: '8px', 
                        fontSize: '12px',
                        background: mapSelectionMode === 'pickup' ? '#06C167' : undefined,
                        color: mapSelectionMode === 'pickup' ? 'white' : undefined
                      }}
                    >
                      🗺️ Pick on Map
                    </button>
                  </div>
                  
                  {/* Search Results Dropdown for Pickup */}
                  {activeSearchField === 'pickup' && searchResults.length > 0 && (
                    <div style={{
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
                      overflowY: 'auto',
                      marginTop: '4px'
                    }}>
                      {searchResults.map((result, index) => (
                        <div
                          key={index}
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
                </div>

                {/* Destination Location Input */}
                <div className="form-group" style={{ position: 'relative' }}>
                  <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span style={{ color: '#ef4444' }}>🎯</span> Destination
                    {destinationLocation && <span style={{ color: '#06C167', fontSize: '12px' }}>✓</span>}
                  </label>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <input
                      type="text"
                      className="form-input"
                      value={destinationSearch}
                      onChange={(e) => handleSearchChange('destination', e.target.value)}
                      onFocus={() => setActiveSearchField('destination')}
                      placeholder="Where to?"
                      style={{ flex: 1 }}
                    />
                  </div>
                  <div style={{ display: 'flex', gap: '8px', marginTop: '8px' }}>
                    <button
                      type="button"
                      className="btn-secondary"
                      onClick={() => useMyLocation('destination')}
                      style={{ flex: 1, padding: '8px', fontSize: '12px' }}
                    >
                      📍 My Location
                    </button>
                    <button
                      type="button"
                      className={`btn-secondary ${mapSelectionMode === 'destination' ? 'active' : ''}`}
                      onClick={() => setMapSelectionMode(mapSelectionMode === 'destination' ? null : 'destination')}
                      style={{ 
                        flex: 1, 
                        padding: '8px', 
                        fontSize: '12px',
                        background: mapSelectionMode === 'destination' ? '#ef4444' : undefined,
                        color: mapSelectionMode === 'destination' ? 'white' : undefined
                      }}
                    >
                      🗺️ Pick on Map
                    </button>
                  </div>
                  
                  {/* Search Results Dropdown for Destination */}
                  {activeSearchField === 'destination' && searchResults.length > 0 && (
                    <div style={{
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
                      overflowY: 'auto',
                      marginTop: '4px'
                    }}>
                      {searchResults.map((result, index) => (
                        <div
                          key={index}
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
                          🎯 {result.display_name}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
                
                {isSearching && (
                  <div style={{ textAlign: 'center', padding: '8px', color: '#6b7280', fontSize: '12px' }}>
                    Searching...
                  </div>
                )}
              </>
            ) : (
              <>
                {/* Preset Locations Dropdown */}
                <div className="form-group">
                  <label className="form-label">Pickup Location</label>
                  <div className="form-input-icon">
                    <span className="icon">📍</span>
                    <select 
                      className="form-input"
                      value={pickupLocation?.address || ''}
                      onChange={(e) => {
                        const loc = PRESET_LOCATIONS.find(l => l.address === e.target.value);
                        if (loc) setPickupLocation({ ...loc });
                      }}
                    >
                      <option value="">Select pickup...</option>
                      {PRESET_LOCATIONS.map((loc) => (
                        <option key={loc.name} value={loc.address}>
                          {loc.name} - {loc.address}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Destination</label>
                  <div className="form-input-icon">
                    <span className="icon">🎯</span>
                    <select 
                      className="form-input"
                      value={destinationLocation?.address || ''}
                      onChange={(e) => {
                        const loc = PRESET_LOCATIONS.find(l => l.address === e.target.value);
                        if (loc) setDestinationLocation({ ...loc });
                      }}
                    >
                      <option value="">Select destination...</option>
                      {PRESET_LOCATIONS.filter(l => l.address !== pickupLocation?.address).map((loc) => (
                        <option key={loc.name} value={loc.address}>
                          {loc.name} - {loc.address}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </>
            )}

            <button 
              className="btn-primary w-full"
              style={{ marginTop: '16px' }}
              onClick={handleConfirmPickup}
              disabled={!destinationLocation || !pickupLocation}
            >
              Confirm Locations
            </button>
          </div>
        </div>
      )}

      {/* Ride Options Step */}
      {step === 'options' && (
        <div className="content-card">
          <div className="content-card-header">
            <h3 className="content-card-title">Choose a ride</h3>
            <button className="see-all-btn" onClick={() => setStep('location')}>
              ← Back
            </button>
          </div>
          <div className="content-card-body">
            <div className="ride-route-summary">
              <div className="route-summary-item">
                <span className="route-dot-small green"></span>
                <span>{pickupLocation?.name || pickupLocation?.address || 'Pickup'}</span>
              </div>
              <div className="route-summary-item">
                <span className="route-dot-small black"></span>
                <span>{destinationLocation?.name || destinationLocation?.address || 'Destination'}</span>
              </div>
            </div>

            <div className="ride-options">
              {RIDE_OPTIONS.map((option) => (
                <div 
                  key={option.id}
                  className={`ride-option ${selectedOption === option.id ? 'selected' : ''}`}
                  onClick={() => setSelectedOption(option.id)}
                >
                  <span className="ride-option-icon">{option.icon}</span>
                  <div className="ride-option-info">
                    <div className="ride-option-name">{option.name}</div>
                    <div className="ride-option-desc">{option.desc}</div>
                  </div>
                  <div className="ride-option-pricing">
                    <div className="ride-option-time">{option.time}</div>
                  </div>
                </div>
              ))}
            </div>

            <button 
              className="btn-primary w-full"
              onClick={handleRequestRide}
              disabled={loading}
            >
              {loading ? 'Requesting...' : `Request ${selectedRideOption.name}`}
            </button>
          </div>
        </div>
      )}

      {/* Searching for Driver */}
      {step === 'searching' && (
        <div className="content-card">
          <div className="content-card-body text-center">
            <div className="searching-animation">
              <div className="spinner spinner-lg"></div>
            </div>
            <h3 style={{ marginTop: '24px', marginBottom: '8px' }}>Looking for drivers...</h3>
            <p className="text-secondary">This usually takes less than a minute</p>
            
            <button 
              className="btn-secondary"
              style={{ marginTop: '24px' }}
              onClick={handleCancelRide}
            >
              Cancel Request
            </button>
          </div>
        </div>
      )}

      {/* Driver Matched */}
      {(step === 'matched' || step === 'riding') && currentRide && (
        <div className="active-ride-card">
          {/* Enjoy your ride banner - only when riding */}
          {step === 'riding' && (
            <div style={{
              background: 'linear-gradient(135deg, #06C167 0%, #05a858 100%)',
              color: 'white',
              padding: '16px 20px',
              borderRadius: '12px',
              marginBottom: '16px',
              textAlign: 'center',
              boxShadow: '0 4px 12px rgba(6, 193, 103, 0.3)'
            }}>
              <div style={{ fontSize: '24px', marginBottom: '4px' }}>🚗</div>
              <div style={{ fontSize: '18px', fontWeight: 600 }}>Ride Started!</div>
              <div style={{ fontSize: '14px', opacity: 0.9, marginTop: '4px' }}>Enjoy your trip! 🎉</div>
            </div>
          )}

          <div className="active-ride-header">
            <div className="active-ride-status">
              <span className="status-dot"></span>
              <span>
                {step === 'matched' ? 'Driver is on the way' : 'Ride in progress'}
              </span>
            </div>
            {currentRide.fare && <span className="ride-fare-display">₹{currentRide.fare}</span>}
          </div>

          <div className="active-ride-route">
            <div className="route-line">
              <div className="route-dot"></div>
              <div className="route-line-connector"></div>
              <div className="route-dot destination"></div>
            </div>
            <div className="route-details">
              <div className="route-point">
                <div className="route-label">PICKUP</div>
                <div className="route-address">{currentRide.pickup}</div>
              </div>
              <div className="route-point">
                <div className="route-label">DROP-OFF</div>
                <div className="route-address">{currentRide.destination}</div>
              </div>
            </div>
          </div>

          <div className="active-ride-driver">
            <div className="driver-avatar">🧑</div>
            <div className="driver-info">
              <div className="driver-name">{currentRide.driverName || 'Finding driver...'}</div>
              <div className="driver-vehicle">
                {currentRide.vehicleType || 'Vehicle'} • {currentRide.vehicleNumber || '---'}
              </div>
              {currentRide.vehicleModel && (
                <div className="driver-vehicle-model">{currentRide.vehicleModel}</div>
              )}
            </div>
            <div className="driver-rating">
              ⭐ {currentRide.driverRating?.toFixed(1) || '4.8'}
            </div>
            <div className="driver-actions">
              {currentRide.driverPhone ? (
                <a href={`tel:${currentRide.driverPhone}`} className="driver-action-btn" title="Call driver">📞</a>
              ) : (
                <button className="driver-action-btn" title="Call driver" disabled>📞</button>
              )}
              <button className="driver-action-btn" title="Message driver">💬</button>
            </div>
          </div>

          {/* Pay Now Button - Show during ride */}
          {step === 'riding' && currentRide.fare && !paymentCompleted && (
            <button 
              className="btn-primary w-full"
              style={{ marginTop: '16px', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}
              onClick={() => setShowPaymentModal(true)}
            >
              💳 Pay Now - ₹{currentRide.fare}
            </button>
          )}

          {/* Payment Completed Badge */}
          {paymentCompleted && (
            <div style={{
              marginTop: '16px',
              padding: '12px 16px',
              background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)',
              borderRadius: '12px',
              color: 'white',
              textAlign: 'center',
              fontWeight: 600
            }}>
              ✅ Payment Completed
            </div>
          )}

          {(step === 'matched' || step === 'riding') && (
            <button 
              className="btn-danger w-full"
              style={{ marginTop: '12px' }}
              onClick={handleCancelRide}
            >
              Cancel Ride
            </button>
          )}
        </div>
      )}

      {/* Payment Modal */}
      {currentRide && (
        <PaymentModal
          isOpen={showPaymentModal}
          rideId={String(currentRide.id)}
          amount={currentRide.fare || currentRide.estimatedFare || 40} // Minimum fare ₹40
          riderId={auth.userId || ''}
          driverId={currentRide.driverId}
          onSuccess={async (paymentId) => {
            setShowPaymentModal(false);
            setPaymentCompleted(true);
            toast.payment.success();
            // No need to update paymentStatus from frontend; backend will update after payment
          }}
          onCancel={() => setShowPaymentModal(false)}
        />
      )}

      {/* Nearby Drivers */}
      {step === 'location' && nearbyDrivers.length > 0 && (
        <div className="section" style={{ marginTop: '24px' }}>
          <h3 className="section-title">Drivers Near You</h3>
          <div className="drivers-list">
            {nearbyDrivers.slice(0, 3).map((driver, index) => (
              <div key={index} className="driver-card">
                <div className="driver-avatar">🧑</div>
                <div className="driver-info">
                  <div className="driver-name">{driver.name}</div>
                  <div className="driver-vehicle">{driver.vehicleType}</div>
                </div>
                <div className="driver-stats">
                  <div className="driver-rating">⭐ {driver.rating}</div>
                  <div className="driver-distance">{driver.distanceKm} km away</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </Layout>
  );
}
