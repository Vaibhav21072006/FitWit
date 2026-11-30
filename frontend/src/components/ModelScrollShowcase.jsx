import React, { useRef } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export default function ModelScrollShowcase({ onStartScan }) {
  const trackRef = useRef(null);

  const modelLooks = [
    {
      id: '01',
      title: 'Haute Couture Silk Trench',
      category: 'Women\'s Outerwear',
      price: '$340',
      image: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=1000&q=80',
      desc: 'Fluid deep violet silk satin trench coat with high collar and waist belt.'
    },
    {
      id: '02',
      title: 'Midnight Velvet Tuxedo',
      category: 'Men\'s Tailored',
      price: '$380',
      image: 'https://images.unsplash.com/photo-1617137984095-74e4e5e3613f?auto=format&fit=crop&w=1000&q=80',
      desc: 'Structured velvet tuxedo blazer with silk satin lapels.'
    },
    {
      id: '03',
      title: 'Draped Satin Evening Gown',
      category: 'Women\'s Couture',
      price: '$420',
      image: 'https://images.unsplash.com/photo-1539571696357-5a69c17a67c6?auto=format&fit=crop&w=1000&q=80',
      desc: 'Royal purple fluid silk evening gown with asymmetric draped neck.'
    },
    {
      id: '04',
      title: 'Selvedge Denim Jacket',
      category: 'Unisex Streetwear',
      price: '$260',
      image: 'https://images.unsplash.com/photo-1495105787522-5334e3ffa0ef?auto=format&fit=crop&w=1000&q=80',
      desc: 'Dark indigo denim jacket with subtle purple accent stitching.'
    },
    {
      id: '05',
      title: 'Structured Wool Overcoat',
      category: 'Men\'s Outerwear',
      price: '$450',
      image: 'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1000&q=80',
      desc: 'Tailored wool-cashmere overcoat in dark plum charcoal.'
    }
  ];

  const scrollTrack = (direction) => {
    if (trackRef.current) {
      const scrollAmount = direction === 'left' ? -400 : 400;
      trackRef.current.scrollBy({ left: scrollAmount, behavior: 'smooth' });
    }
  };

  return (
    <section className="section" style={{ padding: '80px 0', position: 'relative', overflow: 'hidden' }}>
      
      {/* Header & Controls */}
      <div className="container" data-reveal="up" style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end',
        marginBottom: '32px', position: 'relative', zIndex: 10
      }}>
        <div>
          <div className="section-label">EDITORIAL FASHION MODEL GALLERY</div>
          <h2 className="section-title" style={{ margin: 0 }}>
            MODEL LOOKBOOK <em>SHOWCASE</em>
          </h2>
        </div>

        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            onClick={() => scrollTrack('left')}
            className="btn btn-outline"
            style={{ width: '42px', height: '42px', borderRadius: '50%', padding: 0 }}
            title="Previous Looks"
          >
            <ChevronLeft size={20} />
          </button>
          <button
            onClick={() => scrollTrack('right')}
            className="btn btn-outline"
            style={{ width: '42px', height: '42px', borderRadius: '50%', padding: 0 }}
            title="Next Looks"
          >
            <ChevronRight size={20} />
          </button>
        </div>
      </div>

      {/* Horizontal Carousel Track */}
      <div
        ref={trackRef}
        data-reveal="up"
        data-reveal-delay="200"
        style={{
          display: 'flex', gap: '28px', overflowX: 'auto', padding: '10px 36px 30px',
          scrollSnapType: 'x mandatory', scrollbarWidth: 'thin',
          scrollbarColor: 'var(--accent) var(--bg)'
        }}
      >
        {modelLooks.map((look) => (
          <div
            key={look.id}
            className="card-glass"
            style={{
              width: '360px', height: '500px', flexShrink: 0,
              padding: '24px', borderRadius: 'var(--r-xl)', overflow: 'hidden',
              display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
              position: 'relative', scrollSnapAlign: 'start'
            }}
          >
            {/* Full Bleed Image Frame */}
            <div style={{ position: 'absolute', inset: 0, zIndex: 1, overflow: 'hidden' }}>
              <img
                src={look.image}
                alt={look.title}
                style={{
                  width: '100%', height: '100%', objectFit: 'cover',
                  filter: 'contrast(1.08) brightness(0.92)', transition: 'transform 0.5s ease-out'
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = 'scale(1.06)')}
                onMouseLeave={(e) => (e.currentTarget.style.transform = 'scale(1)')}
              />
              <div style={{
                position: 'absolute', inset: 0,
                background: 'linear-gradient(to top, var(--obsidian) 0%, rgba(10, 9, 8, 0.3) 50%, transparent 100%)'
              }} />
            </div>

            {/* Top Tags */}
            <div style={{ position: 'relative', zIndex: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{
                background: 'var(--bg-card)', backdropFilter: 'blur(12px)',
                border: '1px solid var(--glass-border)', padding: '5px 12px', borderRadius: '14px',
                fontSize: '10px', fontFamily: 'var(--fm)', color: 'var(--purple-glow)'
              }}>
                LOOK {look.id} · {look.category}
              </span>

              <span style={{
                background: 'rgba(201, 168, 76, 0.2)', border: '1px solid var(--gold)',
                padding: '4px 12px', borderRadius: '14px', fontSize: '11px', fontFamily: 'var(--fm)', color: 'var(--gold)'
              }}>
                {look.price}
              </span>
            </div>

            {/* Bottom Details & CTA */}
            <div style={{ position: 'relative', zIndex: 2 }}>
              <h3 style={{ fontFamily: 'var(--fd)', fontSize: '1.8rem', color: '#fff', marginBottom: '8px', lineHeight: 1.1, textShadow: '0 2px 10px rgba(0,0,0,0.6)' }}>
                {look.title}
              </h3>
              <p style={{ color: '#e0d8f0', fontSize: '12px', lineHeight: 1.5, marginBottom: '16px', textShadow: '0 1px 6px rgba(0,0,0,0.6)' }}>
                {look.desc}
              </p>

              <button className="btn btn-gold" style={{ width: '100%', padding: '10px', fontSize: '11px' }} onClick={onStartScan}>
                Try On This Model Look
              </button>
            </div>

          </div>
        ))}
      </div>
    </section>
  );
}
