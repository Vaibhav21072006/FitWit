import React, { useState, useEffect } from 'react';
import { walletAPI } from '../services/api';

export default function WalletModal({ isOpen, onClose, user }) {
  const [history, setHistory] = useState([]);

  useEffect(() => {
    if (isOpen) {
      walletAPI.getHistory().then((res) => setHistory(res.data)).catch(console.error);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 2000, background: 'rgba(10, 9, 8, 0.86)',
      backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '24px'
    }}>
      <div
        className="card-glass"
        style={{
          width: '100%', maxWidth: '500px', padding: '32px', position: 'relative',
          background: '#1C1812', border: '1px solid #3A3126', borderRadius: '10px',
        }}
      >
        <button
          onClick={onClose}
          aria-label="Close wallet modal"
          style={{ position: 'absolute', top: '16px', right: '16px', color: '#A89C8A', fontSize: '1.2rem' }}
        >
          ✕
        </button>

        <div className="section-label">WALLET & CREDITS</div>
        <h2 style={{ fontFamily: 'var(--fd)', fontSize: '1.9rem', fontWeight: 400, color: '#F3EEE4', marginBottom: '18px' }}>
          Balance: {user?.credits ?? 0} Credits
        </h2>

        <div style={{
          margin: '16px 0 24px',
          padding: '14px 16px',
          background: '#0A0908',
          border: '1px solid #3A3126',
          borderRadius: '6px',
          color: '#A89C8A',
          fontSize: '12.5px',
          lineHeight: 1.5,
        }}>
          Credit purchases will be available here once the payment gateway is connected.
        </div>

        <h4 style={{ color: '#B49C84', marginBottom: '12px', fontSize: '13px', fontFamily: 'var(--fm)', letterSpacing: '0.12em', textTransform: 'uppercase' }}>
          Transaction History
        </h4>
        <div style={{ maxHeight: '200px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {history.length === 0 ? (
            <div style={{ color: '#6E6459', fontSize: '12px', padding: '8px 0' }}>
              No transactions yet.
            </div>
          ) : (
            history.map((tx) => (
              <div
                key={tx.id}
                style={{
                  display: 'flex', justifyContent: 'space-between',
                  background: '#0A0908', border: '1px solid #3A3126',
                  padding: '10px 12px', borderRadius: '6px', fontSize: '12px', color: '#F3EEE4',
                }}
              >
                <span>{tx.description || tx.type}</span>
                <span style={{ color: tx.amount > 0 ? '#B49C84' : '#e74c3c', fontWeight: 600 }}>
                  {tx.amount > 0 ? `+${tx.amount}` : tx.amount}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
