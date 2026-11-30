import React, { useState, useEffect } from 'react';
import { stylistAPI } from '../services/api';

export default function WeatherStylistSection() {
  const [city, setCity] = useState('Mumbai');
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(false);

  const fetchWeather = async () => {
    setLoading(true);
    try {
      const res = await stylistAPI.getWeather(city);
      setWeatherData(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWeather();
  }, []);

  return (
    <div className="container section">
      <div className="section-label">CLIMATE AWARE DRESSING</div>
      <h2 className="section-title">Weather-Based <em>Outfit Suggestions</em></h2>

      <div style={{ display: 'flex', gap: '12px', margin: '24px 0 32px' }}>
        <input
          type="text"
          value={city}
          onChange={(e) => setCity(e.target.value)}
          placeholder="Enter city name..."
          style={{ background: 'var(--s2)', color: 'var(--t1)', border: '1px solid var(--s4)', padding: '10px 16px', borderRadius: '4px', width: '220px' }}
        />
        <button className="btn btn-gold" onClick={fetchWeather} disabled={loading}>Fetch Weather</button>
      </div>

      {weatherData && (
        <div className="card-glass" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
            <div>
              <h3 style={{ fontFamily: 'var(--fd)', fontSize: '1.8rem', color: 'var(--t1)' }}>{weatherData.city}</h3>
              <div style={{ color: 'var(--t2)', fontSize: '13px' }}>{weatherData.weather_desc} · {weatherData.temperature_c}°C</div>
            </div>
            <div style={{ fontFamily: 'var(--fm)', color: 'var(--gold)', fontSize: '12px' }}>FEEL: {weatherData.season_feel?.toUpperCase()}</div>
          </div>

          <p style={{ fontSize: '14px', color: 'var(--gold-light)', marginBottom: '24px' }}>💡 {weatherData.outfit_tip}</p>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px' }}>
            {weatherData.items?.map((item) => (
              <div key={item.id} style={{ background: 'var(--s2)', padding: '12px', borderRadius: '8px' }}>
                <img src={item.image_url} alt="" style={{ width: '100%', height: '140px', objectFit: 'cover', borderRadius: '4px', marginBottom: '8px' }} />
                <div style={{ fontSize: '12px', fontWeight: 500, color: 'var(--t1)' }}>{item.name}</div>
                <div style={{ fontSize: '11px', color: 'var(--gold)' }}>${item.price}</div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
