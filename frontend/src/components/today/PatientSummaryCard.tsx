import { Link } from 'react-router-dom';
import { AlertTriangle, ShieldAlert, UserRound } from 'lucide-react';
import { useDemoFamily } from '../../context/DemoFamilyContext';

export function PatientSummaryCard() {
  const { activeProfile } = useDemoFamily();

  return (
    <section
      aria-label="Active patient summary"
      className="rounded-[24px] border border-border-subtle bg-card p-5 shadow-card"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-subtle text-primary">
              <UserRound className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-display text-xl font-semibold text-ink">
                {activeProfile.fullName} ({activeProfile.shortName})
              </h2>
              <p className="text-sm text-muted">
                Age {activeProfile.age} · {activeProfile.roleLabel}
              </p>
            </div>
            <span className="inline-flex items-center gap-1 rounded-full border border-caution-fg/25 bg-caution-bg px-2.5 py-0.5 text-xs font-bold text-caution-fg">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Demo data</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            {activeProfile.allergies.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-danger-fg/25 bg-danger-bg px-3.5 py-1.5 text-sm font-bold text-danger-fg">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Allergy: {activeProfile.allergies.join(', ')}</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-unknown-bg px-3.5 py-1.5 text-sm font-bold text-unknown-fg">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>No known allergies recorded</span>
              </span>
            )}
          </div>
        </div>

        <Link
          to="/profile"
          className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-canvas px-5 text-sm font-bold text-ink no-underline hover:bg-subtle"
        >
          View my health profile
        </Link>
      </div>
    </section>
  );
}
