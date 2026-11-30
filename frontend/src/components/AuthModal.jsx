import React, { useState } from 'react';
import { authAPI } from '../services/api';
import GoogleLoginButton from './GoogleLoginButton';
import { FitWitMonogram } from './FitWitLogo';

export default function AuthModal({ isOpen, onClose, onAuthSuccess }) {
  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (!isOpen) return null;

  const handleCompleteAuth = (data) => {
    localStorage.setItem('fitwit_token', data.access_token);
    if (data.refresh_token) {
      localStorage.setItem('fitwit_refresh_token', data.refresh_token);
    }
    if (onAuthSuccess) onAuthSuccess(data);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = isRegister
        ? await authAPI.register({ name, email, password })
        : await authAPI.login({ email, password });
      handleCompleteAuth(res.data);
    } catch (err) {
      if (!err.response) {
        setError('Network error — unable to reach the server.');
      } else {
        setError(
          err.response?.data?.detail ||
            (typeof err.response?.data === 'object'
              ? Object.values(err.response.data).flat().join(' ')
              : null) ||
            err.message
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: '100%',
    background: '#0A0908',
    border: '1px solid #3A3126',
    color: '#F3EEE4',
    padding: '11px 14px',
    borderRadius: '6px',
    fontSize: '14px',
  };

  const labelStyle = {
    display: 'block',
    fontSize: '11px',
    fontFamily: 'var(--fm)',
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    color: '#A89C8A',
    marginBottom: '6px',
  };

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 2000,
        background: 'rgba(10, 9, 8, 0.86)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '24px',
      }}
    >
      <div
        style={{
          width: '100%',
          maxWidth: '420px',
          padding: '34px 32px',
          position: 'relative',
          background: '#1C1812',
          border: '1px solid #3A3126',
          borderRadius: '10px',
          boxShadow: '0 24px 64px rgba(0, 0, 0, 0.65)',
        }}
      >
        <button
          onClick={onClose}
          aria-label="Close authentication modal"
          style={{
            position: 'absolute',
            top: '16px',
            right: '16px',
            color: '#A89C8A',
            fontSize: '1.15rem',
            padding: '4px 8px',
          }}
        >
          ✕
        </button>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '14px' }}>
          <FitWitMonogram size={32} />
          <div className="section-label" style={{ marginBottom: 0 }}>ACCOUNT ACCESS</div>
        </div>
        <h2
          style={{
            fontFamily: 'var(--fd)',
            fontSize: '2rem',
            fontWeight: 400,
            color: '#F3EEE4',
            marginBottom: '22px',
          }}
        >
          {isRegister ? 'Create Account' : 'Welcome Back'}
        </h2>

        {error && (
          <div
            role="alert"
            style={{
              marginBottom: '16px',
              padding: '10px 12px',
              background: 'rgba(180, 72, 62, 0.14)',
              border: '1px solid rgba(220, 110, 96, 0.45)',
              borderRadius: '6px',
              color: '#F3EEE4',
              fontSize: '12px',
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {isRegister && (
            <div>
              <label style={labelStyle}>Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                style={inputStyle}
              />
            </div>
          )}

          <div>
            <label style={labelStyle}>Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              style={inputStyle}
            />
          </div>

          <div>
            <label style={labelStyle}>Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              style={inputStyle}
            />
          </div>

          <button className="btn btn-gold" type="submit" disabled={loading} style={{ marginTop: '6px', width: '100%' }}>
            {loading ? 'Processing...' : isRegister ? 'Register' : 'Sign In'}
          </button>
        </form>

        {/* Gold hairline OR divider */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            margin: '20px 0',
          }}
        >
          <div
            style={{
              flex: 1,
              height: '1px',
              background: 'linear-gradient(90deg, transparent, rgba(180, 156, 132, 0.45))',
            }}
          />
          <span
            style={{
              fontFamily: 'var(--fm)',
              fontSize: '10px',
              fontWeight: 600,
              letterSpacing: '0.22em',
              textTransform: 'uppercase',
              color: '#A89C8A',
            }}
          >
            OR
          </span>
          <div
            style={{
              flex: 1,
              height: '1px',
              background: 'linear-gradient(90deg, rgba(180, 156, 132, 0.45), transparent)',
            }}
          />
        </div>

        {/* Continue with Google */}
        <GoogleLoginButton onSuccess={handleCompleteAuth} disabled={loading} />

        <div style={{ marginTop: '20px', textAlign: 'center', fontSize: '12px', color: '#A89C8A' }}>
          {isRegister ? 'Already have an account?' : "Don't have an account?"}{' '}
          <button
            type="button"
            onClick={() => {
              setError('');
              setIsRegister(!isRegister);
            }}
            style={{ color: '#B49C84', textDecoration: 'underline', fontWeight: 600 }}
          >
            {isRegister ? 'Sign In' : 'Register'}
          </button>
        </div>
      </div>
    </div>
  );
}
