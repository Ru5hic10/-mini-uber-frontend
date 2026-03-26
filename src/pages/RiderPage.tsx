import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getNearbyDrivers, requestRide, getRide, rateDriver } from '../services/api';
import Button from '../components/ui/Button';
import TextField from '../components/ui/TextField';
import Card from '../components/ui/Card';
import Modal from '../components/ui/Modal';
import { Ride } from '../types';
import '../components/styles/rides.css';

const MOCKUP_LOCATIONS = [
  { name: 'Downtown Station', lat: 40.7128, lng: -74.0060 },
  { name: 'Airport', lat: 40.6413, lng: -73.7781 },
  { name: 'Central Park', lat: 40.7829, lng: -73.9654 },
  { name: 'Times Square', lat: 40.7580, lng: -73.9855 }
];

export default function RiderPage() {
  const navigate = useNavigate();
  const { auth, logout } = useAuth();
  const [pickup, setPickup] = useState(MOCKUP_LOCATIONS[0].name);
  const [destination, setDestination] = useState(MOCKUP_LOCATIONS[1].name);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [currentRide, setCurrentRide] = useState<Ride | null>(null);
  const [nearbyDrivers, setNearbyDrivers] = useState<any[]>([]);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [driverRating, setDriverRating] = useState(5);
  const [ratingFeedback, setRatingFeedback] = useState('');

  if (!auth.token) {
    navigate('/login');
    return null;
  }

  const handleRequestRide = async () => {
    setError('');
    setLoading(true);

    try {
      const pickupLocation = MOCKUP_LOCATIONS.find((l) => l.name === pickup);
      if (!pickupLocation) throw new Error('Invalid pickup location');

      const ride = await requestRide({
        riderId: auth.userId!,
        pickup,
        destination
      });

      setCurrentRide(ride);

      // Simulate finding nearby drivers
      setTimeout(() => {
        setNearbyDrivers([
          { driverId: 'driver_1', name: 'John Driver', rating: 4.8, distance: 0.5 },
          { driverId: 'driver_2', name: 'Jane Smith', rating: 4.9, distance: 1.2 }
        ]);
      }, 1000);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to request ride');
    } finally {
      setLoading(false);
    }
  };

  const handleCancelRide = () => {
    setCurrentRide(null);
    setNearbyDrivers([]);
  };

  const handleCompleteRide = async () => {
    if (!currentRide) return;
    setShowRatingModal(true);
  };

  const submitRating = async () => {
    if (!currentRide) return;
    try {
      await rateDriver(currentRide.id, driverRating, ratingFeedback);
      setCurrentRide(null);
      setShowRatingModal(false);
      setDriverRating(5);
      setRatingFeedback('');
      alert('Thank you for rating!');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit rating');
    }
  };

  return (
    <div className="page">
      <header className="header">
        <h1>🧑 Rider Dashboard</h1>
        <div className="header-actions">
          <span className="user-id">{auth.userId}</span>
          <button onClick={logout} className="logout-btn">
            Logout
          </button>
        </div>
      </header>

      <div className="page-content">
        {!currentRide ? (
          <Card title="Request a Ride">
            <div className="map-placeholder">
              <div style={{ background: '#f0f0f0', borderRadius: '8px', height: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                🗺️ Map View (Pickup Location)
              </div>
            </div>

            <div className="ride-form" style={{ marginTop: '20px' }}>
              {error && <div className="error-banner">{error}</div>}

              <label className="field">
                <span className="field-label">Pickup Location</span>
                <select
                  className="field-input"
                  value={pickup}
                  onChange={(e) => setPickup(e.target.value)}
                >
                  {MOCKUP_LOCATIONS.map((loc) => (
                    <option key={loc.name}>{loc.name}</option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span className="field-label">Destination</span>
                <select
                  className="field-input"
                  value={destination}
                  onChange={(e) => setDestination(e.target.value)}
                >
                  {MOCKUP_LOCATIONS.map((loc) => (
                    <option key={loc.name}>{loc.name}</option>
                  ))}
                </select>
              </label>

              <Button block variant="primary" onClick={handleRequestRide} disabled={loading}>
                {loading ? 'Requesting...' : 'Request Ride'}
              </Button>
            </div>
          </Card>
        ) : (
          <Card title={`Ride #${currentRide.id}`}>
            <div className="ride-status">
              <p><strong>Status:</strong> {currentRide.status}</p>
              <p><strong>From:</strong> {pickup}</p>
              <p><strong>To:</strong> {destination}</p>

              {nearbyDrivers.length > 0 && (
                <div className="driver-list">
                  <h3>Available Drivers:</h3>
                  {nearbyDrivers.map((driver) => (
                    <div key={driver.driverId} className="driver-item">
                      <div className="driver-info">
                        <span className="driver-name">{driver.name}</span>
                        <span className="driver-rating">⭐ {driver.rating}</span>
                      </div>
                      <span className="driver-distance">{driver.distance} km away</span>
                    </div>
                  ))}
                </div>
              )}

              <div className="ride-actions">
                <Button
                  variant="primary"
                  onClick={handleCompleteRide}
                  style={{ marginBottom: '10px' }}
                >
                  Mark as Complete
                </Button>
                <Button variant="outline" onClick={handleCancelRide}>
                  Cancel Ride
                </Button>
              </div>
            </div>
          </Card>
        )}
      </div>

      <Modal isOpen={showRatingModal} title="Rate Your Driver" onClose={() => setShowRatingModal(false)}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <div>
            <label className="field-label">Rating (1-5 stars)</label>
            <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  onClick={() => setDriverRating(star)}
                  style={{
                    fontSize: '24px',
                    background: 'none',
                    border: 'none',
                    cursor: 'pointer',
                    opacity: star <= driverRating ? 1 : 0.3
                  }}
                >
                  ⭐
                </button>
              ))}
            </div>
          </div>

          <TextField
            label="Feedback (optional)"
            value={ratingFeedback}
            onChange={(e) => setRatingFeedback(e.target.value)}
            placeholder="Tell us about your experience..."
          />

          <div style={{ display: 'flex', gap: '10px' }}>
            <Button variant="primary" onClick={submitRating} style={{ flex: 1 }}>
              Submit Rating
            </Button>
            <Button variant="outline" onClick={() => setShowRatingModal(false)} style={{ flex: 1 }}>
              Skip
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
