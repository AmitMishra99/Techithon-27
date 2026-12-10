import { useCallback, useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);
import {
  type AccentTone,
  type EventCategoryItem,
  type EventFilterCategory,
  type SubEventItem,
} from '../data/festivalData';
import { apiFetch } from '../utils/api';
import {
  isConfirmedRegistration,
  isPendingPaymentRegistration,
  type UserRegistrationSummary,
} from '../utils/useMyRegistrations';
import { useWaitCursor } from '../utils/waitCursor';

interface EventsSectionProps {
  registrationsByEventId?: Record<string, UserRegistrationSummary>;
  onSelectTrack: (category: EventCategoryItem) => void;
  onRegisterEvent: (event: EventCategoryItem) => void;
}

export interface BackendEventDoc {
  _id: string;
  slug?: string;
  title: string;
  description?: string;
  category: string;
  filterGroup?: Exclude<EventFilterCategory, 'all'>;
  icon?: string;
  accent?: AccentTone;
  rotateDirection?: 'cw' | 'ccw';
  registrationType: 'individual' | 'team';
  minTeamSize: number;
  maxTeamSize: number;
  registrationFee: number;
  isActive: boolean;
  registrationDeadline: string;
  venue?: string;
  prizePool?: string;
  scheduleSlot?: string;
  eligibility?: string;
  subEvents?: SubEventItem[];
}

const FILTER_OPTIONS: {
  id: EventFilterCategory;
  label: string;
  hoverClass: string;
}[] = [
  { id: 'all', label: 'ALL EVENTS', hoverClass: 'hover:border-primary hover:text-primary' },
  {
    id: 'hardware',
    label: 'HARDWARE & ROBO',
    hoverClass: 'hover:border-primary hover:text-primary',
  },
  {
    id: 'software',
    label: 'CODE & CYBER',
    hoverClass: 'hover:border-secondary hover:text-secondary',
  },
  {
    id: 'arena',
    label: 'ARENA & XR',
    hoverClass: 'hover:border-tertiary hover:text-tertiary',
  },
];

const CARD_ACCENT_MAP: Record<
  AccentTone,
  {
    borderHover: string;
    glow: string;
    topBar: string;
    text: string;
    titleHover: string;
    iconBoxHover: string;
    regButton: string;
  }
> = {
  primary: {
    borderHover: 'hover:border-primary/80',
    glow: 'hover:shadow-[0_16px_36px_rgba(0,240,255,0.16)]',
    topBar: 'bg-primary',
    text: 'text-primary',
    titleHover: 'group-hover:text-primary',
    iconBoxHover: 'group-hover:border-primary/70',
    regButton:
      'bg-primary/12 border-primary/65 text-primary hover:bg-primary hover:text-on-primary hover:border-primary hover:shadow-[0_8px_22px_rgba(0,240,255,0.32)] focus-visible:outline-primary',
  },
  secondary: {
    borderHover: 'hover:border-secondary/80',
    glow: 'hover:shadow-[0_16px_36px_rgba(255,74,141,0.16)]',
    topBar: 'bg-secondary',
    text: 'text-secondary',
    titleHover: 'group-hover:text-secondary',
    iconBoxHover: 'group-hover:border-secondary/70',
    regButton:
      'bg-secondary/12 border-secondary/65 text-secondary hover:bg-secondary hover:text-on-secondary hover:border-secondary hover:shadow-[0_8px_22px_rgba(255,74,141,0.32)] focus-visible:outline-secondary',
  },
  tertiary: {
    borderHover: 'hover:border-tertiary/80',
    glow: 'hover:shadow-[0_16px_36px_rgba(77,142,255,0.16)]',
    topBar: 'bg-tertiary',
    text: 'text-tertiary',
    titleHover: 'group-hover:text-tertiary',
    iconBoxHover: 'group-hover:border-tertiary/70',
    regButton:
      'bg-tertiary/12 border-tertiary/65 text-tertiary hover:bg-tertiary hover:text-on-tertiary hover:border-tertiary hover:shadow-[0_8px_22px_rgba(77,142,255,0.32)] focus-visible:outline-tertiary',
  },
};

