import React, { useId } from 'react';

export function FitWitMonogram({ size = 34 }) {
  const gradId = useId();
  return (
    <svg
      role="img"
      aria-label="FitWit monogram"
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      style={{ flexShrink: 0, display: 'block' }}
    >
      <defs>
        <linearGradient
          id={gradId}
          x1="12"
          y1="10"
          x2="88"
          y2="92"
          gradientUnits="userSpaceOnUse"
        >
          <stop offset="0" stopColor="#F6E6BE" />
          <stop offset="0.5" stopColor="#CDAA6B" />
          <stop offset="1" stopColor="#8F7548" />
        </linearGradient>
      </defs>
      <circle cx="50" cy="50" r="45" stroke={`url(#${gradId})`} strokeWidth="1.8" />
      <path
        d="M38 28V74M38 28H55M38 51H56"
        stroke={`url(#${gradId})`}
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M69 15Q70.5 27 83 28.5Q70.5 30 69 42Q67.5 30 55 28.5Q67.5 27 69 15Z"
        fill={`url(#${gradId})`}
      />
    </svg>
  );
}

export default function FitWitLogo({
  iconSize = 34,
  fontSize = '1.35rem',
  letterSpacing = '5px',
  showTagline = false,
  className = '',
}) {
  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '12px' }}>
      <FitWitMonogram size={iconSize} />
      <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1 }}>
        <span
          className={className}
          style={{
            fontFamily: "'Outfit', var(--fb), sans-serif",
            fontSize,
            fontWeight: 500,
            letterSpacing,
            color: '#F5ECD9',
            textTransform: 'uppercase',
          }}
        >
          FIT<span style={{ color: '#D2B073' }}>WIT</span>
        </span>
        {showTagline && (
          <span
            style={{
              fontFamily: "'Outfit', var(--fm), sans-serif",
              fontSize: '9px',
              fontWeight: 300,
              letterSpacing: '4px',
              color: '#CDBB95',
              marginTop: '6px',
              textTransform: 'uppercase',
            }}
          >
            INTELLIGENT STYLE
          </span>
        )}
      </div>
    </div>
  );
}
