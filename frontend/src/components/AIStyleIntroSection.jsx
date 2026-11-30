import React from 'react';

export default function AIStyleIntroSection({ onStartScan }) {
  return (
    <section className="section" style={{
      background: 'linear-gradient(180deg, var(--obsidian) 0%, var(--bg-secondary) 100%)',
      position: 'relative', overflow: 'hidden'
    }}>
      <div className="glow-orb-purple" style={{ width: '750px', height: '750px', top: '-150px', right: '-200px', opacity: 0.45 }} />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.05fr 0.95fr', gap: '72px', alignItems: 'center' }}>
          
          {/* Left: Editorial Fashion Narrative */}
          <div>
            <div className="section-label">ATELIER INTELLIGENCE · 2026</div>
            <h2 className="section-title" style={{ marginBottom: '28px' }}>
              WHERE COUTURE<br />
              <em>MEETS PRECISION</em>
            </h2>
            <p style={{ color: 'var(--t2)', fontSize: '1.12rem', lineHeight: 1.85, marginBottom: '36px', maxWidth: '520px' }}>
              FitWit bridges haute couture craftsmanship with advanced 3D anthropometric vision. By analyzing your posture, skeletal proportions, and complexion undertones, we curate bespoke wardrobes engineered exclusively for your silhouette.
            </p>

            <div style={{ display: 'flex', gap: '20px', alignItems: 'center', flexWrap: 'wrap' }}>
              <button className="btn btn-gold" onClick={onStartScan}>
                Initiate Body Scan
              </button>
              <span style={{ fontFamily: 'var(--fm)', fontSize: '11px', color: 'var(--purple-glow)', letterSpacing: '1px' }}>
                ● 33-POINT SKELETAL MAPPING
              </span>
            </div>

            {/* Micro Highlights */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginTop: '48px', paddingTop: '36px', borderTop: '1px solid var(--glass-border)' }}>
              {[
                { label: 'TAILORED CUTS', desc: 'Mapped to your exact shoulder & waist ratio.' },
                { label: 'COLOR HARMONY', desc: 'Complexion undertone palette matching.' },
                { label: 'ZERO GUESSWORK', desc: 'Eliminate sizing doubts with 3D simulation.' }
              ].map((item, i) => (
                <div key={i}>
                  <div style={{ fontFamily: 'var(--fm)', fontSize: '10px', color: 'var(--gold)', letterSpacing: '1.5px', marginBottom: '6px' }}>{item.label}</div>
                  <p style={{ color: 'var(--t3)', fontSize: '12px', lineHeight: 1.5 }}>{item.desc}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Right: High-Fashion Editorial Image Frame */}
          <div style={{ position: 'relative' }}>
            <div className="card-glass" style={{
              padding: '14px', borderRadius: 'var(--r-xl)', overflow: 'hidden'
            }}>
              <div style={{ position: 'relative', width: '100%', height: '540px', borderRadius: 'var(--r-lg)', overflow: 'hidden', background: 'var(--bg-secondary)' }}>
                <img
                  src="/assets/editorial_intro.jpg"
                  alt="FitWit Haute Couture"
                  style={{
                    width: '100%', height: '100%', objectFit: 'cover',
                    filter: 'contrast(1.08) brightness(0.96)', transition: 'transform 0.6s ease-out'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.05)')}
                  onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                />

                {/* Floating Glass Badge */}
                <div style={{
                  position: 'absolute', bottom: '24px', left: '24px', right: '24px',
                  background: 'var(--bg-card)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
                  border: '1px solid var(--glass-border)', borderRadius: 'var(--r-md)', padding: '16px 20px',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                }}>
                  <div>
                    <div style={{ fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--gold)', letterSpacing: '1.5px' }}>HAUTE COUTURE EDIT</div>
                    <div style={{ fontFamily: 'var(--fd)', fontSize: '1.4rem', color: 'var(--t1)' }}>Ethereal Violet Silk Silhouette</div>
                  </div>
                  <span style={{
                    background: 'rgba(180, 156, 132, 0.18)', border: '1px solid var(--purple-glow)',
                    color: 'var(--purple-glow)', fontSize: '10px', fontFamily: 'var(--fm)', padding: '4px 10px', borderRadius: '12px'
                  }}>
                    AW 2026
                  </span>
                </div>
              </div>
            </div>
          </div>

        </div>
      </div>
    </section>
  );
}
