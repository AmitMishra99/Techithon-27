import { useEffect, useState } from 'react';
import { TechithonLogo } from './InstitutionLogos';

interface LaunchLoaderProps {
  onComplete: () => void;
  onOpening?: () => void;
}

export function LaunchLoader({ onComplete, onOpening }: LaunchLoaderProps) {
  const [progress, setProgress] = useState(0);
  const [isOpening, setIsOpening] = useState(false);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const durationMs = prefersReducedMotion ? 550 : 2100;
    const startTime = performance.now();

    let rafId = 0;
    let openTimeout = 0;
    let finishTimeout = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / durationMs);
      // Smooth ease-out curve that builds anticipation then snaps to 100%
      const eased = 1 - Math.pow(1 - ratio, 2.2);
      const nextProgress = Math.min(100, Math.round(eased * 100));
      setProgress(nextProgress);

      if (ratio < 1) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        openTimeout = window.setTimeout(() => {
          setIsOpening(true);
          onOpening?.();
          finishTimeout = window.setTimeout(() => {
            onComplete();
          }, prefersReducedMotion ? 120 : 260);
        }, prefersReducedMotion ? 60 : 140);
      }
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.cancelAnimationFrame(rafId);
      window.clearTimeout(openTimeout);
      window.clearTimeout(finishTimeout);
    };
  }, [onComplete]);

  const statusText =
    progress < 48 ? 'Waiting...' : progress < 100 ? 'Coming soon...' : "Techithon '27";

  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Loading Techithon 27"
      className={`fixed inset-0 z-50 bg-[#0C0E15] flex flex-col items-center justify-center p-6 select-none transition-[opacity,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
        isOpening ? 'opacity-0 scale-105 pointer-events-none' : 'opacity-100 scale-100'
      }`}
    >
      {/* Subtle Grid & Center Glow */}
      <div className="absolute inset-0 hud-grid-bg opacity-50 pointer-events-none" aria-hidden="true" />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-72 h-72 rounded-full bg-[radial-gradient(circle,rgba(0,240,255,0.16)_0%,rgba(255,74,141,0.06)_45%,transparent_70%)] blur-xl"
      />

      <div className="relative z-10 flex flex-col items-center gap-7">
        {/* Spinner-like Dual Ring around Techithon '27 Logo */}
        <div className="relative w-36 h-36 sm:w-40 sm:h-40 flex items-center justify-center">
          {/* Outer Cyan Spinner Ring */}
          <div
            aria-hidden="true"
            className="absolute inset-0 rounded-full border-[3px] border-primary/15 border-t-primary border-r-primary/65 animate-spin shadow-[0_0_24px_rgba(0,240,255,0.25)]"
          />

          {/* Inner Counter-Rotating Magenta Accent Ring */}
          <div
            aria-hidden="true"
            className="absolute inset-2.5 rounded-full border-2 border-secondary/15 border-b-secondary/80 border-l-secondary/40 animate-loader-spin-reverse"
          />

          {/* Centered Techithon '27 Logo */}
          <TechithonLogo
            shape="circle"
            className="w-24 h-24 sm:w-28 sm:h-28 shadow-[0_0_28px_rgba(0,240,255,0.22)]"
          />
        </div>

        {/* Counter & Waiting / Coming Soon Readout */}
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="font-display font-extrabold text-3xl sm:text-4xl tabular-nums text-on-surface tracking-tight">
            {String(progress).padStart(2, '0')}
            <span className="text-primary text-2xl sm:text-3xl ml-0.5">%</span>
          </span>

          <p className="font-headline text-sm sm:text-base font-semibold tracking-[0.2em] uppercase text-primary min-h-[24px]">
            {statusText}
          </p>
        </div>
      </div>
    </div>
  );
}