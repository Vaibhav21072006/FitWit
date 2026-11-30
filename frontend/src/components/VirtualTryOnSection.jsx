import React, { useState } from 'react';

export default function VirtualTryOnSection({ onStartScan }) {
  const [activeFabric, setActiveFabric] = useState('silk');

  const fabrics = {
    silk: {
      title: 'Italian Mulberry Silk Satin',
      weight: '85 gsm',
      drape: 'Fluid Cascade Drape',
      desc: 'Micro-wrinkle dynamics simulate lightweight evening satin with soft light refraction.'
    },
    velvet: {
      title: 'Midnight Cotton Velvet',
      weight: '340 gsm',
      drape: 'Structured Plush Drape',
      desc: 'Dense pile light absorption generates rich depth of shadow across contoured lapels.'
    },
    cashmere: {
      title: 'Mongolian 2-Ply Cashmere',
      weight: '260 gsm',
      drape: 'Soft Thermal Cling',
      desc: 'Seamless dimensional elasticity conforms naturally across chest and shoulder points.'
    }
  };

  const current = fabrics[activeFabric] || fabrics.silk;

  return (
    <section className="section" style={{
      background: 'linear-gradient(180deg, var(--obsidian) 0%, var(--bg-secondary) 100%)',
      position: 'relative', overflow: 'hidden'
    }}>
      <div className="glow-orb-purple" style={{ width: '800px', height: '800px', top: '-200px', right: '-200px', opacity: 0.55 }} />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 0.85fr', gap: '64px', alignItems: 'center' }}>
          
          {/* Left Column: Interactive 3D Try-On Visual Frame */}
          <div style={{ position: 'relative' }}>
            <div className="card-glass" style={{
              padding: '16px', borderRadius: 'var(--r-xl)', overflow: 'hidden', position: 'relative'
            }}>
              <div style={{ position: 'relative', width: '100%', height: '540px', borderRadius: 'var(--r-lg)', overflow: 'hidden', background: 'var(--obsidian)' }}>
                <img
                  src="/assets/virtual_tryon.jpg"
                  alt="3D Virtual Try-On"
                  style={{
                    width: '100%', height: '100%', objectFit: 'cover',
                    filter: 'contrast(1.1) brightness(0.98)', transition: 'transform 0.5s ease'
                  }}
                />

                {/* Holographic Purple Fit Grid */}
                <div style={{
                  position: 'absolute', inset: 0,
                  background: 'radial-gradient(circle at 50% 40%, rgba(180, 156, 132, 0.15), transparent 70%)',
                  pointerEvents: 'none'
                }} />

                {/* Top Live Try-On Badge */}
                <div style={{
                  position: 'absolute', top: '20px', left: '20px',
                  background: 'var(--bg-card)', backdropFilter: 'blur(16px)',
                  border: '1px solid var(--purple-glow)', borderRadius: '16px', padding: '6px 14px',
                  display: 'flex', alignItems: 'center', gap: '8px'
                }}>
                  <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--purple-glow)', boxShadow: '0 0 10px var(--purple-glow)' }} />
                  <span style={{ fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--t1)', letterSpacing: '1px' }}>
                    REAL-TIME 3D DRAPE ACTIVE
                  </span>
                </div>

                {/* Floating Interactive Fabric Layer Switcher */}
                <div style={{
                  position: 'absolute', bottom: '24px', left: '24px', right: '24px',
                  background: 'var(--bg-card)', backdropFilter: 'blur(24px)',
                  border: '1px solid var(--glass-border)', borderRadius: 'var(--r-md)', padding: '16px 20px',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px'
                }}>
                  <div>
                    <div style={{ fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--purple-glow)', letterSpacing: '1px' }}>
                      ACTIVE SIMULATION
                    </div>
                    <div style={{ fontFamily: 'var(--fd)', fontSize: '1.2rem', color: 'var(--gold)' }}>
                      {current.title}
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: '8px' }}>
                    {['silk', 'velvet', 'cashmere'].map((f) => (
                      <button
                        key={f}
                        onClick={() => setActiveFabric(f)}
                        style={{
                          padding: '6px 14px', borderRadius: '14px', fontSize: '10px', fontFamily: 'var(--fm)', textTransform: 'uppercase',
                          background: activeFabric === f ? 'linear-gradient(135deg, var(--purple-electric), var(--magenta-accent))' : 'var(--glass-bg)',
                          color: activeFabric === f ? '#fff' : 'var(--t2)',
                          border: activeFabric === f ? '1px solid var(--purple-glow)' : '1px solid var(--glass-border)',
                          transition: 'all 0.2s'
                        }}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

              </div>
            </div>
          </div>

          {/* Right Column: Editorial Text & Simulation Specs */}
          <div>
            <div className="section-label">05 · VIRTUAL FITTING ATELIER</div>
            <h2 className="section-title" style={{ marginBottom: '24px', lineHeight: 1.1 }}>
              TRUE-TO-LIFE<br />
              <em>CLOTH DRAPE</em>
            </h2>
            <p style={{ color: 'var(--t2)', fontSize: '1.1rem', lineHeight: 1.85, marginBottom: '32px' }}>
              Experience physical fabric drape dynamics, tension distribution, and silhouette movement without physical try-ons. Our renderer maps exact garment grain tension across your 3D body scan.
            </p>

            {/* Live Fabric Spec Card */}
            <div className="card-glass" style={{ padding: '24px', borderRadius: 'var(--r-md)', marginBottom: '36px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
                <span style={{ fontSize: '11px', color: 'var(--gold)', fontFamily: 'var(--fm)' }}>FABRIC WEIGHT: {current.weight}</span>
                <span style={{ fontSize: '11px', color: 'var(--purple-glow)', fontFamily: 'var(--fm)' }}>{current.drape}</span>
              </div>
              <p style={{ color: 'var(--t2)', fontSize: '13px', lineHeight: 1.6 }}>
                {current.desc}
              </p>
            </div>

            <button className="btn btn-gold" onClick={onStartScan}>
              Launch 3D Virtual Fitting Room
            </button>
          </div>

        </div>
      </div>
    </section>
  );
}
