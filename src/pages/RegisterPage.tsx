import { FormEvent, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { register } from '../services/api';
import Button from '../components/ui/Button';
import TextField from '../components/ui/TextField';
import Card from '../components/ui/Card';
import '../components/styles/auth.css';

export default function RegisterPage() {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<'rider' | 'driver'>('rider');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [vehicleType, setVehicleType] = useState('');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      await register({
        name,
        email,
        password,
        phone,
        role
      });
      // For drivers, redirect with extra message
      if (role === 'driver') {
        alert('Driver registration successful! Please login with your credentials.');
      } else {
        alert('Registration successful! Please login with your credentials.');
      }
      navigate('/login');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-container">
      <div className="auth-logo">
        <div className="logo">🚕</div>
        <h1>Mini Uber</h1>
      </div>

      <Card title="Create Account">
        <form onSubmit={handleSubmit} className="auth-form">
          {error && <div className="error-banner">{error}</div>}

          <div className="role-selector">
            <button
              type="button"
              className={`role-btn ${role === 'rider' ? 'active' : ''}`}
              onClick={() => setRole('rider')}
            >
              🧑 Rider
            </button>
            <button
              type="button"
              className={`role-btn ${role === 'driver' ? 'active' : ''}`}
              onClick={() => setRole('driver')}
            >
              🚗 Driver
            </button>
          </div>

          <TextField
            label="Full Name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="John Doe"
            required
          />

          <TextField
            label="Email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />

          <TextField
            label="Phone"
            type="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+1-234-567-8900"
            required
          />

          <TextField
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />

          {role === 'driver' && (
            <>
              <TextField
                label="License Number"
                value={licenseNumber}
                onChange={(e) => setLicenseNumber(e.target.value)}
                placeholder="DL123456"
              />
              <TextField
                label="Vehicle Type"
                value={vehicleType}
                onChange={(e) => setVehicleType(e.target.value)}
                placeholder="Sedan / SUV / Auto"
              />
              <TextField
                label="Vehicle Number"
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value)}
                placeholder="ABC-1234"
              />
            </>
          )}

          <Button block variant="primary" type="submit" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </Button>

          <Button
            block
            variant="ghost"
            type="button"
            onClick={() => navigate('/login')}
          >
            Already have an account? Sign in
          </Button>
        </form>
      </Card>
    </div>
  );
}
