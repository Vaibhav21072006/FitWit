import React from 'react';

export default function PersonalStyleAnalysisSection({ user, onOpenScanner, onOpenSkin }) {
  const measurements = user?.measurements || { chest_cm: 96, waist_cm: 78, hips_cm: 102, body_type: 'Mesomorph' };
  const skinTone = user?.skin_tone || 'Medium';

  return (
    <section className="section" style={{ background: 'var(--bg-secondary)', position: 'relative', overflow: 'hidden' }}>
      <div className="glow-orb-purple" style={{ width: '650px', height: '650px', top: '10%', left: '-150px', opacity: 0.4 }} />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        
        {/* Section Header */}
        <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 60px' }}>
          <div className="section-label" style={{ justifyContent: 'center' }}>03 · ANTHROPOMETRIC ARCHITECTURE</div>
          <h2 className="section-title">
            UNDERSTANDING <em>YOUR SILHOUETTE</em>
          </h2>
          <p style={{ color: 'var(--t2)', fontSize: '1.08rem', marginTop: '16px', lineHeight: 1.8 }}>
            Every individual possesses a distinct anatomical geometry. We map your exact body ratios and complexion undertones to deliver pieces that fall with tailor-made precision.
          </p>
        </div>

        {/* 2-Column Luxury Split */}
        <div style={{ display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: '48px', alignItems: 'center' }}>
          
          {/* Left Column: Visual Analysis Frame */}
          <div className="card-glass" style={{
            padding: '14px', borderRadius: 'var(--r-xl)', overflow: 'hidden', position: 'relative'
          }}>
            <div style={{ position: 'relative', width: '100%', height: '520px', borderRadius: 'var(--r-lg)', overflow: 'hidden', background: 'var(--obsidian)' }}>
              <img
                src="/assets/editorial_analysis.jpg"
                alt="Silhouette Analysis"
                style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.08) brightness(0.95)' }}
              />

              {/* Holographic Silhouette Landmark Overlay Badge */}
              <div style={{
                position: 'absolute', top: '20px', left: '20px',
                background: 'var(--bg-card)', backdropFilter: 'blur(16px)',
                border: '1px solid var(--purple-glow)', borderRadius: '16px', padding: '6px 14px',
                display: 'flex', alignItems: 'center', gap: '8px'
              }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--purple-glow)', boxShadow: '0 0 10px var(--purple-glow)' }} />
                <span style={{ fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--t1)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                  {measurements.body_type} SILHOUETTE ACTIVE
                </span>
              </div>

              {/* Floating Bottom Card */}
              <div style={{
                position: 'absolute', bottom: '20px', left: '20px', right: '20px',
                background: 'var(--bg-card)', backdropFilter: 'blur(20px)',
                border: '1px solid var(--glass-border)', borderRadius: 'var(--r-md)', padding: '16px 20px'
              }}>
                <div style={{ fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--gold)', letterSpacing: '1.5px', marginBottom: '4px' }}>
                  RECOMMENDED TAILORING CUT
                </div>
                <div style={{ fontFamily: 'var(--fd)', fontSize: '1.3rem', color: 'var(--t1)' }}>
                  Structured Shoulders & Tapered High-Rise Trousers
                </div>
              </div>
            </div>
          </div>

          {/* Right Column: Two Luxury Analysis Glass Panels */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            {/* Panel 1: Body Measurements */}
            <div className="card-glass" style={{ padding: '32px', borderRadius: 'var(--r-lg)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--gold)', fontFamily: 'var(--fm)', letterSpacing: '1.5px' }}>DIMENSIONAL METRICS</div>
                  <h3 style={{ fontFamily: 'var(--fd)', fontSize: '1.8rem', color: 'var(--t1)', marginTop: '4px', textTransform: 'capitalize' }}>
                    {measurements.body_type} Build
                  </h3>
                </div>
                <button className="btn btn-outline" style={{ padding: '6px 16px', fontSize: '10px' }} onClick={onOpenScanner}>
                  Re-Scan
                </button>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginTop: '20px' }}>
                {[
                  { label: 'CHEST', val: `${measurements.chest_cm || 96} cm` },
                  { label: 'WAIST', val: `${measurements.waist_cm || 78} cm` },
                  { label: 'HIPS', val: `${measurements.hips_cm || 102} cm` }
                ].map((m, i) => (
                  <div key={i} style={{ background: 'var(--glass-bg)', padding: '16px', borderRadius: 'var(--r-md)', border: '1px solid var(--glass-border)', textAlign: 'center' }}>
                    <div style={{ fontSize: '10px', color: 'var(--t3)', fontFamily: 'var(--fm)', letterSpacing: '1px' }}>{m.label}</div>
                    <div style={{ fontFamily: 'var(--fm)', fontSize: '1.3rem', color: 'var(--t1)', fontWeight: 700, marginTop: '4px' }}>{m.val}</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Panel 2: Skin Spectrum */}
            <div className="card-glass" style={{ padding: '32px', borderRadius: 'var(--r-lg)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                <div>
                  <div style={{ fontSize: '11px', color: 'var(--purple-glow)', fontFamily: 'var(--fm)', letterSpacing: '1.5px' }}>COMPLEXION SPECTRUM</div>
                  <h3 style={{ fontFamily: 'var(--fd)', fontSize: '1.8rem', color: 'var(--t1)', marginTop: '4px', textTransform: 'capitalize' }}>
                    {skinTone} Undertone
                  </h3>
                </div>
                <button className="btn btn-gold" style={{ padding: '6px 16px', fontSize: '10px' }} onClick={onOpenSkin}>
                  Detect Undertone
                </button>
              </div>

              <p style={{ color: 'var(--t2)', fontSize: '13px', lineHeight: 1.6, marginBottom: '20px' }}>
                Harmonized with royal violets, deep emeralds, and champagne gold accents for maximum visual contrast.
              </p>

              <div>
                <div style={{ fontSize: '10px', color: 'var(--lavender-soft)', fontFamily: 'var(--fm)', letterSpacing: '1.5px', marginBottom: '10px' }}>
                  CURATED HARMONY PALETTE:
                </div>
                <div style={{ display: 'flex', gap: '12px' }}>
                  {['#160a2b', '#5b2c6f', '#c9a84c', '#1b4f72', '#145a32'].map((hex, i) => (
                    <div key={i} style={{
                      width: '46px', height: '46px', borderRadius: '12px', background: hex,
                      border: '1px solid var(--glass-border)', boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                      transition: 'transform 0.25s'
                    }}
                      onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-3px)')}
                      onMouseLeave={(e) => (e.currentTarget.style.transform = 'none')}
                    />
                  ))}
                </div>
              </div>
            </div>

          </div>

        </div>

      </div>
    </section>
  );
}
