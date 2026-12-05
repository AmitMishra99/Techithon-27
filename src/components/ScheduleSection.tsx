import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { TIMELINE_DAYS, type AccentTone } from '../data/festivalData';

interface ScheduleSectionProps {
  onOpenRegister: () => void;
}

const DAY_ACCENT_MAP: Record<
  AccentTone,
  {
    text: string;
    nodeActive: string;
    cardBorderHover: string;
    cardActiveBorder: string;
    topBar: string;
    connectorBg: string;
  }
> = {
  primary: {
    text: 'text-primary',
    nodeActive: 'border-primary bg-primary text-on-primary shadow-[0_0_18px_rgba(0,240,255,0.6)]',
    cardBorderHover: 'hover:border-primary/80 hover:shadow-[0_14px_32px_rgba(0,240,255,0.14)]',
    cardActiveBorder: 'border-primary/55 shadow-[0_10px_24px_rgba(0,240,255,0.08)]',
    topBar: 'bg-primary',
    connectorBg: 'bg-primary/70',
  },
  secondary: {
    text: 'text-secondary',
    nodeActive:
      'border-secondary bg-secondary text-on-secondary shadow-[0_0_18px_rgba(255,74,141,0.6)]',
    cardBorderHover: 'hover:border-secondary/80 hover:shadow-[0_14px_32px_rgba(255,74,141,0.14)]',
    cardActiveBorder: 'border-secondary/55 shadow-[0_10px_24px_rgba(255,74,141,0.08)]',
    topBar: 'bg-secondary',
    connectorBg: 'bg-secondary/70',
  },
  tertiary: {
    text: 'text-tertiary',
    nodeActive:
      'border-tertiary bg-tertiary text-on-tertiary shadow-[0_0_18px_rgba(77,142,255,0.6)]',
    cardBorderHover: 'hover:border-tertiary/80 hover:shadow-[0_14px_32px_rgba(77,142,255,0.14)]',
    cardActiveBorder: 'border-tertiary/55 shadow-[0_10px_24px_rgba(77,142,255,0.08)]',
    topBar: 'bg-tertiary',
    connectorBg: 'bg-tertiary/70',
  },
};

interface RailMetrics {
  width: number;
  height: number;
  railX: number;
  startY: number;
  endY: number;
  thresholds: [number, number, number];
}

