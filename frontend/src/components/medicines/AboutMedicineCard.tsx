import { useState } from 'react';
import { BookOpen, ChevronDown, ChevronUp, RefreshCw } from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import {
  fetchMedicineInfo,
  MEDICINE_INFO_FAILURE_MESSAGE,
  MEDICINE_INFO_LABEL,
  type MedicineInfoResponse,
} from '../../lib/safetyApi';

interface AboutMedicineCardProps {
  medicineName: string;
  ingredient?: string | null;
}

/**
 * Purely informational "About this medicine" card written by AI.
 * Strictly labelled "AI-written general information" and intentionally has
 * zero access to SafetyCheckContext — it can never change a safety status.
 */
export function AboutMedicineCard({
  medicineName,
  ingredient,
}: AboutMedicineCardProps) {
  const { language } = useAppSettings();
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [info, setInfo] = useState<MedicineInfoResponse | null>(null);

  const apiLang: 'en' | 'hi' | 'mr' =
    language === 'hi' || language === 'mr' ? language : 'en';

  const loadInfo = async () => {
    setIsLoading(true);
    const res = await fetchMedicineInfo(medicineName, ingredient, apiLang);
    setInfo(res);
    setIsLoading(false);
  };

  const handleToggle = () => {
    if (!isOpen) {
      setIsOpen(true);
      if (!info || !info.ok) {
        void loadInfo();
      }
    } else {
      setIsOpen(false);
    }
  };

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-ink hover:bg-subtle"
      >
        <BookOpen className="h-4 w-4 text-primary" aria-hidden="true" />
        <span>About this medicine</span>
        {isOpen ? (
          <ChevronUp className="h-4 w-4 text-muted" aria-hidden="true" />
        ) : (
          <ChevronDown className="h-4 w-4 text-muted" aria-hidden="true" />
        )}
      </button>

      {isOpen && (
        <div
          role="region"
          aria-label={`About ${medicineName}`}
          className="rounded-[24px] border border-border-subtle bg-subtle p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center rounded-full border border-primary/30 bg-card px-3 py-1 type-caption font-bold text-primary">
              {MEDICINE_INFO_LABEL}
            </span>
            <span className="type-caption text-muted">
              Cannot change your safety check status
            </span>
          </div>

          {isLoading ? (
            <p className="type-body text-muted">
              Loading plain-language notes for {medicineName}...
            </p>
          ) : info && info.ok ? (
            <dl className="grid gap-3 rounded-[20px] border border-border-subtle bg-card p-4 text-ink">
              <div>
                <dt className="type-caption font-bold text-muted">Purpose</dt>
                <dd className="mt-0.5 max-w-[60ch] type-body">{info.purpose}</dd>
              </div>
              <div>
                <dt className="type-caption font-bold text-muted">Common side effects</dt>
                <dd className="mt-0.5 max-w-[60ch] type-body">{info.common_side_effects}</dd>
              </div>
              <div>
                <dt className="type-caption font-bold text-muted">Food timing</dt>
                <dd className="mt-0.5 max-w-[60ch] type-body">{info.food_timing}</dd>
              </div>
            </dl>
          ) : (
            <div className="space-y-3 rounded-[20px] border border-unknown-fg/25 bg-unknown-bg p-4 text-unknown-fg">
              <p className="max-w-[60ch] type-body font-bold">
                {info?.error || MEDICINE_INFO_FAILURE_MESSAGE}
              </p>
              <button
                type="button"
                onClick={() => void loadInfo()}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-canvas"
              >
                <RefreshCw className="h-4 w-4" aria-hidden="true" />
                <span>Try again</span>
              </button>
            </div>
          )}

          <p className="max-w-[60ch] type-caption text-muted">
            {info?.disclaimer ||
              'General information only. This can never change your safety check result and is not medical advice.'}
          </p>
        </div>
      )}
    </div>
  );
}
