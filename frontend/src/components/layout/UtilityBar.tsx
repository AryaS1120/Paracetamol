import { Globe, HelpCircle, PhoneCall, Volume2, VolumeX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LANGUAGE_OPTIONS, useAppSettings } from '../../context/AppSettingsContext';
import { useDemoFamily } from '../../context/DemoFamilyContext';
import { useDoseLogs } from '../../context/DoseLogContext';
import { useSafetyCheck } from '../../context/SafetyCheckContext';
import { useSpeechFeedback } from '../../hooks/useSpeechFeedback';
import { buildNextDoseAndWarningSpeech } from '../../lib/speech';

interface UtilityBarProps {
  showBrand?: boolean;
  variant?: 'app' | 'landing';
}

export function UtilityBar({ showBrand = false, variant = 'app' }: UtilityBarProps) {
  const { language, openLanguage, openHelp, openEmergency } = useAppSettings();
  const { activeProfile } = useDemoFamily();
  const { getTodayStatesForProfile } = useDoseLogs();
  const { result: safetyResult } = useSafetyCheck();
  const {
    speakingId,
    notice,
    canFallbackToEnglish,
    speak,
    readFallbackInEnglish,
    dismissNotice,
  } = useSpeechFeedback();

  const currentLang =
    LANGUAGE_OPTIONS.find((item) => item.code === language) ?? LANGUAGE_OPTIONS[0];
  const isReading = speakingId === 'topbar-summary';

  const handleTopBarListen = () => {
    const states = getTodayStatesForProfile(activeProfile.id);
    const nextState =
      states.find(
        (s) => s.status === 'missed' || s.status === 'pending' || s.status === 'snoozed',
      ) ?? null;

    void speak('topbar-summary', (lang) =>
      buildNextDoseAndWarningSpeech(
        activeProfile.shortName,
        nextState?.dose ?? null,
        safetyResult,
        lang,
      ),
    );
  };

  const barSurfaceClass =
    variant === 'landing'
      ? 'min-h-[65px] rounded-[28px] md:rounded-full border border-ink/[0.08] bg-[#FBF7F0]/88 px-[14px] py-[12px] backdrop-blur-md shadow-[0_2px_16px_rgba(35,28,23,0.05)]'
      : 'rounded-[28px] border border-border-subtle bg-canvas px-3 py-2 sm:px-5';

  return (
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6 print:hidden">
      <div
        className={`mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 ${barSurfaceClass}`}
      >
        {showBrand ? (
          <Link
            to="/"
            className="inline-flex min-h-[48px] items-center gap-2.5 rounded-full pr-2 font-display text-[1.375rem] font-semibold tracking-[-0.02em] text-ink no-underline"
          >
            <span
              className="flex h-9 w-9 items-center justify-center rounded-full bg-primary type-caption font-bold text-on-primary"
              aria-hidden="true"
            >
              P
            </span>
            <span>Paracetamol</span>
          </Link>
        ) : (
          <Link
            to="/"
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full pr-2 font-display text-[1.375rem] font-semibold tracking-[-0.02em] text-ink no-underline md:hidden"
          >
            <span
              className="flex h-8 w-8 items-center justify-center rounded-full bg-primary type-caption font-bold text-on-primary"
              aria-hidden="true"
            >
              P
            </span>
            <span>Paracetamol</span>
          </Link>
        )}

        <div
          className="flex flex-wrap items-center gap-1.5 sm:gap-2"
          role="toolbar"
          aria-label="Quick help and safety controls"
        >
          <button
            type="button"
            onClick={openLanguage}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-border-subtle bg-card px-3.5 type-caption font-bold text-ink hover:bg-subtle"
          >
            <Globe className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>{currentLang.code === 'en' ? 'Language' : currentLang.nativeLabel}</span>
          </button>

          <button
            type="button"
            onClick={handleTopBarListen}
            aria-pressed={isReading}
            aria-label={isReading ? 'Stop reading next dose and warning' : 'Listen to next dose and warning'}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-border-subtle bg-card px-3.5 type-caption font-bold text-ink hover:bg-subtle"
          >
            {isReading ? (
              <VolumeX className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            )}
            <span>{isReading ? 'Stop' : 'Listen'}</span>
          </button>

          <button
            type="button"
            onClick={openHelp}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-border-subtle bg-card px-3.5 type-caption font-bold text-ink hover:bg-subtle"
          >
            <HelpCircle className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>Help</span>
          </button>

          <button
            type="button"
            onClick={openEmergency}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-danger-fg/30 bg-danger-bg px-4 type-caption font-bold text-danger-fg hover:bg-danger-bg/85"
          >
            <PhoneCall className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Emergency</span>
          </button>
        </div>
      </div>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="mx-auto mt-2 flex w-full max-w-6xl flex-wrap items-center justify-between gap-2.5 rounded-[20px] border border-border-subtle bg-subtle px-4 py-2.5 type-caption font-bold text-ink"
        >
          <span>{notice}</span>
          <div className="flex flex-wrap items-center gap-2">
            {canFallbackToEnglish && (
              <button
                type="button"
                onClick={() => void readFallbackInEnglish()}
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-canvas"
              >
                Read in English
              </button>
            )}
            <button
              type="button"
              onClick={dismissNotice}
              className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-muted hover:bg-card"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
