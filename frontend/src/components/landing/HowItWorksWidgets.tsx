import { useState } from 'react';
import {
  AlertTriangle,
  Check,
  HelpCircle,
  Pause,
  Pill,
  Play,
  ShieldAlert,
} from 'lucide-react';

const PREVIEW_MEDICINES = [
  {
    name: 'Amlodipine 5 mg',
    detail: 'Morning · After breakfast',
    tone: 'bg-primary/12 text-primary',
  },
  {
    name: 'Dolo 650',
    detail: 'Paracetamol · After lunch',
    tone: 'bg-safe-bg text-safe-fg',
  },
  {
    name: 'Warfarin 2 mg',
    detail: 'Night · Same time daily',
    tone: 'bg-caution-bg text-caution-fg',
  },
];

export function AddMedicinesPreview() {
  return (
    <div className="mt-6 space-y-2.5 text-left" aria-label="Example medicine list">
      {PREVIEW_MEDICINES.map((med) => (
        <div
          key={med.name}
          className="flex items-center gap-3 rounded-[16px] border border-ink/[0.07] bg-card px-3.5 py-3"
        >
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
      ))}
    </div>
  );
}

const SAFETY_PREVIEW_STATES = [
  {
    label: 'Red',
    summary: 'Warfarin + Ibuprofen clash',
    styles: 'bg-danger-bg text-danger-fg',
    Icon: ShieldAlert,
  },
  {
    label: 'Yellow',
    summary: 'Crocin + Dolo 650 duplicate',
    styles: 'bg-caution-bg text-caution-fg',
    Icon: AlertTriangle,
  },
  {
    label: 'Green',
    summary: 'Calpol — no problem in list',
    styles: 'bg-safe-bg text-safe-fg',
    Icon: Check,
  },
  {
    label: 'Grey',
    summary: 'Unknown — could not check',
    styles: 'bg-unknown-bg text-unknown-fg',
    Icon: HelpCircle,
  },
];

export function SafetyCheckPreview({ drawn }: { drawn: boolean }) {
  return (
    <div className="mt-6 space-y-3 text-left" aria-label="Safety states and sample weekly trend">
      <ul className="space-y-2">
        {SAFETY_PREVIEW_STATES.map(({ label, summary, styles, Icon }) => (
          <li
            key={label}
            className={`flex items-center gap-2 rounded-[14px] px-3 py-2 text-[12.5px] font-bold leading-snug ${styles}`}
          >
            <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="shrink-0">{label}:</span>
            <span className="truncate font-normal text-ink">{summary}</span>
          </li>
        ))}
      </ul>

      {/* Small chart that draws once when scrolled into view */}
      <div className="rounded-[16px] border border-ink/[0.07] bg-card px-3.5 py-3">
        <div className="flex items-center justify-between text-[11px] font-bold text-muted">
          <span>Weekly doses on time</span>
          <span className="text-safe-fg">Demo data</span>
        </div>
        <svg
          viewBox="0 0 220 58"
          role="img"
          aria-label="Small line chart showing steady doses taken on time across the week"
          className="mt-1.5 block h-14 w-full overflow-visible"
        >
          {/* Soft on-time range band */}
          <rect x="0" y="10" width="220" height="24" rx="6" fill="#E3F2EA" opacity="0.55" />
          <line
            x1="0"
            y1="34"
            x2="220"
            y2="34"
            stroke="#231C17"
            strokeOpacity="0.12"
            strokeDasharray="3 3"
          />
          <path
            d="M 12 42 L 62 24 L 112 28 L 162 18 L 208 15"
            fill="none"
            stroke="#A84B2B"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="landing-chart-line"
            data-drawn={drawn ? 'true' : 'false'}
          />
          <circle cx="12" cy="42" r="3.5" fill="#A84B2B" />
          <circle cx="112" cy="28" r="3.5" fill="#A84B2B" />
          <circle cx="208" cy="15" r="4" fill="#1F6B4A" />
        </svg>
      </div>
    </div>
  );
}

const DAY_CHIPS = [
  { day: 'MON', num: '18', active: false },
  { day: 'TUE', num: '19', active: false },
  { day: 'WED', num: '20', active: true },
  { day: 'THU', num: '21', active: false },
  { day: 'FRI', num: '22', active: false },
  { day: 'SAT', num: '23', active: false },
  { day: 'SUN', num: '24', active: false },
];

const TIME_CHIPS = [
  { label: '8:00 AM', active: false },
  { label: '1:30 PM', active: true },
  { label: '6:30 PM', active: false },
  { label: '9:00 PM', active: false },
];

export function ReminderChipsPreview() {
  const [paused, setPaused] = useState(false);

  return (
    <div className="mt-6 space-y-4">
      {/* Slowly drifting row of day chips with soft edge fade */}
      <div
        className="relative overflow-hidden py-1"
        style={{
          maskImage:
            'linear-gradient(to right, transparent, black 12%, black 88%, transparent)',
          WebkitMaskImage:
            'linear-gradient(to right, transparent, black 12%, black 88%, transparent)',
        }}
        aria-label="Sample days of the week reminder schedule"
      >
        <div
          className="landing-day-drift gap-2"
          data-paused={paused ? 'true' : 'false'}
        >
          {[...DAY_CHIPS, ...DAY_CHIPS].map((chip, idx) => (
            <div
              key={`${chip.day}-${idx}`}
              aria-hidden={idx >= DAY_CHIPS.length}
              className={[
                'flex h-[74px] w-[54px] shrink-0 flex-col items-center justify-center rounded-[16px] border text-center',
                chip.active
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-ink/[0.07] bg-card text-ink',
              ].join(' ')}
            >
              <span
                className={[
                  'text-[10px] font-bold tracking-wider',
                  chip.active ? 'text-on-primary/90' : 'text-muted',
                ].join(' ')}
              >
                {chip.day}
              </span>
              <span className="mt-0.5 font-display text-[1.25rem] font-normal leading-none">
                {chip.num}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Time chips row */}
      <div className="flex flex-wrap items-center justify-center gap-1.5" aria-label="Sample dose times">
        {TIME_CHIPS.map((slot) => (
          <span
            key={slot.label}
            className={[
              'whitespace-nowrap rounded-full border px-2.5 py-1.5 text-[11.5px] font-bold',
              slot.active
                ? 'border-primary bg-primary text-on-primary'
                : 'border-ink/[0.07] bg-card text-muted',
            ].join(' ')}
          >
            {slot.label}
          </span>
        ))}
      </div>

      {/* Visible Pause control for motion longer than 5 seconds */}
      <div className="flex justify-center pt-1">
        <button
          type="button"
          onClick={() => setPaused((prev) => !prev)}
          aria-pressed={paused}
          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-ink/[0.1] bg-card px-4 type-caption font-bold text-ink hover:bg-canvas"
        >
          {paused ? (
            <Play className="h-4 w-4 text-primary" aria-hidden="true" />
          ) : (
            <Pause className="h-4 w-4 text-primary" aria-hidden="true" />
          )}
          <span>{paused ? 'Resume motion' : 'Pause motion'}</span>
        </button>
      </div>
    </div>
  );
}
