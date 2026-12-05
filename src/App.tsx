import { useCallback, useEffect, useState } from 'react';
import { AboutSection } from './components/AboutSection';
import { CyberCursor } from './components/CyberCursor';
import { CyberScene } from './components/CyberScene';
import { EventsSection } from './components/EventsSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { LaunchLoader } from './components/LaunchLoader';
import { Navbar } from './components/Navbar';
import { RegistrationModal, type SquadPass } from './components/RegistrationModal';
import { ScheduleSection } from './components/ScheduleSection';
import { SponsorsSection } from './components/SponsorsSection';
import { EVENT_CATEGORIES, type EventCategoryItem } from './data/festivalData';

const STORAGE_KEY = 'techithon27_squad_pass';

function loadSavedPass(): SquadPass | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as SquadPass;
  } catch {
    return null;
  }
}

export default function App() {
  const [showLoader, setShowLoader] = useState(true);
  const [savedPass, setSavedPass] = useState<SquadPass | null>(loadSavedPass);
  const [modalOpen, setModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState<'register' | 'track-details' | 'pass'>('register');
  const [selectedTrack, setSelectedTrack] = useState<EventCategoryItem | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  const handleLoaderComplete = useCallback(() => {
    setShowLoader(false);
  }, []);

  const openGeneralRegister = () => {
    if (savedPass) {
      setModalMode('pass');
    } else {
      setSelectedTrack(null);
      setModalMode('register');
    }
    setModalOpen(true);
  };

  const openTrackDetails = (category: EventCategoryItem) => {
    setSelectedTrack(category);
    setModalMode('track-details');
    setModalOpen(true);
  };

  const openDirectRegister = (category: EventCategoryItem) => {
    setSelectedTrack(category);
    setModalMode('register');
    setModalOpen(true);
  };

  const handleSwitchToRegister = (trackOption?: string) => {
    if (trackOption) {
      const found = EVENT_CATEGORIES.find((c) => c.trackOption === trackOption) || null;
      setSelectedTrack(found);
    }
    setModalMode('register');
  };

  const handlePassCreated = (pass: SquadPass) => {
    setSavedPass(pass);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pass));
    } catch {
      // Ignore storage quota errors
    }
    setModalMode('pass');
  };

  const handleResetPass = () => {
    setSavedPass(null);
    try {
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
    setModalMode('register');
  };

  return (
    <>
      {quotaExceeded && (
        <div className="bg-amber-50 border-b border-amber-200 text-amber-900 px-4 py-2.5 text-xs md:text-sm text-center sticky top-0 z-50 shadow-sm">
          <span>
            Google Maps Platform quota reached. If you are the app owner, visit{' '}
            <a
              href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
              target="_blank"
              rel="noopener noreferrer"
              className="underline font-semibold text-amber-950 hover:text-amber-800"
            >
              maps developer site
            </a>{' '}
            for instructions to update your account.
          </span>
        </div>
      )}
      {showLoader && <LaunchLoader onComplete={handleLoaderComplete} />}
      <CyberCursor />
      <CyberScene />

      {/* Subtle Cybernetic Grid Overlay */}
      <div className="fixed inset-0 z-0 pointer-events-none hud-grid-bg opacity-80" aria-hidden="true" />

      {/* Dynamic Top-to-Bottom Vertical Lighting Sweep */}
      <div className="cyber-light-sweep" aria-hidden="true" />

      <div id="app-root" className="relative z-10 min-h-screen flex flex-col overflow-x-clip">
        <Navbar
          onOpenRegister={openGeneralRegister}
          hasRegisteredPass={Boolean(savedPass)}
        />

        <main className="flex-1">
          <HeroSection onOpenRegister={openGeneralRegister} />
          <AboutSection />
          <EventsSection
            onSelectTrack={openTrackDetails}
            onDirectRegister={openDirectRegister}
          />
          <ScheduleSection onOpenRegister={openGeneralRegister} />
          <SponsorsSection />
        </main>

        <Footer />
      </div>

      <RegistrationModal
        isOpen={modalOpen}
        mode={modalMode}
        selectedTrack={selectedTrack}
        savedPass={savedPass}
        onClose={() => setModalOpen(false)}
        onSwitchToRegister={handleSwitchToRegister}
        onPassCreated={handlePassCreated}
        onResetPass={handleResetPass}
      />
    </>
  );
}
