import React, { useState } from 'react';

export default function AIStyleStudioSection({ onOpenScanner }) {
  const [selectedSilhouette, setSelectedSilhouette] = useState('tailored');

  const silhouettes = [
    { id: 'tailored', label: 'Structured Tailored' },
    { id: 'draped', label: 'Fluid Draped' },
    { id: 'oversized', label: 'Contemporary Oversized' },
    { id: 'avant-garde', label: 'Avant-Garde Sculpture' }
  ];

  return (
    <section className="section" style={{
      background: 'linear-gradient(180deg, var(--obsidian) 0%, var(--bg-secondary) 100%)',
      position: 'relative', overflow: 'hidden'
    }}>
      <div className="glow-orb-purple" style={{ width: '750px', height: '750px', top: '-100px', right: '-200px', opacity: 0.55 }} />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        <div className="card-glass" style={{
          padding: '60px', borderRadius: 'var(--r-xl)'
        }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1.05fr 0.95fr', gap: '64px', alignItems: 'center' }}>
            
            {/* Left Controls */}
            <div>
              <div className="section-label">09 · GENERATIVE ATELIER STUDIO</div>
              <h2 className="section-title" style={{ marginBottom: '24px', lineHeight: 1.1 }}>
                CREATE YOUR<br />
                <em>BESPOKE LOOK</em>
              </h2>
              <p style={{ color: 'var(--t2)', fontSize: '1.1rem', marginBottom: '36px', lineHeight: 1.85 }}>
                Direct our neural fashion generator with your desired silhouette structure, fabric weave, and color harmonies to generate custom haute couture pieces ready for virtual try-on.
              </p>

              {/* Silhouette Select */}
              <div style={{ marginBottom: '32px' }}>
                <label style={{ display: 'block', fontSize: '11px', fontFamily: 'var(--fm)', color: 'var(--purple-glow)', marginBottom: '14px', letterSpacing: '1px' }}>
                  SELECT SILHOUETTE STRUCTURE:
                </label>
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  {silhouettes.map((s) => (
                    <button
                      key={s.id}
                      onClick={() => setSelectedSilhouette(s.id)}
                      style={{
                        padding: '10px 20px', borderRadius: '24px', fontSize: '11px', fontFamily: 'var(--fm)',
                        background: selectedSilhouette === s.id ? 'linear-gradient(135deg, var(--purple-electric), var(--magenta-accent))' : 'var(--glass-bg)',
                        color: selectedSilhouette === s.id ? '#fff' : 'var(--t2)',
                        border: selectedSilhouette === s.id ? '1px solid var(--purple-glow)' : '1px solid var(--glass-border)',
                        boxShadow: selectedSilhouette === s.id ? '0 0 20px rgba(180, 156, 132, 0.4)' : 'none',
                        transition: 'all 0.25s'
                      }}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <button className="btn btn-purple" style={{ width: '100%', padding: '16px', fontSize: '13px' }} onClick={onOpenScanner}>
                Generate Bespoke Look
              </button>
            </div>

            {/* Right Preview Frame */}
            <div style={{ position: 'relative' }}>
              <div style={{
                borderRadius: 'var(--r-lg)', overflow: 'hidden',
                border: '1px solid var(--glass-border)', boxShadow: 'var(--glass-glow)',
                background: 'var(--obsidian)', height: '440px'
              }}>
                <img
                  src="https://images.unsplash.com/photo-1529139574466-a303027c1d8b?auto=format&fit=crop&w=900&q=80"
                  alt="AI Studio Look"
                  style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.08) brightness(0.95)' }}
                />
              </div>
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
