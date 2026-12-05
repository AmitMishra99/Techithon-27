import { useEffect, useState } from 'react';
import { OVERVIEW_PILLARS, type AccentTone } from '../data/festivalData';
import { TechithonLogo } from './InstitutionLogos';

interface HeroSectionProps {
  onOpenRegister: () => void;
}

interface CountdownState {
  days: number;
  hours: number;
  mins: number;
  secs: number;
}

const TARGET_TIMESTAMP = new Date('2027-03-18T08:30:00+05:30').getTime();

function computeCountdown(): CountdownState {
  const diff = Math.max(0, TARGET_TIMESTAMP - Date.now());
  return {
    days: Math.floor(diff / (1000 * 60 * 60 * 24)),
    hours: Math.floor((diff / (1000 * 60 * 60)) % 24),
    mins: Math.floor((diff / (1000 * 60)) % 60),
    secs: Math.floor((diff / 1000) % 60),
  };
}

interface SplitFlapTileProps {
  value: string;
  label: string;
}

function SplitFlapTile({ value, label }: SplitFlapTileProps) {
  const [currentValue, setCurrentValue] = useState(value);
  const [previousValue, setPreviousValue] = useState(value);
  const [flipKey, setFlipKey] = useState(0);

  useEffect(() => {
    if (value === currentValue) return;
    setPreviousValue(currentValue);
    setCurrentValue(value);
    setFlipKey((k) => k + 1);
  }, [value, currentValue]);

  useEffect(() => {
    if (previousValue === currentValue) return;
    const timeout = window.setTimeout(() => {
      setPreviousValue(currentValue);
    }, 330);
    return () => window.clearTimeout(timeout);
  }, [previousValue, currentValue]);

  const isFlipping = previousValue !== currentValue;
  const digitClasses =
    'font-display font-extrabold tabular-nums tracking-tight text-[22px] min-[380px]:text-[28px] sm:text-[42px] md:text-[48px] leading-none select-none bg-gradient-to-b from-white via-[#E8EAF2] to-[#B6BBC9] bg-clip-text text-transparent transition-transform duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/tile:scale-105';

  return (
    <div className="group/tile w-full flex flex-col items-center gap-2 sm:gap-3.5 min-w-0">
      <div
        className="relative w-full h-[68px] min-[380px]:h-[80px] sm:h-[112px] md:h-[124px] rounded-lg sm:rounded-2xl bg-[#161820] border border-white/12 shadow-[0_12px_24px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.08)] overflow-hidden transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover/tile:-translate-y-1.5 group-hover/tile:scale-[1.03] group-hover/tile:border-primary/65 group-hover/tile:shadow-[0_16px_30px_rgba(0,240,255,0.18),inset_0_1px_0_rgba(0,240,255,0.25)]"
        style={{ perspective: '700px' }}
      >
        {/* Static Top Half (New Digit) */}
        <div className="absolute inset-x-0 top-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#2c303c] to-[#1e212a]">
          <div className="absolute inset-x-0 top-0 h-[200%] flex items-center justify-center">
            <span className={digitClasses}>{currentValue}</span>
          </div>
        </div>

        {/* Static Bottom Half (Previous Digit while flipping, else Current) */}
        <div className="absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#13151c] to-[#20232e]">
          <div className="absolute inset-x-0 bottom-0 h-[200%] flex items-center justify-center">
            <span className={digitClasses}>{isFlipping ? previousValue : currentValue}</span>
          </div>
        </div>

        {/* Animated Top Flap (Old Digit Folding Down) */}
        {isFlipping && (
          <div
            key={`top-${flipKey}`}
            aria-hidden="true"
            className="animate-flip-top absolute inset-x-0 top-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#2c303c] to-[#1e212a]"
          >
            <div className="absolute inset-x-0 top-0 h-[200%] flex items-center justify-center">
              <span className={digitClasses}>{previousValue}</span>
            </div>
          </div>
        )}

        {/* Animated Bottom Flap (New Digit Unfolding Down) */}
        {isFlipping && (
          <div
            key={`bot-${flipKey}`}
            aria-hidden="true"
            className="animate-flip-bottom absolute inset-x-0 bottom-0 h-1/2 overflow-hidden bg-gradient-to-b from-[#13151c] to-[#20232e]"
          >
            <div className="absolute inset-x-0 bottom-0 h-[200%] flex items-center justify-center">
              <span className={digitClasses}>{currentValue}</span>
            </div>
          </div>
        )}

        {/* Subtle Top Gloss Sheen & Hover Highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-1/2 bg-gradient-to-b from-white/[0.06] to-transparent transition-opacity duration-200 group-hover/tile:from-primary/[0.12]"
        />

        {/* Center Split Hinge Seam & Side Hinge Pins */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] bg-black/90 border-b border-white/15 z-10"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 w-1 h-2.5 rounded-r-sm bg-white/15 group-hover/tile:bg-primary/70 transition-colors duration-200 z-20"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute right-0 top-1/2 -translate-y-1/2 w-1 h-2.5 rounded-l-sm bg-white/15 group-hover/tile:bg-primary/70 transition-colors duration-200 z-20"
        />
      </div>

      <span className="font-mono text-[9px] min-[380px]:text-[10px] sm:text-xs font-semibold tracking-[0.06em] min-[380px]:tracking-[0.12em] sm:tracking-[0.16em] text-primary transition-colors duration-200 group-hover/tile:text-on-surface">
        {label}
      </span>
    </div>
  );
}

