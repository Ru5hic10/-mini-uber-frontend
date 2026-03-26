import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Layout from '../../components/layout/Layout';
import { Ride } from '../../types';
import { getDriverRides } from '../../services/api';
import './driver.css';

export default function DriverMyRides() {
  const navigate = useNavigate();
  const { auth } = useAuth();
  const [rides, setRides] = useState<Ride[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'completed' | 'cancelled'>('all');

  useEffect(() => {
    const fetchRides = async () => {
      try {
        const data = await getDriverRides(auth.userId!);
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

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'COMPLETED': return '✅';
      case 'CANCELLED': return '❌';
      case 'IN_PROGRESS': return '🚗';
      case 'STARTED': return '🚗';
      case 'ACCEPTED': return '👍';
      default: return '⏳';
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'COMPLETED': return '#10b981';
      case 'CANCELLED': return '#ef4444';
      case 'IN_PROGRESS': 
      case 'STARTED': return '#3b82f6';
      case 'ACCEPTED': return '#f59e0b';
      default: return '#6b7280';
    }
  };

  // Calculate stats
  const completedRides = rides.filter(r => r.status === 'COMPLETED');
  const totalEarnings = completedRides.reduce((sum, r) => sum + (r.fare || 0), 0);

  return (
    <Layout title="My Ride History" subtitle="View all your completed rides">
      {/* Stats Summary */}
      <div className="dashboard-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon blue">🚗</div>
          </div>
          <div className="stat-card-value">{completedRides.length}</div>
          <div className="stat-card-label">Completed Rides</div>
        </div>
        <div className="stat-card">
          <div className="stat-card-header">
            <div className="stat-card-icon green">💰</div>
          </div>
          <div className="stat-card-value">₹{Math.round(totalEarnings)}</div>
          <div className="stat-card-label">Total Earned</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="filter-tabs" style={{ marginBottom: '16px' }}>
        <button 
          className={`filter-tab ${filter === 'all' ? 'active' : ''}`}
          onClick={() => setFilter('all')}
        >
          All Rides ({rides.length})
        </button>
        <button 
          className={`filter-tab ${filter === 'completed' ? 'active' : ''}`}
          onClick={() => setFilter('completed')}
        >
          Completed ({rides.filter(r => r.status === 'COMPLETED').length})
        </button>
        <button 
          className={`filter-tab ${filter === 'cancelled' ? 'active' : ''}`}
          onClick={() => setFilter('cancelled')}
        >
          Cancelled ({rides.filter(r => r.status === 'CANCELLED').length})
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
                  onClick={() => navigate(`/driver/active-ride/${ride.id}`)}
                  style={{ cursor: 'pointer' }}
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
                    <span 
                      className="ride-status"
                      style={{ 
                        background: `${getStatusColor(ride.status)}20`,
                        color: getStatusColor(ride.status),
                        padding: '4px 12px',
                        borderRadius: '20px',
                        fontSize: '12px',
                        fontWeight: 600
                      }}
                    >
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
                      {ride.riderName && (
                        <span className="ride-driver">
                          👤 {ride.riderName}
                        </span>
                      )}
                      {ride.distance && (
                        <span className="ride-vehicle">
                          📏 {Number(ride.distance).toFixed(2)} km
                        </span>
                      )}
                      <span className="ride-time">
                        🕐 {new Date(ride.createdAt).toLocaleTimeString('en-US', {
                          hour: '2-digit',
                          minute: '2-digit'
                        })}
                      </span>
                    </div>
                    <div className="ride-card-fare" style={{ 
                      color: ride.status === 'COMPLETED' ? '#10b981' : '#6b7280',
                      fontWeight: 600,
                      fontSize: '16px'
                    }}>
                      {ride.status === 'COMPLETED' ? '+' : ''}₹{ride.fare || '--'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-state-icon">🚗</div>
              <div className="empty-state-title">No rides found</div>
              <div className="empty-state-text">
                {filter === 'all' 
                  ? "You haven't completed any rides yet"
                  : `No ${filter} rides to show`
                }
              </div>
              <button className="btn-primary" onClick={() => navigate('/driver')}>
                Go to Dashboard
              </button>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
