import type { PillShape } from '../../data/demoDoses';

export function PillPicture({ shape }: { shape: PillShape }) {
  return (
    <div
      className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[16px] border border-border-subtle bg-canvas"
      aria-hidden="true"
    >
      {shape === 'round-white' && (
        <svg viewBox="0 0 48 48" className="h-10 w-10">
          <circle cx="24" cy="24" r="15" fill="#FFFFFF" stroke="#231C17" strokeWidth="2" />
          <line x1="14" y1="24" x2="34" y2="24" stroke="#CBBCA9" strokeWidth="2" strokeLinecap="round" />
        </svg>
      )}
      {shape === 'oval-cream' && (
        <svg viewBox="0 0 48 48" className="h-10 w-10">
          <rect
            x="7"
            y="14"
            width="34"
            height="20"
            rx="10"
            fill="#F6EFE3"
            stroke="#231C17"
            strokeWidth="2"
          />
          <line x1="24" y1="16" x2="24" y2="32" stroke="#CBBCA9" strokeWidth="2" />
        </svg>
      )}
      {shape === 'capsule-terracotta' && (
        <svg viewBox="0 0 48 48" className="h-10 w-10">
          <rect
            x="8"
            y="15"
            width="32"
            height="18"
            rx="9"
            fill="#FFFFFF"
            stroke="#231C17"
            strokeWidth="2"
          />
          <path
            d="M24 15 H31 A9 9 0 0 1 31 33 H24 Z"
            fill="#A84B2B"
            stroke="#231C17"
            strokeWidth="2"
          />
        </svg>
      )}
      {shape === 'scored-peach' && (
        <svg viewBox="0 0 48 48" className="h-10 w-10">
          <circle cx="24" cy="24" r="15" fill="#F6D4BE" stroke="#231C17" strokeWidth="2" />
          <line x1="24" y1="12" x2="24" y2="36" stroke="#A84B2B" strokeWidth="1.8" strokeLinecap="round" />
          <line x1="12" y1="24" x2="36" y2="24" stroke="#A84B2B" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      )}
      {shape === 'inhaler' && (
        <svg viewBox="0 0 48 48" className="h-10 w-10">
          <path
            d="M17 10 H29 V28 H37 V38 H17 Z"
            rx="4"
            fill="#E3F2EA"
            stroke="#231C17"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect x="20" y="6" width="6" height="5" rx="1.5" fill="#1F6B4A" />
        </svg>
      )}
    </div>
  );
}
