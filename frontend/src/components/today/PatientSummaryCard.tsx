import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useDemoFamily } from '../../context/DemoFamilyContext';

export function PatientSummaryCard() {
  const { activeProfile } = useDemoFamily();

  return (
    <section
      aria-label="Active patient summary"
      className="rounded-[28px] border border-border-subtle bg-card p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="type-heading text-ink">
              {activeProfile.fullName} ({activeProfile.shortName})
            </h2>
            <span className="inline-flex items-center rounded-full border border-caution-fg/25 bg-caution-bg px-3 py-1 type-caption font-bold text-caution-fg">
              Demo data
            </span>
          </div>

          <p className="type-caption text-muted">
            Age {activeProfile.age} · {activeProfile.roleLabel} · {activeProfile.city}
          </p>

          <div>
            {activeProfile.allergies.length > 0 ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-danger-fg/25 bg-danger-bg px-3.5 py-1.5 type-caption font-bold text-danger-fg">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Allergy: {activeProfile.allergies.join(', ')}</span>
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-unknown-bg px-3.5 py-1.5 type-caption font-bold text-unknown-fg">
                No known allergies recorded
              </span>
            )}
          </div>
        </div>

        <Link
          to="/app/profile"
          className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-canvas px-5 type-caption font-bold text-ink no-underline hover:bg-subtle"
        >
          View my health profile
        </Link>
      </div>
    </section>
  );
}