export function ScheduleSection({ onOpenRegister }: ScheduleSectionProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const nodeRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const completionNodeRef = useRef<HTMLSpanElement | null>(null);

  const [metrics, setMetrics] = useState<RailMetrics>({
    width: 0,
    height: 0,
    railX: 20,
    startY: 20,
    endY: 400,
    thresholds: [0.16, 0.48, 0.78],
  });
  const [scrollProgress, setScrollProgress] = useState(0);

  const measureRail = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;

    const cRect = container.getBoundingClientRect();
    const w = cRect.width;
    const h = cRect.height;
    if (w <= 0 || h <= 0) return;

    const getCenter = (el: HTMLElement | null) => {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return {
        x: r.left - cRect.left + r.width / 2,
        y: r.top - cRect.top + r.height / 2,
      };
    };

    const p1 = getCenter(nodeRefs.current[0]);
    const p2 = getCenter(nodeRefs.current[1]);
    const p3 = getCenter(nodeRefs.current[2]);
    const p4 = getCenter(completionNodeRef.current);

    if (!p1 || !p2 || !p3 || !p4) return;

    const startY = Math.max(8, p1.y - 24);
    const endY = Math.max(startY + 20, p4.y - 16);
    const totalSpan = Math.max(1, endY - startY);

    setMetrics({
      width: w,
      height: h,
      railX: p1.x,
      startY,
      endY,
      thresholds: [
        Math.max(0.05, Math.min(1, (p1.y - startY) / totalSpan)),
        Math.max(0.1, Math.min(1, (p2.y - startY) / totalSpan)),
        Math.max(0.15, Math.min(1, (p3.y - startY) / totalSpan)),
      ],
    });
  }, []);

  useLayoutEffect(() => {
    measureRail();
    const container = containerRef.current;
    if (!container) return;

    const ro = new ResizeObserver(() => measureRail());
    ro.observe(container);
    window.addEventListener('resize', measureRail);
    document.fonts?.ready?.then(() => measureRail());

    return () => {
      ro.disconnect();
      window.removeEventListener('resize', measureRail);
    };
  }, [measureRail]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) {
      setScrollProgress(1);
      return;
    }

    let rafId = 0;

    const updateScroll = () => {
      const container = containerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      const startTrigger = vh * 0.78;
      const endTrigger = vh * 0.72;
      const travel = Math.max(1, rect.height + (startTrigger - endTrigger) - 40);
      const raw = (startTrigger - rect.top) / travel;
      const clamped = Math.max(0, Math.min(1, raw));
      setScrollProgress(clamped);
    };

    const handleScroll = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        updateScroll();
      });
    };

    updateScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
      if (rafId) window.cancelAnimationFrame(rafId);
    };
  }, []);

  const totalLineLen = Math.max(1, metrics.endY - metrics.startY);
  const currentTipY = metrics.startY + totalLineLen * scrollProgress;
  const maskDashOffset = totalLineLen * (1 - scrollProgress);
  const isCompleted = scrollProgress >= 0.96;
  const straightPathD = `M ${metrics.railX.toFixed(1)} ${metrics.startY.toFixed(1)} L ${metrics.railX.toFixed(1)} ${metrics.endY.toFixed(1)}`;

  return (
    <section
      id="schedule"
      className="max-w-7xl mx-auto px-4 sm:px-gutter-lg md:px-page-margin pb-12 md:pb-section"
    >
      <div className="rounded-xl bg-surface-container-low/90 backdrop-blur-md border border-outline-variant p-4 min-[380px]:p-5 sm:p-gutter-xl lg:p-section flex flex-col gap-6 sm:gap-8">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-xs">
            <span className="font-mono text-label-sm text-primary">
              OPERATIONAL TIMELINE · MAR 18–20
            </span>
            <h2 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface">
              Three Days of High-Voltage Action
            </h2>
          </div>

          <button
            id="schedule-register-btn"
            type="button"
            onClick={onOpenRegister}
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-gutter-sm px-gutter-lg py-2.5 rounded-md bg-secondary text-on-secondary font-label text-label-lg transition-transform duration-200 hover:scale-105 active:scale-95 glow-magenta whitespace-nowrap shrink-0"
          >
            <span>Claim Festival Pass</span>
          </button>
        </div>

        {/* Straight Scroll-Driven Timeline */}
        <div
          ref={containerRef}
          id="timeline-container"
          className="relative pl-10 sm:pl-14 md:pl-16 flex flex-col gap-6 sm:gap-7"
        >
          {/* Straight Scroll-Drawn Dashed Navigation Line + Arrowhead */}
          {metrics.width > 0 && (
            <svg
              width={metrics.width}
              height={metrics.height}
              viewBox={`0 0 ${metrics.width} ${metrics.height}`}
              className="pointer-events-none absolute inset-0 overflow-visible z-10"
              aria-hidden="true"
            >
              <defs>
                <filter id="nav-line-glow" x="-50%" y="-20%" width="200%" height="140%">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>

                <linearGradient id="nav-line-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="#00F0FF" />
                  <stop offset="50%" stopColor="#FF4A8D" />
                  <stop offset="100%" stopColor="#00F0FF" />
                </linearGradient>

                <mask id="nav-line-mask">
                  <path
                    d={straightPathD}
                    fill="none"
                    stroke="#FFFFFF"
                    strokeWidth="12"
                    strokeLinecap="round"
                    strokeDasharray={totalLineLen}
                    strokeDashoffset={maskDashOffset}
                  />
                </mask>
              </defs>

              {/* Subtle Straight Dotted Track Ahead */}
              <path
                d={straightPathD}
                fill="none"
                stroke="rgba(185, 202, 203, 0.22)"
                strokeWidth="2"
                strokeDasharray="6 7"
                strokeLinecap="round"
              />

              {/* Active Glowing Straight Dashed Navigation Line */}
              <path
                d={straightPathD}
                fill="none"
                stroke="url(#nav-line-grad)"
                strokeWidth="2.5"
                strokeDasharray="7 7"
                strokeLinecap="round"
                mask="url(#nav-line-mask)"
                filter="url(#nav-line-glow)"
              />

              {/* Downward Navigation Arrowhead Tracking Scroll */}
              {scrollProgress > 0.01 && scrollProgress < 0.99 && (
                <g
                  transform={`translate(${metrics.railX}, ${currentTipY})`}
                  filter="url(#nav-line-glow)"
                >
                  <polygon points="0,7 -5,-4 0,-1 5,-4" fill="#00F0FF" />
                </g>
              )}
            </svg>
          )}

          {TIMELINE_DAYS.map((day, index) => {
            const styles = DAY_ACCENT_MAP[day.accent];
            const threshold = metrics.thresholds[index] ?? (index + 1) * 0.25;
            const isReached = scrollProgress >= Math.max(0.05, threshold - 0.03);

            return (
              <article
                key={day.id}
                className={`group/day relative z-20 rounded-lg bg-surface-container/95 border p-4 sm:p-7 flex flex-col gap-4 transition-[transform,opacity,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] hover:-translate-y-1 min-w-0 ${
                  styles.cardBorderHover
                } ${
                  isReached
                    ? `opacity-100 translate-y-0 ${styles.cardActiveBorder}`
                    : 'opacity-45 translate-y-3 border-outline-variant'
                }`}
              >
                {/* Top Accent Hairline */}
                <div
                  aria-hidden="true"
                  className={`absolute inset-x-0 top-0 h-0.5 rounded-t-lg ${styles.topBar} transition-opacity duration-300 ${
                    isReached ? 'opacity-90 group-hover/day:opacity-100' : 'opacity-25'
                  }`}
                />

                {/* Straight Rail Step Node */}
                <span
                  ref={(el) => {
                    nodeRefs.current[index] = el;
                  }}
                  aria-hidden="true"
                  className={`absolute -left-[37px] sm:-left-[47px] md:-left-[51px] top-7 w-6 h-6 rounded-full border-2 flex items-center justify-center font-mono text-[10px] font-bold transition-[transform,background-color,border-color,box-shadow] duration-300 z-30 ${
                    isReached
                      ? `scale-110 ${styles.nodeActive}`
                      : 'scale-95 bg-surface-container-lowest border-outline-variant text-on-surface-variant'
                  }`}
                >
                  {isReached ? (
                    <span className="material-symbols-outlined text-[14px]">check</span>
                  ) : (
                    `0${index + 1}`
                  )}
                </span>

                {/* Straight Horizontal Connector Tick */}
                <span
                  aria-hidden="true"
                  className={`hidden sm:block absolute top-[39px] h-0.5 transition-all duration-300 ${
                    isReached
                      ? `sm:-left-[23px] sm:w-[23px] md:-left-[27px] md:w-[27px] ${styles.connectorBg}`
                      : 'sm:-left-[23px] md:-left-[27px] w-0 bg-outline-variant'
                  }`}
                />

                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex flex-col gap-1 min-w-0">
                    <span className={`font-mono text-label-sm tabular-nums ${styles.text}`}>
                      {day.dayLabel}
                    </span>
                    <h3 className="font-headline text-xl sm:text-headline-md font-bold text-on-surface">
                      {day.title}
                    </h3>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                      {day.timeRange}
                    </span>
                    <span
                      className={`material-symbols-outlined text-lg transition-all duration-300 ${
                        isReached
                          ? `${styles.text} scale-100 opacity-100`
                          : 'scale-75 opacity-25 text-on-surface-variant'
                      }`}
                      aria-hidden="true"
                    >
                      check_circle
                    </span>
                  </div>
                </div>

                <p className="font-body text-sm sm:text-body-md text-on-surface-variant text-pretty leading-relaxed">
                  {day.description}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-outline-variant/60 pt-3.5 border-t border-outline-variant/70">
                  {day.highlights.map((slot, slotIdx) => {
                    const [timePart, ...titleParts] = slot.split(' · ');
                    const sessionName = titleParts.join(' · ');
                    return (
                      <div
                        key={slot}
                        className={`flex items-center sm:flex-col sm:items-start justify-between sm:justify-start gap-3 sm:gap-1 py-2 sm:py-0 ${
                          slotIdx > 0 ? 'sm:pl-4' : ''
                        } ${slotIdx < day.highlights.length - 1 ? 'sm:pr-4' : ''}`}
                      >
                        <span className={`font-mono text-xs font-bold tabular-nums shrink-0 ${styles.text}`}>
                          {timePart}
                        </span>
                        <span className="font-label text-xs sm:text-sm text-on-surface text-right sm:text-left">
                          {sessionName || slot}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </article>
            );
          })}

          {/* Straight End-of-Route Completion State */}
          <div
            aria-live="polite"
            className={`relative z-20 rounded-lg border p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 transition-[transform,opacity,background-color,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
              isCompleted
                ? 'opacity-100 translate-y-0 bg-primary/12 border-primary/75 shadow-[0_0_30px_rgba(0,240,255,0.2)]'
                : 'opacity-45 translate-y-2 bg-surface-container/70 border-outline-variant/70'
            }`}
          >
            {/* Final Destination Check Node */}
            <span
              ref={completionNodeRef}
              aria-hidden="true"
              className={`absolute -left-[39px] sm:-left-[49px] md:-left-[53px] top-1/2 -translate-y-1/2 w-7 h-7 rounded-full border-2 flex items-center justify-center transition-[transform,background-color,border-color,box-shadow] duration-300 z-30 ${
                isCompleted
                  ? 'scale-110 bg-primary border-primary text-on-primary shadow-[0_0_24px_rgba(0,240,255,0.75)]'
                  : 'scale-90 bg-surface-container-lowest border-outline-variant text-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-base">
                {isCompleted ? 'done_all' : 'flag'}
              </span>
            </span>

            {/* Straight Horizontal Connector Tick into Completion Card */}
            <span
              aria-hidden="true"
              className={`hidden sm:block absolute top-1/2 -translate-y-1/2 h-0.5 transition-all duration-300 ${
                isCompleted
                  ? 'sm:-left-[21px] sm:w-[21px] md:-left-[25px] md:w-[25px] bg-primary/75'
                  : 'sm:-left-[21px] md:-left-[25px] w-0 bg-outline-variant'
              }`}
            />

            <div className="flex items-center gap-3.5 min-w-0">
              <span
                className={`material-symbols-outlined text-2xl shrink-0 transition-transform duration-500 ${
                  isCompleted ? 'text-primary scale-110' : 'text-on-surface-variant scale-95'
                }`}
                aria-hidden="true"
              >
                verified
              </span>
              <div className="flex flex-col gap-0.5 min-w-0">
                <span
                  className={`font-mono text-xs font-bold tracking-wider uppercase ${
                    isCompleted ? 'text-primary' : 'text-on-surface-variant'
                  }`}
                >
                  {isCompleted
                    ? '3-Day Schedule Complete · March 18–20, 2027'
                    : 'Scroll to Complete 3-Day Route'}
                </span>
                <span className="font-body text-xs sm:text-sm text-on-surface-variant">
                  {isCompleted
                    ? 'All qualifiers, overnight sprints, and grand finale ceremonies locked in.'
                    : 'Navigate Day 01, Day 02, and Day 03 along the timeline.'}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={onOpenRegister}
              className={`min-h-[42px] px-4 py-2 rounded-md font-label text-xs sm:text-sm font-semibold transition-all duration-200 whitespace-nowrap shrink-0 ${
                isCompleted
                  ? 'bg-primary text-on-primary hover:scale-105 active:scale-95 glow-cyan'
                  : 'bg-surface-container border border-outline-variant text-on-surface-variant hover:border-primary/50'
              }`}
            >
              {isCompleted ? 'Lock Your Spot' : 'Claim Pass'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
