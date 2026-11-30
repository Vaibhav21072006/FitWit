import React, { useState } from 'react';

export default function CinematicColorSpectrumSection({ user, onOpenSkin }) {
  const [selectedTone, setSelectedTone] = useState(user?.skin_tone || 'medium');

  const complexions = {
    fair: {
      label: 'Fair Complexion',
      hex: '#f5dcc8',
      description: 'Cool jewel tones, deep imperial emeralds, and midnight sapphire produce sublime editorial contrast.',
      palette: ['#1a2a3a', '#5b2c6f', '#1b4f72', '#145a32', '#7b241c']
    },
    light: {
      label: 'Light Complexion',
      hex: '#f0c8a0',
      description: 'Warm terracotta, champagne gold, and muted rose accentuate natural facial radiance.',
      palette: ['#c0392b', '#d35400', '#16a085', '#7d3c98', '#2c3e50']
    },
    medium: {
      label: 'Medium Complexion',
      hex: '#d4a574',
      description: 'Rich amber, burgundy, cobalt blue, and burnt saffron illuminate warm golden undertones.',
      palette: ['#b9770e', '#922b21', '#117864', '#af7ac5', '#283747']
    },
    tan: {
      label: 'Tan Complexion',
      hex: '#c68642',
      description: 'Vibrant saffron gold, royal plum, and vivid teal bring luminous warmth to contoured silhouettes.',
      palette: ['#d35400', '#900c3f', '#1abc9c', '#f1c40f', '#581845']
    },
    deep: {
      label: 'Deep Complexion',
      hex: '#8d5524',
      description: 'Electric magenta, stark alabaster, and bright turquoise generate iconic runway drama.',
      palette: ['#e74c3c', '#8e44ad', '#1abc9c', '#f39c12', '#3498db']
    },
    dark: {
      label: 'Dark Complexion',
      hex: '#5c3317',
      description: 'Radiant saffron yellow, metallic gold, neon emerald, and imperial violet create striking visual impact.',
      palette: ['#f1c40f', '#e67e22', '#1abc9c', '#9b59b6', '#ecf0f1']
    }
  };

  const active = complexions[selectedTone] || complexions.medium;

  return (
    <section className="section" style={{
      background: 'linear-gradient(180deg, var(--bg-secondary) 0%, var(--obsidian) 100%)',
      padding: '80px 0', position: 'relative', overflow: 'hidden'
    }}>
      <div className="glow-orb-purple" style={{ width: '800px', height: '800px', bottom: '-150px', right: '-200px', opacity: 0.5 }} />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        
        {/* Header */}
        <div data-reveal="up" style={{ textAlign: 'center', maxWidth: '800px', margin: '0 auto 36px' }}>
          <div className="section-label" style={{ justifyContent: 'center' }}>03 · CHROMATIC UNDERTONE HARMONY</div>
          <h2 style={{
            fontFamily: 'var(--fd)', fontSize: 'clamp(2.8rem, 6vw, 5.2rem)',
            fontWeight: 300, lineHeight: 1.05, letterSpacing: '-0.02em', color: 'var(--t1)'
          }}>
            PRECISION <em>COLOR INTELLIGENCE</em>
          </h2>
          <p style={{ color: 'var(--t2)', fontSize: '1.15rem', marginTop: '14px', lineHeight: 1.7 }}>
            OpenCV extracts your exact skin undertone spectra to recommend high-fashion fabric palettes that elevate your complexion.
          </p>
        </div>

        {/* Complexion Selector Pills */}
        <div data-reveal="up" data-reveal-delay="200" style={{ display: 'flex', justifyContent: 'center', gap: '14px', flexWrap: 'wrap', marginBottom: '36px' }}>
          {Object.keys(complexions).map((k) => (
            <button
              key={k}
              onClick={() => setSelectedTone(k)}
              style={{
                display: 'flex', alignItems: 'center', gap: '10px', padding: '12px 24px', borderRadius: '30px',
                background: selectedTone === k ? 'var(--bg-card-hover)' : 'var(--bg-card)',
                border: selectedTone === k ? '1.5px solid var(--gold)' : '1px solid var(--glass-border)',
                color: selectedTone === k ? 'var(--t1)' : 'var(--t2)',
                boxShadow: selectedTone === k ? '0 0 24px rgba(201, 168, 76, 0.4)' : 'none',
                transform: selectedTone === k ? 'translateY(-2px)' : 'none', transition: 'all 0.25s ease'
              }}
            >
              <span style={{ width: '16px', height: '16px', borderRadius: '50%', background: complexions[k].hex, border: '1px solid #fff' }} />
              <span style={{ fontSize: '11px', fontFamily: 'var(--fm)', textTransform: 'uppercase', letterSpacing: '1px' }}>{k}</span>
            </button>
          ))}
        </div>

        {/* 2-Column Full-Bleed Chroma Stage */}
        <div className="card-glass" style={{
          padding: '48px', borderRadius: 'var(--r-xl)',
          display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '60px', alignItems: 'center'
        }}>
          {/* Visual Swatch Image */}
          <div style={{ position: 'relative', width: '100%', height: '440px', borderRadius: 'var(--r-lg)', overflow: 'hidden', background: 'var(--obsidian)' }}>
            <img
              src="/assets/color_intelligence.jpg"
              alt="Color Intelligence Fabric"
              style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.08) brightness(0.96)' }}
            />
          </div>

          {/* Details & Palette Swatches */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
              <div style={{ width: '56px', height: '56px', borderRadius: '50%', background: active.hex, border: '3px solid #fff', boxShadow: '0 0 24px rgba(201, 168, 76, 0.4)' }} />
              <div>
                <h3 style={{ fontFamily: 'var(--fd)', fontSize: '2.4rem', color: 'var(--t1)' }}>{active.label}</h3>
                <div style={{ fontSize: '11px', color: 'var(--gold)', fontFamily: 'var(--fm)', letterSpacing: '1px' }}>OPENCV HARMONY MATCH</div>
              </div>
            </div>

            <p style={{ color: 'var(--t2)', fontSize: '1.1rem', lineHeight: 1.8, marginBottom: '36px' }}>
              {active.description}
            </p>

            {/* Curated Palette Swatches */}
            <div>
              <div style={{ fontSize: '11px', color: 'var(--lavender-soft)', letterSpacing: '2px', fontFamily: 'var(--fm)', marginBottom: '16px' }}>
                CURATED HARMONY PALETTE:
              </div>
              <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                {active.palette.map((hex, i) => (
                  <div key={i} style={{ textAlign: 'center' }}>
                    <div
                      style={{
                        width: '56px', height: '56px', borderRadius: '14px', background: hex,
                        border: '1px solid var(--glass-border)', boxShadow: '0 6px 16px rgba(0,0,0,0.3)',
                        transition: 'transform 0.25s', cursor: 'pointer'
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-4px)')}
                      onMouseLeave={(e) => (e.currentTarget.style.transform = 'none')}
                    />
                    <div style={{ fontSize: '10px', color: 'var(--t3)', fontFamily: 'var(--fm)', marginTop: '8px' }}>{hex}</div>
                  </div>
                ))}
              </div>
            </div>

            <button className="btn btn-gold" style={{ width: '100%', marginTop: '40px', padding: '16px' }} onClick={onOpenSkin}>
              Detect My Exact Skin Tone
            </button>
          </div>
        </div>

      </div>
    </section>
  );
}
