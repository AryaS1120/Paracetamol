import { Link } from 'react-router-dom';
import { CreditCard, UserRound } from 'lucide-react';
import { UtilityBar } from '../components/layout/UtilityBar';
import { UtilitySheets } from '../components/layout/UtilitySheets';
import { PatientSummaryCard } from '../components/today/PatientSummaryCard';
import { useAppSettings } from '../context/AppSettingsContext';

export function StepPlaceholderPage({
  title,
  stepLabel,
  summary,
}: {
  title: string;
  stepLabel: string;
  summary: string;
}) {
  return (
    <section className="space-y-4">
      <div className="inline-flex items-center rounded-full bg-unknown-bg px-3.5 py-1.5 text-xs font-bold text-unknown-fg">
        {stepLabel}
      </div>
      <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl">{title}</h1>
      <div className="rounded-[24px] border border-border-subtle bg-card p-6 shadow-card">
        <p className="text-base text-muted">{summary}</p>
      </div>
    </section>
  );
}

export function TodayStubPage() {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl">Today</h1>
        <p className="mt-1 text-base text-muted">
          Your daily medicine path and patient summary.
        </p>
      </div>

      <PatientSummaryCard />

      <div className="rounded-[24px] border border-border-subtle bg-card p-6 shadow-card space-y-2">
        <span className="inline-flex items-center rounded-full bg-unknown-bg px-3 py-1 text-xs font-bold text-unknown-fg">
          Scheduled for Step 3
        </span>
        <p className="text-base text-muted">
          The Today day path timeline (morning to night doses, I took it, Snooze, Skip with Undo)
          will be built in Step 3.
        </p>
      </div>
    </section>
  );
}

export function AllStubPage() {
  return (
    <section className="space-y-6">
      <div>
        <h1 className="font-display text-3xl font-semibold text-ink sm:text-4xl">All</h1>
        <p className="mt-1 text-base text-muted">
          Every feature in one place, never hidden.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Link
          to="/profile"
          className="flex min-h-[112px] items-start gap-4 rounded-[24px] border border-border-subtle bg-card p-5 shadow-card no-underline hover:bg-subtle/60"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-subtle text-primary">
            <UserRound className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">My health profile</h2>
            <p className="mt-1 text-sm text-muted">
              Blood group, allergies, conditions, weight, kidney and liver notes, and emergency contact.
            </p>
          </div>
        </Link>

        <Link
          to="/card"
          className="flex min-h-[112px] items-start gap-4 rounded-[24px] border border-border-subtle bg-card p-5 shadow-card no-underline hover:bg-subtle/60"
        >
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-danger-bg text-danger-fg">
            <CreditCard className="h-6 w-6" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display text-xl font-semibold text-ink">Emergency health card</h2>
            <p className="mt-1 text-sm text-muted">
              One-page emergency card with allergies, medicines, and Print button.
            </p>
          </div>
        </Link>
      </div>

      <div className="rounded-[24px] border border-border-subtle bg-card p-6 shadow-card space-y-2">
        <span className="inline-flex items-center rounded-full bg-unknown-bg px-3 py-1 text-xs font-bold text-unknown-fg">
          Full grouped tiles &amp; search in Step 4
        </span>
        <p className="text-base text-muted">
          All remaining grouped feature tiles and live search will be added in Step 4.
        </p>
      </div>
    </section>
  );
}

export function LandingStubPage() {
  const { enterGuestDemo, announcement } = useAppSettings();

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 focus:font-bold focus:text-on-primary"
      >
        Skip to main content
      </a>

      <UtilityBar showBrand />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="rounded-[24px] border border-border-subtle bg-card p-6 shadow-card sm:p-8">
          <p className="inline-flex rounded-full bg-subtle px-3.5 py-1 text-xs font-bold text-muted">
            Phase 1 · Full Landing built in Step 5
          </p>
          <h1 className="mt-4 font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl">
            Every medicine, <em className="italic text-primary">safely</em> on time.
          </h1>
          <p className="mt-3 max-w-2xl text-base text-muted">
            Know what to take now, whether it is safe, and who knows if you miss it.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link
              to="/today"
              onClick={enterGuestDemo}
              className="inline-flex min-h-[56px] items-center justify-center rounded-full bg-primary px-6 text-base font-bold text-on-primary no-underline hover:bg-primary-hover"
            >
              Open App Shell (Demo)
            </Link>
          </div>
        </div>
      </main>

      <UtilitySheets />
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}
