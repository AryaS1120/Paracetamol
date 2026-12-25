import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Info, X } from 'lucide-react';
import { useDemoFamily } from '../../context/DemoFamilyContext';
import { useAuth } from '../../context/AuthContext';

export function GuestSampleBanner() {
  const { isSignedInMode } = useDemoFamily();
  const { user, role, isDoctorDemo } = useAuth();
  const [dismissed, setDismissed] = useState(false);

  if (isSignedInMode || (user && role === 'doctor') || dismissed) {
    return null;
  }

  return (
    <div
      role="status"
      aria-label="Sample data notice"
      className="print:hidden px-3 pt-2 sm:px-6 md:pt-3"
    >
      {/* Slim one-line strip on phone (< 768px) */}
      <div className="mx-auto flex w-full items-center justify-between gap-2 rounded-[12px] bg-caution-bg px-3 py-1 text-caution-fg md:hidden">
        <div className="flex min-w-0 items-center gap-1.5">
          <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
          <p className="truncate text-[13px] font-bold text-ink">Sample data</p>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-[10px] bg-card/85 px-3 text-[13px] font-bold text-ink hover:bg-card"
        >
          <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Dismiss</span>
        </button>
      </div>

      {/* Exact desktop/tablet banner (>= 768px) */}
      <div className="mx-auto hidden w-full max-w-[1144px] flex-wrap items-center justify-between gap-3 rounded-[16px] bg-caution-bg px-4 py-2.5 text-caution-fg md:flex">
        <div className="flex items-center gap-2.5">
          <Info className="h-5 w-5 shrink-0" aria-hidden="true" />
          <p className="type-body font-bold text-ink">
            {isDoctorDemo ? 'You are viewing sample doctor data' : 'You are viewing sample data'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/auth"
            className="inline-flex min-h-[48px] items-center justify-center rounded-[12px] bg-card px-4 type-caption font-bold text-ink no-underline hover:bg-canvas"
          >
            Sign in
          </Link>
          <button
            type="button"
            onClick={() => setDismissed(true)}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-[12px] bg-card/80 px-3.5 type-caption font-bold text-ink hover:bg-card"
          >
            <X className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Dismiss</span>
          </button>
        </div>
      </div>
    </div>
  );
}
