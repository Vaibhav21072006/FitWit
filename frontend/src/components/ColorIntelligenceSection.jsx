import React, { useState } from 'react';

export default function ColorIntelligenceSection({ user, onOpenSkin }) {
  const [selectedTone, setSelectedTone] = useState(user?.skin_tone || 'medium');

  const tones = {
    fair: {
      label: 'Fair Complexion',
      hex: '#f5dcc8',
      tip: 'Cool jewel tones, deep emeralds, and royal blues create breathtaking visual contrast.',
      palette: ['#1a2a3a', '#5b2c6f', '#1b4f72', '#145a32', '#7b241c']
    },
    light: {
      label: 'Light Complexion',
      hex: '#f0c8a0',
      tip: 'Warm earth tones, soft pastels, and champagne gold accentuate natural radiance.',
      palette: ['#c0392b', '#d35400', '#16a085', '#7d3c98', '#2c3e50']
    },
    medium: {
      label: 'Medium Complexion',
      hex: '#d4a574',
      tip: 'Rich amber, burgundy, cobalt blue, and burnt orange bring out golden undertones.',
      palette: ['#b9770e', '#922b21', '#117864', '#af7ac5', '#283747']
    },
    tan: {
      label: 'Tan Complexion',
      hex: '#c68642',
      tip: 'Vibrant warm tones, saffron gold, and deep plum make your complexion pop.',
      palette: ['#d35400', '#900c3f', '#1abc9c', '#f1c40f', '#581845']
    },
    deep: {
      label: 'Deep Complexion',
      hex: '#8d5524',
      tip: 'Electric hues, stark white, magenta, and bright teal produce high-fashion drama.',
      palette: ['#e74c3c', '#8e44ad', '#1abc9c', '#f39c12', '#3498db']
    },
    dark: {
      label: 'Dark Complexion',
      hex: '#5c3317',
      tip: 'Radiant yellow, neon emerald, metallic gold, and deep violet create iconic silhouettes.',
      palette: ['#f1c40f', '#e67e22', '#1abc9c', '#9b59b6', '#ecf0f1']
    }
  };

  const activeData = tones[selectedTone] || tones.medium;

  return (
    <section className="section" style={{ background: 'var(--bg-secondary)', position: 'relative', overflow: 'hidden' }}>
      <div className="glow-orb-purple" style={{ width: '700px', height: '700px', bottom: '-150px', right: '-150px', opacity: 0.5 }} />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        
        {/* Section Header */}
        <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 52px' }}>
          <div className="section-label" style={{ justifyContent: 'center' }}>06 · COMPLEXION SPECTRUM HARMONY</div>
          <h2 className="section-title">
            COLOR <em>INTELLIGENCE</em>
          </h2>
          <p style={{ color: 'var(--t2)', fontSize: '1.1rem', marginTop: '16px', lineHeight: 1.8 }}>
            By extracting skin undertone spectra, FitWit curates high-fashion color harmony charts designed to elevate your personal presence.
          </p>
        </div>

        {/* Tone Selector Pills */}
        <div style={{ display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap', marginBottom: '52px' }}>
          {Object.keys(tones).map((key) => (
            <button
              key={key}
              onClick={() => setSelectedTone(key)}
              style={{
                display: 'flex', alignItems: 'center', gap: '10px', padding: '10px 22px', borderRadius: '30px',
                background: selectedTone === key ? 'rgba(180, 156, 132, 0.2)' : 'var(--bg-card)',
                border: selectedTone === key ? '1px solid var(--purple-glow)' : '1px solid var(--glass-border)',
                color: selectedTone === key ? 'var(--t1)' : 'var(--t2)',
                boxShadow: selectedTone === key ? '0 0 24px rgba(180, 156, 132, 0.4)' : 'none',
                transition: 'all 0.3s'
              }}
            >
              <span style={{ width: '16px', height: '16px', borderRadius: '50%', background: tones[key].hex, border: '1px solid #fff' }} />
              <span style={{ fontSize: '11px', textTransform: 'capitalize', fontFamily: 'var(--fm)' }}>{key}</span>
            </button>
          ))}
        </div>

        {/* 2-Column Luxury Visual & Swatches */}
        <div style={{ display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: '52px', alignItems: 'center' }}>
          
          <div className="card-glass" style={{ padding: '12px', borderRadius: 'var(--r-xl)', overflow: 'hidden' }}>
            <div style={{ width: '100%', height: '440px', borderRadius: 'var(--r-lg)', overflow: 'hidden', background: 'var(--obsidian)' }}>
              <img src="/assets/color_intelligence.jpg" alt="Color Intelligence" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            </div>
          </div>

          <div>
            <div className="card-glass" style={{ padding: '40px', borderRadius: 'var(--r-xl)' }}>
              
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px' }}>
                <div style={{ width: '52px', height: '52px', borderRadius: '50%', background: activeData.hex, border: '3px solid #fff', boxShadow: '0 0 20px rgba(0,0,0,0.2)' }} />
                <div>
                  <h3 style={{ fontFamily: 'var(--fd)', fontSize: '2.2rem', color: 'var(--t1)' }}>{activeData.label}</h3>
                  <div style={{ fontSize: '11px', color: 'var(--gold)', fontFamily: 'var(--fm)', letterSpacing: '1px' }}>HARMONY SPECTRUM MATCH</div>
                </div>
              </div>

              <p style={{ color: 'var(--t2)', fontSize: '1.05rem', lineHeight: 1.8, marginBottom: '32px' }}>
                {activeData.tip}
              </p>

              <div>
                <div style={{ fontSize: '11px', color: 'var(--lavender-soft)', letterSpacing: '2px', fontFamily: 'var(--fm)', marginBottom: '16px' }}>
                  CURATED HARMONY PALETTE:
                </div>
                <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap' }}>
                  {activeData.palette.map((hex, i) => (
                    <div key={i} style={{ textAlign: 'center' }}>
                      <div
                        style={{
                          width: '56px', height: '56px', borderRadius: '14px', background: hex,
                          border: '1px solid var(--glass-border)', boxShadow: '0 8px 16px rgba(0,0,0,0.25)',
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

              <button className="btn btn-gold" style={{ width: '100%', marginTop: '36px' }} onClick={onOpenSkin}>
                Detect My Exact Undertone
              </button>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
