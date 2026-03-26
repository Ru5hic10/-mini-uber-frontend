import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { createPaymentIntent, confirmPayment } from '../services/api';
import Button from '../components/ui/Button';
import TextField from '../components/ui/TextField';
import Card from '../components/ui/Card';
import '../components/styles/payment.css';

export default function PaymentPage() {
  const navigate = useNavigate();
  const { auth, logout } = useAuth();
  const [amount, setAmount] = useState('50');
  const [paymentMethod, setPaymentMethod] = useState('card');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [paymentHistory, setPaymentHistory] = useState([
    { id: 'pay_1', amount: 150, status: 'completed', date: '2024-01-10', rideId: 'ride_42' },
    { id: 'pay_2', amount: 75, status: 'completed', date: '2024-01-09', rideId: 'ride_41' }
  ]);

  if (!auth.token) {
    navigate('/login');
    return null;
  }

  const handlePayment = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const intent = await createPaymentIntent({
        userId: auth.userId!,
        amount: parseFloat(amount)
      });

      await confirmPayment(intent.id, paymentMethod);

      setSuccess(`Payment of ₹${amount} processed successfully!`);
      setAmount('50');
      setPaymentHistory([
        {
          id: intent.id,
          amount: parseFloat(amount),
          status: 'completed',
          date: new Date().toISOString().split('T')[0],
          rideId: 'current'
        },
        ...paymentHistory
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page">
      <header className="header">
        <h1>💳 Payments</h1>
        <div className="header-actions">
          <span className="user-id">{auth.userId}</span>
          <button onClick={logout} className="logout-btn">
            Logout
          </button>
        </div>
      </header>

      <div className="page-content">
        <div className="payment-grid">
          <Card title="Pay for Ride">
            <form onSubmit={handlePayment} className="payment-form">
              {error && <div className="error-banner">{error}</div>}
              {success && <div className="success-banner">{success}</div>}

              <TextField
                label="Amount (₹)"
                type="number"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="50"
                min="10"
                step="1"
                required
              />

              <label className="field">
                <span className="field-label">Payment Method</span>
                <select
                  className="field-input"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="card">💳 Credit/Debit Card</option>
                  <option value="wallet">👛 Wallet</option>
                  <option value="upi">📱 UPI</option>
                  <option value="netbanking">🏦 Net Banking</option>
                </select>
              </label>

              {paymentMethod === 'card' && (
                <div style={{ padding: '15px', background: '#f3f4f6', borderRadius: '8px', fontSize: '12px' }}>
                  <p style={{ margin: '0 0 10px 0' }}>Test Card Details:</p>
                  <p style={{ margin: 0 }}>Number: 4242 4242 4242 4242</p>
                  <p style={{ margin: 0 }}>Exp: 12/25</p>
                  <p style={{ margin: 0 }}>CVC: 123</p>
                </div>
              )}

              <Button block variant="primary" type="submit" disabled={loading}>
                {loading ? 'Processing...' : 'Pay Now'}
              </Button>
            </form>
          </Card>

          <Card title="Wallet Balance">
            <div style={{ textAlign: 'center', padding: '30px' }}>
              <div style={{ fontSize: '36px', fontWeight: 'bold', marginBottom: '10px' }}>₹0.00</div>
              <p style={{ color: '#666', marginBottom: '20px' }}>Add money to your wallet</p>
              <Button variant="outline" block>
                + Add to Wallet
              </Button>
            </div>
          </Card>
        </div>

        <Card title="Payment History">
          <div className="payment-history">
            {paymentHistory.length > 0 ? (
              <div className="history-table">
                {paymentHistory.map((payment) => (
                  <div key={payment.id} className="history-row">
                    <div className="history-info">
                      <div className="history-date">{payment.date}</div>
                      <div className="history-ride">Ride: {payment.rideId}</div>
                    </div>
                    <div className="history-amount">₹{payment.amount}</div>
                    <div className={`history-status status-${payment.status}`}>
                      {payment.status === 'completed' ? '✓' : '⏳'}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p style={{ textAlign: 'center', color: '#999' }}>No payment history yet</p>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
