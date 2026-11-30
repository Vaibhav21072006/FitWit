import React from 'react';

export default function FinalCTASection({ onExplore }) {
  return (
    <section className="section" style={{
      background: 'radial-gradient(ellipse 90% 80% at 50% 50%, var(--bg-tertiary) 0%, var(--bg-secondary) 70%, var(--obsidian) 100%)',
      position: 'relative', overflow: 'hidden', textAlign: 'center', padding: '160px 0'
    }}>
      {/* Background Glow Orb */}
      <div className="glow-orb-purple" style={{ width: '850px', height: '850px', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', opacity: 0.75 }} />

      <div className="container" style={{ position: 'relative', zIndex: 10, maxWidth: '900px' }}>
        <div className="section-label" style={{ justifyContent: 'center' }}>
          10 · THE FUTURE OF PERSONAL FASHION
        </div>

        <h2 className="section-title" style={{ fontSize: 'clamp(3rem, 7vw, 5.8rem)', margin: '24px 0 32px', lineHeight: 1.05 }}>
          STYLE THAT<br />
          <em>KNOWS YOU.</em>
        </h2>

        <p style={{ color: 'var(--t2)', fontSize: '1.2rem', maxWidth: '640px', margin: '0 auto 48px', lineHeight: 1.85 }}>
          Transform your personal wardrobe with precision body measurements and color harmony intelligence. Your bespoke fashion identity awaits.
        </p>

        <div style={{ display: 'flex', gap: '20px', justifyContent: 'center' }}>
          <button className="btn btn-gold" style={{ padding: '16px 48px', fontSize: '13px' }} onClick={onExplore}>
            EXPLORE THE COLLECTION
          </button>
        </div>
      </div>
    </section>
  );
}
