import { FormEvent, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { register } from '../../services/api';
import toast from '../../utils/toast';
import '../../styles/auth.css';

export default function Register() {
  const navigate = useNavigate();
  const [role, setRole] = useState<'RIDER' | 'DRIVER'>('RIDER');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    phone: '',
    // Driver fields
    licenseNumber: '',
    vehicleType: '',
    vehicleNumber: '',
    vehicleModel: ''
  });
  const [loading, setLoading] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();

    // Validate inputs
    if (!formData.name.trim()) {
      toast.error('Please enter your full name');
      return;
    }
    if (!formData.email.trim()) {
      toast.error('Please enter your email address');
      return;
    }
    if (!formData.phone.trim()) {
      toast.error('Please enter your phone number');
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      toast.error('Passwords do not match. Please check and try again.');
      return;
    }

    if (formData.password.length < 6) {
      toast.error('Password must be at least 6 characters long');
      return;
    }

    if (role === 'DRIVER') {
      if (!formData.licenseNumber.trim()) {
        toast.error('Please enter your license number');
        return;
      }
      if (!formData.vehicleType) {
        toast.error('Please select your vehicle type');
        return;
      }
      if (!formData.vehicleNumber.trim()) {
        toast.error('Please enter your vehicle number');
        return;
      }
    }

    setLoading(true);

    try {
      await register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        phone: formData.phone,
        role: role,
        ...(role === 'DRIVER' && {
          licenseNumber: formData.licenseNumber,
          vehicleType: formData.vehicleType,
          vehicleNumber: formData.vehicleNumber,
          vehicleModel: formData.vehicleModel
        })
      });
      
      toast.auth.registerSuccess();
      navigate('/login');
    } catch (err) {
      toast.auth.registerError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-left">
        <div className="auth-logo">
          <span className="auth-logo-icon">🚕</span>
          <span className="auth-logo-text">Mini Uber</span>
        </div>

        <div className="auth-content">
          <h1 className="auth-title">Create account</h1>
          <p className="auth-subtitle">Join us and start your journey</p>

          <form onSubmit={handleSubmit} className="auth-form">
            {/* Role Selector */}
            <div className="role-selector">
              <div 
                className={`role-option ${role === 'RIDER' ? 'selected' : ''}`}
                onClick={() => setRole('RIDER')}
              >
                <div className="role-option-icon">🧑</div>
                <div className="role-option-title">Rider</div>
                <div className="role-option-desc">Book rides</div>
              </div>
              <div 
                className={`role-option ${role === 'DRIVER' ? 'selected' : ''}`}
                onClick={() => setRole('DRIVER')}
              >
                <div className="role-option-icon">🚗</div>
                <div className="role-option-title">Driver</div>
                <div className="role-option-desc">Earn money</div>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">Full Name</label>
              <input
                type="text"
                name="name"
                className="form-input"
                placeholder="Enter your full name"
                value={formData.name}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Email Address</label>
                <input
                  type="email"
                  name="email"
                  className="form-input"
                  placeholder="you@example.com"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="form-group">
                <label className="form-label">Phone Number</label>
                <input
                  type="tel"
                  name="phone"
                  className="form-input"
                  placeholder="+91 98765 43210"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Password</label>
                <input
                  type="password"
                  name="password"
                  className="form-input"
                  placeholder="Min. 6 characters"
                  value={formData.password}
                  onChange={handleChange}
                  required
                  minLength={6}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Confirm Password</label>
                <input
                  type="password"
                  name="confirmPassword"
                  className="form-input"
                  placeholder="Confirm password"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            {/* Driver-specific fields */}
            {role === 'DRIVER' && (
              <div className="driver-fields">
                <div className="driver-fields-title">
                  <span>🚗</span> Vehicle Information
                </div>
                
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">License Number</label>
                    <input
                      type="text"
                      name="licenseNumber"
                      className="form-input"
                      placeholder="DL12345678"
                      value={formData.licenseNumber}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Vehicle Type</label>
                    <select
                      name="vehicleType"
                      className="form-input"
                      value={formData.vehicleType}
                      onChange={handleChange}
                      required
                    >
                      <option value="">Select type</option>
                      <option value="Sedan">Sedan</option>
                      <option value="SUV">SUV</option>
                      <option value="Hatchback">Hatchback</option>
                      <option value="Premium">Premium</option>
                    </select>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Vehicle Number</label>
                    <input
                      type="text"
                      name="vehicleNumber"
                      className="form-input"
                      placeholder="MH 01 AB 1234"
                      value={formData.vehicleNumber}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Vehicle Model</label>
                    <input
                      type="text"
                      name="vehicleModel"
                      className="form-input"
                      placeholder="Toyota Camry"
                      value={formData.vehicleModel}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              </div>
            )}

            <button 
              type="submit" 
              className="auth-btn auth-btn-primary"
              disabled={loading}
            >
              {loading ? 'Creating account...' : 'Create Account'}
            </button>

            <div className="auth-footer">
              Already have an account? <Link to="/login">Sign in</Link>
            </div>
          </form>
        </div>
      </div>

      <div className="auth-right">
        <div className="auth-branding">
          <div className="auth-branding-icon">🚕</div>
          <h2 className="auth-branding-title">Join Mini Uber</h2>
          <p className="auth-branding-text">
            {role === 'DRIVER' 
              ? 'Start earning money by giving rides. Be your own boss with flexible hours.'
              : 'Get reliable rides whenever you need them. Safe, fast, and affordable.'
            }
          </p>

          <div className="auth-features">
            {role === 'DRIVER' ? (
              <>
                <div className="auth-feature">
                  <div className="auth-feature-icon">💵</div>
                  <span className="auth-feature-text">Earn up to ₹25,000/week</span>
                </div>
                <div className="auth-feature">
                  <div className="auth-feature-icon">⏰</div>
                  <span className="auth-feature-text">Flexible working hours</span>
                </div>
                <div className="auth-feature">
                  <div className="auth-feature-icon">📱</div>
                  <span className="auth-feature-text">Easy-to-use driver app</span>
                </div>
              </>
            ) : (
              <>
                <div className="auth-feature">
                  <div className="auth-feature-icon">⚡</div>
                  <span className="auth-feature-text">Book rides in seconds</span>
                </div>
                <div className="auth-feature">
                  <div className="auth-feature-icon">💰</div>
                  <span className="auth-feature-text">Best prices guaranteed</span>
                </div>
                <div className="auth-feature">
                  <div className="auth-feature-icon">🛡️</div>
                  <span className="auth-feature-text">Verified drivers</span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
