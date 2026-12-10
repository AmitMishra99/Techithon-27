import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { OVERVIEW_PILLARS, type AccentTone } from '../data/festivalData';
import { TechithonLogo } from './InstitutionLogos';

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

interface HeroSectionProps {
  isLoaded?: boolean;
}

export function HeroSection({ isLoaded = true }: HeroSectionProps) {
  const heroRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isLoaded) return;
    const hero = heroRef.current;
    if (!hero) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      const items = hero.querySelectorAll(
        '.hero-date-line, .hero-logo, .hero-title, .hero-subtitle, .hero-desc, .hero-actions, .hero-overview-header, .hero-pillar-card'
      );
      items.forEach((el) => el.classList.remove('opacity-0'));
      gsap.set(items, { opacity: 1, y: 0, clearProps: 'all' });
      return;
    }

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({
        defaults: { ease: 'power3.out' },
        onComplete: () => {
          hero
            .querySelectorAll(
              '.hero-date-line, .hero-logo, .hero-title, .hero-subtitle, .hero-desc, .hero-actions, .hero-overview-header, .hero-pillar-card'
            )
            .forEach((el) => {
              el.classList.remove('opacity-0');
            });
        },
      });

      // 1. Top date & venue line
      tl.fromTo(
        '.hero-date-line',
        { opacity: 0, y: 25 },
        { opacity: 1, y: 0, duration: 1.1, clearProps: 'transform' }
      );

      // 2. Logo and main website title "TECHITHON '27" and subtitle
      tl.fromTo(
        '.hero-logo',
        { opacity: 0, scale: 0.85, y: 30 },
        { opacity: 1, scale: 1, y: 0, duration: 1.3, clearProps: 'transform' },
        '-=0.85'
      );

      tl.fromTo(
        '.hero-title',
        { opacity: 0, y: 40 },
        { opacity: 1, y: 0, duration: 1.4, clearProps: 'transform' },
        '-=1.1'
      );

      tl.fromTo(
        '.hero-subtitle',
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 1.2, clearProps: 'transform' },
        '-=1.1'
      );

      // 3. Description text
      tl.fromTo(
        '.hero-desc',
        { opacity: 0, y: 35 },
        { opacity: 1, y: 0, duration: 1.3, clearProps: 'transform' },
        '-=1.0'
      );

      // 4. Action CTA buttons
      tl.fromTo(
        '.hero-actions',
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 1.2, clearProps: 'transform' },
        '-=1.0'
      );

      // 5. Overview strip header
      tl.fromTo(
        '.hero-overview-header',
        { opacity: 0, y: 35 },
        { opacity: 1, y: 0, duration: 1.2, clearProps: 'transform' },
        '-=0.9'
      );

      // 6. The four cards smoothly gliding from bottom to top with staggered timing
      tl.fromTo(
        '.hero-pillar-card',
        { opacity: 0, y: 65, force3D: true },
        {
          opacity: 1,
          y: 0,
          duration: 1.4,
          stagger: 0.18,
          ease: 'power3.out',
          clearProps: 'transform',
        },
        '-=0.9'
      );
    }, hero);

    return () => ctx.revert();
  }, [isLoaded]);

  return (
    <section
      ref={heroRef}
      id="hero"
      className="relative max-w-7xl mx-auto px-4 sm:px-gutter-lg md:px-page-margin pt-8 sm:pt-12 md:pt-section pb-12 md:pb-section flex flex-col gap-10 sm:gap-12"
    >
      {/* Clean Typographic Venue & Date Line (Starts opacity-0 to eliminate any flash) */}
      <div className="hero-date-line opacity-0 flex flex-col sm:flex-row sm:flex-wrap sm:items-center gap-1.5 sm:gap-gutter-md font-mono text-label-sm">
        <span className="text-secondary">MARCH 18–20, 2027 · REGISTRATION OPEN</span>
        <span className="hidden sm:inline text-outline-variant" aria-hidden="true">
          ·
        </span>
        <span className="text-primary">ATHARVA COLLEGE OF ENGINEERING, MALAD WEST, MUMBAI</span>
      </div>

      {/* Primary Hero Identity & Actions */}
      <div className="max-w-4xl flex flex-col gap-gutter-md sm:gap-gutter-lg min-w-0">
        <div className="flex items-center gap-3 min-[380px]:gap-4 sm:gap-5">
          <TechithonLogo className="hero-logo opacity-0 w-14 h-14 min-[380px]:w-16 min-[380px]:h-16 sm:w-20 sm:h-20 shrink-0 glow-cyan" />
          <div className="flex flex-col gap-1 min-w-0">
            <h1 className="hero-title opacity-0 font-display text-display-xl-mobile md:text-display-xl text-on-surface text-balance uppercase tracking-tight">
              TECHITHON <span className="text-primary">&apos;27</span>
            </h1>
            <p className="hero-subtitle opacity-0 font-headline text-sm min-[380px]:text-base sm:text-xl text-on-surface/90 text-balance">
              Annual National Cybernetic &amp; Engineering Festival
            </p>
          </div>
        </div>

        <p className="hero-desc opacity-0 font-body text-base sm:text-body-lg text-on-surface-variant max-w-2xl text-pretty">
          Three days of full-contact robotics, 24-hour software sprints, live cybersecurity CTFs,
          and interactive hardware arenas engineered for builders who ship under pressure.
        </p>

        <div className="hero-actions opacity-0 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3 sm:gap-gutter-md pt-1">
          <a
            id="hero-events-btn"
            href="#events"
            className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3 sm:py-gutter-md rounded-md bg-primary text-on-primary font-label text-label-lg transition-transform duration-200 ease-state-change hover:scale-105 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary active:scale-95 glow-cyan whitespace-nowrap shrink-0"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              bolt
            </span>
            <span>Explore Events</span>
          </a>

          <a
            href="#schedule"
            className="w-full sm:w-auto min-h-[46px] inline-flex items-center justify-center gap-gutter-sm px-gutter-xl py-3 sm:py-gutter-md rounded-md bg-surface-container/90 border border-outline-variant text-on-surface font-label text-label-lg transition-colors duration-200 ease-state-change hover:border-primary hover:text-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary whitespace-nowrap shrink-0"
          >
            <span>View Schedule</span>
          </a>
        </div>
      </div>

      {/* Festival Overview Strip: Clearly Labeled, Interactive Pillars */}
      <div className="flex flex-col gap-4 sm:gap-5 pt-2">
        <div className="hero-overview-header opacity-0 flex flex-col sm:flex-row sm:items-end justify-between gap-1.5 border-b border-outline-variant/60 pb-3">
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

        <div className="hero-cards-grid grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-gutter-md">
          {OVERVIEW_PILLARS.map((item) => {
            const styles = PILLAR_ACCENT_STYLES[item.accent];
            return (
              <a
                key={item.id}
                href={item.href}
                className={`hero-pillar-card opacity-0 group relative overflow-hidden rounded-lg bg-surface-container-low/85 backdrop-blur-sm border border-outline-variant p-gutter-md sm:p-gutter-lg flex flex-col justify-between gap-4 transition-all duration-300 ease-card-transform hover:-translate-y-1 ${styles.borderHover} focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary min-w-0`}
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