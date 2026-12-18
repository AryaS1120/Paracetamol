import { useEffect, useState } from 'react';
import { Globe, HelpCircle, PhoneCall, Volume2, VolumeX } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LANGUAGE_OPTIONS, useAppSettings } from '../../context/AppSettingsContext';
import { speakHumanText } from '../../lib/speech';

interface UtilityBarProps {
  showBrand?: boolean;
}

export function UtilityBar({ showBrand = false }: UtilityBarProps) {
  const { language, openLanguage, openHelp, openEmergency, announce } = useAppSettings();
  const [isReading, setIsReading] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.addEventListener('voiceschanged', load);
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load);
  }, []);

  const currentLang =
    LANGUAGE_OPTIONS.find((item) => item.code === language) ?? LANGUAGE_OPTIONS[0];

  const handleListen = () => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      announce('Read-aloud is not supported in this browser.');
      return;
    }

    if (isReading) {
      window.speechSynthesis.cancel();
      setIsReading(false);
      announce('Stopped reading aloud.');
      return;
    }

    const mainEl = document.getElementById('main-content');
    const text =
      mainEl?.innerText?.trim().slice(0, 600) ||
      'Paracetamol medication safety and adherence assistant.';

    const outcome = speakHumanText({
      text,
      language,
      voices,
      fallbackToEnglish: true,
      onStart: (voiceName, usedFallback) => {
        setIsReading(true);
        announce(
          usedFallback
            ? `No ${currentLang.label} voice on this device. Reading with ${voiceName}.`
            : `Reading aloud using ${voiceName}.`,
        );
      },
      onEnd: () => setIsReading(false),
      onError: () => setIsReading(false),
    });

    if (!outcome.started) {
      announce(`No voice available on this device for ${currentLang.label}.`);
    }
  };

  return (
    <header className="sticky top-0 z-30 px-3 pt-3 sm:px-6 print:hidden">
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-2 rounded-[28px] border border-border-subtle bg-canvas px-3 py-2 sm:px-5">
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
            onClick={handleListen}
            aria-pressed={isReading}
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
    </header>
  );
}