const ACCENT_CYCLE: AccentTone[] = ['primary', 'secondary', 'tertiary'];

function inferFilterGroup(category: string): Exclude<EventFilterCategory, 'all'> {
  const lower = category.toLowerCase();
  if (lower.includes('robot') || lower.includes('hard') || lower.includes('iot') || lower.includes('embed')) {
    return 'hardware';
  }
  if (lower.includes('arena') || lower.includes('esport') || lower.includes('xr') || lower.includes('game')) {
    return 'arena';
  }
  return 'software';
}

function inferIcon(category: string): string {
  const lower = category.toLowerCase();
  if (lower.includes('robot') || lower.includes('drone')) return 'precision_manufacturing';
  if (lower.includes('cyber') || lower.includes('sec')) return 'shield_lock';
  if (lower.includes('iot') || lower.includes('embed') || lower.includes('hard')) return 'memory';
  if (lower.includes('arena') || lower.includes('xr') || lower.includes('esport')) return 'sports_esports';
  if (lower.includes('coding') || lower.includes('icpc')) return 'code';
  return 'terminal';
}

export function mapBackendEventToItem(doc: BackendEventDoc, index = 0): EventCategoryItem {
  const accent: AccentTone =
    doc.accent === 'primary' || doc.accent === 'secondary' || doc.accent === 'tertiary'
      ? doc.accent
      : ACCENT_CYCLE[index % ACCENT_CYCLE.length];

  const filterGroup: Exclude<EventFilterCategory, 'all'> =
    doc.filterGroup === 'hardware' || doc.filterGroup === 'software' || doc.filterGroup === 'arena'
      ? doc.filterGroup
      : inferFilterGroup(doc.category);

  return {
    id: doc._id,
    _id: doc._id,
    slug: doc.slug,
    filterGroup,
    category: doc.category,
    title: doc.title,
    icon: doc.icon?.trim() || inferIcon(doc.category),
    description: doc.description?.trim() || 'Competitive technical track at TECHITHON ’27.',
    registrationType: doc.registrationType,
    minTeamSize: doc.minTeamSize,
    maxTeamSize: doc.maxTeamSize,
    registrationFee: doc.registrationFee,
    isActive: doc.isActive,
    registrationDeadline: doc.registrationDeadline,
    accent,
    rotateDirection: doc.rotateDirection === 'ccw' ? 'ccw' : index % 2 === 1 ? 'ccw' : 'cw',
    venue: doc.venue?.trim() || 'Atharva College of Engineering, Mumbai',
    prizePool: doc.prizePool?.trim() || 'TBA',
    scheduleSlot: doc.scheduleSlot?.trim() || 'March 18–20, 2027',
    eligibility: doc.eligibility?.trim() || 'College Students with Valid ID',
    subEvents: Array.isArray(doc.subEvents) ? doc.subEvents : [],
  };
}

