import { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Layout from '../../components/layout/Layout';
import { DriverEarnings } from '../../types';
import { getDriverEarnings, getDriverWeeklyEarnings } from '../../services/api';
import './driver.css';

interface DailyEarning {
  date: string;
  day: string;
  earnings: number;
  rides: number;
}

export default function Earnings() {
  const { auth } = useAuth();
  const [period, setPeriod] = useState<'today' | 'week' | 'month'>('week');
  const [earnings, setEarnings] = useState<DriverEarnings>({
    totalEarnings: 0,
    todayEarnings: 0,
    weeklyEarnings: 0,
    monthlyEarnings: 0,
    ridesCompleted: 0,
    todayRides: 0,
    rating: 0
  });
  const [weeklyData, setWeeklyData] = useState<DailyEarning[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [earningsData, weeklyResult] = await Promise.all([
          getDriverEarnings(auth.userId!),
          getDriverWeeklyEarnings(auth.userId!)
        ]);
        setEarnings({
          totalEarnings: earningsData.totalEarnings || 0,
          todayEarnings: earningsData.totalEarnings || 0,
          weeklyEarnings: weeklyResult.totalEarnings || 0,
          monthlyEarnings: weeklyResult.totalEarnings * 4 || 0,
          ridesCompleted: earningsData.ridesCompleted || 0,
          todayRides: earningsData.ridesCompleted || 0,
          rating: earningsData.rating || 0
        });
        // Map weekly data to DailyEarning format
        if (weeklyResult.dailyData) {
          setWeeklyData(weeklyResult.dailyData.map((d: any, i: number) => ({
            date: new Date(Date.now() - (6 - i) * 24 * 60 * 60 * 1000).toISOString(),
            day: d.day,
            earnings: d.earnings,
            rides: Math.floor(d.earnings / 150) // Approximate rides
          })));
        }
      } catch (err) {
        console.error('Failed to fetch earnings:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [auth.userId]);

  const getTotalForPeriod = () => {
    switch (period) {
      case 'today': return earnings.todayEarnings;
      case 'week': return earnings.weeklyEarnings;
      case 'month': return earnings.monthlyEarnings;
      default: return earnings.weeklyEarnings;
    }
  };

  const getRidesForPeriod = () => {
    switch (period) {
      case 'today': return earnings.todayRides;
      case 'week': return weeklyData.reduce((sum, d) => sum + d.rides, 0);
      case 'month': return earnings.ridesCompleted;
      default: return weeklyData.reduce((sum, d) => sum + d.rides, 0);
    }
  };

  if (loading) {
    return (
      <Layout title="Earnings" subtitle="Your income summary">
        <div className="loading-state">
          <div className="spinner"></div>
          <p>Loading earnings...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout title="Earnings" subtitle="Your income summary">
      {/* Period Selector */}
      <div className="earnings-header">
        <div className="period-selector">
          <button 
            className={`period-btn ${period === 'today' ? 'active' : ''}`}
            onClick={() => setPeriod('today')}
          >
            Today
          </button>
          <button 
            className={`period-btn ${period === 'week' ? 'active' : ''}`}
            onClick={() => setPeriod('week')}
          >
            This Week
          </button>
          <button 
            className={`period-btn ${period === 'month' ? 'active' : ''}`}
            onClick={() => setPeriod('month')}
          >
            This Month
          </button>
        </div>
      </div>

      {/* Total Earnings Card */}
      <div className="earnings-total-card">
        <div className="earnings-total-label">
          {period === 'today' ? "Today's Earnings" : period === 'week' ? 'This Week' : 'This Month'}
        </div>
        <div className="earnings-total-value">₹{Math.round(getTotalForPeriod())}</div>
        <div className="earnings-breakdown">
          <div className="earnings-breakdown-item">
            <div className="breakdown-value">{getRidesForPeriod()}</div>
            <div className="breakdown-label">Rides</div>
          </div>
          <div className="earnings-breakdown-item">
            <div className="breakdown-value">₹{Math.round(getTotalForPeriod() / (getRidesForPeriod() || 1))}</div>
            <div className="breakdown-label">Avg per Ride</div>
          </div>
          <div className="earnings-breakdown-item">
            <div className="breakdown-value">{earnings.rating.toFixed(1)} ⭐</div>
            <div className="breakdown-label">Rating</div>
          </div>
        </div>
      </div>

      {/* Chart */}
      <div className="chart-container">
        <h3 className="content-card-title" style={{ marginBottom: '16px' }}>Earnings Trend</h3>
        <div className="chart-placeholder">
          <div style={{ textAlign: 'center' }}>
            <span style={{ fontSize: '48px' }}>📊</span>
            <p>Earnings Chart</p>
          </div>
        </div>
      </div>

      {/* Daily Breakdown */}
      <div className="content-card">
        <div className="content-card-header">
          <h3 className="content-card-title">Daily Breakdown</h3>
        </div>
        <div className="content-card-body">
          <div className="earnings-list">
            {weeklyData.map((day, index) => (
              <div key={index} className="earnings-day-card">
                <div className="earnings-day-info">
                  <div className="earnings-day-date">
                    <span className="day-number">{new Date(day.date).getDate()}</span>
                    <span className="day-name">{day.day}</span>
                  </div>
                  <div>
                    <div className="day-rides">{day.rides} rides</div>
                  </div>
                </div>
                <div className="earnings-day-stats">
                  <div className="day-earnings">+₹{Math.round(day.earnings)}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Payout Info */}
      <div className="content-card" style={{ marginTop: '24px' }}>
        <div className="content-card-header">
          <h3 className="content-card-title">💳 Payout Information</h3>
        </div>
        <div className="content-card-body">
          <div className="weekly-summary">
            <div className="summary-item">
              <span className="summary-label">Next Payout</span>
              <span className="summary-value">₹{Math.round(earnings.weeklyEarnings)}</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Payout Date</span>
              <span className="summary-value">Monday</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Bank Account</span>
              <span className="summary-value">****4532</span>
            </div>
            <div className="summary-item">
              <span className="summary-label">Total Paid</span>
              <span className="summary-value">₹{Math.round(earnings.totalEarnings)}</span>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
