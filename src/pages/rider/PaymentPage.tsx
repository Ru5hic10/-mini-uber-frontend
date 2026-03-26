import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import Layout from '../../components/layout/Layout';
import { PaymentModal } from '../../components/payment/PaymentForm';
import { Ride } from '../../types';
import { getPaymentHistory } from '../../services/api';
import toast from '../../utils/toast';
import './rider.css';

interface PaymentHistoryItem {
  id: string;
  rideId: string;
  amount: number;
  status: string;
  createdAt: string;
  paymentMethod?: string;
}

export default function PaymentPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { auth } = useAuth();
  
  const rideFromState = (location.state as { ride?: Ride })?.ride;
  
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentHistory, setPaymentHistory] = useState<PaymentHistoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [pendingPayment, setPendingPayment] = useState<Ride | null>(rideFromState || null);

  useEffect(() => {
    const fetchPaymentHistory = async () => {
      if (!auth.userId) return;
      
      try {
        const history = await getPaymentHistory(auth.userId);
        setPaymentHistory(history as PaymentHistoryItem[]);
      } catch (err) {
        console.error('Failed to fetch payment history:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPaymentHistory();
  }, [auth.userId]);

  const handlePaymentSuccess = (paymentId: string) => {
    setShowPaymentModal(false);
    setPendingPayment(null);
    toast.payment.success();
    
    // Refresh payment history
    if (auth.userId) {
      getPaymentHistory(auth.userId).then(setPaymentHistory as any);
    }
  };

  const handlePayNow = () => {
    if (pendingPayment) {
      setShowPaymentModal(true);
    }
  };

  return (
    <Layout title="Payments" subtitle="Manage your payments">
      {/* Pending Payment Banner */}
      {pendingPayment && (
        <div className="content-card" style={{ background: 'linear-gradient(135deg, #fef3c7 0%, #fde68a 100%)', marginBottom: '20px' }}>
          <div className="content-card-body">
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <div>
                <h3 style={{ margin: 0, color: '#92400e' }}>Payment Pending</h3>
                <p style={{ margin: '4px 0 0', fontSize: '14px', color: '#a16207' }}>
                  Ride #{pendingPayment.id} • ₹{pendingPayment.fare || pendingPayment.estimatedFare || 0}
                </p>
              </div>
              <button className="btn-primary" onClick={handlePayNow}>
                Pay Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Payment Methods */}
      <div className="content-card">
        <div className="content-card-header">
          <h3 className="content-card-title">💳 Payment Methods</h3>
          <button className="see-all-btn">+ Add</button>
        </div>
        <div className="content-card-body">
          <div className="payment-method-item" style={{ 
            display: 'flex', 
            alignItems: 'center', 
            padding: '12px 16px', 
            background: '#f9fafb', 
            borderRadius: '8px',
            gap: '12px'
          }}>
            <span style={{ fontSize: '24px' }}>💳</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: '500' }}>Credit/Debit Card</div>
              <div style={{ fontSize: '13px', color: '#6b7280' }}>Powered by Stripe</div>
            </div>
            <span style={{ color: '#22c55e' }}>✓</span>
          </div>
          
          <div className="payment-method-item" style={{ 
            display: 'flex', 
            alignItems: 'center', 
            padding: '12px 16px', 
            background: '#f9fafb', 
            borderRadius: '8px',
            gap: '12px',
            marginTop: '8px',
            opacity: 0.5
          }}>
            <span style={{ fontSize: '24px' }}>💵</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: '500' }}>Cash</div>
              <div style={{ fontSize: '13px', color: '#6b7280' }}>Pay driver directly</div>
            </div>
          </div>
        </div>
      </div>

      {/* Transaction History */}
      <div className="content-card" style={{ marginTop: '20px' }}>
        <div className="content-card-header">
          <h3 className="content-card-title">📜 Transaction History</h3>
        </div>
        <div className="content-card-body">
          {loading ? (
            <div className="loading-state">
              <div className="spinner"></div>
              <p>Loading transactions...</p>
            </div>
          ) : paymentHistory.length > 0 ? (
            <div className="transaction-list">
              {paymentHistory.map((payment) => (
                <div key={payment.id} className="transaction-item" style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  padding: '12px 0',
                  borderBottom: '1px solid #e5e7eb'
                }}>
                  <div>
                    <div style={{ fontWeight: '500' }}>Ride #{payment.rideId}</div>
                    <div style={{ fontSize: '13px', color: '#6b7280' }}>
                      {new Date(payment.createdAt).toLocaleDateString()}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontWeight: '600', color: payment.status === 'COMPLETED' ? '#22c55e' : '#eab308' }}>
                      ₹{payment.amount}
                    </div>
                    <div style={{ fontSize: '12px', color: '#6b7280' }}>
                      {payment.status}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty-state" style={{ padding: '40px 20px' }}>
              <div className="empty-state-icon">💳</div>
              <div className="empty-state-title">No transactions yet</div>
              <div className="empty-state-text">Your payment history will appear here</div>
            </div>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      {pendingPayment && (
        <PaymentModal
          isOpen={showPaymentModal}
          rideId={String(pendingPayment.id)}
          amount={pendingPayment.fare || pendingPayment.estimatedFare || 0}
          riderId={auth.userId || ''}
          driverId={pendingPayment.driverId}
          onSuccess={handlePaymentSuccess}
          onCancel={() => setShowPaymentModal(false)}
        />
      )}
    </Layout>
  );
}