function formatDeadline(isoDate: string): string {
  const parsed = new Date(isoDate);
  if (Number.isNaN(parsed.getTime())) return 'TBA';
  return parsed.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function formatTeamRule(event: EventCategoryItem): string {
  if (event.registrationType === 'individual') {
    return 'Individual (1)';
  }
  if (event.minTeamSize === event.maxTeamSize) {
    return `Team (${event.minTeamSize} Members)`;
  }
  return `Team (${event.minTeamSize}–${event.maxTeamSize} Members)`;
}

function formatFee(fee: number): string {
  return fee === 0 ? 'Free' : `₹${fee.toLocaleString('en-IN')}`;
}

export function EventsSection({
  registrationsByEventId = {},
  onSelectTrack,
  onRegisterEvent,
}: EventsSectionProps) {
  const [activeFilter, setActiveFilter] = useState<EventFilterCategory>('all');
  const [events, setEvents] = useState<EventCategoryItem[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [retrying, setRetrying] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useWaitCursor(retrying);

  const loadEvents = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    setErrorMessage(null);

    try {
      const response = await apiFetch('/api/events', { signal });
      const contentType = response.headers.get('content-type') || '';

      if (!contentType.includes('application/json')) {
        throw new Error('Unable to load competitions right now.');
      }

      const payload = (await response.json()) as {
        success?: boolean;
        offline?: boolean;
        message?: string;
        events?: BackendEventDoc[];
      };

      if (payload.offline) {
        throw new Error('Competitions are temporarily unavailable. Please try again shortly.');
      }

      if (!response.ok || !payload.success || !Array.isArray(payload.events)) {
        throw new Error(payload.message || 'Unable to load competitions right now.');
      }

      const mapped = payload.events.map((doc, idx) => mapBackendEventToItem(doc, idx));
      setEvents(mapped);
    } catch (error) {
      if (error instanceof DOMException && error.name === 'AbortError') {
        return;
      }
      setEvents([]);
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to load competitions right now.',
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
      await loadEvents();
    } finally {
      setRetrying(false);
    }
  }, [loadEvents, retrying]);

  useEffect(() => {
    const controller = new AbortController();
    void loadEvents(controller.signal);
    return () => controller.abort();
  }, [loadEvents]);

  const activeEvents = events.filter((item) => item.isActive);
  const registeredEventCount = activeEvents.filter((item) =>
    isConfirmedRegistration(registrationsByEventId[item._id || item.id]),
  ).length;
  const filteredEvents =
    activeFilter === 'all'
      ? activeEvents
      : activeEvents.filter((item) => item.filterGroup === activeFilter);

  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (loading || filteredEvents.length === 0) return;
    const section = sectionRef.current;
    if (!section) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const cards = section.querySelectorAll<HTMLElement>('.event-card');
    if (!cards.length) return;

    const ctx = gsap.context(() => {
      cards.forEach((card, index) => {
        gsap.fromTo(
          card,
          {
            opacity: 0,
            y: -60,
            force3D: true,
          },
          {
            opacity: 1,
            y: 0,
            duration: 0.8,
            delay: (index % 3) * 0.1,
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
  }, [loading, activeFilter, filteredEvents.length]);

  return (
    <section
      ref={sectionRef}
      id="events"
      className="max-w-7xl mx-auto px-4 sm:px-gutter-lg md:px-page-margin py-12 md:py-section flex flex-col gap-gutter-lg md:gap-gutter-xl"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md lg:gap-gutter-lg gsap-reveal-header">
        <div className="flex flex-col gap-gutter-sm">
          <span className="font-mono text-label-sm text-secondary">
            TECHITHON &apos;27 · ACTIVE COMPETITIONS
            {registeredEventCount > 0 ? ` · ${registeredEventCount} REGISTERED` : ''}
          </span>
          <h2 className="font-headline text-headline-lg-mobile md:text-display-lg text-on-surface text-balance">
            Competitions &amp; Events
          </h2>
        </div>

        {/* Interactive Category Filter Controls */}
        <div
          className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2 sm:gap-gutter-sm"
          role="tablist"
          aria-label="Filter event categories"
        >
          {FILTER_OPTIONS.map((option) => {
            const isActive = activeFilter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveFilter(option.id)}
                className={`min-h-[42px] px-2.5 sm:px-gutter-md py-2 rounded-md font-mono text-[11px] sm:text-label-sm transition-colors duration-200 whitespace-nowrap shrink-0 text-center cursor-pointer ${
                  isActive
                    ? 'bg-primary text-on-primary border border-primary'
                    : `bg-surface-container border border-outline-variant text-on-surface-variant ${option.hoverClass}`
                }`}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {loading ? (
        <div
          id="events-grid"
          aria-busy="true"
          aria-label="Loading competitions"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 items-stretch gap-5 sm:gap-gutter-lg"
        >
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={`skeleton-${idx}`}
              className="rounded-lg bg-surface-container-low/80 border border-outline-variant p-5 sm:p-7 flex flex-col justify-between gap-5 animate-pulse min-h-[320px]"
            >
              <div className="flex flex-col gap-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-2 flex-1">
                    <div className="h-3 w-28 rounded bg-surface-container-high" />
                    <div className="h-6 w-3/4 rounded bg-surface-container-high" />
                  </div>
                  <div className="w-12 h-12 rounded-md bg-surface-container-high shrink-0" />
                </div>
                <div className="space-y-2">
                  <div className="h-3.5 w-full rounded bg-surface-container-high" />
                  <div className="h-3.5 w-5/6 rounded bg-surface-container-high" />
                </div>
                <div className="pt-3 border-t border-outline-variant/50 grid grid-cols-2 gap-3">
                  <div className="h-8 rounded bg-surface-container-high" />
                  <div className="h-8 rounded bg-surface-container-high" />
                  <div className="h-8 rounded bg-surface-container-high" />
                  <div className="h-8 rounded bg-surface-container-high" />
                </div>
              </div>
              <div className="pt-4 border-t border-outline-variant/70 grid grid-cols-2 gap-3">
                <div className="h-11 rounded-md bg-surface-container-high" />
                <div className="h-11 rounded-md bg-surface-container-high" />
              </div>
            </div>
          ))}
        </div>
      ) : errorMessage ? (
        <div
          id="events-grid"
          role="alert"
          className="rounded-lg bg-surface-container-low/90 border border-outline-variant p-6 sm:p-10 flex flex-col items-center text-center gap-4"
        >
          <span
            className="material-symbols-outlined text-4xl text-secondary"
            aria-hidden="true"
          >
            cloud_off
          </span>
          <div className="flex flex-col gap-1.5 max-w-lg">
            <h3 className="font-headline text-lg sm:text-xl font-bold text-on-surface">
              Competitions Unavailable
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
            className="min-h-[44px] px-5 py-2.5 rounded-md bg-primary text-on-primary font-label text-sm font-semibold inline-flex items-center gap-2 hover:scale-[1.02] active:scale-95 transition-transform cursor-pointer disabled:opacity-60 disabled:cursor-wait whitespace-nowrap"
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
      ) : activeEvents.length === 0 ? (
        <div
          id="events-grid"
          className="rounded-lg bg-surface-container-low/90 border border-outline-variant p-6 sm:p-10 flex flex-col items-center text-center gap-4"
        >
          <span
            className="material-symbols-outlined text-4xl text-primary"
            aria-hidden="true"
          >
            event_busy
          </span>
          <div className="flex flex-col gap-1.5 max-w-lg">
            <h3 className="font-headline text-lg sm:text-xl font-bold text-on-surface">
              No Active Events Found
            </h3>
            <p className="font-body text-sm text-on-surface-variant leading-relaxed">
              No active competitions are open right now. Please check back soon.
            </p>
          </div>
          <button
            type="button"
            disabled={retrying}
            aria-busy={retrying}
            onClick={() => void handleManualReload()}
            className="min-h-[44px] px-5 py-2.5 rounded-md bg-surface-container border border-outline-variant text-on-surface font-label text-sm font-semibold inline-flex items-center gap-2 hover:border-primary hover:text-primary transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-wait whitespace-nowrap"
          >
            <span
              className={`material-symbols-outlined text-base ${retrying ? 'animate-spin' : ''}`}
              aria-hidden="true"
            >
              refresh
            </span>
            <span>{retrying ? 'Refreshing...' : 'Refresh Events'}</span>
          </button>
        </div>
      ) : filteredEvents.length === 0 ? (
        <div
          id="events-grid"
          className="rounded-lg bg-surface-container-low/90 border border-outline-variant p-6 sm:p-8 flex flex-col items-center text-center gap-3"
        >
          <p className="font-body text-sm text-on-surface-variant">
            No active events match this category filter.
          </p>
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className="min-h-[42px] px-4 py-2 rounded-md bg-primary text-on-primary font-label text-xs font-semibold cursor-pointer whitespace-nowrap"
          >
            Show All Events
          </button>
        </div>
      ) : (
        <div
          id="events-grid"
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 items-stretch gap-5 sm:gap-gutter-lg"
        >
          {filteredEvents.map((event) => {
            const styles = CARD_ACCENT_MAP[event.accent];
            const rotateHoverClass =
              event.rotateDirection === 'cw' ? 'group-hover:rotate-6' : 'group-hover:-rotate-6';
            const deadlinePassed =
              new Date().getTime() > new Date(event.registrationDeadline).getTime();
            const existingRegistration =
              registrationsByEventId[event._id || event.id] ?? null;
            const isAlreadyRegistered = isConfirmedRegistration(existingRegistration);
            const isPendingPayment =
              !isAlreadyRegistered && isPendingPaymentRegistration(existingRegistration);

            return (
              <article
                key={event.id}
                className={`event-card group relative overflow-hidden rounded-lg bg-surface-container-low/90 backdrop-blur-md border p-4 min-[380px]:p-5 sm:p-7 flex flex-col justify-between gap-5 transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 ${
                  isAlreadyRegistered
                    ? 'border-emerald-400/50 hover:border-emerald-400/80 hover:shadow-[0_16px_36px_rgba(16,185,129,0.16)]'
                    : `border-outline-variant ${styles.borderHover} ${styles.glow}`
                } h-full min-w-0`}
              >
                <div
                  className={`absolute inset-x-0 top-0 h-1 ${
                    isAlreadyRegistered
                      ? 'bg-emerald-400 opacity-85 group-hover:opacity-100'
                      : `${styles.topBar} opacity-40 group-hover:opacity-100`
                  } transition-opacity duration-300`}
                  aria-hidden="true"
                />

                <div className="flex flex-col gap-4">
                  <header className="flex items-start justify-between gap-4">
                    <div className="flex flex-col gap-1 min-w-0">
                      <span className={`font-mono text-label-sm ${styles.text}`}>
                        {event.category}
                      </span>
                      <h3
                        className={`font-headline text-xl sm:text-headline-md font-bold text-on-surface ${styles.titleHover} transition-colors duration-200`}
                      >
                        {event.title}
                      </h3>
                    </div>

                    <div
                      aria-hidden="true"
                      className={`w-12 h-12 shrink-0 rounded-md bg-surface-container border border-outline-variant flex items-center justify-center ${styles.text} transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-110 ${rotateHoverClass} ${styles.iconBoxHover}`}
                    >
                      <span className="material-symbols-outlined text-2xl">{event.icon}</span>
                    </div>
                  </header>

                  <p className="font-body text-sm sm:text-body-md text-on-surface-variant text-pretty leading-relaxed">
                    {event.description}
                  </p>

                  {/* Schema-Aligned Metadata Grid (Zero-Pill Clean Layout) */}
                  <dl className="pt-3 border-t border-outline-variant/50 grid grid-cols-2 gap-x-4 gap-y-2.5 font-mono text-xs tabular-nums">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <dt className="text-[10px] tracking-wider text-on-surface-variant/80">
                        FORMAT
                      </dt>
                      <dd className="text-on-surface font-semibold truncate">
                        {formatTeamRule(event)}
                      </dd>
                    </div>

                    <div className="flex flex-col gap-0.5 min-w-0">
                      <dt className="text-[10px] tracking-wider text-on-surface-variant/80">
                        ENTRY FEE
                      </dt>
                      <dd className={`font-semibold truncate ${styles.text}`}>
                        {formatFee(event.registrationFee)}
                      </dd>
                    </div>

                    <div className="flex flex-col gap-0.5 min-w-0">
                      <dt className="text-[10px] tracking-wider text-on-surface-variant/80">
                        DEADLINE
                      </dt>
                      <dd className="text-on-surface truncate">
                        {formatDeadline(event.registrationDeadline)}
                      </dd>
                    </div>

                    <div className="flex flex-col gap-0.5 min-w-0">
                      <dt className="text-[10px] tracking-wider text-on-surface-variant/80">
                        STATUS
                      </dt>
                      {isAlreadyRegistered ? (
                        <dd
                          title={`Registered (${existingRegistration?.registrationNumber || ''})`}
                          className="text-emerald-400 font-semibold truncate"
                        >
                          Registered
                          {existingRegistration?.registrationNumber
                            ? ` · ${existingRegistration.registrationNumber}`
                            : ''}
                        </dd>
                      ) : isPendingPayment ? (
                        <dd className="text-amber-300 font-semibold truncate">
                          Payment Pending
                        </dd>
                      ) : (
                        <dd className="text-on-surface truncate">
                          {deadlinePassed ? 'Closed' : 'Open'}
                        </dd>
                      )}
                    </div>
                  </dl>
                </div>

                <footer
                  className={`pt-4 border-t border-outline-variant/70 grid grid-cols-1 ${
                    isAlreadyRegistered ? 'min-[400px]:grid-cols-2' : 'min-[350px]:grid-cols-2'
                  } gap-2.5 sm:gap-3`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectTrack(event)}
                    className="group/details relative overflow-hidden min-h-[44px] px-2.5 sm:px-3 py-2 rounded-md bg-surface-container border border-outline-variant text-on-surface font-label text-[13px] min-[380px]:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:bg-surface-container-high hover:border-on-surface/65 hover:shadow-[0_6px_16px_rgba(0,0,0,0.35)] active:translate-y-0 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary whitespace-nowrap cursor-pointer"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/10 to-transparent transition-transform duration-500 group-hover/details:translate-x-full"
                    />
                    <span
                      className="material-symbols-outlined text-base transition-transform duration-200 group-hover/details:scale-110"
                      aria-hidden="true"
                    >
                      info
                    </span>
                    <span>Details</span>
                  </button>

                  {isAlreadyRegistered ? (
                    <button
                      type="button"
                      disabled
                      aria-label={`Already registered for ${event.title}`}
                      className="min-h-[44px] px-2 sm:px-3 py-2 rounded-md border border-emerald-400/55 bg-emerald-500/12 text-emerald-300 font-label text-xs sm:text-[13px] font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-default"
                    >
                      <span
                        className="material-symbols-outlined text-base shrink-0"
                        aria-hidden="true"
                      >
                        check_circle
                      </span>
                      <span>Already Registered</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={deadlinePassed}
                      onClick={() => onRegisterEvent(event)}
                      aria-label={
                        isPendingPayment
                          ? `Complete payment for ${event.title}`
                          : `Register for ${event.title}`
                      }
                      className={`group/reg relative overflow-hidden min-h-[44px] px-2.5 sm:px-3 py-2 rounded-md border font-label text-[13px] min-[380px]:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 active:translate-y-0 active:scale-95 focus-visible:outline focus-visible:outline-2 whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${styles.regButton}`}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-500 group-hover/reg:translate-x-full"
                      />
                      <span>
                        {deadlinePassed
                          ? 'Closed'
                          : isPendingPayment
                            ? 'Complete Payment'
                            : 'Register'}
                      </span>
                      {!deadlinePassed && (
                        <span
                          className="material-symbols-outlined text-base transition-transform duration-200 group-hover/reg:translate-x-0.5"
                          aria-hidden="true"
                        >
                          arrow_forward
                        </span>
                      )}
                    </button>
                  )}
                </footer>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}