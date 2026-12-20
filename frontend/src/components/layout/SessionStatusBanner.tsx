import { Link } from 'react-router-dom';
import { AlertTriangle } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

/**
 * Displays a plain, non-alarming banner when a user's sign-in session expires
 * or when the account service (Supabase) is unreachable or slow.
 */
export function SessionStatusBanner() {
  const { sessionNotice, dismissSessionNotice } = useAuth();

  if (!sessionNotice) return null;

  return (
    <div
      role="alert"
      className="mx-auto mt-3 w-full max-w-4xl px-4 sm:px-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-caution-fg/35 bg-caution-bg px-4 py-3 text-caution-fg">
        <div className="flex items-start gap-2.5">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p className="type-caption font-bold text-ink">{sessionNotice}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to="/auth"
            onClick={dismissSessionNotice}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full bg-primary px-4 type-caption font-bold text-on-primary no-underline hover:bg-primary-hover"
          >
            Sign in
          </Link>
          <button
            type="button"
            onClick={dismissSessionNotice}
            className="inline-flex min-h-[44px] items-center justify-center rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-canvas"
          >
            Dismiss
          </button>
        </div>
      </div>
    </div>
  );
}
