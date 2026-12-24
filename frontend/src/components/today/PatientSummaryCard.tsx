import { Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useDemoFamily } from '../../context/DemoFamilyContext';
import { useAppSettings } from '../../context/AppSettingsContext';
import { getTranslation } from '../../i18n';

export function PatientSummaryCard() {
  const { activeProfile } = useDemoFamily();
  const { language } = useAppSettings();
  const t = getTranslation(language);

  const metaLine = [
    activeProfile.age > 0 ? t.today.ageLabel(activeProfile.age) : null,
    activeProfile.roleLabel,
    activeProfile.city || null,
  ]
    .filter(Boolean)
    .join(' · ');

  return (
    <section
      aria-label="Active patient summary"
      className="glass-card p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="type-heading text-ink">
              {activeProfile.fullName} ({activeProfile.shortName})
            </h2>
          </div>

          {metaLine && <p className="type-caption text-muted">{metaLine}</p>}

          <div>
            {activeProfile.allergies.length > 0 ? (
              <span className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#E2E8E6] bg-card px-3.5 py-1.5 type-caption font-semibold text-[#102B2C]">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#B42318]" aria-hidden="true" />
                <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-[#B42318]" aria-hidden="true" />
                <span>
                  {t.today.allergyPrefix}: {activeProfile.allergies.join(', ')}
                </span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E2E8E6] bg-card px-3.5 py-1.5 type-caption font-medium text-[#3F5252]">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#667085]" aria-hidden="true" />
                <span>{t.today.noAllergies}</span>
              </span>
            )}
          </div>
        </div>

        <Link
          to="/app/profile"
          className="inline-flex min-h-[48px] items-center justify-center rounded-[12px] bg-subtle px-4 type-caption font-bold text-ink no-underline hover:bg-canvas"
        >
          {t.today.viewHealthProfile}
        </Link>
      </div>
    </section>
  );
}
