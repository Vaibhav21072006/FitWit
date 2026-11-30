import React, { useState, useEffect } from 'react';
import { useScrollReveal } from './hooks/useScrollReveal';
import Navbar from './components/Navbar';
import HeroScrollSequence from './components/HeroScrollSequence';
import CinematicEditorialSection from './components/CinematicEditorialSection';
import ModelScrollShowcase from './components/ModelScrollShowcase';
import CinematicModelFittingSection from './components/CinematicModelFittingSection';
import CinematicColorSpectrumSection from './components/CinematicColorSpectrumSection';
import LuxuryFooterSection from './components/LuxuryFooterSection';
import AnimatedBackground from './components/AnimatedBackground';

import AIBodyScanStudio from './components/AIBodyScanStudio';
import MyBodyProfileModal from './components/MyBodyProfileModal';
import VirtualTryOnStudioModal from './components/VirtualTryOnStudioModal';
import SkinToneModal from './components/SkinToneModal';
import AIStylistSection from './components/AIStylistSection';
import WeatherStylistSection from './components/WeatherStylistSection';
import WalletModal from './components/WalletModal';
import AuthModal from './components/AuthModal';

import { authAPI, catalogAPI, commerceAPI, bodyProfileAPI } from './services/api';

export default function App() {
  useScrollReveal();
  const [user, setUser] = useState(null);
  const [items, setItems] = useState([]);
  const [activeTab, setActiveTab] = useState('catalog');

  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isWalletOpen, setIsWalletOpen] = useState(false);
  const [isScannerOpen, setIsScannerOpen] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isTryOnOpen, setIsTryOnOpen] = useState(false);
  const [isSkinOpen, setIsSkinOpen] = useState(false);

  const [selectedTryOnItem, setSelectedTryOnItem] = useState(null);

  const [theme, setTheme] = useState(() => {
    try {
      return localStorage.getItem('fitwit_theme') || 'dark';
    } catch {
      return 'dark';
    }
  });

  useEffect(() => {
    try {
      document.documentElement.setAttribute('data-theme', theme);
      localStorage.setItem('fitwit_theme', theme);
    } catch (e) {
      console.warn('Storage unavailable', e);
    }
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  useEffect(() => {
    // Safely load Token & User Profile
    try {
      const token = localStorage.getItem('fitwit_token');
      if (token) {
        authAPI.getProfile()
          .then((res) => setUser(res.data))
          .catch(() => {
            try { localStorage.removeItem('fitwit_token'); } catch {}
          });
      }
    } catch (e) {
      console.warn(e);
    }

    // Safely load Catalog Items
    catalogAPI.list()
      .then((res) => {
        if (res?.data && Array.isArray(res.data)) {
          setItems(res.data);
        }
      })
      .catch((err) => {
        console.warn('Catalog API offline, using fallback items', err);
      });
  }, []);

  const handlePurchase = async (item) => {
    if (!user) {
      setIsAuthOpen(true);
      return;
    }
    try {
      await commerceAPI.purchase(item.id, 'M');
      alert(`Purchased ${item.name} successfully!`);
      const updatedUser = await authAPI.getProfile();
      setUser(updatedUser.data);
    } catch (err) {
      alert('Purchase failed: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleSaveWardrobe = async (itemId) => {
    if (!user) {
      setIsAuthOpen(true);
      return;
    }
    try {
      await commerceAPI.saveWardrobe(itemId);
      alert('Saved item to your Wardrobe!');
    } catch (err) {
      alert('Save failed: ' + (err.response?.data?.detail || err.message));
    }
  };

  const handleOpenTryOnForItem = (item) => {
    setSelectedTryOnItem(item);
    setIsTryOnOpen(true);
  };

  const scrollToCatalog = () => {
    setActiveTab('catalog');
    document.getElementById('catalog-section')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div style={{ minHeight: '100vh', background: 'var(--obsidian)', color: 'var(--t1)', transition: 'background var(--tr), color var(--tr)' }}>
      {/* Navigation */}
      <Navbar
        user={user}
        theme={theme}
        toggleTheme={toggleTheme}
        onOpenAuth={() => setIsAuthOpen(true)}
        onOpenWallet={() => setIsWalletOpen(true)}
        onOpenBodyProfile={() => setIsProfileOpen(true)}
        onOpenTryOnStudio={() => { setSelectedTryOnItem(items[0]); setIsTryOnOpen(true); }}
        onOpenScanner={() => setIsScannerOpen(true)}
        activeTab={activeTab}
        setActiveTab={setActiveTab}
      />

      {/* 1. HERO SECTION */}
      <HeroScrollSequence
        onStartScan={() => setIsScannerOpen(true)}
        onExploreCatalog={scrollToCatalog}
      />

      {activeTab === 'catalog' && (
        <div style={{ position: 'relative', zIndex: 10, background: 'var(--bg)', overflowX: 'clip' }}>
          {/* Living Aurora & Cosmic Silk Particle Background */}
          <AnimatedBackground />

          {/* 2. CINEMATIC ATELIER MANIFESTO & BIG METRICS */}
          <div data-reveal="up">
            <CinematicEditorialSection onStartScan={() => setIsScannerOpen(true)} />
          </div>

          {/* 3. MODEL LOOKBOOK SCROLL SHOWCASE */}
          <div data-reveal="up" data-reveal-delay="100">
            <ModelScrollShowcase onStartScan={() => setIsScannerOpen(true)} />
          </div>

          {/* 4. LIVE MODEL FITTING ROOM & DEEPFASHION2 ARCHIVE */}
          <div data-reveal="up" data-reveal-delay="100">
            <CinematicModelFittingSection
              items={items}
              onPurchase={handlePurchase}
              onSaveWardrobe={handleSaveWardrobe}
              onStartScan={() => setIsScannerOpen(true)}
              onTryOnItem={handleOpenTryOnForItem}
            />
          </div>

          {/* 5. CHROMATIC UNDERTONE & COLOR INTELLIGENCE */}
          <div data-reveal="up" data-reveal-delay="100">
            <CinematicColorSpectrumSection
              user={user}
              onOpenSkin={() => setIsSkinOpen(true)}
            />
          </div>

          {/* 6. HAUTE COUTURE ATELIER FOOTER */}
          <div data-reveal="fade">
            <LuxuryFooterSection onExplore={scrollToCatalog} />
          </div>
        </div>
      )}

      {/* Dedicated Interactive Views */}
      {activeTab === 'stylist' && <AIStylistSection user={user} />}
      {activeTab === 'weather' && <WeatherStylistSection />}

      {/* Modals & Studios */}
      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onAuthSuccess={(data) => {
          setUser({
            id: data.user_id,
            name: data.name,
            email: data.email,
            picture: data.picture,
            credits: data.credits,
          });
          authAPI.getProfile()
            .then((res) => setUser(res.data))
            .catch(() => {});
        }}
      />

      <WalletModal
        isOpen={isWalletOpen}
        onClose={() => setIsWalletOpen(false)}
        user={user}
        onUpdateUser={setUser}
      />

      {/* AI Body Scanner Studio */}
      <AIBodyScanStudio
        isOpen={isScannerOpen}
        onClose={() => setIsScannerOpen(false)}
        onScanComplete={(scanRes) => {
          if (user) {
            authAPI.updateProfile({ measurements: scanRes }).then((r) => setUser(r.data));
          }
        }}
      />

      {/* My 3D Body Profile Modal */}
      <MyBodyProfileModal
        isOpen={isProfileOpen}
        onClose={() => setIsProfileOpen(false)}
        user={user}
        onUpdateUser={setUser}
      />

      {/* Virtual Try-On Studio Modal */}
      <VirtualTryOnStudioModal
        isOpen={isTryOnOpen}
        onClose={() => setIsTryOnOpen(false)}
        selectedItem={selectedTryOnItem}
        allItems={items}
        user={user}
        onPurchase={handlePurchase}
      />

      <SkinToneModal
        isOpen={isSkinOpen}
        onClose={() => setIsSkinOpen(false)}
        onSkinToneDetected={(skinRes) => {
          if (user) {
            authAPI.updateProfile({ skin_tone: skinRes.tone }).then((r) => setUser(r.data));
          }
        }}
      />
    </div>
  );
}
