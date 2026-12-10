import { useCallback, useEffect, useState } from 'react';
import { AuthModal } from './auth';
import { AboutSection } from './components/AboutSection';
import { CyberCursor } from './components/CyberCursor';
import { CyberScene } from './components/CyberScene';
import { EventDetailsModal } from './components/EventDetailsModal';
import { EventRegistrationModal } from './components/EventRegistrationModal';
import { EventsSection } from './components/EventsSection';
import { Footer } from './components/Footer';
import { HeroSection } from './components/HeroSection';
import { LaunchLoader } from './components/LaunchLoader';
import { Navbar } from './components/Navbar';
import { ScheduleSection } from './components/ScheduleSection';
import { SponsorsSection } from './components/SponsorsSection';
import { type EventCategoryItem } from './data/festivalData';
import { useMyRegistrations } from './utils/useMyRegistrations';
import { useGsapScroll } from './utils/useGsapScroll';

export default function App() {
  const [showLoader, setShowLoader] = useState(true);
  const [heroAnimated, setHeroAnimated] = useState(false);
  const [selectedTrack, setSelectedTrack] = useState<EventCategoryItem | null>(null);
  const [registerEvent, setRegisterEvent] = useState<EventCategoryItem | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const { registrationsByEventId, upsertRegistration, refreshRegistrations } =
    useMyRegistrations();

  useGsapScroll();

  useEffect(() => {
    const handleQuotaExceeded = () => setQuotaExceeded(true);
    window.addEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    return () => {
      window.removeEventListener('gmp-quota-exceeded', handleQuotaExceeded);
    };
  }, []);

  const handleLoaderOpening = useCallback(() => {
    setHeroAnimated(true);
  }, []);

  const handleLoaderComplete = useCallback(() => {
    setShowLoader(false);
    setHeroAnimated(true);
  }, []);

  const handleCloseDetails = useCallback(() => {
    setSelectedTrack(null);
  }, []);

  const handleOpenRegistration = useCallback((event: EventCategoryItem) => {
    setSelectedTrack(null);
    setRegisterEvent(event);
  }, []);

  const handleCloseRegistration = useCallback(() => {
    setRegisterEvent(null);
  }, []);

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
      {showLoader && (
        <LaunchLoader
          onOpening={handleLoaderOpening}
          onComplete={handleLoaderComplete}
        />
      )}
      <CyberCursor />
      <CyberScene />

      {/* Subtle Cybernetic Grid Overlay */}
      <div className="fixed inset-0 z-0 pointer-events-none hud-grid-bg opacity-80" aria-hidden="true" />

      {/* Dynamic Top-to-Bottom Vertical Lighting Sweep */}
      <div className="cyber-light-sweep" aria-hidden="true" />

      <div id="app-root" className="relative z-10 min-h-screen flex flex-col overflow-x-clip">
        <Navbar isLoaded={heroAnimated} />

        <main className="flex-1">
          <HeroSection isLoaded={heroAnimated} />
          <AboutSection />
          <EventsSection
            registrationsByEventId={registrationsByEventId}
            onSelectTrack={setSelectedTrack}
            onRegisterEvent={handleOpenRegistration}
          />
          <ScheduleSection />
          <SponsorsSection />
        </main>

        <Footer />
      </div>

      <EventDetailsModal
        selectedTrack={selectedTrack}
        existingRegistration={
          selectedTrack
            ? registrationsByEventId[selectedTrack._id || selectedTrack.id] ?? null
            : null
        }
        onClose={handleCloseDetails}
        onRegister={handleOpenRegistration}
      />
      <EventRegistrationModal
        event={registerEvent}
        existingRegistration={
          registerEvent
            ? registrationsByEventId[registerEvent._id || registerEvent.id] ?? null
            : null
        }
        onRegistrationUpdated={upsertRegistration}
        onRefreshRegistrations={refreshRegistrations}
        onClose={handleCloseRegistration}
      />
      <AuthModal />
    </>
  );
}