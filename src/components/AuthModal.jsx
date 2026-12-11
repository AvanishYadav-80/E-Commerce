import React, { useState } from 'react';
import { Eye, EyeOff, Lock, Phone, ShoppingBag, Store, User, X } from 'lucide-react';
import { api } from '../utils/api.js';

export default function AuthModal({ initialMode = 'login', initialRole = 'customer', onClose, onSuccess }) {
  const [mode, setMode] = useState(initialMode); // 'login' | 'register'
  const [role, setRole] = useState(initialRole);
  const [name, setName] = useState('');
  const [storeName, setStoreName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data =
        mode === 'login'
          ? await api.login({ phone, password })
          : await api.register({ name, phone, password, role, store_name: storeName });
      onSuccess(data.user);
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  }

  function fillDemo(demoPhone, demoPass) {
    setMode('login');
    setPhone(demoPhone);
    setPassword(demoPass);
    setError('');
  }

  return (
    <div className="backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{mode === 'login' ? 'Sign in with Phone' : 'Create Account'}</h2>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <div className="tab-bar" style={{ width: '100%' }}>
          <button
            type="button"
            className={`tab-btn ${mode === 'login' ? 'active' : ''}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode('login');
              setError('');
            }}
          >
            Sign In
          </button>
          <button
            type="button"
            className={`tab-btn ${mode === 'register' ? 'active' : ''}`}
            style={{ flex: 1 }}
            onClick={() => {
              setMode('register');
              setError('');
            }}
          >
            Register
          </button>
        </div>

        {error && <div className="error-banner">{error}</div>}

        <form onSubmit={handleSubmit}>
          {mode === 'register' && (
            <>
              <div className="role-selector">
                <button
                  type="button"
                  className={`role-card ${role === 'customer' ? 'selected' : ''}`}
                  onClick={() => setRole('customer')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <ShoppingBag size={16} />
                    <strong>Customer (CX)</strong>
                  </div>
                  <span>Browse deals, cart & place orders</span>
                </button>
                <button
                  type="button"
                  className={`role-card ${role === 'seller' ? 'selected' : ''}`}
                  onClick={() => setRole('seller')}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
                    <Store size={16} />
                    <strong>Seller</strong>
                  </div>
                  <span>List items, images, offers & ship</span>
                </button>
              </div>

              <div className="form-group">
                <label className="form-label">Full Name</label>
                <div style={{ position: 'relative' }}>
                  <User
                    size={16}
                    style={{ position: 'absolute', left: 12, top: 13, color: '#64748b' }}
                  />
                  <input
                    className="form-input"
                    style={{ paddingLeft: 36 }}
                    type="text"
                    required
                    placeholder="e.g. Priya Nair"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>
              </div>

              {role === 'seller' && (
                <div className="form-group">
                  <label className="form-label">Store / Brand Name</label>
                  <div style={{ position: 'relative' }}>
                    <Store
                      size={16}
                      style={{ position: 'absolute', left: 12, top: 13, color: '#64748b' }}
                    />
                    <input
                      className="form-input"
                      style={{ paddingLeft: 36 }}
                      type="text"
                      placeholder="e.g. Nair Home Studio"
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                    />
                  </div>
                </div>
              )}
            </>
          )}

          <div className="form-group">
            <label className="form-label">Phone Number</label>
            <div style={{ position: 'relative' }}>
              <Phone size={16} style={{ position: 'absolute', left: 12, top: 13, color: '#64748b' }} />
              <input
                className="form-input"
                style={{ paddingLeft: 36 }}
                type="tel"
                required
                placeholder="10–15 digit phone, e.g. 9876543210"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Password</label>
            <div style={{ position: 'relative' }}>
              <Lock size={16} style={{ position: 'absolute', left: 12, top: 13, color: '#64748b' }} />
              <input
                className="form-input"
                style={{ paddingLeft: 36, paddingRight: 40 }}
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                placeholder="Minimum 6 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                style={{
                  position: 'absolute',
                  right: 10,
                  top: 9,
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#64748b',
                }}
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
              </button>
            </div>
          </div>

          <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
            {loading
              ? 'Please wait...'
              : mode === 'login'
              ? 'Sign In'
              : `Create ${role === 'seller' ? 'Seller' : 'Customer'} Account`}
          </button>
        </form>

        <div
          style={{
            marginTop: 18,
            paddingTop: 14,
            borderTop: '1px solid var(--border)',
            fontSize: '0.8rem',
            color: 'var(--ink-subtle)',
          }}
        >
          <div style={{ fontWeight: 600, marginBottom: 8, color: 'var(--ink-muted)' }}>
            Quick Demo Accounts (Phone & Password):
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => fillDemo('9876543210', 'password123')}
            >
              Demo Customer (9876543210)
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => fillDemo('9999988888', 'seller123')}
            >
              Demo Seller (9999988888)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