const PILLAR_ACCENT_STYLES: Record<
  AccentTone,
  {
    value: string;
    borderHover: string;
    iconBg: string;
    topBar: string;
    link: string;
  }
> = {
  primary: {
    value: 'text-primary',
    borderHover: 'hover:border-primary/70',
    iconBg: 'text-primary border-primary/35 bg-primary/10',
    topBar: 'bg-primary',
    link: 'text-primary',
  },
  secondary: {
    value: 'text-secondary',
    borderHover: 'hover:border-secondary/70',
    iconBg: 'text-secondary border-secondary/35 bg-secondary/10',
    topBar: 'bg-secondary',
    link: 'text-secondary',
  },
  tertiary: {
    value: 'text-tertiary',
    borderHover: 'hover:border-tertiary/70',
    iconBg: 'text-tertiary border-tertiary/35 bg-tertiary/10',
    topBar: 'bg-tertiary',
    link: 'text-tertiary',
  },
};

export function HeroSection({ onOpenRegister }: HeroSectionProps) {
  const [countdown, setCountdown] = useState<CountdownState>(computeCountdown);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setCountdown(computeCountdown());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  const countdownUnits = [
    {
      id: 'days',
      label: 'DAYS',
      value: String(countdown.days).padStart(2, '0'),
    },
    {
      id: 'hours',
      label: 'HOURS',
      value: String(countdown.hours).padStart(2, '0'),
    },
    {
      id: 'minutes',
      label: 'MINUTES',
      value: String(countdown.mins).padStart(2, '0'),
    },
    {
      id: 'seconds',
      label: 'SECONDS',
      value: String(countdown.secs).padStart(2, '0'),
    },
  ];

  return (
    <section
      id="hero"
      className="relative max-w-7xl mx-auto px-4 sm:px-gutter-lg md:px-page-margin pt-8 sm:pt-12 md:pt-section pb-12 md:pb-section flex flex-col gap-10 sm:gap-12"
    >
      {/* Clean Typographic Venue & Date Line */}
      <div className="flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1.5 sm:gap-gutter-md font-mono text-label-sm">
        <span className="text-secondary">MARCH 18–20, 2027 · REGISTRATION OPEN</span>
        <span className="hidden sm:inline text-outline-variant" aria-hidden="true">
          ·
        </span>
        <span className="text-primary">ATHARVA COLLEGE OF ENGINEERING, MALAD WEST, MUMBAI</span>
      </div>

      {/* Primary Hero Split: Festival Identity + Split-Flap Flip Counter */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-6 flex flex-col gap-gutter-md sm:gap-gutter-lg min-w-0">
          <div className="flex items-center gap-3 min-[380px]:gap-4">
            <TechithonLogo className="w-14 h-14 min-[380px]:w-16 min-[380px]:h-16 sm:w-20 sm:h-20 shrink-0 glow-cyan" />
            <div className="flex flex-col gap-1 min-w-0">
              <h1 className="font-display text-display-xl-mobile md:text-display-xl text-on-surface text-balance uppercase">
                TECHITHON <span className="text-primary">&apos;27</span>
              </h1>
              <p className="font-headline text-sm min-[380px]:text-base sm:text-xl text-on-surface/90 text-balance">
                Annual National Cybernetic &amp; Engineering Festival
              </p>
            </div>
          </div>

          <p className="font-body text-base sm:text-body-lg text-on-surface-variant max-w-prose text-pretty">
            Three days of full-contact robotics, 24-hour software sprints, live cybersecurity CTFs,
            and interactive hardware arenas engineered for builders who ship under pressure.
          </p>

          <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-gutter-md pt-1">
            <button
              id="hero-register-btn"
              type="button"
              onClick={onOpenRegister}
              className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3 sm:py-gutter-md rounded-md bg-primary text-on-primary font-label text-label-lg transition-transform duration-200 ease-state-change hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary active:scale-95 glow-cyan whitespace-nowrap shrink-0"
            >
              <span className="material-symbols-outlined" aria-hidden="true">
                bolt
              </span>
              <span>Enter the Arena</span>
            </button>

            <a
              href="#events"
              className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3 sm:py-gutter-md rounded-md bg-surface-container/90 border border-outline-variant text-on-surface font-label text-label-lg transition-colors duration-200 ease-state-change hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary whitespace-nowrap shrink-0"
            >
              <span>Explore 6 Tracks</span>
            </a>
          </div>
        </div>

        {/* Split-Flap Flip-Calendar Counter */}
        <div className="lg:col-span-6 min-w-0">
          <div className="group/counter rounded-xl sm:rounded-2xl bg-surface-container-low/90 backdrop-blur-md border border-outline-variant p-3.5 min-[380px]:p-5 sm:p-8 flex flex-col items-center gap-4 sm:gap-7 shadow-[0_18px_40px_rgba(0,0,0,0.4)] transition-[border-color,box-shadow,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:border-primary/50 hover:shadow-[0_22px_48px_rgba(0,240,255,0.12)]">
            <span className="font-headline text-xs sm:text-base font-bold tracking-[0.2em] sm:tracking-[0.22em] text-on-surface uppercase text-center transition-colors duration-200 group-hover/counter:text-primary">
              LAUNCH COUNTDOWN
            </span>

            <div
              className="w-full grid grid-cols-4 gap-2 sm:gap-4"
              role="timer"
              aria-live="off"
              aria-label="Countdown to Techithon 27 opening ceremony"
            >
              {countdownUnits.map((unit) => (
                <SplitFlapTile key={unit.id} value={unit.value} label={unit.label} />
              ))}
            </div>

            <span className="font-mono text-xs tracking-wider text-on-surface-variant text-center">
              MARCH 18, 2027 · 08:30 IST · ACE MUMBAI
            </span>
          </div>
        </div>
      </div>

      {/* Festival Overview Strip: Clearly Labeled, Interactive Pillars */}
      <div className="flex flex-col gap-4 sm:gap-5 pt-2">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-1.5 border-b border-outline-variant/60 pb-3">
          <div className="flex flex-col gap-1">
            <span className="font-mono text-label-sm text-secondary">FESTIVAL OVERVIEW</span>
            <h2 className="font-headline text-lg sm:text-headline-md text-on-surface">
              What Awaits Inside Techithon &apos;27
            </h2>
          </div>
          <span className="font-body text-xs sm:text-sm text-on-surface-variant">
            Select any festival pillar below to jump directly to tracks, campus details, or schedule.
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-gutter-md">
          {OVERVIEW_PILLARS.map((item) => {
            const styles = PILLAR_ACCENT_STYLES[item.accent];
            return (
              <a
                key={item.id}
                href={item.href}
                className={`group relative overflow-hidden rounded-lg bg-surface-container-low/85 backdrop-blur-sm border border-outline-variant p-gutter-md sm:p-gutter-lg flex flex-col justify-between gap-4 transition-all duration-300 ease-card-transform hover:-translate-y-1 ${styles.borderHover} focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary min-w-0`}
              >
                <div
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-0.5 ${styles.topBar} opacity-40 group-hover:opacity-100 transition-opacity duration-300`}
                />

                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-2xl xl:text-3xl font-bold tabular-nums ${styles.value}`}
                    >
                      {item.value}
                    </span>
                    <span
                      className={`w-9 h-9 rounded-full border flex items-center justify-center shrink-0 transition-transform duration-300 group-hover:scale-110 group-hover:rotate-6 ${styles.iconBg}`}
                    >
                      <span className="material-symbols-outlined text-lg" aria-hidden="true">
                        {item.icon}
                      </span>
                    </span>
                  </div>

                  <h3 className="font-headline text-base sm:text-lg font-bold text-on-surface">
                    {item.title}
                  </h3>

                  <p className="font-body text-sm text-on-surface-variant text-pretty leading-relaxed">
                    {item.description}
                  </p>
                </div>

                <div
                  className={`pt-2.5 border-t border-outline-variant/60 flex items-center justify-between font-label text-xs sm:text-sm ${styles.link}`}
                >
                  <span>{item.actionLabel}</span>
                  <span
                    className="material-symbols-outlined text-base transition-transform duration-300 group-hover:translate-x-1"
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                </div>
              </a>
            );
          })}
        </div>
      </div>
    </section>
  );
}
