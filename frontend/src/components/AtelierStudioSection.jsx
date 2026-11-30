import React, { useState } from 'react';

export default function AtelierStudioSection({ user, onOpenScanner, onOpenSkin }) {
  const [activeTab, setActiveTab] = useState('silhouette');
  const [activeFabric, setActiveFabric] = useState('silk');
  const [selectedTone, setSelectedTone] = useState(user?.skin_tone || 'medium');

  const measurements = user?.measurements || { chest_cm: 96, waist_cm: 78, hips_cm: 102, body_type: 'Mesomorph' };

  const fabrics = {
    silk: {
      name: 'Mulberry Silk Satin',
      desc: 'Liquid-like drape with natural luster and fluid kinetic motion across body contours.',
      weight: '85 gsm'
    },
    velvet: {
      name: 'Midnight Cotton Velvet',
      desc: 'Plush structured drape with deep shadow absorption across tailored lapels.',
      weight: '340 gsm'
    },
    cashmere: {
      name: 'Mongolian 2-Ply Cashmere',
      desc: 'Ultra-soft thermal cling that molds effortlessly across shoulders and chest.',
      weight: '260 gsm'
    }
  };

  const tones = {
    fair: { label: 'Fair Complexion', hex: '#f5dcc8', tip: 'Cool jewel tones, deep emeralds, and royal blues create breathtaking contrast.', palette: ['#1a2a3a', '#5b2c6f', '#1b4f72', '#145a32', '#7b241c'] },
    light: { label: 'Light Complexion', hex: '#f0c8a0', tip: 'Warm earth tones, soft pastels, and champagne gold accentuate natural radiance.', palette: ['#c0392b', '#d35400', '#16a085', '#7d3c98', '#2c3e50'] },
    medium: { label: 'Medium Complexion', hex: '#d4a574', tip: 'Rich amber, burgundy, cobalt blue, and burnt orange bring out golden undertones.', palette: ['#b9770e', '#922b21', '#117864', '#af7ac5', '#283747'] },
    tan: { label: 'Tan Complexion', hex: '#c68642', tip: 'Vibrant warm tones, saffron gold, and deep plum make your complexion pop.', palette: ['#d35400', '#900c3f', '#1abc9c', '#f1c40f', '#581845'] },
    deep: { label: 'Deep Complexion', hex: '#8d5524', tip: 'Electric hues, stark white, magenta, and bright teal produce high-fashion drama.', palette: ['#e74c3c', '#8e44ad', '#1abc9c', '#f39c12', '#3498db'] },
    dark: { label: 'Dark Complexion', hex: '#5c3317', tip: 'Radiant yellow, neon emerald, metallic gold, and deep violet create iconic silhouettes.', palette: ['#f1c40f', '#e67e22', '#1abc9c', '#9b59b6', '#ecf0f1'] }
  };

  const currentFabric = fabrics[activeFabric] || fabrics.silk;
  const currentTone = tones[selectedTone] || tones.medium;

  return (
    <section className="section" style={{
      background: 'linear-gradient(180deg, var(--obsidian) 0%, var(--bg-secondary) 100%)',
      position: 'relative', overflow: 'hidden'
    }}>
      <div className="glow-orb-purple" style={{ width: '700px', height: '700px', top: '10%', right: '-150px', opacity: 0.4 }} />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        
        {/* Editorial Section Header */}
        <div style={{ textAlign: 'center', maxWidth: '780px', margin: '0 auto 48px' }}>
          <div className="section-label" style={{ justifyContent: 'center' }}>FITWIT ATELIER STUDIO · 2026</div>
          <h2 className="section-title">
            THE BESPOKE <em>EXPERIENCE</em>
          </h2>
          <p style={{ color: 'var(--t2)', fontSize: '1.1rem', marginTop: '16px', lineHeight: 1.8 }}>
            An integrated virtual studio combining 3D body anthropometrics, real-time cloth physics, and complexion color harmony.
          </p>
        </div>

        {/* Studio Mode Selector Pills */}
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginBottom: '44px', flexWrap: 'wrap' }}>
          {[
            { id: 'silhouette', label: '01 · 3D BODY ANTHROPOMETRICS' },
            { id: 'tryon', label: '02 · REAL-TIME FABRIC DRAPE' },
            { id: 'color', label: '03 · COMPLEXION SPECTRUM' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '12px 28px', borderRadius: '30px', fontSize: '11px', fontFamily: 'var(--fm)', letterSpacing: '1.5px',
                background: activeTab === tab.id ? 'linear-gradient(135deg, var(--purple-electric), var(--magenta-accent))' : 'var(--bg-card)',
                color: activeTab === tab.id ? '#fff' : 'var(--t2)',
                border: activeTab === tab.id ? '1px solid var(--purple-glow)' : '1px solid var(--glass-border)',
                boxShadow: activeTab === tab.id ? '0 0 24px rgba(180, 156, 132, 0.4)' : 'var(--glass-glow)',
                transition: 'all 0.3s'
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Interactive Studio Stage */}
        <div className="card-glass" style={{
          padding: '48px', borderRadius: 'var(--r-xl)',
          display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '56px', alignItems: 'center'
        }}>
          
          {/* LEFT: Dynamic Visual Frame */}
          <div style={{ position: 'relative', width: '100%', height: '500px', borderRadius: 'var(--r-lg)', overflow: 'hidden', background: 'var(--obsidian)' }}>
            {activeTab === 'silhouette' && (
              <img
                src="/assets/editorial_analysis.jpg"
                alt="Body Silhouette Scan"
                style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.08) brightness(0.96)' }}
              />
            )}

            {activeTab === 'tryon' && (
              <img
                src="/assets/virtual_tryon.jpg"
                alt="Virtual Try-On 3D Drape"
                style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.1) brightness(0.98)' }}
              />
            )}

            {activeTab === 'color' && (
              <img
                src="/assets/color_intelligence.jpg"
                alt="Color Intelligence Palette"
                style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.08) brightness(0.96)' }}
              />
            )}

            {/* Floating Top Indicator */}
            <div style={{
              position: 'absolute', top: '20px', left: '20px',
              background: 'var(--bg-card)', backdropFilter: 'blur(16px)',
              border: '1px solid var(--purple-glow)', borderRadius: '16px', padding: '6px 14px',
              display: 'flex', alignItems: 'center', gap: '8px'
            }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: 'var(--purple-glow)', boxShadow: '0 0 10px var(--purple-glow)' }} />
              <span style={{ fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--t1)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                {activeTab === 'silhouette' && '33 LANDMARKS ACTIVE'}
                {activeTab === 'tryon' && `${currentFabric.name.toUpperCase()} DRAPE`}
                {activeTab === 'color' && `${currentTone.label.toUpperCase()}`}
              </span>
            </div>
          </div>

          {/* RIGHT: Studio Control & Narrative Panel */}
          <div>
            {/* 1. SILHOUETTE VIEW */}
            {activeTab === 'silhouette' && (
              <div>
                <div style={{ fontSize: '11px', color: 'var(--gold)', fontFamily: 'var(--fm)', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '8px' }}>
                  ANATOMICAL SCAN METRICS
                </div>
                <h3 style={{ fontFamily: 'var(--fd)', fontSize: '2.4rem', color: 'var(--t1)', marginBottom: '14px' }}>
                  {measurements.body_type} Silhouette
                </h3>
                <p style={{ color: 'var(--t2)', fontSize: '1.05rem', lineHeight: 1.8, marginBottom: '28px' }}>
                  Based on your skeletal posture landmarks, your optimal fit profile recommends structured shoulders with tapered waist room.
                </p>

                {/* Measurements Grid */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '16px', marginBottom: '32px' }}>
                  {[
                    { label: 'CHEST', val: `${measurements.chest_cm || 96} cm` },
                    { label: 'WAIST', val: `${measurements.waist_cm || 78} cm` },
                    { label: 'HIPS', val: `${measurements.hips_cm || 102} cm` }
                  ].map((m, i) => (
                    <div key={i} style={{ background: 'var(--glass-bg)', padding: '16px', borderRadius: 'var(--r-md)', border: '1px solid var(--glass-border)', textAlign: 'center' }}>
                      <div style={{ fontSize: '10px', color: 'var(--t3)', fontFamily: 'var(--fm)' }}>{m.label}</div>
                      <div style={{ fontFamily: 'var(--fm)', fontSize: '1.3rem', color: 'var(--t1)', fontWeight: 700, marginTop: '4px' }}>{m.val}</div>
                    </div>
                  ))}
                </div>

                <button className="btn btn-gold" onClick={onOpenScanner}>
                  Launch 3D Body Scanner
                </button>
              </div>
            )}

            {/* 2. TRY-ON VIEW */}
            {activeTab === 'tryon' && (
              <div>
                <div style={{ fontSize: '11px', color: 'var(--purple-glow)', fontFamily: 'var(--fm)', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '8px' }}>
                  3D FABRIC SIMULATION
                </div>
                <h3 style={{ fontFamily: 'var(--fd)', fontSize: '2.4rem', color: 'var(--t1)', marginBottom: '14px' }}>
                  {currentFabric.name}
                </h3>
                <p style={{ color: 'var(--t2)', fontSize: '1.05rem', lineHeight: 1.8, marginBottom: '24px' }}>
                  {currentFabric.desc}
                </p>

                {/* Fabric Switcher Pills */}
                <div style={{ marginBottom: '32px' }}>
                  <div style={{ fontSize: '10px', color: 'var(--t3)', fontFamily: 'var(--fm)', marginBottom: '12px' }}>SELECT FABRIC GRAIN:</div>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    {Object.keys(fabrics).map((f) => (
                      <button
                        key={f}
                        onClick={() => setActiveFabric(f)}
                        style={{
                          padding: '8px 18px', borderRadius: '20px', fontSize: '11px', fontFamily: 'var(--fm)', textTransform: 'capitalize',
                          background: activeFabric === f ? 'var(--purple-electric)' : 'var(--glass-bg)',
                          color: activeFabric === f ? '#fff' : 'var(--t2)',
                          border: activeFabric === f ? '1px solid var(--purple-glow)' : '1px solid var(--glass-border)'
                        }}
                      >
                        {f}
                      </button>
                    ))}
                  </div>
                </div>

                <button className="btn btn-purple" onClick={onOpenScanner}>
                  Open 3D Virtual Fitting Room
                </button>
              </div>
            )}

            {/* 3. COLOR SPECTRUM VIEW */}
            {activeTab === 'color' && (
              <div>
                <div style={{ fontSize: '11px', color: 'var(--gold)', fontFamily: 'var(--fm)', letterSpacing: '2px', textTransform: 'uppercase', marginBottom: '8px' }}>
                  COMPLEXION HARMONY
                </div>
                <h3 style={{ fontFamily: 'var(--fd)', fontSize: '2.4rem', color: 'var(--t1)', marginBottom: '14px' }}>
                  {currentTone.label}
                </h3>
                <p style={{ color: 'var(--t2)', fontSize: '1.05rem', lineHeight: 1.8, marginBottom: '24px' }}>
                  {currentTone.tip}
                </p>

                {/* Color Palette Swatches */}
                <div style={{ marginBottom: '32px' }}>
                  <div style={{ fontSize: '10px', color: 'var(--t3)', fontFamily: 'var(--fm)', marginBottom: '12px' }}>CURATED COLOR PALETTE:</div>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    {currentTone.palette.map((hex, i) => (
                      <div key={i} style={{ textAlign: 'center' }}>
                        <div style={{
                          width: '46px', height: '46px', borderRadius: '12px', background: hex,
                          border: '1px solid var(--glass-border)', boxShadow: '0 4px 12px rgba(0,0,0,0.25)',
                          transition: 'transform 0.25s'
                        }} />
                        <div style={{ fontSize: '9px', color: 'var(--t3)', fontFamily: 'var(--fm)', marginTop: '4px' }}>{hex}</div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Complexion Selector Dots */}
                <div style={{ display: 'flex', gap: '8px', marginBottom: '28px' }}>
                  {Object.keys(tones).map((key) => (
                    <button
                      key={key}
                      onClick={() => setSelectedTone(key)}
                      style={{
                        width: '28px', height: '28px', borderRadius: '50%', background: tones[key].hex,
                        border: selectedTone === key ? '2px solid var(--gold)' : '1px solid var(--glass-border)',
                        transform: selectedTone === key ? 'scale(1.2)' : 'none', transition: 'all 0.2s'
                      }}
                      title={tones[key].label}
                    />
                  ))}
                </div>

                <button className="btn btn-gold" onClick={onOpenSkin}>
                  Detect My Exact Undertone
                </button>
              </div>
            )}
          </div>

        </div>

      </div>
    </section>
  );
}
