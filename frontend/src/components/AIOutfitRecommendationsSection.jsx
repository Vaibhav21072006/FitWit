import React, { useState, useEffect } from 'react';
import { stylistAPI } from '../services/api';

export default function AIOutfitRecommendationsSection({ user }) {
  const [occasion, setOccasion] = useState('casual');
  const [outfits, setOutfits] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    fetchRecommendations(occasion);
  }, [occasion]);

  const fetchRecommendations = async (selectedOccasion) => {
    setLoading(true);
    try {
      const res = await stylistAPI.recommend({ occasion: selectedOccasion });
      setOutfits(res.data.outfits || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const occasions = [
    { id: 'casual', label: 'CASUAL LUXE' },
    { id: 'formal', label: 'EXECUTIVE FORMAL' },
    { id: 'party', label: 'GALA & EVENING' },
    { id: 'date', label: 'GOLDEN DATE' },
    { id: 'ethnic', label: 'HERITAGE ATELIER' }
  ];

  const fallbackOutfits = [
    {
      title: 'Ethereal Silk Trench & Tailored Trousers',
      occasion: 'Casual Luxe',
      description: 'Fluid drape violet silk coat paired with high-waisted wool trousers and minimalist boots.',
      total_price: 530,
      image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
      tips: ['Drape unbelted for effortless vertical elegance.'],
      pieces: [
        { slot: 'Outerwear', item: { name: 'Silk Satin Trench Coat', price: 340 } },
        { slot: 'Bottom', item: { name: 'Pleated High-Rise Trousers', price: 190 } }
      ]
    },
    {
      title: 'Midnight Velvet Tuxedo Ensemble',
      occasion: 'Executive Formal',
      description: 'Structured midnight tuxedo jacket with satin lapels and tailored slim trousers.',
      total_price: 640,
      image: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=800&q=80',
      tips: ['Pair with patent leather oxford shoes for black-tie elegance.'],
      pieces: [
        { slot: 'Blazer', item: { name: 'Velvet Tuxedo Blazer', price: 380 } },
        { slot: 'Trousers', item: { name: 'Bespoke Tuxedo Pants', price: 260 } }
      ]
    },
    {
      title: 'Asymmetric Satin Evening Gown',
      occasion: 'Gala & Evening',
      description: 'Royal purple bias-cut silk gown engineered with fluid drape kinetics.',
      total_price: 420,
      image: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=800&q=80',
      tips: ['Accent with subtle gold drop earrings to mirror neckline geometry.'],
      pieces: [
        { slot: 'Gown', item: { name: 'Fluid Silk Evening Gown', price: 420 } }
      ]
    }
  ];

  const displayOutfits = outfits.length > 0 ? outfits : fallbackOutfits;

  return (
    <section className="section" style={{ background: 'var(--obsidian)', position: 'relative', overflow: 'hidden' }}>
      <div className="glow-orb-purple" style={{ width: '600px', height: '600px', top: '100px', right: '-150px', opacity: 0.4 }} />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        
        {/* Section Header with Occasion Filter Tabs */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '48px', flexWrap: 'wrap', gap: '24px' }}>
          <div>
            <div className="section-label">04 · CURATED OCCASION LOOKBOOK</div>
            <h2 className="section-title">
              STYLED FOR <em>YOUR SILHOUETTE</em>
            </h2>
          </div>

          {/* Occasion Tabs */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {occasions.map((occ) => (
              <button
                key={occ.id}
                onClick={() => setOccasion(occ.id)}
                style={{
                  padding: '8px 18px', borderRadius: '20px', fontSize: '11px', fontFamily: 'var(--fm)', letterSpacing: '1px',
                  background: occasion === occ.id ? 'linear-gradient(135deg, var(--purple-electric), var(--magenta-accent))' : 'var(--glass-bg)',
                  color: occasion === occ.id ? '#fff' : 'var(--t2)',
                  border: occasion === occ.id ? '1px solid var(--purple-glow)' : '1px solid var(--glass-border)',
                  boxShadow: occasion === occ.id ? '0 0 20px rgba(180, 156, 132, 0.4)' : 'none',
                  transition: 'all 0.25s'
                }}
              >
                {occ.label}
              </button>
            ))}
          </div>
        </div>

        {/* Horizontal Luxury Lookbook Grid */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '80px', color: 'var(--t2)', fontFamily: 'var(--fm)' }}>
            Curating Bespoke Lookbook...
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '32px' }}>
            {displayOutfits.slice(0, 3).map((outfit, index) => {
              const outfitImg = outfit.image || fallbackOutfits[index % fallbackOutfits.length].image;

              return (
                <div
                  key={index}
                  className="card-glass"
                  style={{
                    padding: '20px', borderRadius: 'var(--r-xl)',
                    display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                    transition: 'all 0.35s ease'
                  }}
                  onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-6px)')}
                  onMouseLeave={(e) => (e.currentTarget.style.transform = 'none')}
                >
                  {/* Outfit Model Photo Frame */}
                  <div style={{
                    position: 'relative', width: '100%', height: '340px', borderRadius: 'var(--r-md)',
                    overflow: 'hidden', background: 'var(--bg-secondary)', marginBottom: '20px'
                  }}>
                    <img
                      src={outfitImg}
                      alt={outfit.title}
                      style={{
                        width: '100%', height: '100%', objectFit: 'cover',
                        filter: 'contrast(1.08) brightness(0.96)', transition: 'transform 0.5s ease'
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.06)')}
                      onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
                    />

                    {/* Look Tag Badge */}
                    <div style={{ position: 'absolute', top: '14px', left: '14px' }}>
                      <span style={{
                        background: 'var(--bg-card)', backdropFilter: 'blur(12px)',
                        border: '1px solid var(--glass-border)', padding: '5px 12px', borderRadius: '14px',
                        fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--gold)', letterSpacing: '1px'
                      }}>
                        LOOK 0{index + 1}
                      </span>
                    </div>
                  </div>

                  {/* Outfit Info */}
                  <div>
                    <h3 style={{ fontFamily: 'var(--fd)', fontSize: '1.6rem', color: 'var(--t1)', marginBottom: '8px', lineHeight: 1.2 }}>
                      {outfit.title}
                    </h3>
                    <p style={{ color: 'var(--t2)', fontSize: '13px', lineHeight: 1.6, marginBottom: '20px' }}>
                      {outfit.description}
                    </p>

                    {/* Styling Note */}
                    {outfit.tips?.[0] && (
                      <div style={{
                        background: 'rgba(201, 168, 76, 0.08)', padding: '12px 14px', borderRadius: 'var(--r-md)',
                        borderLeft: '2px solid var(--gold)', fontSize: '12px', color: 'var(--t2)', marginBottom: '20px'
                      }}>
                        💡 {outfit.tips[0]}
                      </div>
                    )}
                  </div>

                  {/* Footer Price & CTA */}
                  <div style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                    paddingTop: '16px', borderTop: '1px solid var(--glass-border)'
                  }}>
                    <div>
                      <div style={{ fontSize: '10px', color: 'var(--t3)', fontFamily: 'var(--fm)' }}>ENSEMBLE TOTAL</div>
                      <div style={{ fontFamily: 'var(--fm)', fontSize: '1.3rem', color: 'var(--gold)', fontWeight: 700 }}>
                        ${outfit.total_price}
                      </div>
                    </div>
                    <button className="btn btn-gold" style={{ padding: '8px 20px', fontSize: '11px' }}>
                      Shop Look
                    </button>
                  </div>

                </div>
              );
            })}
          </div>
        )}

      </div>
    </section>
  );
}
