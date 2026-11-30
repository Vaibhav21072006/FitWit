import React, { useState, useEffect } from 'react';
import { stylistAPI } from '../services/api';

export default function EditorialLookbookSection({ user }) {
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
    { id: 'party', label: 'GALA EVENING' },
    { id: 'date', label: 'GOLDEN DATE' },
    { id: 'ethnic', label: 'HERITAGE ATELIER' }
  ];

  const editorialLooks = [
    {
      id: '01',
      title: 'Ethereal Silk Trench Ensemble',
      tag: 'OUTERWEAR EDIT',
      desc: 'Liquid violet silk trench paired with high-rise pleated wool trousers.',
      price: '$530',
      image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80',
      pieces: ['Mulberry Silk Trench', 'Pleated Wool Trousers']
    },
    {
      id: '02',
      title: 'Midnight Velvet Bespoke Suit',
      tag: 'FORMAL ATELIER',
      desc: 'Structured velvet tuxedo jacket with silk satin lapels and tapered trousers.',
      price: '$640',
      image: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=900&q=80',
      pieces: ['Velvet Tuxedo Jacket', 'Tailored Silk Trousers']
    },
    {
      id: '03',
      title: 'Asymmetric Draped Silk Gown',
      tag: 'EVENING COUTURE',
      desc: 'Fluid purple bias-cut evening gown with liquid drape dynamics.',
      price: '$420',
      image: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=900&q=80',
      pieces: ['Fluid Silk Gown', 'Champagne Gold Drop Accent']
    }
  ];

  const displayLooks = outfits.length > 0
    ? outfits.slice(0, 3).map((o, idx) => ({
        id: `0${idx + 1}`,
        title: o.title,
        tag: o.occasion?.toUpperCase() || 'CURATED LOOK',
        desc: o.description,
        price: `$${o.total_price}`,
        image: editorialLooks[idx % editorialLooks.length].image,
        pieces: o.pieces?.map(p => p.item?.name).filter(Boolean) || []
      }))
    : editorialLooks;

  return (
    <section className="section" style={{ background: 'var(--obsidian)', position: 'relative', overflow: 'hidden' }}>
      <div className="glow-orb-purple" style={{ width: '600px', height: '600px', top: '100px', left: '-150px', opacity: 0.4 }} />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        
        {/* Section Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '52px', flexWrap: 'wrap', gap: '24px' }}>
          <div>
            <div className="section-label">CURATED OCCASION ATELIER</div>
            <h2 className="section-title">
              EDITORIAL <em>LOOKBOOK</em>
            </h2>
          </div>

          {/* Occasion Filter Tabs */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {occasions.map((occ) => (
              <button
                key={occ.id}
                onClick={() => setOccasion(occ.id)}
                style={{
                  padding: '8px 20px', borderRadius: '24px', fontSize: '11px', fontFamily: 'var(--fm)', letterSpacing: '1px',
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

        {/* 3-Column Luxury Lookbook Spread */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '80px', color: 'var(--t2)', fontFamily: 'var(--fm)' }}>
            Curating Bespoke Lookbook...
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '32px' }}>
            {displayLooks.map((look) => (
              <div
                key={look.id}
                className="card-glass"
                style={{
                  padding: '20px', borderRadius: 'var(--r-xl)',
                  display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                  transition: 'all 0.35s ease'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'translateY(-8px)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'none')}
              >
                {/* Visual Frame */}
                <div style={{ position: 'relative', width: '100%', height: '360px', borderRadius: 'var(--r-md)', overflow: 'hidden', background: 'var(--bg-secondary)', marginBottom: '20px' }}>
                  <img
                    src={look.image}
                    alt={look.title}
                    style={{ width: '100%', height: '100%', objectFit: 'cover', filter: 'contrast(1.08) brightness(0.96)', transition: 'transform 0.5s ease' }}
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
                      LOOK {look.id} · {look.tag}
                    </span>
                  </div>
                </div>

                {/* Details */}
                <div>
                  <h3 style={{ fontFamily: 'var(--fd)', fontSize: '1.6rem', color: 'var(--t1)', marginBottom: '8px', lineHeight: 1.2 }}>
                    {look.title}
                  </h3>
                  <p style={{ color: 'var(--t2)', fontSize: '13px', lineHeight: 1.6, marginBottom: '20px' }}>
                    {look.desc}
                  </p>

                  {/* Included Pieces */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '24px' }}>
                    {look.pieces.map((p, pi) => (
                      <div key={pi} style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: 'var(--t3)' }}>
                        <span style={{ color: 'var(--purple-glow)' }}>✦</span> {p}
                      </div>
                    ))}
                  </div>
                </div>

                {/* Footer Total & Action */}
                <div style={{
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                  paddingTop: '16px', borderTop: '1px solid var(--glass-border)'
                }}>
                  <div>
                    <div style={{ fontSize: '10px', color: 'var(--t3)', fontFamily: 'var(--fm)' }}>ENSEMBLE TOTAL</div>
                    <div style={{ fontFamily: 'var(--fm)', fontSize: '1.3rem', color: 'var(--gold)', fontWeight: 700 }}>
                      {look.price}
                    </div>
                  </div>
                  <button className="btn btn-gold" style={{ padding: '8px 20px', fontSize: '11px' }}>
                    Shop Look
                  </button>
                </div>

              </div>
            ))}
          </div>
        )}

      </div>
    </section>
  );
}
