export function HeroIllustration() {
  return (
    <figure className="m-0 rounded-[28px] border border-ink/[0.06] bg-[#F4EDE2] p-6 sm:p-8">
      <div className="overflow-hidden rounded-[22px] bg-[#EFE5D6]">
        <svg
          viewBox="0 0 440 330"
          role="img"
          aria-label="Warm morning illustration showing sunrise over a home table with a teacup and a daily medicine tray"
          className="block h-auto w-full"
        >
          {/* Warm cream morning sky */}
          <rect width="440" height="330" fill="#F6EFE4" />

          {/* Soft sunrise halo */}
          <circle cx="290" cy="120" r="88" fill="#EBD7C3" />
          <circle cx="290" cy="120" r="56" fill="#E1BFA0" />
          <circle cx="290" cy="120" r="32" fill="#A84B2B" opacity="0.88" />

          {/* Soft terracotta hills / window arch framing */}
          <path
            d="M0 230 Q120 198 220 220 T440 212 L440 330 L0 330 Z"
            fill="#EAE0D1"
          />

          {/* Wooden morning table surface */}
          <rect x="0" y="238" width="440" height="92" fill="#E3D5C2" />
          <line x1="0" y1="238" x2="440" y2="238" stroke="#D5C4AD" strokeWidth="1.5" />

          {/* Warm ceramic chai cup */}
          <g transform="translate(66, 174)">
            {/* Gentle steam */}
            <path
              d="M26 -6 C22 -16 32 -22 27 -32"
              fill="none"
              stroke="#A84B2B"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.55"
            />
            <path
              d="M42 -2 C38 -12 48 -18 43 -28"
              fill="none"
              stroke="#A84B2B"
              strokeWidth="2"
              strokeLinecap="round"
              opacity="0.4"
            />
            {/* Cup handle */}
            <path
              d="M66 16 C82 16 82 44 66 44"
              fill="none"
              stroke="#A84B2B"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Cup body */}
            <path
              d="M8 6 H66 V42 C66 56 54 66 37 66 C20 66 8 56 8 42 Z"
              fill="#FFFFFF"
              stroke="#231C17"
              strokeOpacity="0.14"
              strokeWidth="1.5"
            />
            <rect x="8" y="6" width="58" height="10" rx="5" fill="#A84B2B" opacity="0.22" />
            {/* Saucer */}
            <ellipse cx="37" cy="68" rx="44" ry="7" fill="#FBF7F0" stroke="#231C17" strokeOpacity="0.12" strokeWidth="1.2" />
          </g>

          {/* Calm morning medicine organiser card */}
          <g transform="translate(184, 156)">
            <rect
              x="0"
              y="0"
              width="200"
              height="108"
              rx="22"
              fill="#FFFFFF"
              stroke="#231C17"
              strokeOpacity="0.1"
              strokeWidth="1.5"
            />
            {/* Top label bar */}
            <rect x="18" y="18" width="66" height="10" rx="5" fill="#A84B2B" opacity="0.2" />
            <rect x="148" y="16" width="34" height="14" rx="7" fill="#E3F2EA" />
            <circle cx="158" cy="23" r="3" fill="#1F6B4A" />

            {/* Pill slot 1 (morning) */}
            <rect x="18" y="42" width="164" height="22" rx="11" fill="#FBF7F0" />
            <circle cx="33" cy="53" r="6" fill="#FFFFFF" stroke="#231C17" strokeOpacity="0.35" strokeWidth="1.5" />
            <rect x="48" y="49" width="76" height="8" rx="4" fill="#231C17" opacity="0.72" />
            <rect x="146" y="48" width="26" height="10" rx="5" fill="#1F6B4A" opacity="0.2" />

            {/* Pill slot 2 (afternoon) */}
            <rect x="18" y="72" width="164" height="22" rx="11" fill="#FBF7F0" />
            <rect x="26" y="78" width="14" height="10" rx="5" fill="#A84B2B" opacity="0.82" />
            <rect x="48" y="79" width="90" height="8" rx="4" fill="#231C17" opacity="0.52" />
            <rect x="146" y="78" width="26" height="10" rx="5" fill="#A84B2B" />
          </g>
        </svg>
      </div>
      <figcaption className="mt-4 text-center type-caption text-muted">
        Placeholder illustration · Replace with a licensed family photo when ready
      </figcaption>
    </figure>
  );
}
