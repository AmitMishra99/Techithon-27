import { useEffect } from 'react';
import { type AccentTone, type EventCategoryItem } from '../data/festivalData';

interface EventDetailsModalProps {
  selectedTrack: EventCategoryItem | null;
  onClose: () => void;
}

const MODAL_ACCENT_STYLES: Record<
  AccentTone,
  {
    border: string;
    label: string;
    primaryBtn: string;
  }
> = {
  primary: {
    border: 'border-primary',
    label: 'text-primary',
    primaryBtn:
      'bg-primary text-on-primary glow-cyan focus-visible:outline-primary',
  },
  secondary: {
    border: 'border-secondary',
    label: 'text-secondary',
    primaryBtn:
      'bg-secondary text-on-secondary glow-magenta focus-visible:outline-secondary',
  },
  tertiary: {
    border: 'border-tertiary',
    label: 'text-tertiary',
    primaryBtn:
      'bg-tertiary text-on-tertiary glow-blue focus-visible:outline-tertiary',
  },
};

export function EventDetailsModal({ selectedTrack, onClose }: EventDetailsModalProps) {
  useEffect(() => {
    if (!selectedTrack) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedTrack, onClose]);

  if (!selectedTrack) return null;

  const styles = MODAL_ACCENT_STYLES[selectedTrack.accent];

  return (
    <div
      id="event-details-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/80 backdrop-blur-sm p-3 sm:p-gutter-lg"
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-details-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full max-w-xl max-h-[90dvh] overflow-y-auto no-scrollbar rounded-md bg-surface-container-low border ${styles.border} p-4 min-[380px]:p-gutter-lg sm:p-gutter-xl pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-gutter-md sm:gap-gutter-lg shadow-[0_24px_60px_rgba(0,0,0,0.65)]`}
      >
        <div className="flex items-start justify-between gap-gutter-md">
          <div className="flex flex-col gap-1 min-w-0">
            <span className={`font-mono text-label-sm ${styles.label}`}>
              {selectedTrack.sectorLabel}
            </span>
            <h2
              id="event-details-title"
              className="font-headline text-headline-md text-on-surface"
            >
              {selectedTrack.title}
            </h2>
          </div>

          <button
            id="modal-close-btn"
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-full bg-surface-container border border-outline-variant text-on-surface hover:border-primary hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <p className="font-body text-body-md text-on-surface-variant text-pretty leading-relaxed">
          {selectedTrack.description}
        </p>

        {/* Core Event Specifications */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-md bg-surface-container p-gutter-md border border-outline-variant">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm text-on-surface-variant">PRIZE POOL</span>
            <span className={`font-mono text-title-lg tabular-nums ${styles.label}`}>
              {selectedTrack.prizePool}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm text-on-surface-variant">VENUE</span>
            <span className="font-body text-body-md text-on-surface">
              {selectedTrack.venue}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm text-on-surface-variant">SCHEDULE WINDOW</span>
            <span className="font-body text-sm text-on-surface">
              {selectedTrack.scheduleSlot}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm text-on-surface-variant">ELIGIBILITY</span>
            <span className="font-body text-sm text-on-surface">
              {selectedTrack.eligibility}
            </span>
          </div>
        </div>

        {/* Sub-Events & Format Breakdown */}
        <div className="flex flex-col gap-gutter-sm">
          <span className="font-mono text-label-sm text-on-surface-variant">
            INCLUDED COMPETITIONS &amp; FORMATS
          </span>
          <div className="flex flex-col divide-y divide-outline-variant rounded-md bg-surface-container border border-outline-variant">
            {selectedTrack.subEvents.map((sub) => (
              <div
                key={sub.name}
                className="p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-xs"
              >
                <div className="flex flex-col gap-0.5">
                  <span className="font-label text-label-lg text-on-surface">{sub.name}</span>
                  <span className="font-body text-sm text-on-surface-variant">
                    {sub.format}
                  </span>
                </div>
                <span className={`font-mono text-label-sm shrink-0 ${styles.label}`}>
                  {sub.teamSize}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Modal Footer Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-gutter-xs border-t border-outline-variant/60">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-gutter-md py-2 rounded-md bg-surface-container border border-outline-variant font-label text-label-lg text-on-surface-variant hover:text-on-surface hover:border-on-surface/50 transition-colors whitespace-nowrap"
          >
            Back to Events
          </button>

          <a
            href={selectedTrack.registerUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`min-h-[44px] inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-md font-label text-label-lg hover:scale-[1.02] active:scale-95 transition-transform duration-200 focus-visible:outline focus-visible:outline-2 whitespace-nowrap ${styles.primaryBtn}`}
          >
            <span>Register via Google Form</span>
            <span className="material-symbols-outlined text-base" aria-hidden="true">
              open_in_new
            </span>
          </a>
        </div>
      </div>
    </div>
  );
}
