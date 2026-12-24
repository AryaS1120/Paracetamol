import { useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { LayoutGroup, motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Check,
  HelpCircle,
  Pill,
  RotateCcw,
  ShieldAlert,
} from 'lucide-react';
import { buildDeviceCalendarStrip } from '../../lib/historyStats';

const TICKER_ROW_ONE = [
  'Duplicate ingredients',
  'Allergy clashes',
  'Missed doses',
  'Refill reminders',
  'Caregiver alerts',
] as const;

const TICKER_ROW_TWO = [
  'Hindi',
  'Marathi',
  'Emergency card',
  'Doctor appointments',
  'Family routines',
] as const;

const PREVIEW_MEDICINES = [
  {
    name: 'Amlodipine 5 mg',
    detail: 'Morning · After breakfast',
    tone: 'bg-subtle text-accent-text',
  },
  {
    name: 'Dolo 650',
    detail: 'Paracetamol · After lunch',
    tone: 'bg-[#E6F0FA] text-ink',
  },
  {
    name: 'Warfarin 2 mg',
    detail: 'Night · Same time daily',
    tone: 'bg-subtle text-ink',
  },
];

export function AddMedicinesPreview({
  drawn = true,
  paused = false,
}: {
  drawn?: boolean;
  paused?: boolean;
}) {
  return (
    <div
      className="landing-motion-zone mt-6 space-y-2.5 text-left"
      data-motion-paused={paused ? 'true' : 'false'}
      aria-label="Example medicine list with confirm steps"
    >
      {PREVIEW_MEDICINES.map((med, idx) => (
        <div
          key={med.name}
          data-drawn={drawn ? 'true' : 'false'}
          style={{ '--row-delay': `${idx * 180}ms` } as CSSProperties}
          className="landing-step-row-in flex items-center justify-between gap-3 rounded-[16px] border border-border-subtle bg-card/90 px-3.5 py-3"
        >
          <div className="flex min-w-0 items-center gap-3">
            <span
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] ${med.tone}`}
              aria-hidden="true"
            >
              <Pill className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate type-caption font-bold text-ink">{med.name}</p>
              <p className="truncate text-[12px] leading-snug text-muted">{med.detail}</p>
            </div>
          </div>

          <span
            style={{ '--cycle-delay': `${idx * 3.1}s` } as CSSProperties}
            className="landing-add-confirm inline-flex shrink-0 items-center gap-1 rounded-full bg-subtle px-2.5 py-1 text-[12px] font-bold text-accent-text"
          >
            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Confirm</span>
          </span>
        </div>
      ))}
    </div>
  );
}

const SAFETY_PREVIEW_STATES = [
  {
    label: 'Avoid combining',
    summary: "Warfarin and ibuprofen: don't combine",
    dotClass: 'bg-[#B42318]',
    iconClass: 'text-[#B42318]',
    Icon: ShieldAlert,
  },
  {
    label: 'Duplicate ingredient',
    summary: 'Crocin and Dolo 650: same ingredient',
    dotClass: 'bg-[#B54708]',
    iconClass: 'text-[#B54708]',
    Icon: AlertTriangle,
  },
  {
    label: 'No known conflict',
    summary: 'Calpol: nothing found in our list',
    dotClass: 'bg-[#087F83]',
    iconClass: 'text-[#087F83]',
    Icon: Check,
  },
  {
    label: 'Unverified',
    summary: "Unknown name: we can't tell",
    dotClass: 'bg-[#667085]',
    iconClass: 'text-[#667085]',
    Icon: HelpCircle,
  },
];

export function SafetyCheckPreview({
  drawn = true,
  paused = false,
}: {
  drawn?: boolean;
  paused?: boolean;
}) {
  return (
    <ul
      className="landing-motion-zone mt-6 grid gap-3.5 text-left sm:grid-cols-2"
      data-motion-paused={paused ? 'true' : 'false'}
      aria-label="Safety result examples showing avoid combining, duplicate ingredient, no known conflict, and unverified states"
    >
      {SAFETY_PREVIEW_STATES.map(({ label, summary, dotClass, iconClass, Icon }, idx) => (
        <li
          key={label}
          data-drawn={drawn ? 'true' : 'false'}
          style={{ '--stagger-index': idx } as CSSProperties}
          className="landing-card-stagger landing-card-hover rounded-[16px] border border-[#E2E8E6] bg-card"
        >
          <div
            style={{ '--cycle-delay': `${idx * 2.6}s` } as CSSProperties}
            className="landing-safety-cycle space-y-2 px-4 py-3.5"
          >
            <span className="inline-flex items-center gap-2 rounded-full border border-[#E2E8E6] bg-card px-3 py-1 text-[13px] font-semibold text-[#102B2C]">
              <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
              <Icon className={`h-3.5 w-3.5 shrink-0 ${iconClass}`} aria-hidden="true" />
              <span>{label}</span>
            </span>
            <p className="type-caption text-[#3F5252]">{summary}</p>
          </div>
        </li>
      ))}
    </ul>
  );
}

const TIME_CHIPS = ['8:00 AM', '1:30 PM', '6:30 PM', '9:00 PM'] as const;

export function ReminderChipsPreview({ paused = false }: { paused?: boolean }) {
  const prefersReducedMotion = useReducedMotion();
  const realDays = useMemo(() => buildDeviceCalendarStrip(new Date(), 7, 3), []);
  const todayKey = useMemo(
    () => realDays.find((d) => d.isToday)?.dateKey ?? realDays[0]?.dateKey ?? '',
    [realDays],
  );
  const [selectedDateKey, setSelectedDateKey] = useState(todayKey);
  const [selectedTimeIndex, setSelectedTimeIndex] = useState(1);

  const dateRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const timeRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const pillTransition = prefersReducedMotion
    ? { duration: 0 }
    : { duration: 0.28, ease: [0.25, 1, 0.5, 1] as const };

  const handleDateKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % realDays.length;
    else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + realDays.length) % realDays.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = realDays.length - 1;
    if (nextIdx === null) return;
    event.preventDefault();
    setSelectedDateKey(realDays[nextIdx].dateKey);
    dateRefs.current[nextIdx]?.focus();
  };

  const handleTimeKeyDown = (event: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (event.key === 'ArrowRight') nextIdx = (idx + 1) % TIME_CHIPS.length;
    else if (event.key === 'ArrowLeft') nextIdx = (idx - 1 + TIME_CHIPS.length) % TIME_CHIPS.length;
    else if (event.key === 'Home') nextIdx = 0;
    else if (event.key === 'End') nextIdx = TIME_CHIPS.length - 1;
    if (nextIdx === null) return;
    event.preventDefault();
    setSelectedTimeIndex(nextIdx);
    timeRefs.current[nextIdx]?.focus();
  };

  return (
    <div
      className="landing-motion-zone space-y-4 overflow-hidden"
      data-motion-paused={paused ? 'true' : 'false'}
    >
      {/* Real device current date strip with shared-layout sliding activePill */}
      <LayoutGroup id="remind-dates">
        <div
          role="group"
          aria-label="Current week calendar strip from your device date"
          className="flex flex-wrap items-center justify-start gap-2 py-1 lg:justify-end"
        >
          {realDays.map((chip, idx) => {
            const isSelected = chip.dateKey === selectedDateKey;
            return (
              <button
                key={chip.dateKey}
                ref={(el) => {
                  dateRefs.current[idx] = el;
                }}
                type="button"
                aria-pressed={isSelected}
                aria-current={chip.isToday ? 'date' : undefined}
                onClick={() => setSelectedDateKey(chip.dateKey)}
                onKeyDown={(event) => handleDateKeyDown(event, idx)}
                className={[
                  'relative flex h-[82px] w-[62px] shrink-0 flex-col items-center justify-center rounded-[16px] border text-center transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.25,1,0.5,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                  isSelected
                    ? 'border-primary text-on-primary'
                    : 'border-border-subtle bg-card/90 text-ink hover:-translate-y-[2px] hover:shadow-[0_8px_20px_rgba(11,79,92,0.14)]',
                ].join(' ')}
              >
                {isSelected && (
                  <motion.span
                    layoutId="activePill"
                    aria-hidden="true"
                    transition={pillTransition}
                    className="absolute inset-0 rounded-[15px] bg-primary"
                  />
                )}
                <span
                  className={[
                    'relative z-10 text-[10.5px] font-bold uppercase tracking-wider',
                    isSelected ? 'text-on-primary/90' : 'text-muted',
                  ].join(' ')}
                >
                  {chip.weekdayShort}
                </span>
                <span className="relative z-10 mt-0.5 font-display text-[1.3rem] font-normal leading-none">
                  {chip.dayNumber}
                </span>
                <span
                  className={[
                    'relative z-10 mt-0.5 text-[10px] font-bold',
                    isSelected ? 'text-on-primary/95' : 'text-muted',
                  ].join(' ')}
                >
                  {chip.isToday ? 'Today' : chip.monthShort}
                </span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      {/* Demo dose time pills with shared-layout sliding activePill */}
      <LayoutGroup id="remind-times">
        <div
          role="group"
          aria-label="Sample dose times"
          className="flex flex-wrap items-center justify-start gap-2 lg:justify-end"
        >
          {TIME_CHIPS.map((label, idx) => {
            const isSelected = idx === selectedTimeIndex;
            return (
              <button
                key={label}
                ref={(el) => {
                  timeRefs.current[idx] = el;
                }}
                type="button"
                aria-pressed={isSelected}
                onClick={() => setSelectedTimeIndex(idx)}
                onKeyDown={(event) => handleTimeKeyDown(event, idx)}
                className={[
                  'relative inline-flex min-h-[44px] items-center justify-center whitespace-nowrap rounded-full border px-4 py-1.5 text-[13px] font-bold transition-[transform,border-color,box-shadow] duration-200 ease-[cubic-bezier(0.25,1,0.5,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2',
                  isSelected
                    ? 'border-primary text-on-primary'
                    : 'border-border-subtle bg-card/90 text-ink hover:-translate-y-[1px] hover:border-primary/40',
                ].join(' ')}
              >
                {isSelected && (
                  <motion.span
                    layoutId="activePill"
                    aria-hidden="true"
                    transition={pillTransition}
                    className="absolute inset-0 rounded-full bg-primary"
                  />
                )}
                <span className="relative z-10">{label}</span>
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      {/* Decorative demo preview of "I took it" press -> Taken tick + Undo */}
      <div
        aria-hidden="true"
        className="flex flex-wrap items-center justify-start gap-2.5 pt-1 lg:justify-end"
      >
        <span className="landing-demo-take-btn inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-primary px-5 text-[13px] font-bold text-on-primary">
          <Check className="h-4 w-4 shrink-0" />
          <span>I took it</span>
        </span>
        <span className="landing-demo-undo-pill inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 text-[13px] font-bold text-ink">
          <RotateCcw className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span>Undo</span>
        </span>
      </div>
    </div>
  );
}

const DEMO_CHART_WEEKS = [
  { label: 'Week 1', rate: '68%', cx: 32, cy: 78, fill: '#3B82C4', delayMs: 0 },
  { label: 'Week 2', rate: '79%', cx: 104, cy: 54, fill: '#2E9E83', delayMs: 360 },
  { label: 'Week 3', rate: '88%', cx: 176, cy: 38, fill: '#0E7C86', delayMs: 720 },
  { label: 'Week 4', rate: '94%', cx: 248, cy: 28, fill: '#0E7C86', delayMs: 1080 },
] as const;

export function MedicineDriftAndChartBand({
  drawn,
  paused = false,
  onTogglePause,
}: {
  drawn: boolean;
  paused?: boolean;
  onTogglePause: () => void;
}) {
  return (
    <div
      className="landing-motion-zone relative mt-14 overflow-hidden rounded-[32px] py-12 sm:py-16"
      data-motion-paused={paused ? 'true' : 'false'}
    >
      {/* Repositioned capability ticker running BEHIND the frosted glass chart card (60s loop, mask-image fade on left/right edges, aria-hidden) */}
      <div
        aria-hidden="true"
        className="landing-ticker-mask pointer-events-none absolute inset-0 z-0 flex select-none flex-col justify-center gap-6"
      >
        <div className="overflow-hidden">
          <div className="landing-ticker-track-left">
            {[0, 1].map((dup) => (
              <div key={`bg-r1-${dup}`} className="flex shrink-0 items-center gap-8 pr-8">
                {TICKER_ROW_ONE.map((word, idx) => (
                  <span key={`${dup}-${word}`} className="inline-flex items-center gap-8">
                    <span
                      className={[
                        'whitespace-nowrap font-display text-[clamp(2.2rem,5vw,3.75rem)] font-light leading-none tracking-[-0.025em]',
                        idx % 2 === 1 ? 'italic text-[#0E7C86]/30' : 'text-[#0B4F5C]/22',
                      ].join(' ')}
                    >
                      {word}
                    </span>
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#0E7C86]/25" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden">
          <div className="landing-ticker-track-right">
            {[0, 1].map((dup) => (
              <div key={`bg-r2-${dup}`} className="flex shrink-0 items-center gap-8 pr-8">
                {TICKER_ROW_TWO.map((word, idx) => (
                  <span key={`${dup}-${word}`} className="inline-flex items-center gap-8">
                    <span
                      className={[
                        'whitespace-nowrap font-display text-[clamp(2.2rem,5vw,3.75rem)] font-light leading-none tracking-[-0.025em]',
                        idx % 2 === 0 ? 'italic text-[#0E7C86]/30' : 'text-[#2E9E83]/28',
                      ].join(' ')}
                    >
                      {word}
                    </span>
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full bg-[#2E9E83]/30" />
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Screen-reader summary of ticker capabilities */}
      <p className="sr-only">
        Paracetamol checks: Duplicate ingredients, Allergy clashes, Missed doses, Refill reminders,
        Caregiver alerts, Hindi, Marathi, Emergency card, Doctor appointments, Family routines.
      </p>

      {/* Foreground frosted glass chart card so the moving words blur softly behind it */}
      <div className="relative z-10 mx-auto flex max-w-[460px] flex-col items-center gap-4 px-4">
        <div className="glass-card w-full space-y-3 p-6 text-left">
          <div className="flex items-center justify-between gap-2 text-[13px] font-bold text-muted">
            <span>Doses taken on time</span>
            <span className="rounded-full bg-subtle px-3 py-0.5 text-[12px] text-accent-text">
              Demo sample
            </span>
          </div>

          <svg
            viewBox="0 0 280 112"
            role="img"
            aria-label="Demo sample line chart showing weekly dose consistency rising from 68 percent in Week 1 to 94 percent in Week 4"
            className="block h-28 w-full overflow-visible"
          >
            <rect x="0" y="14" width="280" height="46" rx="10" fill="#F1F8F7" />
            <line
              x1="0"
              y1="64"
              x2="280"
              y2="64"
              stroke="#0E2A2F"
              strokeOpacity="0.14"
              strokeDasharray="3 3"
            />

            <path
              d="M 32 78 L 104 54 L 176 38 L 248 28"
              fill="none"
              stroke="#0E7C86"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="landing-chart-line"
              data-drawn={drawn ? 'true' : 'false'}
            />

            {/* Week 4 breathing pulse: pulses 3 times then stops */}
            <circle
              cx="248"
              cy="28"
              r="10"
              fill="#2E9E83"
              className="landing-chart-pulse-three"
              data-drawn={drawn ? 'true' : 'false'}
            />

            {DEMO_CHART_WEEKS.map((pt, idx) => (
              <circle
                key={pt.label}
                cx={pt.cx}
                cy={pt.cy}
                r={idx === 3 ? 5 : 4.5}
                fill={pt.fill}
                stroke={idx === 3 ? '#FFFFFF' : undefined}
                strokeWidth={idx === 3 ? 1.5 : undefined}
                style={{ '--dot-delay': `${pt.delayMs}ms` } as CSSProperties}
                className="landing-chart-dot"
                data-drawn={drawn ? 'true' : 'false'}
              />
            ))}

            {DEMO_CHART_WEEKS.map((pt) => (
              <text key={`lbl-${pt.label}`} x={pt.cx} y="102" textAnchor="middle" fill="#3A5459" fontSize="10.5">
                {pt.label}
              </text>
            ))}
          </svg>

          <p className="type-caption text-muted">
            Sample weekly consistency trend built from demo dose logs.
          </p>

          {/* Accessible data table for the demo sample chart */}
          <table className="w-full border-t border-border-subtle pt-2 text-left text-[13px]">
            <caption className="sr-only">Doses taken on time demo sample by week</caption>
            <thead>
              <tr className="text-muted">
                <th scope="col" className="py-1.5 font-bold">
                  Week
                </th>
                <th scope="col" className="py-1.5 text-right font-bold">
                  On-time rate
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border-subtle/70">
              {DEMO_CHART_WEEKS.map((pt) => (
                <tr key={`row-${pt.label}`}>
                  <td className="py-1 text-ink">{pt.label}</td>
                  <td className="py-1 text-right font-bold text-ink">{pt.rate}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Quiet mono text-only Pause motion control for touch and keyboard users */}
        <button
          type="button"
          onClick={onTogglePause}
          aria-pressed={paused}
          className="inline-flex min-h-[44px] items-center rounded-[10px] bg-card/85 px-3 font-mono text-[13px] font-bold uppercase tracking-[0.1em] text-accent-text underline underline-offset-4 transition-colors duration-200 hover:text-ink"
        >
          {paused ? 'Resume motion' : 'Pause motion'}
        </button>
      </div>
    </div>
  );
}

export function HealthHistoryOverYearsSection({
  drawn = true,
  staggerIndex = 2,
}: {
  drawn?: boolean;
  staggerIndex?: number;
}) {
  const today = useMemo(() => new Date(), []);
  const monthDays = useMemo(() => buildDeviceCalendarStrip(today, 14, 10), [today]);
  const todayLabel = useMemo(
    () =>
      today.toLocaleDateString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    [today],
  );

  return (
    <div
      data-drawn={drawn ? 'true' : 'false'}
      style={{ '--stagger-index': staggerIndex } as CSSProperties}
      className="landing-card-stagger landing-card-hover glass-card space-y-6 p-6 text-left sm:p-8"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="type-caption font-bold text-accent-text">{todayLabel}</p>
          <h3 className="type-heading text-ink">
            Real dose <em className="italic text-accent-text">history</em>
          </h3>
          <p className="max-w-[58ch] type-body text-muted">
            Your charts, monthly on-time rate, and streaks come only from the doses you actually
            log. No invented hospital visits or made-up statistics.
          </p>
        </div>

        <Link
          to="/app/history"
          className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full bg-primary py-1.5 pl-5 pr-2 type-caption font-bold text-on-primary no-underline transition-colors hover:bg-primary-hover"
        >
          <BarChart3 className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Open dose history</span>
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white/18 text-on-primary"
            aria-hidden="true"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </Link>
      </div>

      {/* Real-date calendar strip from visitor's device clock, with today highlighted */}
      <div className="space-y-4 border-t border-border-subtle pt-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="type-heading text-ink">This month</h4>
          <span className="type-caption text-muted">Your device date</span>
        </div>

        <div
          aria-label="Calendar strip around today's date from your device"
          className="grid grid-cols-4 gap-2.5 sm:grid-cols-7"
        >
          {monthDays.map((d) => (
            <div
              key={d.dateKey}
              aria-current={d.isToday ? 'date' : undefined}
              className={[
                'flex h-[88px] flex-col items-center justify-between rounded-[18px] border p-2.5 text-center',
                d.isToday
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-border-subtle bg-card/85 text-ink',
              ].join(' ')}
            >
              <span
                className={[
                  'text-[11px] font-bold uppercase tracking-wider',
                  d.isToday ? 'text-on-primary/90' : 'text-muted',
                ].join(' ')}
              >
                {d.weekdayShort}
              </span>
              <span className="font-display text-[1.35rem] font-normal leading-none">
                {d.dayNumber}
              </span>
              <span
                className={[
                  'text-[10.5px] font-bold',
                  d.isToday ? 'text-on-primary/95' : 'text-muted',
                ].join(' ')}
              >
                {d.isToday ? 'Today' : d.monthShort}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
