import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
import { type AccentTone, type SponsorItem } from '../data/festivalData';
import { apiFetch } from '../utils/api';
import { useWaitCursor } from '../utils/waitCursor';

interface BackendSponsorDoc {
  _id: string;
  slug?: string;
  companyName: string;
  partnerType: string;
  imageUrl: string;
  accent?: AccentTone;
  displayOrder?: number;
  isActive?: boolean;
}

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

const ACCENT_CYCLE: AccentTone[] = ['primary', 'tertiary', 'primary', 'secondary', 'secondary'];

function mapBackendSponsor(doc: BackendSponsorDoc, index: number): SponsorItem {
  const accent: AccentTone =
    doc.accent === 'primary' || doc.accent === 'secondary' || doc.accent === 'tertiary'
      ? doc.accent
      : ACCENT_CYCLE[index % ACCENT_CYCLE.length];

  return {
    id: doc._id,
    _id: doc._id,
    slug: doc.slug,
    companyName: doc.companyName,
    partnerType: doc.partnerType,
    imageUrl: doc.imageUrl,
    accent,
    displayOrder: typeof doc.displayOrder === 'number' ? doc.displayOrder : index,
    isActive: doc.isActive !== false,
  };
}

function SponsorCard({ sponsor }: { sponsor: SponsorItem }) {
  const [imgFailed, setImgFailed] = useState(false);
  const styles = SPONSOR_STYLES[sponsor.accent];

  return (
    <div
      className={`sponsor-card group relative overflow-hidden rounded-lg bg-surface-container border border-outline-variant p-3.5 sm:p-4 flex flex-col justify-between gap-3 transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 min-w-0 ${styles.borderHover} ${styles.glow}`}
    >
      <div
        aria-hidden="true"
        className={`absolute inset-x-0 top-0 h-0.5 ${styles.topBar} opacity-45 group-hover:opacity-100 transition-opacity duration-300`}
      />

      {/* High-contrast crisp logo stage preserving authentic brand colors */}
      <div className="w-full h-24 sm:h-28 rounded-md bg-white px-4 py-3 flex items-center justify-center overflow-hidden shadow-[inset_0_1px_0_rgba(255,255,255,0.85)]">
        {!imgFailed && sponsor.imageUrl ? (
          <img
            src={sponsor.imageUrl}
            alt={`${sponsor.companyName} official sponsor logo`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="max-h-14 sm:max-h-16 max-w-full w-auto object-contain transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-105"
          />
        ) : (
          <span className="font-display font-bold text-lg text-slate-900 text-center">
            {sponsor.companyName}
          </span>
        )}
      </div>

      <div className="flex flex-col items-center gap-0.5 text-center px-1">
        <span className="font-headline text-sm sm:text-base font-bold text-on-surface leading-tight">
          {sponsor.companyName}
        </span>
        <span
          className={`font-mono text-[10px] tracking-wider uppercase leading-snug ${styles.roleText}`}
        >
          {sponsor.partnerType}
        </span>
      </div>
    </div>
  );
}

export function SponsorsSection() {
  const [sponsors, setSponsors] = useState<SponsorItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [retrying, setRetrying] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useWaitCursor(retrying);

  const loadSponsors = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setErrorMessage(null);

    try {
      const response = await apiFetch('/api/sponsors', { signal });
      const contentType = response.headers.get('content-type') || '';

      if (!contentType.includes('application/json')) {
        throw new Error('Unable to load sponsors right now.');
      }

      const payload = (await response.json()) as {
        success?: boolean;
        offline?: boolean;
        message?: string;
        sponsors?: BackendSponsorDoc[];
      };

      if (payload.offline) {
        throw new Error('Partner details are temporarily unavailable. Please try again shortly.');
      }

      if (!response.ok || !payload.success || !Array.isArray(payload.sponsors)) {
        throw new Error(payload.message || 'Unable to load sponsors right now.');
      }

      const mapped = payload.sponsors
        .map((doc, idx) => mapBackendSponsor(doc, idx))
        .filter((item) => item.isActive);

      setSponsors(mapped);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      setSponsors([]);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to load sponsors right now.',
      );
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, []);

  const handleManualReload = useCallback(async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      await loadSponsors();
    } finally {
      setRetrying(false);
    }
  }, [loadSponsors, retrying]);

  useEffect(() => {
    const controller = new AbortController();
    void loadSponsors(controller.signal);
    return () => controller.abort();
  }, [loadSponsors]);

  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (loading || sponsors.length === 0) return;
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const cards = section.querySelectorAll<HTMLElement>('.sponsor-card');
    if (!cards.length) return;

    const ctx = gsap.context(() => {
      cards.forEach((card, index) => {
        gsap.fromTo(
          card,
          {
            opacity: 0,
            y: -50,
            force3D: true,
          },
          {
            opacity: 1,
            y: 0,
            duration: 0.75,
            delay: (index % 5) * 0.08,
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
    }, section);

    return () => ctx.revert();
  }, [loading, sponsors.length]);

  return (
    <section
      ref={sectionRef}
      id="sponsors"
      className="max-w-7xl mx-auto px-4 sm:px-gutter-lg md:px-page-margin pb-12 md:pb-section"
    >
      <div className="rounded-xl bg-surface-container-low/90 backdrop-blur-md border border-outline-variant p-4 min-[380px]:p-5 sm:p-gutter-xl lg:p-section flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-gutter-sm sm:gap-gutter-md gsap-reveal-header">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm text-tertiary">
              OFFICIAL FESTIVAL SPONSORS · 2027
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Powered by Industry Leaders
            </h2>
          </div>
          <span className="font-mono text-label-sm text-on-surface-variant tabular-nums">
            {loading
              ? 'SPONSORSHIP GRID · LOADING...'
              : `SPONSORSHIP GRID · ${sponsors.length} PARTNER${sponsors.length === 1 ? '' : 'S'}`}
          </span>
        </div>

        {loading ? (
          <div
            aria-busy="true"
            aria-label="Loading sponsors"
            className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4"
          >
            {Array.from({ length: 10 }).map((_, idx) => (
              <div
                key={`sponsor-skeleton-${idx}`}
                className="rounded-lg bg-surface-container border border-outline-variant p-3.5 sm:p-4 flex flex-col gap-3 animate-pulse"
              >
                <div className="w-full h-24 sm:h-28 rounded-md bg-surface-container-high" />
                <div className="flex flex-col items-center gap-1.5">
                  <div className="h-4 w-24 rounded bg-surface-container-high" />
                  <div className="h-3 w-32 rounded bg-surface-container-high" />
                </div>
              </div>
            ))}
          </div>
        ) : errorMessage ? (
          <div
            role="alert"
            className="rounded-lg bg-surface-container border border-outline-variant p-6 sm:p-8 flex flex-col items-center text-center gap-4"
          >
            <span
              className="material-symbols-outlined text-3xl text-secondary"
              aria-hidden="true"
            >
              cloud_off
            </span>
            <div className="flex flex-col gap-1.5 max-w-lg">
              <h3 className="font-headline text-base sm:text-lg font-bold text-on-surface">
                Sponsors Unavailable
              </h3>
              <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                {errorMessage}
              </p>
            </div>
            <button
              type="button"
              disabled={retrying}
              aria-busy={retrying}
              onClick={() => void handleManualReload()}
              className="min-h-[42px] px-4 py-2 rounded-md bg-primary text-on-primary font-label text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:scale-[1.02] active:scale-95 transition-transform cursor-pointer disabled:opacity-60 disabled:cursor-wait whitespace-nowrap"
            >
              <span
                className={`material-symbols-outlined text-base ${retrying ? 'animate-spin' : ''}`}
                aria-hidden="true"
              >
                refresh
              </span>
              <span>{retrying ? 'Retrying...' : 'Retry'}</span>
            </button>
          </div>
        ) : sponsors.length === 0 ? (
          <div className="rounded-lg bg-surface-container border border-outline-variant p-6 sm:p-8 flex flex-col items-center text-center gap-4">
            <span
              className="material-symbols-outlined text-3xl text-tertiary"
              aria-hidden="true"
            >
              handshake
            </span>
            <div className="flex flex-col gap-1.5 max-w-lg">
              <h3 className="font-headline text-base sm:text-lg font-bold text-on-surface">
                No Active Sponsors Yet
              </h3>
              <p className="font-body text-sm text-on-surface-variant leading-relaxed">
                Official festival partners will be announced here soon. Check back shortly.
              </p>
            </div>
            <button
              type="button"
              disabled={retrying}
              aria-busy={retrying}
              onClick={() => void handleManualReload()}
              className="min-h-[42px] px-4 py-2 rounded-md bg-surface-container-low border border-outline-variant text-on-surface font-label text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:border-primary hover:text-primary transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait whitespace-nowrap"
            >
              <span
                className={`material-symbols-outlined text-base ${retrying ? 'animate-spin' : ''}`}
                aria-hidden="true"
              >
                refresh
              </span>
              <span>{retrying ? 'Refreshing...' : 'Refresh Sponsors'}</span>
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 min-[360px]:grid-cols-2 lg:grid-cols-5 gap-3.5 sm:gap-4">
            {sponsors.map((sponsor) => (
              <SponsorCard key={sponsor.id} sponsor={sponsor} />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}