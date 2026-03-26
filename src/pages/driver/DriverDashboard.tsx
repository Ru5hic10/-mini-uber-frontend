import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Layout from '../../components/layout/Layout';
import toast from '../../utils/toast';

// Format distance to 2 decimal places
const formatDistance = (distance: number | undefined): string => {
  if (distance === undefined || distance === null) return '--';
  return Number(distance).toFixed(2);
};
import { DriverEarnings, Ride } from '../../types';
import {
  getDriverEarnings,
  updateDriverAvailability,
  getDriverRides,
  getAvailableRides,
  acceptRide,
  getDriver
} from '../../services/api';
import { useNotifications } from '../../context/NotificationContext';
import websocketService from '../../services/websocket';
import './driver.css';

export default function DriverDashboard() {
  const navigate = useNavigate();
  const { auth, logout } = useAuth();
  const { addNotification } = useNotifications();
  const [isOnline, setIsOnline] = useState(false);
  const [acceptingRide, setAcceptingRide] = useState<string | null>(null);
  const [earnings, setEarnings] = useState<DriverEarnings>({
    totalEarnings: 0,
    todayEarnings: 0,
    weeklyEarnings: 0,
    monthlyEarnings: 0,
    ridesCompleted: 0,
    todayRides: 0,
    rating: 0
  });
  const [availableRides, setAvailableRides] = useState<Ride[]>([]);
  const [recentRides, setRecentRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);

  // Track previous ride count to detect new rides
  const [prevRideCount, setPrevRideCount] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [earningsData, rides, available, driverData] = await Promise.all([
          getDriverEarnings(auth.userId!),
          getDriverRides(auth.userId!),
          getAvailableRides(),
          getDriver(auth.userId!)
        ]);
        setEarnings(earningsData);
        setRecentRides(rides.slice(0, 5));

        // Check if there are new ride requests
        if (available.length > prevRideCount && prevRideCount > 0 && isOnline) {
          const newRide = available[0]; // Most recent ride
          addNotification({
            type: 'ride_request',
            title: '🔔 New Ride Request!',
            message: `Rider is requesting a ride from ${newRide.pickup?.slice(0, 30) || 'pickup'} to ${newRide.destination?.slice(0, 30) || 'destination'}`,
            data: { rideId: newRide.id }
          });
        }
        setPrevRideCount(available.length);
        setAvailableRides(available);
        // Initialize online status from driver's availability
        setIsOnline(driverData.available === true);
      } catch (err) {
        console.error('Failed to fetch data:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();

    // Subscribe to ride requests for this driver via WebSocket
    const unsubscribe = websocketService.subscribeToDriverNotifications(auth.userId!, () => {
      // Refresh available rides when we get a notification
      getAvailableRides().then((rides) => {
        setAvailableRides(rides);
      }).catch(console.error);
    });

    // Poll for new ride requests every 10 seconds when online (fallback)
    const pollInterval = setInterval(() => {
      if (isOnline) {
        getAvailableRides().then((rides) => {
          if (rides.length > availableRides.length) {
            const newRide = rides[0];
            addNotification({
              type: 'ride_request',
              title: '🔔 New Ride Request!',
              message: `Rider is requesting a ride from ${newRide.pickup?.slice(0, 30) || 'pickup'} to ${newRide.destination?.slice(0, 30) || 'destination'}`,
              data: { rideId: newRide.id }
            });
          }
          setAvailableRides(rides);
        }).catch(console.error);
      }
    }, 10000);

    return () => {
      unsubscribe();
      clearInterval(pollInterval);
    };
  }, [auth.userId, isOnline, addNotification]);

  const handleToggleOnline = async () => {
    try {
      await updateDriverAvailability(auth.userId!, !isOnline);
      setIsOnline(!isOnline);
      if (!isOnline) {
        toast.driver.online();
      } else {
        toast.driver.offline();
      }
    } catch (err) {
      toast.driver.error(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleAcceptRide = async (rideId: string) => {
    setAcceptingRide(rideId);
    try {
      await acceptRide(rideId, auth.userId!);
      toast.driver.rideAccepted();
      // Navigate to active ride page
      navigate(`/driver/active-ride/${rideId}`);
    } catch (err) {
      toast.driver.error(err instanceof Error ? err.message : 'Failed to accept ride');
      setAcceptingRide(null);
    }
  };

  return (
    <Layout
      title="Driver Dashboard"
      subtitle={isOnline ? "You're online and accepting rides" : "You're currently offline"}
    >
      {/* Online Toggle Card */}
      <div className={`online-toggle-card ${isOnline ? 'online' : 'offline'}`}>
        <div className="online-toggle-content">
          <div className="online-status">
            <div className={`status-indicator ${isOnline ? 'active' : ''}`}></div>
            <div>
              <h3>{isOnline ? "You're Online" : "You're Offline"}</h3>
              <p>{isOnline ? 'Accepting ride requests' : 'Go online to start earning'}</p>
            </div>
          </div>
          <button
            className={`toggle-btn ${isOnline ? 'online' : ''}`}
            onClick={handleToggleOnline}
          >
            {isOnline ? 'Go Offline' : 'Go Online'}
          </button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="dashboard-grid">
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon green">💰</div>
            <div className="stat-card-trend up">+12% ↑</div>
          </div>
          <div className="stat-card-value">₹{Math.round(earnings.todayEarnings)}</div>
          <div className="stat-card-label">Today's Earnings</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon blue">🚗</div>
          </div>
          <div className="stat-card-value">{earnings.todayRides}</div>
          <div className="stat-card-label">Rides Today</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon yellow">⭐</div>
          </div>
          <div className="stat-card-value">{earnings.rating.toFixed(1)}</div>
          <div className="stat-card-label">Your Rating</div>
        </div>

        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon purple">📊</div>
          </div>
          <div className="stat-card-value">{earnings.ridesCompleted}</div>
          <div className="stat-card-label">Total Rides</div>
        </div>
      </div>

      {/* Available Ride Requests */}
      {isOnline && availableRides.length > 0 && (
        <div className="section">
          <div className="section-header">
            <h2 className="section-title">🔔 New Ride Requests</h2>
            <span className="request-count">{availableRides.length} available</span>
          </div>
          <div className="ride-requests-list">
            {availableRides.slice(0, 3).map((ride) => (
              <div key={ride.id} className="ride-request-card">
                <div className="ride-request-header">
                  <span className="ride-request-fare">₹{ride.estimatedFare || ride.fare || '--'}</span>
                  <span className="ride-request-distance">{formatDistance(ride.distance)} km</span>
                </div>
                <div className="ride-request-route">
                  <div className="route-point">
                    <span className="route-dot-small green"></span>
                    <span>{ride.pickup}</span>
                  </div>
                  <div className="route-point">
                    <span className="route-dot-small black"></span>
                    <span>{ride.destination}</span>
                  </div>
                </div>
                <div className="ride-request-actions">
                  <button
                    className="btn-primary"
                    onClick={() => handleAcceptRide(ride.id)}
                    disabled={acceptingRide === ride.id}
                  >
                    {acceptingRide === ride.id ? 'Accepting...' : 'Accept Ride'}
                  </button>
                  <button className="btn-secondary">Decline</button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Weekly Summary */}
      <div className="content-card">
        <div className="content-card-header">
          <h3 className="content-card-title">Weekly Summary</h3>
          <button className="see-all-btn" onClick={() => navigate('/driver/earnings')}>
            View Details →
          </button>
        </div>
        <div className="content-card-body">
          <div className="weekly-summary">
            <div className="summary-item">
              <span className="summary-label">Weekly Earnings</span>
              <span className="summary-value">₹{Math.round(earnings.weeklyEarnings)}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Monthly Earnings</span>
              <span className="summary-value">₹{Math.round(earnings.monthlyEarnings)}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Acceptance Rate</span>
              <span className="summary-value">92%</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Cancellation Rate</span>
              <span className="summary-value">3%</span>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Trips */}
      <div className="section">
        <div className="section-header">
          <h2 className="section-title">Recent Trips</h2>
          <button className="see-all-btn" onClick={() => navigate('/driver/my-rides')}>
            See All →
          </button>
        </div>

        {loading ? (
          <div className="loading-state">
            <div className="spinner"></div>
            <p>Loading...</p>
          </div>
        ) : recentRides.length > 0 ? (
          <div className="rides-list">
            {recentRides.map((ride) => (
              <div key={ride.id} className="ride-card-horizontal">
                <div className="ride-icon">🚗</div>
                <div className="ride-details">
                  <div className="ride-route">
                    <span className="ride-from">{ride.pickup}</span>
                    <span className="ride-arrow">→</span>
                    <span className="ride-to">{ride.destination}</span>
                  </div>
                  <div className="ride-meta">
                    <span className={`ride-status status-${ride.status.toLowerCase()}`}>
                      {ride.status}
                    </span>
                    <span className="ride-date">
                      {new Date(ride.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                </div>
                <div className="ride-fare">+₹{ride.fare || '--'}</div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-state-icon">🚗</div>
            <div className="empty-state-title">No rides yet</div>
            <div className="empty-state-text">Go online to start accepting rides</div>
          </div>
        )}
      </div>
    </Layout>
  );
}
