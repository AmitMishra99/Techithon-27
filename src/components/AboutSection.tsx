import { useEffect, useRef, useState } from 'react';
import { ABOUT_PAIRS, type AccentTone } from '../data/festivalData';
import {
  Atharva25YearsLogo,
  AtharvaCollegeLogo,
  MumbaiUniversityLogo,
  NaacBadgeLogo,
} from './InstitutionLogos';

const ACCENT_STYLES: Record<
  AccentTone,
  { text: string; border: string; glow: string }
> = {
  primary: {
    text: 'text-primary',
    border: 'border-primary/40',
    glow: 'glow-cyan',
  },
  secondary: {
    text: 'text-secondary',
    border: 'border-secondary/40',
    glow: 'glow-magenta',
  },
  tertiary: {
    text: 'text-tertiary',
    border: 'border-tertiary/40',
    glow: 'glow-blue',
  },
};

export function AboutSection() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const updateParallax = () => {
      const isDesktop = window.innerWidth >= 1024;
      const itemsAll = container.querySelectorAll<HTMLElement>(
        '.about-achievement, .about-media-slot'
      );

      if (!isDesktop) {
        itemsAll.forEach((el) => {
          el.style.transitionDelay = '0ms';
          el.style.opacity = '1';
          el.style.transform = 'none';
        });
        return;
      }

      const vh = window.innerHeight || 800;
      const pairs = container.querySelectorAll<HTMLElement>('.about-pair');

      pairs.forEach((pair, pairIndex) => {
        const pairRect = pair.getBoundingClientRect();
        const isReached = pairRect.top <= vh * 0.86;
        const items = pair.querySelectorAll<HTMLElement>('.about-achievement, .about-media-slot');

        items.forEach((el, itemIndex) => {
          const speed = parseFloat(el.getAttribute('data-parallax-speed') || '0.06');
          const rawOffset = (pairRect.top - vh * 0.5) * speed * -0.28;
          const offset = Math.max(-14, Math.min(14, rawOffset));

          el.style.transitionDelay = isReached ? `${pairIndex * 80 + itemIndex * 90}ms` : '0ms';
          el.style.opacity = '1';
          if (isReached) {
            el.style.transform = `translateY(${offset.toFixed(1)}px) scale(1)`;
          } else {
            el.style.transform = `translateY(${(28 + offset).toFixed(1)}px) scale(0.97)`;
          }
        });
      });
    };

    updateParallax();
    window.addEventListener('scroll', updateParallax, { passive: true });
    window.addEventListener('resize', updateParallax);
    return () => {
      window.removeEventListener('scroll', updateParallax);
      window.removeEventListener('resize', updateParallax);
    };
  }, []);

  return (
    <section
      id="about"
      className="bg-surface-dim/75 backdrop-blur-sm border-y border-outline-variant/50 py-12 md:py-section"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg md:px-page-margin flex flex-col gap-12 md:gap-section">
        {/* Section Header + Properly Aligned Circular Institutional Badges */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
          <div className="lg:col-span-7 flex flex-col gap-gutter-sm sm:gap-gutter-md">
            <div className="flex items-center gap-gutter-sm">
              <span className="material-symbols-outlined text-primary" aria-hidden="true">
                hub
              </span>
              <span className="font-mono text-label-sm text-primary">
                ABOUT ATHARVA COLLEGE OF ENGINEERING
              </span>
            </div>
            <h2 className="font-headline text-headline-lg-mobile md:text-display-lg text-on-surface text-balance">
              Where Mumbai&apos;s Builders Stress-Test the Future
            </h2>
            <p className="font-body text-base sm:text-body-lg text-on-surface-variant max-w-prose text-pretty">
              Situated in Malad West, Mumbai,{' '}
              <strong className="text-on-surface font-semibold">
                Atharva College of Engineering (ACE)
              </strong>{' '}
              channels its laboratories, student research chapters, and campus arenas into Techithon
              &apos;27.
            </p>
          </div>

          <div className="lg:col-span-5">
            <div className="rounded-lg bg-surface-container-low/90 border border-outline-variant p-4 sm:p-6 grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 items-start justify-items-center">
              <div className="flex flex-col items-center gap-2 text-center">
                <AtharvaCollegeLogo className="w-16 h-16 sm:w-16 sm:h-16 lg:w-14 lg:h-14 xl:w-16 xl:h-16 glow-cyan" />
                <span className="font-mono text-[11px] text-on-surface-variant leading-tight">
                  ACE Mumbai
                </span>
              </div>
              <div className="flex flex-col items-center gap-2 text-center">
                <NaacBadgeLogo className="w-16 h-16 sm:w-16 sm:h-16 lg:w-14 lg:h-14 xl:w-16 xl:h-16 glow-magenta" />
                <span className="font-mono text-[11px] text-on-surface-variant leading-tight">
                  NAAC Grade A+
                </span>
              </div>
              <div className="flex flex-col items-center gap-2 text-center">
                <Atharva25YearsLogo className="w-16 h-16 sm:w-16 sm:h-16 lg:w-14 lg:h-14 xl:w-16 xl:h-16 glow-blue" />
                <span className="font-mono text-[11px] text-on-surface-variant leading-tight">
                  25 Years Legacy
                </span>
              </div>
              <div className="flex flex-col items-center gap-2 text-center">
                <MumbaiUniversityLogo className="w-16 h-16 sm:w-16 sm:h-16 lg:w-14 lg:h-14 xl:w-16 xl:h-16 glow-cyan" />
                <span className="font-mono text-[11px] text-on-surface-variant leading-tight">
                  Mumbai Univ.
                </span>
              </div>
            </div>
          </div>
        </div>

        <div ref={containerRef} id="about-achievements" className="flex flex-col gap-12 md:gap-section">
          {ABOUT_PAIRS.map((pair) => {
            const accent = ACCENT_STYLES[pair.accent];
            const imageFailed = failedImages[pair.id];

            const achievementNode = (
              <article
                className={`about-achievement lg:col-span-6 flex flex-col gap-gutter-sm sm:gap-gutter-md transition-transform duration-500 ease-surface-enter min-w-0 ${
                  pair.mediaFirst ? 'order-1 lg:order-2' : 'order-1'
                }`}
                data-parallax-speed="0.04"
              >
                <div className="flex items-center gap-gutter-md">
                  <span
                    className={`material-symbols-outlined text-3xl ${accent.text}`}
                    aria-hidden="true"
                  >
                    {pair.icon}
                  </span>
                  <span
                    className={`font-mono text-mono-lg-mobile md:text-mono-lg tabular-nums ${accent.text}`}
                  >
                    {pair.metric}
                  </span>
                </div>
                <span className={`font-mono text-label-sm ${accent.text}`}>{pair.kicker}</span>
                <h3 className="font-headline text-headline-md text-on-surface">{pair.title}</h3>
                <p className="font-body text-base sm:text-body-lg text-on-surface-variant max-w-prose text-pretty">
                  {pair.description}
                </p>
              </article>
            );

            const mediaNode = (
              <figure
                className={`about-media-slot lg:col-span-6 relative aspect-video w-full rounded-md ${
                  pair.imageFit === 'contain' ? 'bg-[#f4f4f4]' : 'bg-surface-container-lowest/90'
                } border ${accent.border} overflow-hidden flex flex-col justify-between p-3.5 sm:p-gutter-lg lg:p-gutter-xl ${accent.glow} transition-transform duration-500 ease-surface-enter ${
                  pair.mediaFirst ? 'order-2 lg:order-1' : 'order-2'
                }`}
                data-parallax-speed="0.08"
              >
                {!imageFailed ? (
                  <img
                    src={pair.imageSrc}
                    alt={pair.imageAlt}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [pair.id]: true,
                      }))
                    }
                    className={`absolute inset-0 w-full h-full ${
                      pair.imageFit === 'contain' ? 'object-contain' : 'object-cover'
                    } ${pair.imagePosition || 'object-center'}`}
                  />
                ) : (
                  <div
                    className="absolute inset-0 hud-grid-bg bg-gradient-to-br from-surface-container-lowest via-surface-container to-surface-container-high"
                    aria-hidden="true"
                  />
                )}

                {/* Measured Scrim for 4.5:1 Contrast */}
                <div
                  className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/55 pointer-events-none"
                  aria-hidden="true"
                />

                <div className="relative z-10 flex items-center justify-between gap-gutter-sm">
                  <span className={`font-mono text-label-sm ${accent.text}`}>{pair.slotCode}</span>
                  <span className={`material-symbols-outlined ${accent.text}`} aria-hidden="true">
                    {pair.mediaIcon}
                  </span>
                </div>

                <figcaption className="relative z-10 flex flex-col gap-gutter-xs">
                  <span className="font-title text-base sm:text-title-lg text-on-surface">
                    {pair.mediaTitle}
                  </span>
                  <span className="font-mono text-[11px] sm:text-label-sm text-on-surface-variant">
                    {pair.mediaSubtitle}
                  </span>
                </figcaption>
              </figure>
            );

            return (
              <div
                key={pair.id}
                className="about-pair grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg lg:gap-gutter-xl items-center"
              >
                {achievementNode}
                {mediaNode}
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
