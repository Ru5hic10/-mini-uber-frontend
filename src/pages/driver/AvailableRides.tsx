import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Layout from '../../components/layout/Layout';
import { Ride } from '../../types';
import { getAvailableRides, acceptRide } from '../../services/api';
import './driver.css';

export default function AvailableRides() {
  const navigate = useNavigate();
  const { auth } = useAuth();
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [acceptingRide, setAcceptingRide] = useState<string | null>(null);

  useEffect(() => {
    const fetchRides = async () => {
      try {
        const data = await getAvailableRides();
        setRides(data);
      } catch (err) {
        console.error('Failed to fetch rides:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRides();

    // Poll every 5 seconds for new rides
    const interval = setInterval(fetchRides, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleAcceptRide = async (rideId: string) => {
    setAcceptingRide(rideId);
    try {
      await acceptRide(rideId, auth.userId!);
      navigate(`/driver/active-ride/${rideId}`);
    } catch (err) {
      console.error('Failed to accept ride:', err);
      alert('Failed to accept ride. Please try again.');
    } finally {
      setAcceptingRide(null);
    }
  };

  return (
    <Layout title="Available Rides" subtitle="Ride requests near you">
      <div className="content-card">
        <div className="content-card-header">
          <h3 className="content-card-title">📍 Nearby Requests</h3>
          <span className="request-count">{rides.length} available</span>
        </div>
        <div className="content-card-body">
          {loading ? (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>Looking for rides...</p>
            </div>
          ) : rides.length > 0 ? (
            <div className="ride-requests-list">
              {rides.map((ride) => (
                <div key={ride.id} className="ride-request-card">
                  <div className="ride-request-header">
                    <span className="ride-request-fare">₹{ride.estimatedFare || ride.fare || Math.floor(Math.random() * 200 + 50)}</span>
                    <span className="ride-request-distance">{ride.distance || (Math.random() * 5 + 1).toFixed(1)} km</span>
                  </div>
                  
                  <div className="ride-request-route">
                    <div className="route-point">
                      <span className="route-dot-small green"></span>
                      <span>{ride.pickup}</span>
                    </div>
                    <div style={{ marginLeft: '5px', borderLeft: '2px dashed #ddd', height: '20px' }}></div>
                    <div className="route-point">
                      <span className="route-dot-small black"></span>
                      <span>{ride.destination}</span>
                    </div>
                  </div>

                  <div className="ride-request-meta">
                    <span>⏱️ ~{ride.duration || Math.floor(Math.random() * 20 + 5)} min</span>
                    <span>📅 {new Date(ride.createdAt).toLocaleTimeString()}</span>
                  </div>

                  <div className="ride-request-actions">
                    <button 
                      className="btn-primary"
                      onClick={() => handleAcceptRide(ride.id)}
                      disabled={acceptingRide === ride.id}
                    >
                      {acceptingRide === ride.id ? 'Accepting...' : 'Accept Ride'}
                    </button>
                    <button className="btn-secondary">View Details</button>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">🚗</div>
              <div className="empty-state-title">No rides available</div>
              <div className="empty-state-text">
                New ride requests will appear here. Make sure you're online!
              </div>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
