import React from 'react';
import FitWitLogo from './FitWitLogo';

export default function LuxuryFooterSection({ onExplore }) {
  return (
    <footer style={{
      background: 'var(--obsidian)', borderTop: '1px solid var(--glass-border)',
      padding: '100px 0 50px', position: 'relative', overflow: 'hidden', transition: 'background var(--tr)'
    }}>
      <div className="glow-orb-purple" style={{ width: '800px', height: '800px', bottom: '-200px', left: '50%', transform: 'translateX(-50%)', opacity: 0.35 }} />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        
        {/* Top High-Fashion Callout */}
        <div data-reveal="up" style={{ textAlign: 'center', maxWidth: '800px', margin: '0 auto 80px' }}>
          <div className="section-label" style={{ justifyContent: 'center' }}>HAUTE COUTURE · DIGITAL ATELIER</div>
          <h2 className="section-title" style={{ fontSize: 'clamp(2.8rem, 6vw, 5.2rem)', margin: '16px 0 24px', lineHeight: 1.06 }}>
            ELEVATE YOUR <em>SILHOUETTE</em>
          </h2>
          <p style={{ color: 'var(--t2)', fontSize: '1.15rem', lineHeight: 1.8, marginBottom: '36px' }}>
            Experience computer vision body tailoring with zero sizing doubts. Your custom digital wardrobe begins here.
          </p>
          <button className="btn btn-gold" style={{ padding: '16px 48px', fontSize: '12px' }} onClick={onExplore}>
            EXPLORE THE FULL COLLECTION
          </button>
        </div>

        {/* Footer Navigation Columns */}
        <div data-reveal="up" data-reveal-delay="200" style={{
          display: 'grid', gridTemplateColumns: '1.5fr 1fr 1fr 1fr', gap: '48px',
          paddingTop: '60px', borderTop: '1px solid var(--glass-border)', marginBottom: '60px'
        }}>
          {/* Col 1: Brand */}
          <div>
            <div style={{ marginBottom: '18px' }}>
              <FitWitLogo iconSize={40} fontSize="1.55rem" letterSpacing="6px" showTagline />
            </div>
            <p style={{ color: 'var(--t3)', fontSize: '13px', lineHeight: 1.7, maxWidth: '280px' }}>
              The intersection of bespoke luxury fashion, anthropometric computer vision, and generative couture.
            </p>
          </div>

          {/* Col 2: Atelier */}
          <div>
            <div style={{ fontFamily: 'var(--fm)', fontSize: '11px', color: 'var(--gold)', letterSpacing: '1.5px', marginBottom: '16px' }}>
              ATELIER SERVICES
            </div>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', color: 'var(--t2)' }}>
              <li style={{ cursor: 'pointer' }}>3D Body Scanner</li>
              <li style={{ cursor: 'pointer' }}>Complexion Harmony</li>
              <li style={{ cursor: 'pointer' }}>Virtual Cloth Drape</li>
              <li style={{ cursor: 'pointer' }}>AI Stylist Engine</li>
            </ul>
          </div>

          {/* Col 3: Collections */}
          <div>
            <div style={{ fontFamily: 'var(--fm)', fontSize: '11px', color: 'var(--gold)', letterSpacing: '1.5px', marginBottom: '16px' }}>
              COLLECTIONS
            </div>
            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px', fontSize: '13px', color: 'var(--t2)' }}>
              <li style={{ cursor: 'pointer' }}>Women's Haute Couture</li>
              <li style={{ cursor: 'pointer' }}>Men's Bespoke Tailoring</li>
              <li style={{ cursor: 'pointer' }}>Silk & Velvet Outerwear</li>
              <li style={{ cursor: 'pointer' }}>DeepFashion2 Archive</li>
            </ul>
          </div>

          {/* Col 4: Newsletter */}
          <div>
            <div style={{ fontFamily: 'var(--fm)', fontSize: '11px', color: 'var(--gold)', letterSpacing: '1.5px', marginBottom: '16px' }}>
              PRIVATE ATELIER DISPATCH
            </div>
            <p style={{ color: 'var(--t3)', fontSize: '12px', lineHeight: 1.6, marginBottom: '12px' }}>
              Receive seasonal lookbooks and private runway invitations.
            </p>
            <div style={{ display: 'flex', gap: '8px' }}>
              <input
                type="email"
                placeholder="Enter your email"
                style={{
                  background: 'var(--glass-bg)', border: '1px solid var(--glass-border)',
                  color: 'var(--t1)', padding: '8px 14px', borderRadius: '20px', fontSize: '12px', flex: 1
                }}
              />
              <button className="btn btn-purple" style={{ padding: '8px 16px', fontSize: '10px' }}>
                Join
              </button>
            </div>
          </div>
        </div>

        {/* Bottom Rights */}
        <div style={{
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px',
          paddingTop: '32px', borderTop: '1px solid var(--glass-border)', fontSize: '11px', color: 'var(--t3)', fontFamily: 'var(--fm)'
        }}>
          <div>© 2026 FITWIT ATELIER INC. ALL RIGHTS RESERVED.</div>
          <div style={{ display: 'flex', gap: '24px' }}>
            <span>PRIVACY POLICY</span>
            <span>TERMS OF SERVICE</span>
            <span>COOKIE SETTINGS</span>
          </div>
        </div>

      </div>
    </footer>
  );
}
