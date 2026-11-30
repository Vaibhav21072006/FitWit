import React, { useState, useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function CinematicModelFittingSection({ items = [], onPurchase, onSaveWardrobe, onStartScan, onTryOnItem }) {
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const trackRef = useRef(null);

  const categories = [
    { id: 'all', label: 'ALL ARCHIVE' },
    { id: 'top', label: 'TOPS & SHIRTS' },
    { id: 'outerwear', label: 'OUTERWEAR & COATS' },
    { id: 'dress', label: 'DRESSES & GOWNS' },
    { id: 'bottom', label: 'TROUSERS & SKIRTS' }
  ];

  const filteredItems = items.filter((item) => {
    return selectedCategory === 'all' || item.category.toLowerCase() === selectedCategory;
  });

  const displayList = filteredItems.length > 0 ? filteredItems : [
    { id: 1, name: 'Silk Satin Trench Coat', category: 'outerwear', gender: 'women', price: 340, image_url: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=80' },
    { id: 2, name: 'Midnight Velvet Tuxedo', category: 'outerwear', gender: 'men', price: 380, image_url: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=1000&q=80' },
    { id: 3, name: 'Fluid Satin Evening Gown', category: 'dress', gender: 'women', price: 420, image_url: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=1000&q=80' },
    { id: 4, name: 'Selvedge Denim Jacket', category: 'top', gender: 'unisex', price: 260, image_url: 'https://images.unsplash.com/photo-1495105787522-5334e3ffa0ef?auto=format&fit=crop&w=1000&q=80' },
    { id: 5, name: 'Tailored Cashmere Top', category: 'top', gender: 'men', price: 155, image_url: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1000&q=80' }
  ];

  const activeItem = displayList[activeIndex] || displayList[0];

  const scrollTrack = (direction) => {
    if (trackRef.current) {
      const scrollAmount = direction === 'left' ? -320 : 320;
      trackRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <section id="catalog-section" className="section" style={{ padding: '80px 0', position: 'relative', overflow: 'hidden' }}>
      <div className="container" style={{ width: '100%', position: 'relative', zIndex: 10 }}>
        
        {/* Header Bar */}
        <div data-reveal="up" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '36px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div className="section-label">INTERACTIVE ATELIER · DEEPFASHION2 ARCHIVE</div>
            <h2 style={{
              fontFamily: 'var(--fd)', fontSize: 'clamp(2.4rem, 4.8vw, 4.4rem)',
              fontWeight: 300, lineHeight: 1.05, letterSpacing: '-0.02em', color: 'var(--t1)'
            }}>
              LIVE MODEL <em>FITTING ROOM</em>
            </h2>
          </div>

          {/* Category Switcher Pills & Nav Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => { setSelectedCategory(cat.id); setActiveIndex(0); }}
                  style={{
                    padding: '8px 18px', borderRadius: '20px', fontSize: '11px', fontFamily: 'var(--fm)', letterSpacing: '1px',
                    background: selectedCategory === cat.id ? 'linear-gradient(135deg, var(--gold), var(--gold-light))' : 'var(--bg-card)',
                    color: selectedCategory === cat.id ? '#08050e' : 'var(--t2)',
                    fontWeight: selectedCategory === cat.id ? 700 : 400,
                    border: selectedCategory === cat.id ? '1px solid var(--gold)' : '1px solid var(--glass-border)',
                    boxShadow: selectedCategory === cat.id ? '0 0 16px rgba(201, 168, 76, 0.4)' : 'none',
                    transition: 'all 0.25s'
                  }}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            {/* Scroll Navigation Arrows */}
            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => scrollTrack('left')}
                className="btn btn-outline"
                style={{ width: '38px', height: '38px', borderRadius: '50%', padding: 0 }}
                title="Previous Pieces"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                onClick={() => scrollTrack('right')}
                className="btn btn-outline"
                style={{ width: '38px', height: '38px', borderRadius: '50%', padding: 0 }}
                title="Next Pieces"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        </div>

        {/* Main 2-Column Split: Sticky Live Model on Left + Horizontal Sliding Cards on Right */}
        <div style={{ display: 'grid', gridTemplateColumns: '440px 1fr', gap: '40px', alignItems: 'start' }}>
          
          {/* LEFT: Live Runway Avatar Display */}
          <div style={{
            position: 'sticky', top: '100px', width: '100%', height: '540px', borderRadius: 'var(--r-xl)',
            overflow: 'hidden', background: 'var(--bg-secondary)', border: '1px solid var(--glass-border)',
            boxShadow: 'var(--glass-glow)'
          }}>
            <img
              key={activeItem.id || activeItem.name}
              src={activeItem.image_url}
              alt={activeItem.name}
              style={{
                width: '100%', height: '100%', objectFit: 'cover',
                filter: 'contrast(1.1) brightness(0.96)', transition: 'opacity 0.3s ease'
              }}
            />

            <div style={{
              position: 'absolute', inset: 0,
              background: 'linear-gradient(to top, var(--obsidian) 0%, rgba(10, 9, 8, 0.1) 50%, transparent 100%)'
            }} />

            {/* Status Tag */}
            <div style={{
              position: 'absolute', top: '20px', left: '20px',
              background: 'var(--bg-card)', backdropFilter: 'blur(20px)', WebkitBackdropFilter: 'blur(20px)',
              border: '1px solid var(--purple-glow)', borderRadius: '20px', padding: '6px 14px',
              display: 'flex', alignItems: 'center', gap: '8px'
            }}>
              <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#1abc9c', boxShadow: '0 0 10px #1abc9c' }} />
              <span style={{ fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--t1)', letterSpacing: '1px' }}>
                FITTED ON MODEL · {activeIndex + 1} OF {displayList.length}
              </span>
            </div>

            {/* Overlay Bottom Details */}
            <div style={{
              position: 'absolute', bottom: '20px', left: '20px', right: '20px',
              background: 'var(--bg-card)', backdropFilter: 'blur(24px)', WebkitBackdropFilter: 'blur(24px)',
              border: '1px solid var(--glass-border)', borderRadius: 'var(--r-lg)', padding: '18px 22px'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--gold)', letterSpacing: '1.5px', textTransform: 'uppercase' }}>
                    {activeItem.category} · {activeItem.gender}
                  </div>
                  <h3 style={{ fontFamily: 'var(--fd)', fontSize: '1.5rem', color: 'var(--t1)', margin: '2px 0 0' }}>
                    {activeItem.name}
                  </h3>
                </div>
                <div style={{ fontFamily: 'var(--fm)', fontSize: '1.4rem', color: 'var(--gold)', fontWeight: 700 }}>
                  ${activeItem.price}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '8px', marginTop: '14px', flexWrap: 'wrap' }}>
                <button
                  className="btn btn-purple"
                  style={{ flex: 1, padding: '10px 8px', fontSize: '11px', whiteSpace: 'nowrap' }}
                  onClick={() => onTryOnItem ? onTryOnItem(activeItem) : onStartScan()}
                >
                  ✨ Try On With AI
                </button>
                <button className="btn btn-gold" style={{ padding: '10px 14px', fontSize: '11px' }} onClick={() => onPurchase(activeItem)}>
                  Add to Bag
                </button>
                <button className="btn btn-outline" style={{ padding: '10px 12px', fontSize: '11px' }} onClick={onStartScan}>
                  Scan Size
                </button>
              </div>
            </div>
          </div>

          {/* RIGHT: Smooth Scrollable Garment Cards Track */}
          <div
            ref={trackRef}
            style={{
              display: 'flex', gap: '20px', overflowX: 'auto', padding: '10px 4px 20px',
              scrollbarWidth: 'thin', scrollbarColor: 'var(--purple-electric) var(--obsidian)'
            }}
          >
            {displayList.map((item, idx) => {
              const isActive = activeIndex === idx;

              return (
                <div
                  key={item.id || idx}
                  onClick={() => setActiveIndex(idx)}
                  className="card-glass"
                  style={{
                    width: '270px', flexShrink: 0,
                    padding: '16px', borderRadius: 'var(--r-xl)', cursor: 'pointer',
                    background: isActive ? 'var(--bg-card-hover)' : 'var(--bg-card)',
                    borderColor: isActive ? 'var(--purple-glow)' : 'var(--glass-border)',
                    boxShadow: isActive ? '0 0 30px rgba(180, 156, 132, 0.45)' : 'none',
                    transform: isActive ? 'scale(1.02)' : 'scale(0.98)',
                    transition: 'all 0.25s ease',
                    display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
                    height: '520px'
                  }}
                >
                  {/* Photo */}
                  <div style={{ position: 'relative', width: '100%', height: '340px', borderRadius: 'var(--r-md)', overflow: 'hidden', background: 'var(--bg-secondary)', marginBottom: '14px' }}>
                    <img src={item.image_url} alt={item.name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                    <div style={{
                      position: 'absolute', top: '12px', right: '12px',
                      background: 'var(--bg-card)', padding: '4px 10px', borderRadius: '12px',
                      fontSize: '11px', fontFamily: 'var(--fm)', color: 'var(--gold)', border: '1px solid var(--glass-border)'
                    }}>
                      ${item.price}
                    </div>
                  </div>

                  {/* Info & Select */}
                  <div>
                    <div style={{ fontSize: '9px', color: 'var(--t3)', fontFamily: 'var(--fm)', textTransform: 'uppercase', marginBottom: '2px' }}>
                      {item.category} · {item.gender}
                    </div>
                    <h4 style={{ fontFamily: 'var(--fd)', fontSize: '1.3rem', color: 'var(--t1)', lineHeight: 1.1, marginBottom: '10px' }}>
                      {item.name}
                    </h4>

                    <button
                      className={isActive ? 'btn btn-purple' : 'btn btn-outline'}
                      style={{ width: '100%', padding: '8px', fontSize: '10px' }}
                    >
                      {isActive ? 'Fitted on Model ✓' : 'Fit on Model'}
                    </button>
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
