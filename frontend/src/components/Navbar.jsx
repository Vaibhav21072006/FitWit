import React, { useState, useEffect } from 'react';
import FitWitLogo from './FitWitLogo';

export default function Navbar({
  user, theme, toggleTheme,
  onOpenAuth, onOpenWallet, onOpenBodyProfile,
  onOpenTryOnStudio, onOpenScanner,
  activeTab, setActiveTab
}) {
  const [scrolled, setScrolled] = useState(false);
  const [avatarError, setAvatarError] = useState(false);

  const getInitials = (name) => {
    if (!name) return 'FW';
    const parts = name.trim().split(/\s+/);
    return parts.length >= 2
      ? (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
      : name.slice(0, 2).toUpperCase();
  };

  /* Become solid after 80px scroll */
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 80);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const navStyle = {
    position: 'fixed',
    top: 0, left: 0, right: 0,
    width: '100%',
    zIndex: 50,
    height: 'var(--nav-h)',
    display: 'flex',
    alignItems: 'center',
    padding: '0 40px',
    transition: 'background 300ms ease, border-color 300ms ease, box-shadow 300ms ease, backdrop-filter 300ms ease',
    ...(scrolled ? {
      background: 'rgba(10, 9, 8, 0.85)',
      backdropFilter: 'blur(20px)',
      WebkitBackdropFilter: 'blur(20px)',
      borderBottom: '1px solid #3A3126',
      boxShadow: '0 4px 24px rgba(0,0,0,0.45)',
    } : {
      background: 'transparent',
      backdropFilter: 'none',
      WebkitBackdropFilter: 'none',
      borderBottom: '1px solid transparent',
      boxShadow: 'none',
    }),
  };

  const tabStyle = (active) => ({
    fontFamily: 'var(--fm)',
    fontSize: '10.5px',
    fontWeight: 600,
    letterSpacing: '0.20em',
    textTransform: 'uppercase',
    color: active ? 'var(--accent)' : 'var(--text-muted)',
    transition: 'color 0.25s',
    position: 'relative',
    padding: '8px 0',
    background: 'none',
    border: 'none',
    cursor: 'pointer',
  });

  return (
    <>
      <style>{`
        @media (max-width: 960px) {
          .fitwit-nav { padding: 0 18px !important; }
          .fitwit-nav-tabs { gap: 14px !important; }
          .fitwit-nav-hide-md { display: none !important; }
        }
        @media (max-width: 640px) {
          .fitwit-nav { padding: 0 14px !important; }
          .fitwit-nav-tabs { display: none !important; }
          .fitwit-nav-brand { font-size: 1.35rem !important; letter-spacing: 3px !important; }
          .fitwit-nav-actions { gap: 8px !important; }
          .fitwit-nav-signin { padding: 7px 14px !important; font-size: 10px !important; }
        }
      `}</style>
      <nav className="fitwit-nav" style={navStyle}>
        <div style={{
          width: '100%', maxWidth: '1360px', margin: '0 auto',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center'
        }}>

          {/* ── Brand ── */}
          <div
            style={{ display: 'flex', alignItems: 'center', cursor: 'pointer' }}
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          >
            <FitWitLogo
              iconSize={34}
              fontSize="1.35rem"
              letterSpacing="5px"
              className="fitwit-nav-brand"
            />
          </div>

          {/* ── Nav tabs ── */}
          <div className="fitwit-nav-tabs" style={{ display: 'flex', gap: '28px', alignItems: 'center' }}>
          {[
            { id: 'catalog', label: 'Collection' },
            { id: 'stylist', label: 'AI Stylist' },
            { id: 'weather', label: 'Weather Style' },
          ].map((tab) => (
            <button
              key={tab.id}
              style={tabStyle(activeTab === tab.id)}
              onClick={() => {
                setActiveTab(tab.id);
                if (tab.id === 'catalog') {
                  document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
                }
              }}
            >
              {tab.label}
              {activeTab === tab.id && (
                <div style={{
                  position: 'absolute', bottom: 0, left: 0, right: 0,
                  height: '1px', background: 'var(--accent)', borderRadius: '1px',
                }} />
              )}
            </button>
          ))}

          <button
            onClick={onOpenTryOnStudio}
            style={{
              padding: '7px 16px',
              borderRadius: '2px',
              fontSize: '10px',
              fontFamily: 'var(--fm)',
              fontWeight: 600,
              letterSpacing: '0.15em',
              background: 'rgba(180,156,132,0.12)',
              border: '1px solid var(--border-gold)',
              color: 'var(--accent)',
              transition: 'all 0.25s',
              textTransform: 'uppercase',
            }}
            onMouseEnter={e => { e.currentTarget.style.background = 'rgba(180,156,132,0.22)'; }}
            onMouseLeave={e => { e.currentTarget.style.background = 'rgba(180,156,132,0.12)'; }}
          >
            ✦ Try-On Studio
          </button>

          <button
            onClick={onOpenBodyProfile}
            style={{
              padding: '7px 16px',
              borderRadius: '2px',
              fontSize: '10px',
              fontFamily: 'var(--fm)',
              fontWeight: 600,
              letterSpacing: '0.15em',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              color: 'var(--text-muted)',
              transition: 'all 0.25s',
              textTransform: 'uppercase',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.color = 'var(--accent)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.color = 'var(--text-muted)'; }}
          >
            Body Profile
          </button>
        </div>

        {/* ── Right actions ── */}
        <div className="fitwit-nav-actions" style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>

          {/* Theme toggle — dark-only site, keep button but style warmly */}
          <button
            onClick={toggleTheme}
            title="Toggle theme"
            style={{
              width: '38px', height: '38px', borderRadius: '50%',
              background: 'var(--surface)',
              border: '1px solid var(--border)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '15px', color: 'var(--accent)',
              transition: 'all 0.25s',
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent)'; e.currentTarget.style.transform = 'rotate(20deg)'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border)'; e.currentTarget.style.transform = 'rotate(0deg)'; }}
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>

          {user ? (
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <button
                onClick={onOpenWallet}
                style={{
                  background: 'rgba(180,156,132,0.10)',
                  border: '1px solid var(--border-gold)',
                  padding: '7px 18px',
                  borderRadius: '2px',
                  fontSize: '10.5px',
                  fontFamily: 'var(--fm)',
                  fontWeight: 600,
                  color: 'var(--accent)',
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  transition: 'background 0.25s',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(180,156,132,0.20)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(180,156,132,0.10)'; }}
              >
                {user.credits} Credits
              </button>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                {user.picture && !avatarError ? (
                  <img
                    src={user.picture}
                    alt={user.name || 'Profile'}
                    referrerPolicy="no-referrer"
                    onError={() => setAvatarError(true)}
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '50%',
                      objectFit: 'cover',
                      border: '1px solid var(--border-gold)',
                    }}
                  />
                ) : (
                  <div
                    aria-hidden="true"
                    style={{
                      width: '30px',
                      height: '30px',
                      borderRadius: '50%',
                      background: 'var(--surface-2)',
                      border: '1px solid var(--border-gold)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontFamily: 'var(--fm)',
                      fontSize: '10px',
                      fontWeight: 700,
                      color: 'var(--accent)',
                    }}
                  >
                    {getInitials(user.name)}
                  </div>
                )}
                <span style={{ fontFamily: 'var(--fm)', fontSize: '11px', color: 'var(--text-muted)' }}>
                  {user.name}
                </span>
              </div>
            </div>
          ) : (
            <button
              className="btn btn-gold fitwit-nav-signin"
              style={{ padding: '9px 26px', fontSize: '10.5px' }}
              onClick={onOpenAuth}
            >
              Sign In
            </button>
          )}
        </div>

      </div>
    </nav>
    </>
  );
}
