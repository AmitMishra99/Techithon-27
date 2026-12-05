import { SPONSORS, type AccentTone } from '../data/festivalData';

const SPONSOR_STYLES: Record<AccentTone, { borderHover: string; glow: string }> = {
  primary: { borderHover: 'hover:border-primary', glow: 'glow-cyan' },
  secondary: { borderHover: 'hover:border-secondary', glow: 'glow-magenta' },
  tertiary: { borderHover: 'hover:border-tertiary', glow: 'glow-blue' },
};

function SponsorLogo({ id }: { id: string }) {
  switch (id) {
    case 'nvidia':
      return (
        <svg
          className="w-6 h-6 sm:w-7 sm:h-7 text-primary shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M3 12c2.5-4.5 6.5-7 11-7 2.5 0 4.5.8 6 2-2.5 0-4.5 1-6 3 1.5.5 2.5 1.5 3 3-2 .5-4 0-5.5-1.5-1.5 1.5-3.5 2-5.5 1.5-.5-1-1-1-3-1z" />
          <circle cx="12" cy="12" r="2" />
        </svg>
      );
    case 'github':
      return (
        <svg
          className="w-6 h-6 sm:w-7 sm:h-7 text-on-surface shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21" />
        </svg>
      );
    case 'postman':
      return (
        <svg
          className="w-6 h-6 sm:w-7 sm:h-7 text-secondary shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.5 3.5" />
          <path d="M15.5 8.5L19 5" />
        </svg>
      );
    case 'cloudflare':
      return (
        <svg
          className="w-6 h-6 sm:w-7 sm:h-7 text-tertiary shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <path d="M17.5 19H9a5 5 0 0 1-.5-9.98A6 6 0 0 1 19.5 11a4 4 0 0 1-2 8z" />
        </svg>
      );
    case 'polygon':
      return (
        <svg
          className="w-6 h-6 sm:w-7 sm:h-7 text-secondary shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <polygon points="12 2 20 7 20 17 12 22 4 17 4 7" />
          <polygon points="12 7 16.5 9.5 16.5 14.5 12 17 7.5 14.5 7.5 9.5" />
        </svg>
      );
    default:
      return (
        <svg
          className="w-6 h-6 sm:w-7 sm:h-7 text-tertiary shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          aria-hidden="true"
        >
          <rect x="6" y="6" width="12" height="12" rx="2" />
          <path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4" />
        </svg>
      );
  }
}

export function SponsorsSection() {
  return (
    <section
      id="sponsors"
      className="max-w-7xl mx-auto px-4 sm:px-gutter-lg md:px-page-margin pb-12 md:pb-section"
    >
      <div className="rounded-lg bg-surface-container-low/90 backdrop-blur-md border border-outline-variant p-gutter-md sm:p-gutter-xl lg:p-section flex flex-col gap-gutter-lg md:gap-gutter-xl">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-sm sm:gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm text-tertiary">
              ALLIED PARTNERS · 2027
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Powered by Industry Leaders
            </h2>
          </div>
          <span className="font-mono text-label-sm text-on-surface-variant tabular-nums">
            SPONSORSHIP GRID · 06 PARTNERS
          </span>
        </div>

        <div className="grid grid-cols-1 min-[350px]:grid-cols-2 md:grid-cols-3 gap-3 sm:gap-gutter-md">
          {SPONSORS.map((sponsor) => {
            const styles = SPONSOR_STYLES[sponsor.accent];
            return (
              <div
                key={sponsor.id}
                className={`group rounded-md bg-surface-container border border-outline-variant p-4 sm:p-gutter-xl flex flex-col items-center justify-center gap-gutter-sm transition-transform duration-300 ease-card-transform hover:-translate-y-1 ${styles.borderHover} ${styles.glow} min-w-0`}
              >
                <div className="flex items-center gap-2 sm:gap-gutter-sm grayscale opacity-75 group-hover:grayscale-0 group-hover:opacity-100 transition-opacity duration-200">
                  <SponsorLogo id={sponsor.id} />
                  <span className="font-display text-sm min-[380px]:text-base sm:text-title-lg text-on-surface tracking-wide whitespace-nowrap">
                    {sponsor.name}
                  </span>
                </div>
                <span className="font-mono text-[10px] min-[380px]:text-[11px] sm:text-label-sm text-on-surface-variant text-center">
                  {sponsor.role}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
