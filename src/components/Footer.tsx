import { CampusLocationMap } from './CampusLocationMap';
import {
  Atharva25YearsLogo,
  AtharvaCollegeLogo,
  AtharvaUniversityLogo,
  MumbaiUniversityLogo,
  NaacBadgeLogo,
  TechithonLogo,
} from './InstitutionLogos';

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
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="10" />
          <ellipse cx="12" cy="12" rx="4.5" ry="10" />
          <line x1="2" y1="12" x2="22" y2="12" />
          <path d="M4.93 7.5h14.14" />
          <path d="M4.93 16.5h14.14" />
        </svg>
      );
    case 'instagram':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z" />
          <rect x="2" y="9" width="4" height="12" />
          <circle cx="4" cy="4" r="2" />
        </svg>
      );
    case 'facebook':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
        </svg>
      );
    case 'twitter':
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M4 4l11.733 16h4.267l-11.733 -16z" />
          <path d="M4 20l6.768 -6.768m2.46 -2.46l6.772 -6.772" />
        </svg>
      );
    default:
      return (
        <svg
          className={className}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <rect x="2" y="5" width="20" height="14" rx="4" />
          <polygon points="10 9 16 12 10 15 10 9" fill="currentColor" stroke="none" />
        </svg>
      );
  }
}

export function Footer() {
  return (
    <footer className="border-t border-outline-variant bg-surface-dim/95 backdrop-blur-md">
      <div className="max-w-7xl mx-auto px-4 sm:px-gutter-lg md:px-page-margin pt-12 md:pt-section pb-[max(3rem,env(safe-area-inset-bottom))] md:pb-section flex flex-col gap-10">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-8 items-stretch">
          {/* Column 1: Brand, Campus Location Map & Aligned Navigation */}
          <div className="md:col-span-2 lg:col-span-4 flex flex-col gap-5">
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
                className="rounded-md bg-surface-container border border-outline-variant px-3 py-2.5 font-label text-label-lg text-on-surface-variant hover:border-primary hover:text-primary transition-colors duration-200 text-center"
              >
                Overview
              </a>
              <a
                href="#about"
                className="rounded-md bg-surface-container border border-outline-variant px-3 py-2.5 font-label text-label-lg text-on-surface-variant hover:border-primary hover:text-primary transition-colors duration-200 text-center"
              >
                About ACE
              </a>
              <a
                href="#events"
                className="rounded-md bg-surface-container border border-outline-variant px-3 py-2.5 font-label text-label-lg text-on-surface-variant hover:border-primary hover:text-primary transition-colors duration-200 text-center"
              >
                Events
              </a>
              <a
                href="#schedule"
                className="rounded-md bg-surface-container border border-outline-variant px-3 py-2.5 font-label text-label-lg text-on-surface-variant hover:border-primary hover:text-primary transition-colors duration-200 text-center"
              >
                Schedule
              </a>
            </nav>
          </div>

          {/* Column 2: Host Institutions + Circular Logos */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            <div className="min-h-[60px] flex flex-col justify-center gap-1">
              <span className="font-mono text-label-sm text-primary">HOST INSTITUTIONS</span>
              <span className="font-headline text-title-lg text-on-surface leading-tight">
                Atharva College of Engineering
              </span>
            </div>

            <div className="flex-1 flex flex-col justify-between gap-3">
              <div className="flex flex-col gap-3">
                <a
                  href="https://atharvacoe.ac.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md bg-surface-container border border-outline-variant p-3.5 flex items-center gap-3.5 hover:border-primary transition-colors"
                >
                  <AtharvaCollegeLogo className="w-12 h-12" />
                  <div className="flex flex-col min-w-0">
                    <span className="font-title text-label-lg text-on-surface leading-snug">
                      Atharva College of Engineering
                    </span>
                    <span className="font-mono text-label-sm text-on-surface-variant">
                      NAAC A+ · MUMBAI
                    </span>
                  </div>
                </a>

                <a
                  href="https://atharvauniversity.org/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md bg-surface-container border border-outline-variant p-3.5 flex items-center gap-3.5 hover:border-tertiary transition-colors"
                >
                  <AtharvaUniversityLogo className="w-12 h-12" />
                  <div className="flex flex-col min-w-0">
                    <span className="font-title text-label-lg text-on-surface leading-snug">
                      Atharva University
                    </span>
                    <span className="font-mono text-label-sm text-on-surface-variant">
                      INNOVATION CAMPUS
                    </span>
                  </div>
                </a>
              </div>

              {/* Aligned Circular Recognition Badges */}
              <div className="grid grid-cols-3 gap-3 rounded-md bg-surface-container/60 border border-outline-variant/60 p-4 items-center justify-items-center">
                <div
                  className="flex flex-col items-center gap-2 text-center"
                  title="NAAC Accredited Grade A+"
                >
                  <NaacBadgeLogo className="w-14 h-14" />
                  <span className="font-mono text-[11px] text-on-surface-variant leading-tight">
                    NAAC A+
                  </span>
                </div>

                <div
                  className="flex flex-col items-center gap-2 text-center"
                  title="Atharva 25 Years of Futuristic Technology in Education"
                >
                  <Atharva25YearsLogo className="w-14 h-14" />
                  <span className="font-mono text-[11px] text-on-surface-variant leading-tight">
                    25 Years
                  </span>
                </div>

                <div
                  className="flex flex-col items-center gap-2 text-center"
                  title="University of Mumbai"
                >
                  <MumbaiUniversityLogo className="w-14 h-14" />
                  <span className="font-mono text-[11px] text-on-surface-variant leading-tight">
                    Mumbai Univ.
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Column 3: Connect Uplink (Evenly Spaced Vertical Stack of All 6 Links) */}
          <div className="lg:col-span-4 flex flex-col gap-5">
            <div className="min-h-[60px] flex flex-col justify-center gap-1">
              <span className="font-mono text-label-sm text-secondary">CONNECT UPLINK</span>
              <p className="font-body text-body-md text-on-surface-variant leading-snug">
                Follow live arena updates and announcements.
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
                  className={`w-full rounded-md bg-surface-container border border-outline-variant px-3.5 py-2.5 flex items-center justify-between gap-3 text-on-surface transition-colors duration-200 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary ${item.hoverClass}`}
                >
                  <div className="flex-1 flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <ConnectIcon id={item.id} className={`w-4 h-4 shrink-0 ${item.iconColor}`} />
                    <span className="font-label text-label-lg leading-tight whitespace-nowrap">
                      {item.label}
                    </span>
                    <span className="hidden sm:inline font-mono text-[11px] text-on-surface-variant truncate">
                      · {item.handle}
                    </span>
                  </div>
                  <span
                    className="material-symbols-outlined text-base text-on-surface-variant shrink-0"
                    aria-hidden="true"
                  >
                    open_in_new
                  </span>
                </a>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Copyright & Site Bar */}
        <div className="pt-6 border-t border-outline-variant flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 font-mono text-label-sm text-on-surface-variant">
          <span>© 2027 TECHITHON · ATHARVA COLLEGE OF ENGINEERING</span>
          <span className="text-primary">TECHITHON.ACE.EDU.IN</span>
        </div>
      </div>
    </footer>
  );
}
