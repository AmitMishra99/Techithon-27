import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import {
  CalendarDays,
  Compass,
  ExternalLink,
  Globe,
  GraduationCap,
  Trophy,
} from 'lucide-react';
import { CampusLocationMap } from './CampusLocationMap';
import { TechithonLogo } from './InstitutionLogos';

gsap.registerPlugin(ScrollTrigger);

const CONNECT_LINKS = [
  {
    id: 'website',
    label: 'Official Website',
    handle: 'atharvacoe.ac.in',
    href: 'https://atharvacoe.ac.in/',
    ariaLabel: 'Official Atharva College of Engineering Website',
    hoverClass: 'hover:border-primary hover:text-primary glow-cyan',
    iconColor: 'text-primary',
  },
  {
    id: 'instagram',
    label: 'Instagram',
    handle: '@atharva.college',
    href: 'https://www.instagram.com/atharva.college/',
    ariaLabel: 'Atharva College of Engineering on Instagram',
    hoverClass: 'hover:border-secondary hover:text-secondary glow-magenta',
    iconColor: 'text-secondary',
  },
  {
    id: 'linkedin',
    label: 'LinkedIn',
    handle: 'Atharva College of Engineering',
    href: 'https://www.linkedin.com/school/atharva-college-of-engineering-acoe/',
    ariaLabel: 'Atharva College of Engineering on LinkedIn',
    hoverClass: 'hover:border-primary hover:text-primary glow-cyan',
    iconColor: 'text-primary',
  },
  {
    id: 'facebook',
    label: 'Facebook',
    handle: 'Atharva COE Mumbai',
    href: 'https://www.facebook.com/atharvacoe/',
    ariaLabel: 'Atharva College of Engineering on Facebook',
    hoverClass: 'hover:border-tertiary hover:text-tertiary glow-blue',
    iconColor: 'text-tertiary',
  },
  {
    id: 'twitter',
    label: 'Twitter / X',
    handle: '@atharvacoe',
    href: 'https://x.com/atharvacoe',
    ariaLabel: 'Atharva College of Engineering on Twitter / X',
    hoverClass: 'hover:border-primary hover:text-primary glow-cyan',
    iconColor: 'text-primary',
  },
  {
    id: 'youtube',
    label: 'YouTube',
    handle: 'Atharva College of Engineering',
    href: 'https://www.youtube.com/channel/UCQ_qG7Rt_bOKlFurPD8Kh_g',
    ariaLabel: 'Atharva College of Engineering on YouTube',
    hoverClass: 'hover:border-secondary hover:text-secondary glow-magenta',
    iconColor: 'text-secondary',
  },
] as const;

function ConnectIcon({ id, className }: { id: string; className: string }) {
  switch (id) {
    case 'website':
      return <Globe className={className} aria-hidden="true" />;
    case 'instagram':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
          <circle cx="12" cy="12" r="4.2" />
          <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M19 3A2 2 0 0 1 21 5V19A2 2 0 0 1 19 21H5A2 2 0 0 1 3 19V5A2 2 0 0 1 5 3H19M18.5 18.5V13.2A3.26 3.26 0 0 0 15.24 9.94C14.39 9.94 13.4 10.46 12.92 11.24V10.13H10.13V18.5H12.92V13.57C12.92 12.8 13.54 12.17 14.31 12.17A1.4 1.4 0 0 1 15.71 13.57V18.5H18.5M6.88 8.56A1.68 1.68 0 0 0 8.56 6.88C8.56 5.95 7.81 5.19 6.88 5.19A1.69 1.69 0 0 0 5.19 6.88C5.19 7.81 5.95 8.56 6.88 8.56M8.27 18.5V10.13H5.5V18.5H8.27Z" />
        </svg>
      );
    case 'facebook':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M14 13.5H16.5L17.5 9.5H14V7.5C14 6.47 14 5.5 16 5.5H17.5V2.14C17.174 2.097 15.943 2 14.643 2C11.928 2 10 3.657 10 6.7V9.5H7V13.5H10V22H14V13.5Z" />
        </svg>
      );
    case 'twitter':
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    default:
      return (
        <svg className={className} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
          <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
        </svg>
      );
  }
}

