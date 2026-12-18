import { useNavigate } from 'react-router-dom';
import { UtilityBar } from '../components/layout/UtilityBar';
import { UtilitySheets } from '../components/layout/UtilitySheets';
import { useAuth } from '../context/AuthContext';
import { useAppSettings } from '../context/AppSettingsContext';

export function DoctorDashboardPage() {
  const navigate = useNavigate();
  const { profile, user, signOut } = useAuth();
  const { announcement } = useAppSettings();

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 type-caption font-bold text-on-primary"
      >
        Skip to main content
      </a>

      <UtilityBar showBrand />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-4xl px-4 py-10 sm:px-6 space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex rounded-full bg-subtle px-3.5 py-1 type-caption font-bold text-primary">
              Doctor workspace
            </span>
            <h1 className="mt-2 type-display text-ink">
              Welcome, {profile?.full_name || user?.email}
            </h1>
            <p className="mt-1 type-caption text-muted">
              Signed in as Doctor · {user?.email}
            </p>
          </div>

          <button
            type="button"
            onClick={() => void handleSignOut()}
            className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-ink hover:bg-subtle"
          >
            Sign out
          </button>
        </div>

        <section className="rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8 space-y-4">
          <h2 className="type-heading text-ink">No patient data is shared yet</h2>
          <p className="max-w-[62ch] type-body text-muted">
            Row Level Security is enabled on every patient table. Doctors cannot view any
            patient&apos;s profile, medicines, or dose logs until time-limited patient sharing and
            doctor verification are added in the next step of Phase 5A.
          </p>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-[28px] border border-border-subtle bg-subtle p-6 space-y-2">
            <h2 className="type-heading text-ink">Verification status</h2>
            <p className="type-body text-muted">
              Pending admin verification. Unapproved doctors are never shown in the public
              directory.
            </p>
          </div>

          <div className="rounded-[28px] border border-border-subtle bg-subtle p-6 space-y-2">
            <h2 className="type-heading text-ink">Upcoming doctor tools</h2>
            <p className="type-body text-muted">
              Availability slots, appointment requests, and read-only shared summaries arrive in
              Phase 5A-2.
            </p>
          </div>
        </section>
      </main>

      <UtilitySheets />
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}
