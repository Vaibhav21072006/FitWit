import React, { useState } from 'react';
import { stylistAPI } from '../services/api';

export default function AIStylistSection({ user }) {
  const [occasion, setOccasion] = useState('party');
  const [loading, setLoading] = useState(false);
  const [recommendations, setRecommendations] = useState(null);

  const handleGetRecommendations = async () => {
    setLoading(true);
    try {
      const res = await stylistAPI.recommend({
        occasion,
        skin_tone: user?.skin_tone || 'medium',
        max_price: 600,
      });
      setRecommendations(res.data);
    } catch (err) {
      alert('Stylist error: ' + (err.response?.data?.detail || err.message));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container section">
      <div className="section-label">AI STYLIST ENGINE</div>
      <h2 className="section-title">Intelligent <em>Outfit Recommendations</em></h2>

      <div style={{ display: 'flex', gap: '16px', margin: '24px 0 32px', flexWrap: 'wrap', alignItems: 'center' }}>
        <select
          value={occasion}
          onChange={(e) => setOccasion(e.target.value)}
          style={{ background: 'var(--s2)', color: 'var(--t1)', border: '1px solid var(--s4)', padding: '10px 16px', borderRadius: '4px' }}
        >
          <option value="party">Party & Nightlife</option>
          <option value="casual">Casual Weekend</option>
          <option value="formal">Formal & Business</option>
          <option value="ethnic">Traditional & Ethnic</option>
          <option value="date">Date Night</option>
        </select>
        <button className="btn btn-gold" onClick={handleGetRecommendations} disabled={loading}>
          {loading ? 'Styling Outfits...' : 'Generate Outfits'}
        </button>
      </div>

      {recommendations && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '24px' }}>
          {recommendations.outfits?.map((outfit, idx) => (
            <div key={idx} className="card-glass" style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <h3 style={{ fontFamily: 'var(--fd)', fontSize: '1.4rem', color: 'var(--gold)' }}>{outfit.title}</h3>
                <span style={{ fontFamily: 'var(--fm)', fontSize: '12px', color: '#1abc9c', background: 'rgba(26,188,156,0.15)', padding: '4px 10px', borderRadius: '12px' }}>
                  {outfit.style_score}% Match
                </span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--t2)', marginBottom: '16px' }}>{outfit.description}</p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '16px' }}>
                {outfit.pieces?.map((piece, pIdx) => (
                  <div key={pIdx} style={{ display: 'flex', alignItems: 'center', gap: '12px', background: 'var(--s2)', padding: '8px 12px', borderRadius: '6px' }}>
                    <img src={piece.item?.image_url} alt="" style={{ width: '44px', height: '44px', objectFit: 'cover', borderRadius: '4px' }} />
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--t1)' }}>{piece.item?.name}</div>
                      <div style={{ fontSize: '11px', color: 'var(--gold)' }}>${piece.item?.price} — Size {piece.size_suggestion}</div>
                    </div>
                  </div>
                ))}
              </div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--t1)' }}>Total: ${outfit.total_price}</div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
