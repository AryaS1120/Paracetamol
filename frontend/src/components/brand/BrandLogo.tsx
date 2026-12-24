interface BrandLogoProps {
  showWordmark?: boolean;
  size?: 'sm' | 'md';
  tone?: 'brand' | 'mono';
}

export function BrandLogo({
  showWordmark = true,
  size = 'md',
  tone = 'brand',
}: BrandLogoProps) {
  const iconBoxClass = size === 'sm' ? 'h-8 w-8' : 'h-9 w-9';
  const strokeClass = tone === 'mono' ? 'text-ink' : 'text-primary';

  return (
    <span className="inline-flex items-center gap-2.5">
      <svg
        viewBox="0 0 64 64"
        fill="none"
        aria-hidden="true"
        className={`${iconBoxClass} shrink-0 ${strokeClass}`}
      >
        <path
          d="M18 52V28C18 16.954 26.954 8 38 8C49.046 8 56 15.611 56 26C56 36.389 48.046 44 37.5 44H34"
          stroke="currentColor"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M18 52C23.5 52 27.5 48.2 27.5 42.5V29C27.5 22.8 32.2 18.5 38.2 18.5H45V23.5C45 30.2 39.8 35.5 33 35.5H27.5"
          stroke="currentColor"
          strokeWidth="5.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M27.5 31.5C32.5 26.5 37.5 23.2 43.2 20.5"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
        />
      </svg>
      {showWordmark && (
        <span className="font-display text-[1.35rem] font-semibold tracking-[-0.02em] text-ink">
          Paracetamol
        </span>
      )}
    </span>
  );
}
