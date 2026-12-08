import { useState } from 'react';
import { SPONSORS, type AccentTone, type SponsorItem } from '../data/festivalData';

const SPONSOR_STYLES: Record<
  AccentTone,
  {
    borderHover: string;
    glow: string;
    topBar: string;
    roleText: string;
  }
> = {
  primary: {
    borderHover: 'hover:border-primary/80',
    glow: 'hover:shadow-[0_14px_34px_rgba(0,240,255,0.16)]',
    topBar: 'bg-primary',
    roleText: 'text-primary',
  },
  secondary: {
    borderHover: 'hover:border-secondary/80',
    glow: 'hover:shadow-[0_14px_34px_rgba(255,74,141,0.16)]',
    topBar: 'bg-secondary',
    roleText: 'text-secondary',
  },
  tertiary: {
    borderHover: 'hover:border-tertiary/80',
    glow: 'hover:shadow-[0_14px_34px_rgba(77,142,255,0.16)]',
    topBar: 'bg-tertiary',
    roleText: 'text-tertiary',
  },
};

function SponsorCard({ sponsor }: { sponsor: SponsorItem }) {
  const [imgFailed, setImgFailed] = useState(false);
  const styles = SPONSOR_STYLES[sponsor.accent];

  return (
    <div
      className={`group relative overflow-hidden rounded-lg bg-surface-container border border-outline-variant p-3.5 sm:p-4 flex flex-col justify-between gap-3 transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 min-w-0 ${styles.borderHover} ${styles.glow}`}
    >
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-0.5 ${styles.topBar} opacity-45 group-hover:opacity-100 transition-opacity duration-300`}
      />

      {/* High-contrast crisp logo stage preserving authentic brand colors */}
      <div className="w-full h-24 sm:h-28 rounded-md bg-white px-4 py-3 flex items-center justify-center overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
        {!imgFailed ? (
          <img
            src={sponsor.logoSrc}
            alt={`${sponsor.name} official sponsor logo`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="max-h-14 sm:max-h-16 max-w-full w-auto object-contain transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
          />
        ) : (
          <span className="font-display font-bold text-lg text-slate-900 text-center">
            {sponsor.name}
          </span>
        )}
      </div>

      <div className="flex flex-col items-center gap-0.5 text-center px-1">
        <span className="font-headline text-sm sm:text-base font-bold text-on-surface leading-tight">
          {sponsor.name}
        </span>
        <span
          className={`font-mono text-[10px] tracking-wider uppercase leading-snug ${styles.roleText}`}
        >
          {sponsor.role}
        </span>
      </div>
    </div>
  );
}

export function SponsorsSection() {
  return (
    <section
      id="sponsors"
      className="max-w-7xl mx-auto px-4 sm:px-gutter-lg md:px-page-margin pb-12 md:pb-section"
    >
      <div className="rounded-xl bg-surface-container-low/90 backdrop-blur-md border border-outline-variant p-4 min-[380px]:p-5 sm:p-gutter-xl lg:p-section flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-sm sm:gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm text-tertiary">
              OFFICIAL FESTIVAL SPONSORS · 2027
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Powered by Industry Leaders
            </h2>
          </div>
          <span className="font-mono text-label-sm text-on-surface-variant tabular-nums">
            SPONSORSHIP GRID · 10 PARTNERS
          </span>
        </div>

        <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4">
          {SPONSORS.map((sponsor) => (
            <SponsorCard key={sponsor.id} sponsor={sponsor} />
          ))}
        </div>
      </div>
    </section>
  );
}
