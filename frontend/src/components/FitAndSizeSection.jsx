import React, { useState } from 'react';

export default function FitAndSizeSection({ onOpenScanner }) {
  const [activeStep, setActiveStep] = useState(2);

  const steps = [
    { num: '01', title: '3D Landmark Capture', desc: 'Scan 33 precise skeletal landmark points in under 5 seconds.' },
    { num: '02', title: 'Anatomical Calibration', desc: 'Extract exact chest, waist, shoulder width, and inseam metrics.' },
    { num: '03', title: 'Pattern Cross-Matching', desc: 'Cross-reference dimensions against international bespoke pattern charts.' },
    { num: '04', title: 'Bespoke Size Guarantee', desc: 'Receive precision size recommendations (XS–XXL) with tailored fit notes.' }
  ];

  return (
    <section className="section" style={{ background: 'var(--obsidian)', position: 'relative', overflow: 'hidden' }}>
      <div className="glow-orb-purple" style={{ width: '600px', height: '600px', top: '50px', left: '-100px', opacity: 0.4 }} />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        
        {/* Section Header */}
        <div style={{ textAlign: 'center', maxWidth: '720px', margin: '0 auto 60px' }}>
          <div className="section-label" style={{ justifyContent: 'center' }}>07 · ANTHROPOMETRIC FIT ENGINE</div>
          <h2 className="section-title">
            INTELLIGENT <em>FIT & SIZING</em>
          </h2>
          <p style={{ color: 'var(--t2)', fontSize: '1.1rem', marginTop: '16px', lineHeight: 1.8 }}>
            Zero guessing. Zero returns. FitWit calculates exact dimensional fits for every single garment in the catalog.
          </p>
        </div>

        {/* 4-Step Interactive Pipeline Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '24px', marginBottom: '60px' }}>
          {steps.map((step, idx) => (
            <div
              key={idx}
              className="card-glass"
              onClick={() => setActiveStep(idx)}
              style={{
                padding: '32px 24px', cursor: 'pointer', borderRadius: 'var(--r-xl)',
                background: activeStep === idx ? 'var(--bg-card-hover)' : 'var(--bg-card)',
                borderColor: activeStep === idx ? 'var(--purple-glow)' : 'var(--glass-border)',
                boxShadow: activeStep === idx ? '0 0 30px rgba(180, 156, 132, 0.35)' : 'var(--glass-glow)',
                transform: activeStep === idx ? 'translateY(-8px)' : 'none', transition: 'all 0.3s ease'
              }}
            >
              <div style={{ fontFamily: 'var(--fm)', fontSize: '12px', color: activeStep === idx ? 'var(--gold)' : 'var(--t3)', letterSpacing: '1px', marginBottom: '14px' }}>
                PHASE {step.num}
              </div>
              <h4 style={{ fontFamily: 'var(--fd)', fontSize: '1.45rem', color: 'var(--t1)', marginBottom: '12px', lineHeight: 1.2 }}>
                {step.title}
              </h4>
              <p style={{ fontSize: '13px', color: 'var(--t2)', lineHeight: 1.6 }}>
                {step.desc}
              </p>
            </div>
          ))}
        </div>

        {/* Interactive Fit Visualizer Callout */}
        <div className="card-glass" style={{
          padding: '44px', borderRadius: 'var(--r-xl)',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '30px'
        }}>
          <div>
            <div style={{ fontFamily: 'var(--fm)', fontSize: '11px', color: 'var(--gold)', letterSpacing: '2px' }}>
              RECOMMENDED FIT STANDARD
            </div>
            <h3 style={{ fontFamily: 'var(--fd)', fontSize: '2.4rem', color: 'var(--t1)', marginTop: '4px' }}>
              Size M · 96% Match Confidence
            </h3>
            <p style={{ color: 'var(--t2)', fontSize: '14px', marginTop: '8px', maxWidth: '560px', lineHeight: 1.6 }}>
              Optimal shoulder seam alignment with 2cm relaxed waist room for unstructured silhouettes.
            </p>
          </div>

          <button className="btn btn-gold" onClick={onOpenScanner}>
            Launch Body Scanner
          </button>
        </div>

      </div>
    </section>
  );
}
