import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Droplets,
  HeartPulse,
  Phone,
  Pill,
  Printer,
  ShieldAlert,
  UserRound,
} from 'lucide-react';
import { useDemoFamily } from '../context/DemoFamilyContext';

export function EmergencyCardPage() {
  const { activeProfile } = useDemoFamily();

  return (
    <section aria-labelledby="card-heading" className="space-y-6">
      <div className="print:hidden flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-caution-fg/25 bg-caution-bg px-3 py-1 text-xs font-bold text-caution-fg">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Demo data</span>
          </div>
          <h1 id="card-heading" className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
            Emergency health card
          </h1>
          <p className="mt-1 text-base text-muted">
            Show this card to a doctor, paramedic, or pharmacist in an emergency. Works without sign-in.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[56px] items-center gap-2 rounded-full bg-primary px-6 text-base font-bold text-on-primary hover:bg-primary-hover"
          >
            <Printer className="h-5 w-5" aria-hidden="true" />
            <span>Print</span>
          </button>
          <Link
            to="/profile"
            className="inline-flex min-h-[56px] items-center gap-2 rounded-full border border-border-subtle bg-card px-5 text-base font-bold text-ink no-underline hover:bg-subtle"
          >
            <span>Edit in health profile</span>
          </Link>
        </div>
      </div>

      <article className="rounded-[24px] border-2 border-danger-fg/30 bg-card p-6 shadow-card space-y-5 print:border-ink print:shadow-none">
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border-subtle pb-4">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-danger-bg text-danger-fg">
              <UserRound className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-wide text-danger-fg">
                Paracetamol Emergency Health Card · Demo data
              </p>
              <h2 className="font-display text-2xl font-semibold text-ink">
                {activeProfile.fullName} ({activeProfile.shortName})
              </h2>
              <p className="text-sm text-muted">
                Age {activeProfile.age} · {activeProfile.city} · Weight {activeProfile.weightKg}
              </p>
            </div>
          </div>

          <div className="inline-flex items-center gap-2 rounded-full border border-danger-fg/30 bg-danger-bg px-4 py-2 text-base font-bold text-danger-fg">
            <Droplets className="h-5 w-5" aria-hidden="true" />
            <span>Blood group: {activeProfile.bloodGroup}</span>
          </div>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-danger-fg">
              <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              <span>Allergies</span>
            </h3>
            {activeProfile.allergies.length > 0 ? (
              <ul className="mt-2 space-y-1.5">
                {activeProfile.allergies.map((allergy) => (
                  <li
                    key={allergy}
                    className="rounded-2xl bg-danger-bg px-3.5 py-2.5 text-sm font-bold text-danger-fg"
                  >
                    {allergy}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 rounded-2xl bg-unknown-bg px-3.5 py-2.5 text-sm font-bold text-unknown-fg">
                No known allergies recorded
              </p>
            )}
          </div>

          <div>
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <HeartPulse className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Health conditions</span>
            </h3>
            <ul className="mt-2 list-disc pl-5 text-sm text-ink space-y-1">
              {activeProfile.conditions.map((condition) => (
                <li key={condition}>{condition}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <Pill className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Current medicines</span>
            </h3>
            <ul className="mt-2 list-disc pl-5 text-sm text-ink space-y-1">
              {activeProfile.currentMedicines.map((med) => (
                <li key={med}>{med}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="flex items-center gap-2 font-display text-lg font-semibold text-ink">
              <Activity className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Kidney &amp; liver notes</span>
            </h3>
            <p className="mt-2 text-sm text-ink">
              <strong>Kidney:</strong> {activeProfile.kidneyNotes}
            </p>
            <p className="mt-1 text-sm text-ink">
              <strong>Liver:</strong> {activeProfile.liverNotes}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-border-subtle bg-canvas p-4">
          <h3 className="flex items-center gap-2 font-display text-base font-semibold text-ink">
            <Phone className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Emergency contact</span>
          </h3>
          <p className="mt-1 text-base font-bold text-ink">
            {activeProfile.emergencyContactName} ({activeProfile.emergencyContactRelation}) —{' '}
            {activeProfile.emergencyContactPhone}
          </p>
        </div>

        <p className="text-xs text-muted">
          In a real account, you choose which fields appear on your Emergency Health Card.
        </p>
      </article>
    </section>
  );
}
