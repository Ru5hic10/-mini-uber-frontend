import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Layout from '../../components/layout/Layout';
import { Ride } from '../../types';
import { getRiderRides } from '../../services/api';
import './rider.css';

export default function MyRides() {
  const navigate = useNavigate();
  const { auth } = useAuth();
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'completed' | 'cancelled'>('all');

  useEffect(() => {
    const fetchRides = async () => {
      try {
        const data = await getRiderRides(auth.userId!);
        setRides(data);
      } catch (err) {
        console.error('Failed to fetch rides:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRides();
  }, [auth.userId]);

  const filteredRides = rides.filter(ride => {
    if (filter === 'all') return true;
    if (filter === 'completed') return ride.status === 'COMPLETED';
    if (filter === 'cancelled') return ride.status === 'CANCELLED';
    return true;
  });

  const handleRideClick = (ride: Ride) => {
    if (ride.status === 'COMPLETED') {
      // Go straight to rating/summary with ride context
      navigate('/ride-complete', { state: { ride } });
      return;
    }

    // For non-completed rides keep user on rider home instead of redirect loop
    navigate('/home', { state: { rideId: ride.id } });
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED': return '✅';
      case 'CANCELLED': return '❌';
      case 'IN_PROGRESS': return '🚗';
      case 'ACCEPTED': return '👍';
      default: return '⏳';
    }
  };

  return (
    <Layout title="My Rides" subtitle="View your ride history">
      {/* Filter Tabs */}
      <div className="filter-tabs">
        <button 
          className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All Rides
        </button>
        <button 
          className={`filter-tab ${filter === 'completed' ? 'active' : ''}`}
          onClick={() => setFilter('completed')}
        >
          Completed
        </button>
        <button 
          className={`filter-tab ${filter === 'cancelled' ? 'active' : ''}`}
          onClick={() => setFilter('cancelled')}
        >
          Cancelled
        </button>
      </div>

      {/* Rides List */}
      <div className="content-card">
        <div className="content-card-body">
          {loading ? (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>Loading your rides...</p>
            </div>
          ) : filteredRides.length > 0 ? (
            <div className="rides-list">
              {filteredRides.map((ride) => (
                <div 
                  key={ride.id} 
                  className="ride-card-detailed"
                  onClick={() => handleRideClick(ride)}
                >
                  <div className="ride-card-header">
                    <div className="ride-card-date">
                      {new Date(ride.createdAt).toLocaleDateString('en-US', {
                        weekday: 'short',
                        month: 'short',
                        day: 'numeric',
                        year: 'numeric'
                      })}
                    </div>
                    <span className={`ride-status status-${ride.status.toLowerCase().replace('_', '-')}`}>
                      {getStatusIcon(ride.status)} {ride.status.replace('_', ' ')}
                    </span>
                  </div>

                  <div className="ride-card-route">
                    <div className="route-visual">
                      <div className="route-dot-small green"></div>
                      <div className="route-line-small"></div>
                      <div className="route-dot-small black"></div>
                    </div>
                    <div className="route-text">
                      <div className="route-point-text">
                        <span className="route-label">From</span>
                        <span className="route-value">{ride.pickup}</span>
                      </div>
                      <div className="route-point-text">
                        <span className="route-label">To</span>
                        <span className="route-value">{ride.destination}</span>
                      </div>
                    </div>
                  </div>

                  <div className="ride-card-footer">
                    <div className="ride-card-info">
                      {ride.driverName && (
                        <span className="ride-driver">
                          🧑 {ride.driverName}
                        </span>
                      )}
                      {ride.vehicleType && (
                        <span className="ride-vehicle">
                          🚗 {ride.vehicleType}
                        </span>
                      )}
                    </div>
                    <div className="ride-card-fare">
                      ₹{ride.fare || '--'}
                    </div>
                  </div>

                  {ride.status === 'COMPLETED' && !ride.driverRatingGiven && (
                    <button className="rate-btn">
                      ⭐ Rate this ride
                    </button>
                  )}
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">🚗</div>
              <div className="empty-state-title">No rides found</div>
              <div className="empty-state-text">
                {filter === 'all' 
                  ? "You haven't taken any rides yet"
                  : `No ${filter} rides to show`
                }
              </div>
              <button className="btn-primary" onClick={() => navigate('/book-ride')}>
                Book Your First Ride
              </button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
