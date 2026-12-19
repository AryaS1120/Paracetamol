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

export function SafetyCheckPreview() {
  return (
    <div
      className="mt-6 rounded-[20px] border border-ink/[0.07] bg-card p-3.5 text-left"
      aria-label="Safety result preview showing red, yellow, green, and grey states"
    >
      <p className="mb-2.5 text-[11.5px] font-bold text-muted">Fixed-rule check</p>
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
    </div>
  );
}

const DAY_CHIPS = [
  { day: 'TUE', num: '19', active: false },
  { day: 'WED', num: '20', active: true },
  { day: 'THU', num: '21', active: false },
  { day: 'FRI', num: '22', active: false },
  { day: 'SAT', num: '23', active: false },
];

const TIME_CHIPS = [
  { label: '8:00 AM', active: false },
  { label: '1:30 PM', active: true },
  { label: '6:30 PM', active: false },
  { label: '9:00 PM', active: false },
];

export function ReminderChipsPreview() {
  return (
    <div className="mt-6 space-y-4">
      <div
        className="flex items-center justify-center gap-1.5"
        aria-label="Sample days of the week"
      >
        {DAY_CHIPS.map((chip) => (
          <div
            key={chip.day}
            className={[
              'flex h-[74px] w-[52px] shrink-0 flex-col items-center justify-center rounded-[16px] border text-center',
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

      <div
        className="flex flex-wrap items-center justify-center gap-1.5"
        aria-label="Sample dose times"
      >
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
    </div>
  );
}

const DRIFT_ITEMS = [
  'Paracetamol',
  'Warfarin',
  'Ibuprofen',
  'Penicillin allergy',
  'Dolo 650',
  'Crocin',
  'Amlodipine',
  'High blood pressure',
  'Atrial fibrillation',
  'Amoxicillin',
  'Seasonal asthma',
  'Kidney notes',
];

export function MedicineDriftAndChartBand({ drawn }: { drawn: boolean }) {
  const [paused, setPaused] = useState(false);

  return (
    <div className="mt-14 space-y-6">
      <div className="relative flex min-h-[240px] items-center justify-center overflow-hidden py-4">
        {/* Slow sideways drifting row of faint medicine and condition names */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden"
          style={{
            maskImage:
              'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
            WebkitMaskImage:
              'linear-gradient(to right, transparent, black 10%, black 90%, transparent)',
          }}
        >
          <div
            className="landing-name-drift items-center gap-5 text-[#2A2B2F]/30"
            data-paused={paused ? 'true' : 'false'}
          >
            {[...DRIFT_ITEMS, ...DRIFT_ITEMS].map((item, idx) => (
              <span
                key={`${item}-${idx}`}
                className="flex items-center gap-5 whitespace-nowrap type-body"
              >
                <span>{item}</span>
                <span className="h-1.5 w-1.5 rounded-full bg-[#2A2B2F]/20" />
              </span>
            ))}
          </div>
        </div>

        {/* Small chart card that draws once, sitting cleanly over the faint drifting row */}
        <div className="relative z-10 w-full max-w-[330px] rounded-[28px] border border-ink/[0.08] bg-card p-5 shadow-[0_6px_24px_rgba(35,28,23,0.06)]">
          <div className="flex items-center justify-between text-[12px] font-bold text-muted">
            <span>Doses taken on time</span>
            <span className="rounded-full bg-safe-bg px-2.5 py-0.5 text-safe-fg">Demo data</span>
          </div>

          <svg
            viewBox="0 0 260 110"
            role="img"
            aria-label="Small line chart showing doses moving into the on-time range across three weeks"
            className="mt-3 block h-28 w-full overflow-visible"
          >
            {/* On-time band */}
            <rect x="0" y="14" width="260" height="44" rx="10" fill="#E3F2EA" opacity="0.6" />
            <text x="10" y="34" fill="#1F6B4A" fontSize="10" fontWeight="700">
              ON TIME
            </text>
            <line
              x1="0"
              y1="62"
              x2="260"
              y2="62"
              stroke="#231C17"
              strokeOpacity="0.14"
              strokeDasharray="3 3"
            />
            <text x="10" y="82" fill="#5C5048" fontSize="10" fontWeight="700">
              MISSED
            </text>

            {/* Draw-once line */}
            <path
              d="M 52 80 L 136 34 L 222 30"
              fill="none"
              stroke="#A84B2B"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="landing-chart-line"
              data-drawn={drawn ? 'true' : 'false'}
            />
            <circle cx="52" cy="80" r="5" fill="#A84B2B" />
            <circle cx="136" cy="34" r="5" fill="#1F6B4A" />
            <circle cx="222" cy="30" r="9" fill="#1F6B4A" opacity="0.18" />
            <circle cx="222" cy="30" r="5" fill="#1F6B4A" />

            <text x="52" y="104" textAnchor="middle" fill="#5C5048" fontSize="10">
              Week 1
            </text>
            <text x="136" y="104" textAnchor="middle" fill="#5C5048" fontSize="10">
              Week 2
            </text>
            <text x="222" y="104" textAnchor="middle" fill="#5C5048" fontSize="10">
              Week 3
            </text>
          </svg>
        </div>
      </div>

      {/* Visible Pause motion button underneath the drifting row */}
      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => setPaused((prev) => !prev)}
          aria-pressed={paused}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-ink/[0.1] bg-card px-5 type-caption font-bold text-ink hover:bg-subtle"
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
