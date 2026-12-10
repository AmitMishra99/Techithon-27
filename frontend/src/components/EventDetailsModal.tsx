import { useEffect, useState } from 'react';
import { type AccentTone, type EventCategoryItem } from '../data/festivalData';
import { apiFetch } from '../utils/api';
import {
  isConfirmedRegistration,
  isPendingPaymentRegistration,
  type UserRegistrationSummary,
} from '../utils/useMyRegistrations';
import { mapBackendEventToItem, type BackendEventDoc } from './EventsSection';

interface EventDetailsModalProps {
  selectedTrack: EventCategoryItem | null;
  existingRegistration?: UserRegistrationSummary | null;
  onClose: () => void;
  onRegister: (event: EventCategoryItem) => void;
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

export function EventDetailsModal({
  selectedTrack,
  existingRegistration = null,
  onClose,
  onRegister,
}: EventDetailsModalProps) {
  const [liveTrack, setLiveTrack] = useState<EventCategoryItem | null>(selectedTrack);

  useEffect(() => {
    setLiveTrack(selectedTrack);
    if (!selectedTrack?._id) return;

    const controller = new AbortController();

    apiFetch(`/api/events/${selectedTrack._id}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) return null;
        return (await res.json()) as {
          success?: boolean;
          offline?: boolean;
          event?: BackendEventDoc;
        };
      })
      .then((payload) => {
        if (!payload || payload.offline || !payload.success || !payload.event) {
          return;
        }
        setLiveTrack(mapBackendEventToItem(payload.event));
      })
      .catch(() => {
        // Retain the already-fetched event summary if background refresh aborts
      });

    return () => controller.abort();
  }, [selectedTrack]);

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

  const activeEvent = liveTrack ?? selectedTrack;
  if (!activeEvent) return null;

  const styles = MODAL_ACCENT_STYLES[activeEvent.accent];
  const deadlinePassed =
    new Date().getTime() > new Date(activeEvent.registrationDeadline).getTime();
  const isAlreadyRegistered = isConfirmedRegistration(existingRegistration);
  const isPendingPayment =
    !isAlreadyRegistered && isPendingPaymentRegistration(existingRegistration);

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
              {activeEvent.category}
            </span>
            <h2
              id="event-details-title"
              className="font-headline text-headline-md text-on-surface"
            >
              {activeEvent.title}
            </h2>
          </div>

          <button
            id="modal-close-btn"
            type="button"
            onClick={onClose}
            aria-label="Close event details"
            className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-full bg-surface-container border border-outline-variant text-on-surface hover:border-primary hover:text-primary transition-colors cursor-pointer"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        <p className="font-body text-body-md text-on-surface-variant text-pretty leading-relaxed">
          {activeEvent.description}
        </p>

        {/* Core Event Specifications */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-md bg-surface-container p-gutter-md border border-outline-variant tabular-nums">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm text-on-surface-variant">FORMAT &amp; TEAM SIZE</span>
            <span className="font-mono text-sm text-on-surface font-semibold">
              {activeEvent.registrationType === 'individual'
                ? 'Individual (1 Participant)'
                : `Team (${activeEvent.minTeamSize}–${activeEvent.maxTeamSize} Members)`}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm text-on-surface-variant">REGISTRATION FEE</span>
            <span className={`font-mono text-title-lg ${styles.label}`}>
              {activeEvent.registrationFee === 0
                ? 'Free'
                : `₹${activeEvent.registrationFee.toLocaleString('en-IN')}`}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm text-on-surface-variant">DEADLINE</span>
            <span className="font-body text-sm text-on-surface">
              {(() => {
                const parsed = new Date(activeEvent.registrationDeadline);
                return Number.isNaN(parsed.getTime())
                  ? 'TBA'
                  : parsed.toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    });
              })()}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm text-on-surface-variant">PRIZE POOL</span>
            <span className="font-body text-sm text-on-surface font-semibold">
              {activeEvent.prizePool}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm text-on-surface-variant">VENUE</span>
            <span className="font-body text-sm text-on-surface">
              {activeEvent.venue}
            </span>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm text-on-surface-variant">ELIGIBILITY</span>
            <span className="font-body text-sm text-on-surface">
              {activeEvent.eligibility}
            </span>
          </div>
        </div>

        {/* Sub-Events & Format Breakdown */}
        {activeEvent.subEvents.length > 0 && (
          <div className="flex flex-col gap-gutter-sm">
            <span className="font-mono text-label-sm text-on-surface-variant">
              INCLUDED COMPETITIONS &amp; FORMATS
            </span>
            <div className="flex flex-col divide-y divide-outline-variant rounded-md bg-surface-container border border-outline-variant">
              {activeEvent.subEvents.map((sub) => (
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
        )}

        {isAlreadyRegistered && existingRegistration && (
          <div className="rounded-md bg-emerald-500/10 border border-emerald-400/45 p-3.5 flex items-start gap-3">
            <span
              className="material-symbols-outlined text-xl text-emerald-400 shrink-0 mt-0.5"
              aria-hidden="true"
            >
              check_circle
            </span>
            <div className="flex flex-col gap-0.5 min-w-0 font-mono text-xs">
              <span className="text-emerald-300 font-semibold">
                ALREADY REGISTERED · {existingRegistration.registrationNumber}
              </span>
              <span className="text-on-surface-variant">
                {existingRegistration.teamName
                  ? `Team: ${existingRegistration.teamName} · `
                  : ''}
                {existingRegistration.participantRole === 'member'
                  ? 'Registered as Team Member'
                  : 'Registered as Team Leader'}
              </span>
            </div>
          </div>
        )}

        {/* Modal Footer Actions */}
        <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-gutter-xs border-t border-outline-variant/60">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-gutter-md py-2 rounded-md bg-surface-container border border-outline-variant font-label text-label-lg text-on-surface-variant hover:text-on-surface hover:border-on-surface/50 transition-colors cursor-pointer whitespace-nowrap"
          >
            Back to Events
          </button>

          {isAlreadyRegistered ? (
            <button
              type="button"
              disabled
              className="min-h-[44px] inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-md border border-emerald-400/55 bg-emerald-500/12 text-emerald-300 font-label text-label-lg whitespace-nowrap cursor-default"
            >
              <span className="material-symbols-outlined text-base" aria-hidden="true">
                check_circle
              </span>
              <span>Already Registered</span>
            </button>
          ) : (
            <button
              type="button"
              disabled={deadlinePassed}
              onClick={() => onRegister(activeEvent)}
              className={`min-h-[44px] inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-md font-label text-label-lg hover:scale-[1.02] active:scale-95 transition-transform duration-200 focus-visible:outline focus-visible:outline-2 whitespace-nowrap cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${styles.primaryBtn}`}
            >
              <span>
                {deadlinePassed
                  ? 'Registration Closed'
                  : isPendingPayment
                    ? 'Complete Payment'
                    : 'Register Now'}
              </span>
              {!deadlinePassed && (
                <span className="material-symbols-outlined text-base" aria-hidden="true">
                  arrow_forward
                </span>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
