import type { ReactNode } from 'react';

export interface HeaderSummaryItem {
  label: string;
  tone?: 'neutral' | 'safe' | 'caution' | 'danger';
}

interface PageHeaderBandProps {
  children: ReactNode;
  backgroundImage?: string;
  summaryItems?: HeaderSummaryItem[];
}

function summaryDotClass(tone: HeaderSummaryItem['tone'] = 'neutral'): string | null {
  if (tone === 'safe') return 'bg-safe-fg';
  if (tone === 'caution') return 'bg-caution-fg';
  if (tone === 'danger') return 'bg-danger-fg';
  return null;
}

/**
 * Floating frosted glass page header card (0.72 white, blur 18px, saturate 1.3,
 * 28px radius, soft layered shadow; solid white fallback when unsupported or
 * under prefers-reduced-transparency / high-contrast mode).
 */
export function PageHeaderBand({ children, summaryItems }: PageHeaderBandProps) {
  return (
    <div className="glass-card space-y-5 p-6 sm:p-8 print:border-0 print:bg-transparent print:p-0 print:shadow-none">
      {children}

      {summaryItems && summaryItems.length > 0 && (
        <ul
          aria-label="Page summary"
          className="flex flex-wrap items-center gap-2 border-t border-border-subtle pt-4 print:hidden"
        >
          {summaryItems.map((item, idx) => {
            const dotClass = summaryDotClass(item.tone);
            return (
              <li
                key={`${item.label}-${idx}`}
                className="inline-flex items-center gap-2 rounded-full border border-border-subtle bg-card px-3.5 py-1.5 type-caption font-semibold text-ink"
              >
                {dotClass && (
                  <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${dotClass}`} aria-hidden="true" />
                )}
                <span>{item.label}</span>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
