import { useState } from 'react';
import {
  EVENT_CATEGORIES,
  type AccentTone,
  type EventCategoryItem,
  type EventFilterCategory,
} from '../data/festivalData';

interface EventsSectionProps {
  onSelectTrack: (category: EventCategoryItem) => void;
}

const FILTER_OPTIONS: {
  id: EventFilterCategory;
  label: string;
  hoverClass: string;
}[] = [
  { id: 'all', label: 'ALL TRACKS', hoverClass: 'hover:border-primary hover:text-primary' },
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

export function EventsSection({ onSelectTrack }: EventsSectionProps) {
  const [activeFilter, setActiveFilter] = useState<EventFilterCategory>('all');

  const filteredEvents =
    activeFilter === 'all'
      ? EVENT_CATEGORIES
      : EVENT_CATEGORIES.filter((item) => item.category === activeFilter);

  return (
    <section
      id="events"
      className="max-w-7xl mx-auto px-4 sm:px-gutter-lg md:px-page-margin py-12 md:py-section flex flex-col gap-gutter-lg md:gap-gutter-xl"
    >
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-gutter-md lg:gap-gutter-lg">
        <div className="flex flex-col gap-gutter-sm">
          <span className="font-mono text-label-sm text-secondary">
            COMPETITION SECTORS · 2027
          </span>
          <h2 className="font-headline text-headline-lg-mobile md:text-display-lg text-on-surface text-balance">
            Event Categories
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
                className={`min-h-[42px] px-2.5 sm:px-gutter-md py-2 rounded-md font-mono text-[11px] sm:text-label-sm transition-colors duration-200 whitespace-nowrap shrink-0 text-center ${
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

      <div
        id="events-grid"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 items-stretch gap-5 sm:gap-gutter-lg"
      >
        {filteredEvents.map((event) => {
          const styles = CARD_ACCENT_MAP[event.accent];
          const rotateHoverClass =
            event.rotateDirection === 'cw' ? 'group-hover:rotate-6' : 'group-hover:-rotate-6';

          return (
            <article
              key={event.id}
              className={`event-card group relative overflow-hidden rounded-lg bg-surface-container-low/90 backdrop-blur-md border border-outline-variant p-4 min-[380px]:p-5 sm:p-7 flex flex-col justify-between gap-5 transition-[transform,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1.5 ${styles.borderHover} ${styles.glow} h-full min-w-0`}
            >
              <div
                className={`absolute inset-x-0 top-0 h-1 ${styles.topBar} opacity-40 group-hover:opacity-100 transition-opacity duration-300`}
                aria-hidden="true"
              />

              <div className="flex flex-col gap-4">
                <header className="flex items-start justify-between gap-4">
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className={`font-mono text-label-sm ${styles.text}`}>
                      {event.sectorLabel}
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

                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-xs text-on-surface-variant/90 tabular-nums">
                  <span className="text-on-surface font-semibold">{event.statsLabel}</span>
                  <span aria-hidden="true" className="text-outline">
                    ·
                  </span>
                  <span className="truncate min-w-0 max-w-full">{event.venue}</span>
                </div>
              </div>

              <footer className="pt-4 border-t border-outline-variant/70 grid grid-cols-1 min-[350px]:grid-cols-2 gap-2.5 sm:gap-3">
                <button
                  type="button"
                  onClick={() => onSelectTrack(event)}
                  className="group/details relative overflow-hidden min-h-[44px] px-2.5 sm:px-3 py-2 rounded-md bg-surface-container border border-outline-variant text-on-surface font-label text-[13px] min-[380px]:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 hover:bg-surface-container-high hover:border-on-surface/65 hover:shadow-[0_6px_16px_rgba(0,0,0,0.35)] active:translate-y-0 active:scale-95 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary whitespace-nowrap"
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

                <a
                  href={event.registerUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Register for ${event.title} via Google Form`}
                  className={`group/reg relative overflow-hidden min-h-[44px] px-2.5 sm:px-3 py-2 rounded-md border font-label text-[13px] min-[380px]:text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-[transform,background-color,border-color,color,box-shadow] duration-200 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-0.5 active:translate-y-0 active:scale-95 focus-visible:outline focus-visible:outline-2 whitespace-nowrap ${styles.regButton}`}
                >
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 -translate-x-full bg-gradient-to-r from-transparent via-white/25 to-transparent transition-transform duration-500 group-hover/reg:translate-x-full"
                  />
                  <span>Register</span>
                  <span
                    className="material-symbols-outlined text-base transition-transform duration-200 group-hover/reg:translate-x-0.5 group-hover/reg:-translate-y-0.5"
                    aria-hidden="true"
                  >
                    open_in_new
                  </span>
                </a>
              </footer>
            </article>
          );
        })}
      </div>
    </section>
  );
}
