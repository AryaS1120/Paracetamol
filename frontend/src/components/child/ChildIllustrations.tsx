import type { TimeOfDay } from '../../data/demoDoses';

export type GentleStickerId = 'sun' | 'star' | 'leaf' | 'rainbow' | 'cloud' | 'smile';

export interface GentleStickerMeta {
  id: GentleStickerId;
  label: string;
}

export const GENTLE_STICKERS: GentleStickerMeta[] = [
  { id: 'sun', label: 'Warm sun' },
  { id: 'star', label: 'Calm star' },
  { id: 'leaf', label: 'Green leaf' },
  { id: 'rainbow', label: 'Soft rainbow' },
  { id: 'cloud', label: 'Fluffy cloud' },
  { id: 'smile', label: 'Kind smile' },
];

export function TimeOfDayBigPicture({ period }: { period: TimeOfDay }) {
  return (
    <div
      className="flex h-24 w-24 shrink-0 items-center justify-center rounded-[24px] border border-border-subtle bg-canvas"
      aria-hidden="true"
    >
      {period === 'morning' && (
        <svg viewBox="0 0 80 80" className="h-20 w-20">
          <rect width="80" height="80" rx="18" fill="#FFF3D6" />
          <circle cx="40" cy="44" r="16" fill="#E89A3C" stroke="#231C17" strokeWidth="2.2" />
          <line x1="40" y1="14" x2="40" y2="22" stroke="#A84B2B" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="20" y1="24" x2="26" y2="30" stroke="#A84B2B" strokeWidth="2.8" strokeLinecap="round" />
          <line x1="60" y1="24" x2="54" y2="30" stroke="#A84B2B" strokeWidth="2.8" strokeLinecap="round" />
          <path d="M8 58 Q28 46 46 56 Q60 63 72 54 L72 72 L8 72 Z" fill="#C7DFC9" stroke="#231C17" strokeWidth="2" />
        </svg>
      )}
      {period === 'afternoon' && (
        <svg viewBox="0 0 80 80" className="h-20 w-20">
          <rect width="80" height="80" rx="18" fill="#E9F4FB" />
          <circle cx="40" cy="36" r="15" fill="#F2B84B" stroke="#231C17" strokeWidth="2.2" />
          <path
            d="M18 58 H58 A10 10 0 0 0 56 39 A13 13 0 0 0 32 41 A9 9 0 0 0 18 58 Z"
            fill="#FFFFFF"
            stroke="#231C17"
            strokeWidth="2"
          />
        </svg>
      )}
      {period === 'evening' && (
        <svg viewBox="0 0 80 80" className="h-20 w-20">
          <rect width="80" height="80" rx="18" fill="#FCE9DE" />
          <circle cx="40" cy="48" r="15" fill="#D97A54" stroke="#231C17" strokeWidth="2.2" />
          <path d="M8 58 H72 V72 H8 Z" fill="#E8DFD2" stroke="#231C17" strokeWidth="2" />
          <path d="M18 30 Q26 24 34 30 Q42 24 50 30" fill="none" stroke="#5C5048" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      )}
      {period === 'night' && (
        <svg viewBox="0 0 80 80" className="h-20 w-20">
          <rect width="80" height="80" rx="18" fill="#2A3447" />
          <path
            d="M46 22 A18 18 0 1 0 58 52 A14 14 0 1 1 46 22 Z"
            fill="#FCE29C"
            stroke="#FFFFFF"
            strokeWidth="1.5"
          />
          <circle cx="56" cy="24" r="2.5" fill="#FFF7DF" />
          <circle cx="24" cy="24" r="2" fill="#FFF7DF" />
          <circle cx="62" cy="40" r="2" fill="#FFF7DF" />
        </svg>
      )}
    </div>
  );
}

export function GentleStickerSvg({
  stickerId,
  sizeClass = 'h-11 w-11',
}: {
  stickerId: GentleStickerId;
  sizeClass?: string;
}) {
  return (
    <svg viewBox="0 0 48 48" className={sizeClass} aria-hidden="true">
      {stickerId === 'sun' && (
        <>
          <circle cx="24" cy="24" r="11" fill="#F4C15D" stroke="#231C17" strokeWidth="2" />
          <line x1="24" y1="5" x2="24" y2="10" stroke="#A84B2B" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="24" y1="38" x2="24" y2="43" stroke="#A84B2B" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="5" y1="24" x2="10" y2="24" stroke="#A84B2B" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="38" y1="24" x2="43" y2="24" stroke="#A84B2B" strokeWidth="2.4" strokeLinecap="round" />
          <circle cx="20.5" cy="22.5" r="1.4" fill="#231C17" />
          <circle cx="27.5" cy="22.5" r="1.4" fill="#231C17" />
          <path d="M20 27 Q24 30 28 27" fill="none" stroke="#231C17" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      {stickerId === 'star' && (
        <polygon
          points="24,6 29.2,17.4 41.5,18.8 32.3,27.2 34.8,39.5 24,33.3 13.2,39.5 15.7,27.2 6.5,18.8 18.8,17.4"
          fill="#F6D06F"
          stroke="#231C17"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
      {stickerId === 'leaf' && (
        <>
          <path
            d="M11 36 C11 18 22 10 38 10 C38 26 30 37 11 36 Z"
            fill="#BFE3CA"
            stroke="#1F6B4A"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path d="M12 36 L30 18" stroke="#1F6B4A" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}
      {stickerId === 'rainbow' && (
        <>
          <path d="M8 34 A16 16 0 0 1 40 34" fill="none" stroke="#C85A3A" strokeWidth="4" strokeLinecap="round" />
          <path d="M13 34 A11 11 0 0 1 35 34" fill="none" stroke="#E8B24A" strokeWidth="4" strokeLinecap="round" />
          <path d="M18 34 A6 6 0 0 1 30 34" fill="none" stroke="#2D7D5B" strokeWidth="4" strokeLinecap="round" />
        </>
      )}
      {stickerId === 'cloud' && (
        <path
          d="M13 34 H35 A8 8 0 0 0 34 18.5 A11 11 0 0 0 14 21 A7 7 0 0 0 13 34 Z"
          fill="#E9F2F8"
          stroke="#231C17"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      )}
      {stickerId === 'smile' && (
        <>
          <circle cx="24" cy="24" r="16" fill="#FBE5C8" stroke="#231C17" strokeWidth="2" />
          <circle cx="18.5" cy="21" r="2" fill="#231C17" />
          <circle cx="29.5" cy="21" r="2" fill="#231C17" />
          <path d="M17 28 Q24 34 31 28" fill="none" stroke="#A84B2B" strokeWidth="2.4" strokeLinecap="round" />
        </>
      )}
    </svg>
  );
}
