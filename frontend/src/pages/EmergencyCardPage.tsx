import { Link } from 'react-router-dom';
import { Printer, ShieldAlert } from 'lucide-react';
import { useDemoFamily } from '../context/DemoFamilyContext';

export function EmergencyCardPage() {
  const { activeProfile } = useDemoFamily();

  return (
    <section aria-labelledby="card-heading" className="space-y-8">
      <div className="print:hidden flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 id="card-heading" className="type-display text-ink">
            Emergency health card
          </h1>
          <p className="max-w-[60ch] type-body text-muted">
            Show this page to a doctor, paramedic, or pharmacist in an emergency. Works without sign-in.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[56px] items-center gap-2 rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover"
          >
            <Printer className="h-5 w-5" aria-hidden="true" />
            <span>Print this card</span>
          </button>
          <Link
            to="/app/profile"
            className="inline-flex min-h-[56px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-body font-bold text-ink no-underline hover:bg-subtle"
          >
            Open health profile
          </Link>
        </div>
      </div>

      <article className="space-y-6 rounded-[28px] border-2 border-danger-fg/35 bg-card p-6 sm:p-8 print:border-ink">
        <div className="hidden print:block rounded-[16px] border border-ink px-4 py-2 type-caption font-bold text-ink">
          Demo data — sample record for preview only, not a real medical document.
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-5">
          <div>
            <p className="type-caption font-bold text-danger-fg">
              Paracetamol Emergency Health Card · Demo data
            </p>
            <h2 className="mt-1 type-heading text-ink">
              {activeProfile.fullName} ({activeProfile.shortName})
            </h2>
            <p className="mt-1 type-caption text-muted">
              Age {activeProfile.age} · {activeProfile.city} · Weight {activeProfile.weightKg}
            </p>
          </div>

          <div className="inline-flex items-center rounded-full border border-danger-fg/30 bg-danger-bg px-4 py-2 type-body font-bold text-danger-fg">
            Blood group {activeProfile.bloodGroup}
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <h3 className="flex items-center gap-1.5 type-heading text-danger-fg">
              <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>Allergies</span>
            </h3>
            {activeProfile.allergies.length > 0 ? (
              <ul className="mt-2.5 space-y-2">
                {activeProfile.allergies.map((allergy) => (
                  <li
                    key={allergy}
                    className="rounded-[16px] bg-danger-bg px-4 py-2.5 type-body font-bold text-danger-fg"
                  >
                    {allergy}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2.5 rounded-[16px] bg-unknown-bg px-4 py-2.5 type-body font-bold text-unknown-fg">
                No known allergies recorded
              </p>
            )}
          </div>

          <div>
            <h3 className="type-heading text-ink">Health conditions</h3>
            <ul className="mt-2.5 list-disc space-y-1 pl-5 type-body text-ink">
              {activeProfile.conditions.map((condition) => (
                <li key={condition}>{condition}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="type-heading text-ink">Current medicines</h3>
            <ul className="mt-2.5 list-disc space-y-1 pl-5 type-body text-ink">
              {activeProfile.currentMedicines.map((med) => (
                <li key={med}>{med}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="type-heading text-ink">Kidney and liver notes</h3>
            <p className="mt-2.5 type-body text-ink">
              <strong>Kidney:</strong> {activeProfile.kidneyNotes}
            </p>
            <p className="mt-1 type-body text-ink">
              <strong>Liver:</strong> {activeProfile.liverNotes}
            </p>
          </div>
        </div>

        <div className="rounded-[20px] border border-border-subtle bg-canvas p-5">
          <h3 className="type-caption font-bold text-muted">Emergency contact</h3>
          <p className="mt-1 type-body font-bold text-ink">
            {activeProfile.emergencyContactName} ({activeProfile.emergencyContactRelation}) —{' '}
            {activeProfile.emergencyContactPhone}
          </p>
        </div>

        <p className="max-w-[62ch] type-caption text-muted">
          In a real account, you decide which fields appear on your Emergency health card.
        </p>
      </article>
    </section>
  );
}
