import { Link } from 'react-router-dom';
import { Printer, ShieldAlert } from 'lucide-react';
import { useDemoFamily } from '../context/DemoFamilyContext';
import { useAppSettings } from '../context/AppSettingsContext';
import { getTranslation } from '../i18n';

export function EmergencyCardPage() {
  const { activeProfile } = useDemoFamily();
  const { language } = useAppSettings();
  const t = getTranslation(language);

  return (
    <section aria-labelledby="card-heading" className="space-y-8">
      <div className="print:hidden flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 id="card-heading" className="type-display text-ink">
            {t.emergency.cardPageTitle}
          </h1>
          <p className="max-w-[60ch] type-body text-muted">{t.emergency.cardPageSubtitle}</p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex min-h-[56px] items-center gap-2 rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover"
          >
            <Printer className="h-5 w-5" aria-hidden="true" />
            <span>{t.emergency.printButton}</span>
          </button>
          <Link
            to="/app/profile"
            className="inline-flex min-h-[56px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-body font-bold text-ink no-underline hover:bg-subtle"
          >
            {t.emergency.openProfileButton}
          </Link>
        </div>
      </div>

      <article className="space-y-6 rounded-[28px] border-2 border-danger-fg/35 bg-card p-6 sm:p-8 print:border-ink">
        {!t.safetyTranslationReviewed && language !== 'en' && (
          <div
            role="note"
            className="rounded-[16px] border border-caution-fg/30 bg-caution-bg px-4 py-2.5 type-caption font-bold text-caution-fg"
          >
            {t.draftTranslationNotice}
          </div>
        )}

        <div className="hidden print:block rounded-[16px] border border-ink px-4 py-2 type-caption font-bold text-ink">
          {t.emergency.printDemoNotice}
        </div>

        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border-subtle pb-5">
          <div>
            <p className="type-caption font-bold text-danger-fg">{t.emergency.cardHeaderTag}</p>
            <h2 className="mt-1 type-heading text-ink">
              {activeProfile.fullName} ({activeProfile.shortName})
            </h2>
            <p className="mt-1 type-caption text-muted">
              {[
                activeProfile.age > 0 ? t.today.ageLabel(activeProfile.age) : null,
                activeProfile.city || null,
                activeProfile.weightKg || null,
              ]
                .filter(Boolean)
                .join(' · ') || 'Profile details not yet recorded'}
            </p>
          </div>

          <div className="inline-flex items-center rounded-full border border-danger-fg/30 bg-danger-bg px-4 py-2 type-body font-bold text-danger-fg">
            {t.emergency.bloodGroupLabel} {activeProfile.bloodGroup || 'Not set'}
          </div>
        </div>

        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <h3 className="flex items-center gap-1.5 type-heading text-danger-fg">
              <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{t.emergency.allergiesHeading}</span>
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
                {t.emergency.noAllergies}
              </p>
            )}
          </div>

          <div>
            <h3 className="type-heading text-ink">{t.emergency.conditionsHeading}</h3>
            <ul className="mt-2.5 list-disc space-y-1 pl-5 type-body text-ink">
              {activeProfile.conditions.map((condition) => (
                <li key={condition}>{condition}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="type-heading text-ink">{t.emergency.medicinesHeading}</h3>
            <ul className="mt-2.5 list-disc space-y-1 pl-5 type-body text-ink">
              {activeProfile.currentMedicines.map((med) => (
                <li key={med}>{med}</li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="type-heading text-ink">{t.emergency.kidneyLiverHeading}</h3>
            <p className="mt-2.5 type-body text-ink">
              <strong>{t.emergency.kidneyLabel}:</strong> {activeProfile.kidneyNotes}
            </p>
            <p className="mt-1 type-body text-ink">
              <strong>{t.emergency.liverLabel}:</strong> {activeProfile.liverNotes}
            </p>
          </div>
        </div>

        <div className="rounded-[20px] border border-border-subtle bg-canvas p-5">
          <h3 className="type-caption font-bold text-muted">{t.emergency.contactHeading}</h3>
          <p className="mt-1 type-body font-bold text-ink">
            {activeProfile.emergencyContactName} ({activeProfile.emergencyContactRelation}) —{' '}
            {activeProfile.emergencyContactPhone}
          </p>
        </div>

        <p className="max-w-[62ch] type-caption text-muted">{t.emergency.footerNote}</p>
      </article>
    </section>
  );
}
