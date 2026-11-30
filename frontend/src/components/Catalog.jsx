import React, { useState, useEffect, useRef } from 'react';

export default function Catalog({ items = [], onPurchase, onSaveWardrobe }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedGender, setSelectedGender] = useState('all');
  const [search, setSearch] = useState('');
  const itemRefs = useRef([]);

  const categories = [
    { id: 'all', label: 'ALL COLLECTION' },
    { id: 'top', label: 'TOPS & SHIRTS' },
    { id: 'outerwear', label: 'OUTERWEAR & JACKETS' },
    { id: 'dress', label: 'DRESSES & GOWNS' },
    { id: 'bottom', label: 'TROUSERS & SKIRTS' }
  ];

  const filteredItems = items.filter((item) => {
    const matchCategory = selectedCategory === 'all' || item.category.toLowerCase() === selectedCategory;
    const matchGender = selectedGender === 'all' || item.gender.toLowerCase() === selectedGender || item.gender.toLowerCase() === 'unisex';
    const matchSearch = !search || item.name.toLowerCase().includes(search.toLowerCase());
    return matchCategory && matchGender && matchSearch;
  });

  const activeItem = filteredItems[activeIndex] || filteredItems[0] || {
    name: 'Haute Couture Silk Trench Coat',
    price: 340,
    category: 'outerwear',
    gender: 'women',
    image_url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=800&q=80',
    description: 'DeepFashion2 couture dataset entry.'
  };

  // High-Performance Off-Thread IntersectionObserver
  useEffect(() => {
    const observerOptions = {
      root: null,
      rootMargin: '-30% 0px -30% 0px',
      threshold: 0.2
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const index = Number(entry.target.getAttribute('data-index'));
          if (!isNaN(index)) {
            setActiveIndex(index);
          }
        }
      });
    }, observerOptions);

    itemRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [filteredItems]);

  return (
    <section id="catalog-section" className="section" style={{
      background: 'var(--bg-secondary)', position: 'relative', paddingTop: '110px', scrollMarginTop: '90px'
    }}>
      <style>{`
        @keyframes mannequinRotateGlow {
          0% { transform: rotate(0deg) scale(1); opacity: 0.3; }
          50% { transform: rotate(180deg) scale(1.05); opacity: 0.6; }
          100% { transform: rotate(360deg) scale(1); opacity: 0.3; }
        }
      `}</style>

      <div className="glow-orb-purple" style={{ width: '700px', height: '700px', top: '100px', right: '-150px', opacity: 0.4 }} />

      <div className="container" style={{ position: 'relative', zIndex: 2 }}>
        
        {/* Section Header */}
        <div style={{ marginBottom: '40px', textAlign: 'center' }}>
          <div className="section-label" style={{ justifyContent: 'center' }}>DEEPFASHION2 ARCHIVE · 52 DATASET ITEMS</div>
          <h2 className="section-title">
            DEEPFASHION2 <em>CATALOG EDIT</em>
          </h2>
          <p style={{ color: 'var(--t2)', fontSize: '1.05rem', marginTop: '12px', maxWidth: '640px', margin: '12px auto 0' }}>
            Filter through all 13 DeepFashion2 categories (Tops, Outerwear, Dresses, Bottoms). Scroll to fit garments live on the model.
          </p>
        </div>

        {/* Category Tabs & Filters Bar */}
        <div className="card-glass" style={{
          borderRadius: 'var(--r-lg)', padding: '20px 28px', marginBottom: '40px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '20px'
        }}>
          
          {/* Main Category Filter Tabs */}
          <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap' }}>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => { setSelectedCategory(cat.id); setActiveIndex(0); }}
                style={{
                  fontFamily: 'var(--fm)', fontSize: '11px', letterSpacing: '1.8px',
                  color: selectedCategory === cat.id ? 'var(--gold)' : 'var(--t2)',
                  borderBottom: selectedCategory === cat.id ? '2px solid var(--gold)' : '2px solid transparent',
                  paddingBottom: '4px', transition: 'all 0.25s'
                }}
              >
                {cat.label}
              </button>
            ))}
          </div>

          {/* Gender Filter & Search */}
          <div style={{ display: 'flex', gap: '14px', alignItems: 'center', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '8px' }}>
              {['all', 'women', 'men', 'unisex'].map((g) => (
                <button
                  key={g}
                  onClick={() => { setSelectedGender(g); setActiveIndex(0); }}
                  style={{
                    padding: '5px 14px', borderRadius: '14px', fontSize: '10px', fontFamily: 'var(--fm)',
                    background: selectedGender === g ? 'var(--purple-electric)' : 'var(--glass-bg)',
                    color: selectedGender === g ? '#fff' : 'var(--t2)', border: '1px solid var(--glass-border)'
                  }}
                >
                  {g.toUpperCase()}
                </button>
              ))}
            </div>

            <input
              type="text"
              placeholder="Search DeepFashion2..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              style={{
                background: 'var(--glass-bg)', border: '1px solid var(--glass-border)',
                color: 'var(--t1)', padding: '7px 16px', borderRadius: '20px', fontSize: '12px', width: '200px'
              }}
            />
          </div>

        </div>

        {/* 2-Column Split View: STICKY MODEL ON LEFT, SCROLLABLE ITEMS ON RIGHT */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '48px', alignItems: 'flex-start' }}>
          
          {/* LEFT COLUMN: STICKY MODEL VIEWPORT */}
          <div style={{ position: 'sticky', top: '100px', height: '580px', zIndex: 10 }}>
            <div className="card-glass" style={{
              height: '100%', padding: '24px', position: 'relative', overflow: 'hidden',
              display: 'flex', flexDirection: 'column', justifyContent: 'space-between'
            }}>
              
              {/* Header Status */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', zIndex: 5 }}>
                <span style={{
                  background: 'rgba(180, 156, 132, 0.18)', border: '1px solid var(--purple-glow)',
                  padding: '4px 12px', borderRadius: '16px', fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--purple-glow)'
                }}>
                  ● LIVE MODEL FITTING ROOM
                </span>

                <span style={{ fontSize: '11px', color: 'var(--gold)', fontFamily: 'var(--fm)' }}>
                  DEEPFASHION2 MATCH
                </span>
              </div>

              {/* Model Visual */}
              <div style={{
                position: 'relative', flex: 1, margin: '12px 0', display: 'flex', alignItems: 'center', justifyContent: 'center'
              }}>
                <div style={{
                  position: 'absolute', width: '300px', height: '300px', borderRadius: '50%',
                  border: '1px stroke var(--purple-glow)',
                  background: 'radial-gradient(circle, rgba(180, 156, 132, 0.15), transparent 70%)',
                  animation: 'mannequinRotateGlow 14s linear infinite', pointerEvents: 'none'
                }} />

                <div style={{
                  position: 'relative', width: '100%', height: '360px', borderRadius: 'var(--r-md)', overflow: 'hidden', background: 'var(--obsidian)'
                }}>
                  <img
                    key={activeItem.id || activeItem.name}
                    src={activeItem.image_url}
                    alt="Real Model Fitting"
                    style={{
                      width: '100%', height: '100%', objectFit: 'cover',
                      filter: 'contrast(1.08) brightness(1.02)', transition: 'opacity 0.3s ease'
                    }}
                  />
                </div>
              </div>

              {/* Bottom Specs & Add To Bag */}
              <div style={{
                background: 'var(--bg-card)', backdropFilter: 'blur(20px)',
                padding: '16px 20px', borderRadius: 'var(--r-md)', border: '1px solid var(--glass-border)', zIndex: 5
              }}>
                <div style={{ fontSize: '10px', color: 'var(--gold)', fontFamily: 'var(--fm)', textTransform: 'uppercase', letterSpacing: '1px' }}>
                  FITTED: {activeItem.category} · {activeItem.gender}
                </div>
                <h3 style={{ fontFamily: 'var(--fd)', fontSize: '1.5rem', color: 'var(--t1)', margin: '2px 0 6px' }}>
                  {activeItem.name}
                </h3>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontFamily: 'var(--fm)', fontSize: '1.3rem', color: 'var(--t1)', fontWeight: 700 }}>
                    ${activeItem.price}
                  </span>
                  <button className="btn btn-gold" style={{ padding: '8px 20px', fontSize: '11px' }} onClick={() => onPurchase(activeItem)}>
                    Add Fitted Look to Bag
                  </button>
                </div>
              </div>

            </div>
          </div>

          {/* RIGHT COLUMN: SCROLLABLE LIST OF ALL FILTERED DEEPFASHION2 ITEMS */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {filteredItems.map((item, idx) => {
              const isActive = activeIndex === idx;

              return (
                <div
                  key={item.id}
                  data-index={idx}
                  ref={(el) => (itemRefs.current[idx] = el)}
                  onClick={() => setActiveIndex(idx)}
                  className="card-glass"
                  style={{
                    padding: '20px', borderRadius: 'var(--r-lg)', cursor: 'pointer',
                    background: isActive ? 'var(--bg-card-hover)' : 'var(--bg-card)',
                    borderColor: isActive ? 'var(--purple-glow)' : 'var(--glass-border)',
                    boxShadow: isActive ? '0 0 30px rgba(180, 156, 132, 0.35)' : 'var(--glass-glow)',
                    transform: isActive ? 'translateX(-6px)' : 'none', transition: 'all 0.25s ease',
                    display: 'flex', gap: '20px', alignItems: 'center'
                  }}
                >
                  {/* Thumbnail */}
                  <div style={{ width: '120px', height: '140px', borderRadius: 'var(--r-md)', overflow: 'hidden', flexShrink: 0, background: 'var(--obsidian)' }}>
                    <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  </div>

                  {/* Details */}
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                      <span style={{ fontSize: '10px', color: isActive ? 'var(--gold)' : 'var(--t3)', fontFamily: 'var(--fm)', textTransform: 'uppercase' }}>
                        {item.category} · {item.gender}
                      </span>
                      <span style={{ fontFamily: 'var(--fm)', fontSize: '1.15rem', color: 'var(--t1)', fontWeight: 700 }}>
                        ${item.price}
                      </span>
                    </div>

                    <h4 style={{ fontFamily: 'var(--fd)', fontSize: '1.4rem', color: 'var(--t1)', marginBottom: '6px' }}>
                      {item.name}
                    </h4>

                    <p style={{ color: 'var(--t2)', fontSize: '13px', lineHeight: 1.5, marginBottom: '14px' }}>
                      {item.description || 'High-fashion editorial garment engineered for digital try-on.'}
                    </p>

                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                      <button
                        className={isActive ? 'btn btn-purple' : 'btn btn-outline'}
                        style={{ padding: '6px 14px', fontSize: '10px' }}
                      >
                        {isActive ? 'Fitted on Model ✓' : 'Fit on Model'}
                      </button>

                      <button
                        onClick={(e) => { e.stopPropagation(); onSaveWardrobe(item.id); }}
                        style={{ color: 'var(--gold)', fontSize: '13px' }}
                        title="Save to Wardrobe"
                      >
                        ★ Save
                      </button>
                    </div>
                  </div>

                </div>
              );
            })}
          </div>

        </div>

      </div>
    </section>
  );
}
