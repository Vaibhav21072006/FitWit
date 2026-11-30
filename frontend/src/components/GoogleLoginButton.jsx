import React, { useState } from 'react';
import { GoogleLogin } from '@react-oauth/google';
import { authAPI } from '../services/api';

export default function GoogleLoginButton({ onSuccess, disabled = false }) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;

  const handleGoogleSuccess = async (credentialResponse) => {
    setError('');
    if (!credentialResponse?.credential) {
      setError('No Google credential was returned. Please try again.');
      return;
    }

    setLoading(true);
    try {
      const res = await authAPI.googleLogin(credentialResponse.credential);
      localStorage.setItem('fitwit_token', res.data.access_token);
      if (res.data.refresh_token) {
        localStorage.setItem('fitwit_refresh_token', res.data.refresh_token);
      }
      if (onSuccess) onSuccess(res.data);
    } catch (err) {
      if (!err.response) {
        setError('Network error — unable to reach the authentication server.');
      } else {
        setError(
          err.response?.data?.detail ||
            'Google sign-in failed. Please try again.'
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleError = () => {
    setError(
      'Google sign-in was cancelled or blocked by your browser. Please allow popups and try again.'
    );
  };

  if (!clientId) {
    return (
      <div
        style={{
          padding: '12px 14px',
          background: '#1C1812',
          border: '1px solid #3A3126',
          borderRadius: '6px',
          color: '#A89C8A',
          fontSize: '12px',
          textAlign: 'center',
        }}
      >
        Google Sign-In unavailable: <code>VITE_GOOGLE_CLIENT_ID</code> is not set.
      </div>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', width: '100%' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          minHeight: '44px',
          padding: '4px',
          background: '#1C1812',
          border: '1px solid #3A3126',
          borderRadius: '6px',
          opacity: loading || disabled ? 0.65 : 1,
          pointerEvents: loading || disabled ? 'none' : 'auto',
          transition: 'border-color 0.25s ease, opacity 0.25s ease',
        }}
      >
        {loading ? (
          <span
            style={{
              fontFamily: 'var(--fm)',
              fontSize: '11px',
              letterSpacing: '0.14em',
              textTransform: 'uppercase',
              color: '#B49C84',
              padding: '10px 0',
            }}
          >
            Signing in with Google…
          </span>
        ) : (
          <GoogleLogin
            onSuccess={handleGoogleSuccess}
            onError={handleGoogleError}
            theme="filled_black"
            shape="rectangular"
            size="large"
            text="continue_with"
            width="344"
          />
        )}
      </div>

      {error && (
        <div
          role="alert"
          style={{
            padding: '10px 12px',
            background: 'rgba(180, 72, 62, 0.14)',
            border: '1px solid rgba(220, 110, 96, 0.45)',
            borderRadius: '6px',
            color: '#F3EEE4',
            fontSize: '12px',
            lineHeight: 1.45,
          }}
        >
          {error}
        </div>
      )}
    </div>
  );
}
