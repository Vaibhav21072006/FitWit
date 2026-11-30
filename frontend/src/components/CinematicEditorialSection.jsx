import React from 'react';

export default function CinematicEditorialSection({ onStartScan }) {
  return (
    <section className="section" style={{
      background: 'linear-gradient(180deg, var(--obsidian) 0%, var(--bg-secondary) 100%)',
      padding: '80px 0', position: 'relative', overflow: 'hidden'
    }}>
      <div className="glow-orb-purple" style={{ width: '850px', height: '850px', top: '-200px', right: '-250px', opacity: 0.5 }} />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        
        {/* Massive Editorial Header */}
        <div style={{ marginBottom: '40px' }} data-reveal="up">
          <div className="section-label">THE 2026 ATELIER MANIFESTO</div>
          <h2 style={{
            fontFamily: 'var(--fd)', fontSize: 'clamp(3rem, 7vw, 6.5rem)',
            fontWeight: 300, lineHeight: 1.02, letterSpacing: '-0.03em', color: 'var(--t1)',
            maxWidth: '1100px'
          }}>
            CLOTHES SHOULD FIT <em>YOUR BODY,</em><br />
            NOT THE OTHER WAY AROUND.
          </h2>
        </div>

        {/* 2-Column Asymmetric High-Fashion Layout */}
        <div data-reveal="up" data-reveal-delay="200" style={{ display: 'grid', gridTemplateColumns: '1.2fr 0.8fr', gap: '50px', alignItems: 'center' }}>
          
          {/* Left: Full-Height Editorial Photo with Floating Glass Info */}
          <div style={{ position: 'relative', borderRadius: 'var(--r-xl)', overflow: 'hidden', height: '620px', background: 'var(--obsidian)' }}>
            <img
              src="https://images.unsplash.com/photo-1490481651871-ab68de25d43d?auto=format&fit=crop&w=1400&q=85"
              alt="Haute Couture Runway"
              style={{
                width: '100%', height: '100%', objectFit: 'cover',
                filter: 'contrast(1.1) brightness(0.95)', transition: 'transform 0.7s ease-out'
              }}
              onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.04)')}
              onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
            />

            {/* Gradient Shade */}
            <div style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(to top, var(--obsidian) 0%, rgba(10, 9, 8, 0.2) 60%, transparent 100%)'
            }} />

            {/* Floating Editorial Badge */}
            <div style={{
              position: 'absolute', bottom: '32px', left: '32px', right: '32px',
              background: 'var(--bg-card)', backdropFilter: 'blur(28px)', WebkitBackdropFilter: 'blur(28px)',
              border: '1px solid var(--glass-border)', borderRadius: 'var(--r-lg)', padding: '24px 32px',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
              <div>
                <div style={{ fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--gold)', letterSpacing: '2px' }}>RUNWAY EDITION · VOL 01</div>
                <div style={{ fontFamily: 'var(--fd)', fontSize: '1.8rem', color: 'var(--t1)', marginTop: '2px' }}>Ethereal Plum Silk Silhouette</div>
              </div>
              <button className="btn btn-gold" style={{ padding: '10px 24px', fontSize: '11px' }} onClick={onStartScan}>
                Try On
              </button>
            </div>
          </div>

          {/* Right: Clean Narrative & Big Stats */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '48px' }}>
            <p style={{ color: 'var(--t2)', fontSize: '1.25rem', lineHeight: 1.85, fontWeight: 300 }}>
              Traditional sizing is broken. FitWit captures 33 anatomical landmarks directly from your camera, analyzing your skeletal frame, shoulder slopes, and skin undertones to drape haute couture garments with millimeter accuracy.
            </p>

            {/* Big Numbers Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '40px', borderTop: '1px solid var(--glass-border)', paddingTop: '40px' }}>
              <div>
                <div style={{ fontFamily: 'var(--fd)', fontSize: '3.6rem', color: 'var(--gold)', lineHeight: 1 }}>33</div>
                <div style={{ fontFamily: 'var(--fm)', fontSize: '11px', color: 'var(--t3)', letterSpacing: '1px', marginTop: '6px' }}>
                  ANATOMICAL LANDMARKS
                </div>
              </div>

              <div>
                <div style={{ fontFamily: 'var(--fd)', fontSize: '3.6rem', color: 'var(--purple-glow)', lineHeight: 1 }}>0.02s</div>
                <div style={{ fontFamily: 'var(--fm)', fontSize: '11px', color: 'var(--t3)', letterSpacing: '1px', marginTop: '6px' }}>
                  CLOTH PHYSICS LATENCY
                </div>
              </div>

              <div>
                <div style={{ fontFamily: 'var(--fd)', fontSize: '3.6rem', color: 'var(--purple-glow)', lineHeight: 1 }}>52+</div>
                <div style={{ fontFamily: 'var(--fm)', fontSize: '11px', color: 'var(--t3)', letterSpacing: '1px', marginTop: '6px' }}>
                  DEEPFASHION2 ARCHIVES
                </div>
              </div>

              <div>
                <div style={{ fontFamily: 'var(--fd)', fontSize: '3.6rem', color: 'var(--gold)', lineHeight: 1 }}>100%</div>
                <div style={{ fontFamily: 'var(--fm)', fontSize: '11px', color: 'var(--t3)', letterSpacing: '1px', marginTop: '6px' }}>
                  BESPOKE FIT GUARANTEE
                </div>
              </div>
            </div>

            <div>
              <button className="btn btn-purple" style={{ padding: '16px 44px', fontSize: '13px' }} onClick={onStartScan}>
                Initiate Body Scan
              </button>
            </div>
          </div>

        </div>

      </div>
    </section>
  );
}