export function Footer() {
  const footerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const footer = footerRef.current;
    if (!footer) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const cards = footer.querySelectorAll<HTMLElement>('.footer-card');
    if (!cards.length) return;

    const ctx = gsap.context(() => {
      cards.forEach((card, index) => {
        gsap.fromTo(
          card,
          {
            opacity: 0,
            x: -60,
            force3D: true,
          },
          {
            opacity: 1,
            x: 0,
            duration: 0.85,
            delay: index * 0.18,
            ease: 'power2.out',
            clearProps: 'transform',
            scrollTrigger: {
              trigger: card,
              start: 'top 92%',
              toggleActions: 'play none none none',
            },
          }
        );
      });
      ScrollTrigger.refresh();
    }, footer);

    return () => ctx.revert();
  }, []);

  return (
    <footer ref={footerRef} className="border-t border-outline-variant bg-surface-dim/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg md:px-page-margin pt-12 md:pt-section pb-[max(3rem,env(safe-area-inset-bottom))] md:pb-section flex flex-col gap-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-8 items-stretch">
          {/* Column 1: Brand, Campus Location Map & Aligned Navigation */}
          <div className="footer-card md:col-span-2 lg:col-span-4 flex flex-col gap-5">
            <div className="min-h-[60px] flex items-center gap-3.5">
              <TechithonLogo className="w-14 h-14" />
              <div className="flex flex-col">
                <span className="font-display text-headline-md text-on-surface leading-tight">
                  TECHITHON &apos;27
                </span>
                <span className="font-title text-label-lg text-primary">
                  Atharva College of Engineering
                </span>
              </div>
            </div>

            <CampusLocationMap />

            <nav
              aria-label="Footer navigation"
              className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-3 w-full"
            >
              <a
                href="#hero"
                className="rounded-md bg-surface-container border border-outline-variant px-3 py-2.5 font-label text-label-lg text-on-surface-variant hover:border-primary hover:text-primary transition-colors duration-200 inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Compass className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                <span>Overview</span>
              </a>
              <a
                href="#about"
                className="rounded-md bg-surface-container border border-outline-variant px-3 py-2.5 font-label text-label-lg text-on-surface-variant hover:border-primary hover:text-primary transition-colors duration-200 inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <GraduationCap className="w-4 h-4 text-primary shrink-0" aria-hidden="true" />
                <span>About ACE</span>
              </a>
              <a
                href="#events"
                className="rounded-md bg-surface-container border border-outline-variant px-3 py-2.5 font-label text-label-lg text-on-surface-variant hover:border-secondary hover:text-secondary transition-colors duration-200 inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <Trophy className="w-4 h-4 text-secondary shrink-0" aria-hidden="true" />
                <span>Events</span>
              </a>
              <a
                href="#schedule"
                className="rounded-md bg-surface-container border border-outline-variant px-3 py-2.5 font-label text-label-lg text-on-surface-variant hover:border-tertiary hover:text-tertiary transition-colors duration-200 inline-flex items-center justify-center gap-2 whitespace-nowrap"
              >
                <CalendarDays className="w-4 h-4 text-tertiary shrink-0" aria-hidden="true" />
                <span>Schedule</span>
              </a>
            </nav>
          </div>

          {/* Column 2: Host Institution Description */}
          <div className="footer-card lg:col-span-4 flex flex-col gap-5">
            <div className="min-h-[60px] flex flex-col justify-center gap-1">
              <span className="font-mono text-label-sm text-primary">HOST INSTITUTION</span>
              <span className="font-headline text-title-lg text-on-surface leading-tight">
                Atharva College of Engineering
              </span>
            </div>

            <div className="flex-1 rounded-md bg-surface-container border border-outline-variant p-5 flex flex-col justify-between gap-5">
              <div className="flex flex-col gap-3.5">
                <p className="font-body text-sm sm:text-body-md text-on-surface-variant leading-relaxed text-pretty">
                  Established in 1999 in Malad West, Mumbai under the Atharva Educational Trust,
                  Atharva College of Engineering (ACE) is an NAAC A+ accredited institution
                  affiliated with the University of Mumbai and part of the Atharva University
                  innovation ecosystem.
                </p>
                <p className="font-body text-sm sm:text-body-md text-on-surface-variant leading-relaxed text-pretty">
                  Across 25+ years of technical education, ACE brings together undergraduate
                  engineering departments, robotics fabrication bays, AI compute labs, and active
                  student chapters that host Techithon &apos;27 for over 12,000 collegiate
                  innovators nationwide.
                </p>
              </div>

              <div className="pt-4 border-t border-outline-variant/70 flex flex-col gap-2.5">
                <div className="flex items-center justify-between gap-2 font-mono text-xs">
                  <span className="text-on-surface-variant">ACCREDITATION</span>
                  <span className="text-primary font-semibold">NAAC GRADE A+</span>
                </div>
                <div className="flex items-center justify-between gap-2 font-mono text-xs">
                  <span className="text-on-surface-variant">AFFILIATION</span>
                  <span className="text-on-surface">University of Mumbai</span>
                </div>
                <div className="flex items-center justify-between gap-2 font-mono text-xs">
                  <span className="text-on-surface-variant">CAMPUS</span>
                  <span className="text-on-surface">Malad West, Mumbai</span>
                </div>
              </div>

              <div className="pt-3 border-t border-outline-variant/70 flex flex-wrap items-center justify-between gap-3">
                <a
                  href="https://atharvacoe.ac.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-label text-xs sm:text-sm text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-sm"
                >
                  <span>atharvacoe.ac.in</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
                <a
                  href="https://atharvauniversity.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-label text-xs sm:text-sm text-tertiary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-tertiary rounded-sm"
                >
                  <span>atharvauniversity.org</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                </a>
              </div>
            </div>
          </div>

          {/* Column 3: Connect Links */}
          <div className="footer-card lg:col-span-4 flex flex-col gap-5">
            <div className="min-h-[60px] flex flex-col justify-center gap-1">
              <span className="font-mono text-label-sm text-secondary">CONNECT LINKS</span>
              <p className="font-body text-body-md text-on-surface-variant leading-snug">
                Follow live arena updates and official campus channels.
              </p>
            </div>

            <div className="flex-1 flex flex-col justify-between gap-2.5 w-full">
              {CONNECT_LINKS.map((item) => (
                <a
                  key={item.id}
                  href={item.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={item.ariaLabel}
                  className={`group w-full rounded-md bg-surface-container border border-outline-variant px-3 py-2 flex items-center justify-between gap-3 text-on-surface transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${item.hoverClass}`}
                >
                  <div className="flex-1 flex items-center gap-3 min-w-0">
                    <span className="w-8 h-8 rounded-md bg-surface-container-low border border-outline-variant/70 flex items-center justify-center shrink-0">
                      <ConnectIcon id={item.id} className={`w-4 h-4 shrink-0 ${item.iconColor}`} />
                    </span>
                    <span className="font-label text-label-lg leading-tight whitespace-nowrap">
                      {item.label}
                    </span>
                    <span className="hidden sm:inline font-mono text-[11px] text-on-surface-variant truncate">
                      · {item.handle}
                    </span>
                  </div>
                  <ExternalLink
                    className="w-4 h-4 text-on-surface-variant group-hover:text-current shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                    aria-hidden="true"
                  />
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Site Link Bar */}
        <div className="pt-6 border-t border-outline-variant flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-mono text-label-sm text-on-surface-variant">
          <span>© 2027 TECHITHON · ATHARVA COLLEGE OF ENGINEERING</span>
          <a
            href="https://atharvacoe.ac.in/"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 text-primary hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary rounded-sm"
          >
            <Globe className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>ATHARVACOE.AC.IN</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}