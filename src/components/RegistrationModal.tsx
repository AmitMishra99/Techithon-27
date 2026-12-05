import { type FormEvent, useEffect, useState } from 'react';
import { EVENT_CATEGORIES, type EventCategoryItem } from '../data/festivalData';

export interface SquadPass {
  passCode: string;
  squadName: string;
  email: string;
  college: string;
  track: string;
  teamSize: string;
  createdAt: string;
}

interface RegistrationModalProps {
  isOpen: boolean;
  mode: 'register' | 'track-details' | 'pass';
  selectedTrack: EventCategoryItem | null;
  savedPass: SquadPass | null;
  onClose: () => void;
  onSwitchToRegister: (trackOption?: string) => void;
  onPassCreated: (pass: SquadPass) => void;
  onResetPass: () => void;
}

const TRACK_OPTIONS = EVENT_CATEGORIES.map((c) => c.trackOption);

export function RegistrationModal({
  isOpen,
  mode,
  selectedTrack,
  savedPass,
  onClose,
  onSwitchToRegister,
  onPassCreated,
  onResetPass,
}: RegistrationModalProps) {
  const [squadName, setSquadName] = useState('');
  const [email, setEmail] = useState('');
  const [college, setCollege] = useState('');
  const [track, setTrack] = useState(TRACK_OPTIONS[0]);
  const [teamSize, setTeamSize] = useState('2–4 Members');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    setErrorMsg('');
    if (selectedTrack) {
      setTrack(selectedTrack.trackOption);
    } else if (mode === 'register') {
      setTrack(TRACK_OPTIONS[0]);
    }
  }, [selectedTrack, isOpen, mode]);

  useEffect(() => {
    if (!isOpen) return;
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
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg('');

    const trimmedSquad = squadName.trim();
    const trimmedEmail = email.trim();
    const trimmedCollege = college.trim();

    if (trimmedSquad.length < 2) {
      setErrorMsg('Please enter a valid squad or participant name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setErrorMsg('Please enter a valid contact email address.');
      return;
    }
    if (trimmedCollege.length < 2) {
      setErrorMsg('Please enter your college or institution name.');
      return;
    }

    const randomCode = Math.floor(1000 + Math.random() * 9000);
    const newPass: SquadPass = {
      passCode: `T27-ACE-${randomCode}`,
      squadName: trimmedSquad,
      email: trimmedEmail,
      college: trimmedCollege,
      track,
      teamSize,
      createdAt: new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    };

    onPassCreated(newPass);
  };

  return (
    <div
      id="register-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-scrim/80 backdrop-blur-sm p-3 sm:p-gutter-lg"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-md bg-surface-container-low border border-primary p-4 min-[380px]:p-gutter-lg sm:p-gutter-xl pb-[max(1.25rem,env(safe-area-inset-bottom))] flex flex-col gap-gutter-md sm:gap-gutter-lg glow-cyan">
        <div className="flex items-start justify-between gap-gutter-md">
          <div>
            <span className="font-mono text-label-sm text-primary">
              {mode === 'track-details' && selectedTrack
                ? selectedTrack.sectorLabel
                : mode === 'pass'
                  ? 'CONFIRMED PASS'
                  : 'SQUAD UPLINK'}
            </span>
            <h2 id="modal-title" className="font-headline text-headline-md text-on-surface mt-1">
              {mode === 'track-details' && selectedTrack
                ? selectedTrack.title
                : mode === 'pass'
                  ? 'Techithon ’27 Arena Pass'
                  : 'Register for Techithon ’27'}
            </h2>
          </div>

          <button
            id="modal-close-btn"
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex items-center justify-center w-10 h-10 shrink-0 rounded-full bg-surface-container border border-outline-variant text-on-surface hover:border-primary hover:text-primary transition-colors"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              close
            </span>
          </button>
        </div>

        {/* Mode 1: Track Details Briefing */}
        {mode === 'track-details' && selectedTrack && (
          <div className="flex flex-col gap-gutter-md">
            <p className="font-body text-body-md text-on-surface-variant">
              {selectedTrack.description}
            </p>

            <div className="grid grid-cols-1 min-[400px]:grid-cols-2 gap-3 sm:gap-gutter-sm rounded-md bg-surface-container p-gutter-md border border-outline-variant">
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-label-sm text-on-surface-variant">PRIZE POOL</span>
                <span className="font-mono text-title-lg text-primary tabular-nums">
                  {selectedTrack.prizePool}
                </span>
              </div>
              <div className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-label-sm text-on-surface-variant">VENUE</span>
                <span className="font-body text-body-md text-on-surface">
                  {selectedTrack.venue}
                </span>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <span className="font-mono text-label-sm text-on-surface-variant">
                FEATURED CHALLENGES
              </span>
              <div className="flex flex-col divide-y divide-outline-variant rounded-md bg-surface-container border border-outline-variant">
                {selectedTrack.subEvents.map((sub) => (
                  <div
                    key={sub.name}
                    className="p-gutter-md flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-xs"
                  >
                    <div className="flex flex-col">
                      <span className="font-label text-label-lg text-on-surface">{sub.name}</span>
                      <span className="font-body text-body-md text-on-surface-variant">
                        {sub.format}
                      </span>
                    </div>
                    <span className="font-mono text-label-sm text-primary shrink-0">
                      {sub.teamSize}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm pt-gutter-xs">
              <a
                href={selectedTrack.registerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-gutter-xs font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors"
              >
                <span>External Form</span>
                <span className="material-symbols-outlined text-base" aria-hidden="true">
                  open_in_new
                </span>
              </a>

              <button
                type="button"
                onClick={() => onSwitchToRegister(selectedTrack.trackOption)}
                className="inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-sm rounded-md bg-primary text-on-primary font-label text-label-lg hover:scale-105 transition-transform duration-200 whitespace-nowrap"
              >
                <span>Register Squad</span>
              </button>
            </div>
          </div>
        )}

        {/* Mode 2: Squad Registration Form */}
        {mode === 'register' && (
          <form id="register-form" onSubmit={handleSubmit} className="flex flex-col gap-gutter-md">
            <label className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-label-sm text-on-surface-variant">
                SQUAD / PARTICIPANT NAME
              </span>
              <input
                type="text"
                required
                value={squadName}
                onChange={(e) => setSquadName(e.target.value)}
                placeholder="e.g. Team CyberPulse"
                className="text-base rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface px-gutter-md py-2.5 focus:outline-none focus:border-primary"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-label-sm text-on-surface-variant">
                CAPTAIN EMAIL ADDRESS
              </span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="lead@atharvacoe.ac.in"
                className="text-base rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface px-gutter-md py-2.5 focus:outline-none focus:border-primary"
              />
            </label>

            <label className="flex flex-col gap-gutter-xs">
              <span className="font-mono text-label-sm text-on-surface-variant">
                COLLEGE / INSTITUTION
              </span>
              <input
                type="text"
                required
                value={college}
                onChange={(e) => setCollege(e.target.value)}
                placeholder="Atharva College of Engineering"
                className="text-base rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface px-gutter-md py-2.5 focus:outline-none focus:border-primary"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
              <label className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-label-sm text-on-surface-variant">
                  PRIMARY TRACK
                </span>
                <select
                  id="modal-track-select"
                  value={track}
                  onChange={(e) => setTrack(e.target.value)}
                  className="text-base rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface px-gutter-md py-2.5 focus:outline-none focus:border-primary"
                >
                  {TRACK_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-gutter-xs">
                <span className="font-mono text-label-sm text-on-surface-variant">TEAM SIZE</span>
                <select
                  value={teamSize}
                  onChange={(e) => setTeamSize(e.target.value)}
                  className="text-base rounded-md bg-surface-container-lowest border border-outline-variant text-on-surface px-gutter-md py-2.5 focus:outline-none focus:border-primary"
                >
                  <option value="Solo (1 Member)">Solo (1 Member)</option>
                  <option value="2–4 Members">2–4 Members</option>
                  <option value="5 Members">5 Members</option>
                </select>
              </label>
            </div>

            {errorMsg && (
              <p role="alert" className="font-mono text-label-sm text-error">
                {errorMsg}
              </p>
            )}

            <button
              type="submit"
              className="mt-gutter-sm inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-gutter-md rounded-md bg-primary text-on-primary font-label text-label-lg hover:scale-[1.02] active:scale-95 transition-transform duration-200 glow-cyan"
            >
              <span>Confirm Squad Slot</span>
            </button>
          </form>
        )}

        {/* Mode 3: Confirmed Pass Receipt */}
        {mode === 'pass' && savedPass && (
          <div className="flex flex-col gap-gutter-md">
            <div className="rounded-md bg-surface-container border border-primary/50 p-gutter-lg flex flex-col gap-gutter-md">
              <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
                <span className="font-mono text-label-sm text-on-surface-variant">PASS ID</span>
                <span className="font-mono text-title-lg text-primary tabular-nums">
                  {savedPass.passCode}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
                <div>
                  <span className="font-mono text-label-sm text-on-surface-variant block">
                    SQUAD
                  </span>
                  <span className="font-label text-label-lg text-on-surface">
                    {savedPass.squadName}
                  </span>
                </div>
                <div>
                  <span className="font-mono text-label-sm text-on-surface-variant block">
                    TRACK
                  </span>
                  <span className="font-label text-label-lg text-secondary">{savedPass.track}</span>
                </div>
                <div>
                  <span className="font-mono text-label-sm text-on-surface-variant block">
                    INSTITUTION
                  </span>
                  <span className="font-body text-body-md text-on-surface">
                    {savedPass.college}
                  </span>
                </div>
                <div>
                  <span className="font-mono text-label-sm text-on-surface-variant block">
                    TEAM SIZE
                  </span>
                  <span className="font-body text-body-md text-on-surface">
                    {savedPass.teamSize}
                  </span>
                </div>
              </div>

              <div className="pt-gutter-sm border-t border-outline-variant flex flex-wrap items-center justify-between gap-2 font-mono text-label-sm text-on-surface-variant">
                <span>MARCH 18–20, 2027 · ACE MALAD WEST</span>
                <span className="text-primary">SLOT RESERVED</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <button
                type="button"
                onClick={onResetPass}
                className="font-label text-label-lg text-on-surface-variant hover:text-primary transition-colors"
              >
                Register Another Squad
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-gutter-lg py-gutter-sm rounded-md bg-primary text-on-primary font-label text-label-lg hover:scale-105 transition-transform duration-200"
              >
                Done
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
