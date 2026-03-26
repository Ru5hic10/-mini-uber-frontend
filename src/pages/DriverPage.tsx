import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { updateDriverLocation, getDriverEarnings } from '../services/api';
import Button from '../components/ui/Button';
import Card from '../components/ui/Card';
import '../components/styles/driver.css';

const MOCKUP_LOCATIONS = [
  { name: 'Downtown', lat: 40.7128, lng: -74.0060 },
  { name: 'Airport', lat: 40.6413, lng: -73.7781 },
  { name: 'Central Park', lat: 40.7829, lng: -73.9654 }
];

export default function DriverPage() {
  const navigate = useNavigate();
  const { auth, logout } = useAuth();
  const [currentLocation, setCurrentLocation] = useState(MOCKUP_LOCATIONS[0].name);
  const [isOnline, setIsOnline] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [earnings, setEarnings] = useState({ totalEarnings: 0, ridesCompleted: 0, rating: 0 });

  if (!auth.token) {
    navigate('/login');
    return null;
  }

  const handleGoOnline = async () => {
    setError('');
    setLoading(true);

    try {
      const location = MOCKUP_LOCATIONS.find((l) => l.name === currentLocation);
      if (!location) throw new Error('Invalid location');

      await updateDriverLocation({
        driverId: auth.userId!,
        latitude: location.lat,
        longitude: location.lng
      });

      setIsOnline(true);
      // Fetch earnings
      const earningsData = await getDriverEarnings(auth.userId!);
      setEarnings(earningsData || { totalEarnings: 0, ridesCompleted: 0, rating: 0 });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to go online');
      setIsOnline(false);
    } finally {
      setLoading(false);
    }
  };

  const handleOffline = () => {
    setIsOnline(false);
  };

  return (
    <div className="page">
      <header className="header">
        <h1>🚗 Driver Dashboard</h1>
        <div className="header-actions">
          <span className="status-badge" style={{ background: isOnline ? '#10b981' : '#ef4444' }}>
            {isOnline ? '🟢 Online' : '🔴 Offline'}
          </span>
          <button onClick={logout} className="logout-btn">
            Logout
          </button>
        </div>
      </header>

      <div className="page-content">
        <div className="driver-grid">
          <Card title="Driver Status">
            {error && <div className="error-banner">{error}</div>}

            <div className="status-info">
              <p><strong>ID:</strong> {auth.userId}</p>
              <p><strong>Status:</strong> {isOnline ? '🟢 Online' : '🔴 Offline'}</p>
              <p><strong>Current Location:</strong> {currentLocation}</p>
            </div>

            {!isOnline ? (
              <div className="location-selector">
                <label className="field">
                  <span className="field-label">Select Location</span>
                  <select
                    className="field-input"
                    value={currentLocation}
                    onChange={(e) => setCurrentLocation(e.target.value)}
                  >
                    {MOCKUP_LOCATIONS.map((loc) => (
                      <option key={loc.name}>{loc.name}</option>
                    ))}
                  </select>
                </label>

                <Button block variant="primary" onClick={handleGoOnline} disabled={loading}>
                  {loading ? 'Going Online...' : '🟢 Go Online'}
                </Button>
              </div>
            ) : (
              <Button block variant="outline" onClick={handleOffline}>
                🔴 Go Offline
              </Button>
            )}
          </Card>

          <Card title="Earnings & Stats">
            <div className="stats-grid">
              <div className="stat">
                <div className="stat-value">₹{earnings.totalEarnings}</div>
                <div className="stat-label">Total Earnings</div>
              </div>
              <div className="stat">
                <div className="stat-value">{earnings.ridesCompleted}</div>
                <div className="stat-label">Rides Completed</div>
              </div>
              <div className="stat">
                <div className="stat-value">⭐ {earnings.rating?.toFixed(1) || 'N/A'}</div>
                <div className="stat-label">Rating</div>
              </div>
            </div>

            {isOnline && (
              <div style={{ marginTop: '20px', padding: '15px', background: '#fef3c7', borderRadius: '8px' }}>
                <p style={{ margin: 0, fontSize: '14px', color: '#92400e' }}>
                  ✓ You are online and available for rides
                </p>
              </div>
            )}
          </Card>
        </div>

        {isOnline && (
          <Card title="Available Rides">
            <div style={{ textAlign: 'center', padding: '40px', color: '#666' }}>
              <p>No available rides at the moment</p>
              <p style={{ fontSize: '12px', marginTop: '10px' }}>
                Checking for new requests...
              </p>
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
