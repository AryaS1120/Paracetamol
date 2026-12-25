import { Check, Contrast, Stethoscope, Type, User } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { BottomSheet } from '../ui/BottomSheet';
import { EmergencySheet } from '../emergency/EmergencySheet';
import { LANGUAGE_OPTIONS, useAppSettings } from '../../context/AppSettingsContext';
import { useAuth } from '../../context/AuthContext';

export function UtilitySheets() {
  const navigate = useNavigate();
  const { enterDoctorDemo, exitDoctorDemo } = useAuth();
  const {
    language,
    setLanguage,
    textSize,
    setTextSize,
    contrastMode,
    setContrastMode,
    enterGuestDemo,
    languageOpen,
    closeLanguage,
    helpOpen,
    closeHelp,
    demoChooserOpen,
    closeDemoChooser,
    announce,
  } = useAppSettings();

  const handlePatientDemo = () => {
    exitDoctorDemo();
    enterGuestDemo();
    closeDemoChooser();
    navigate('/app/today');
  };

  const handleDoctorDemo = () => {
    enterDoctorDemo();
    closeDemoChooser();
    announce('Entered doctor demo with sample data.');
    navigate('/doctor');
  };

  return (
    <>
      <BottomSheet
        open={languageOpen}
        onClose={closeLanguage}
        title="Choose language"
        description="Medicine and brand names always stay untranslated for safety."
      >
        <div className="flex flex-col gap-2.5">
          {LANGUAGE_OPTIONS.map((option) => {
            const active = language === option.code;
            return (
              <button
                key={option.code}
                type="button"
                onClick={() => {
                  setLanguage(option.code);
                  closeLanguage();
                }}
                aria-pressed={active}
                className={[
                  'flex min-h-[56px] w-full items-center justify-between rounded-2xl border px-4 py-3 text-left',
                  active
                    ? 'border-primary bg-subtle text-ink'
                    : 'border-border-subtle bg-card text-ink hover:bg-subtle',
                ].join(' ')}
              >
                <div>
                  <div className="text-base font-bold">
                    {option.nativeLabel}{' '}
                    <span className="font-normal text-muted">({option.label})</span>
                  </div>
                  <div className="text-xs text-muted">{option.statusNote}</div>
                </div>
                {active && (
                  <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary text-on-primary">
                    <Check className="h-4 w-4" aria-hidden="true" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </BottomSheet>

      <BottomSheet
        open={helpOpen}
        onClose={closeHelp}
        title="Help & display settings"
        description="Adjust text size, turn on high-contrast mode, or learn how Paracetamol keeps you safe."
      >
        <div className="space-y-5">
          <div className="rounded-2xl border border-border-subtle bg-canvas p-4">
            <div className="flex items-center gap-2 font-bold text-ink">
              <Type className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Text size</span>
            </div>
            <p className="mt-1 text-sm text-muted">
              Choose the size that feels easiest to read.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setTextSize('normal')}
                aria-pressed={textSize === 'normal'}
                className={[
                  'min-h-[56px] rounded-full border px-4 text-base font-bold',
                  textSize === 'normal'
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-border-subtle bg-card text-ink hover:bg-subtle',
                ].join(' ')}
              >
                Standard (18px)
              </button>
              <button
                type="button"
                onClick={() => setTextSize('large')}
                aria-pressed={textSize === 'large'}
                className={[
                  'min-h-[56px] rounded-full border px-4 text-base font-bold',
                  textSize === 'large'
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-border-subtle bg-card text-ink hover:bg-subtle',
                ].join(' ')}
              >
                Large (22px)
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-border-subtle bg-canvas p-4">
            <div className="flex items-center gap-2 font-bold text-ink">
              <Contrast className="h-5 w-5 text-primary" aria-hidden="true" />
              <span>Display contrast</span>
            </div>
            <p className="mt-1 text-sm text-muted">
              High-contrast mode uses crisp white backgrounds, darker text, and stronger borders.
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setContrastMode('standard')}
                aria-pressed={contrastMode === 'standard'}
                className={[
                  'min-h-[56px] rounded-full border px-4 text-base font-bold',
                  contrastMode === 'standard'
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-border-subtle bg-card text-ink hover:bg-subtle',
                ].join(' ')}
              >
                Standard
              </button>
              <button
                type="button"
                onClick={() => setContrastMode('high')}
                aria-pressed={contrastMode === 'high'}
                className={[
                  'min-h-[56px] rounded-full border px-4 text-base font-bold',
                  contrastMode === 'high'
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-border-subtle bg-card text-ink hover:bg-subtle',
                ].join(' ')}
              >
                High contrast
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-border-subtle bg-canvas p-4 text-sm text-muted space-y-2">
            <p className="font-bold text-ink">Voice</p>
            <p>
              Read-aloud voices depend on your device and browser. Microsoft Edge often has more
              Indian-language voices than other browsers.
            </p>
          </div>

          <div className="rounded-2xl border border-border-subtle bg-canvas p-4 text-sm text-muted space-y-2">
            <p className="font-bold text-ink">How safety checks work</p>
            <p>
              Fixed medical rules decide safety warnings—never AI. If a medicine is unknown,
              Paracetamol shows a grey warning rather than saying it is safe.
            </p>
            <p>
              Paracetamol supports doctors and pharmacists and never replaces professional
              medical advice.
            </p>
          </div>
        </div>
      </BottomSheet>

      <BottomSheet
        open={demoChooserOpen}
        onClose={closeDemoChooser}
        title="Choose a demo"
        description="Explore sample data in this browser without signing in. Nothing is saved to a server."
      >
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={handlePatientDemo}
            className="flex min-h-[72px] w-full items-center gap-4 rounded-2xl border border-border-subtle bg-card px-4 py-3.5 text-left text-ink transition-colors hover:border-primary hover:bg-subtle"
          >
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-on-primary"
              aria-hidden="true"
            >
              <User className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <div className="text-base font-bold text-ink">Patient demo</div>
              <div className="text-sm text-muted">
                Daily doses, safety checks, family sharing, and emergency card.
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={handleDoctorDemo}
            className="flex min-h-[72px] w-full items-center gap-4 rounded-2xl border border-border-subtle bg-card px-4 py-3.5 text-left text-ink transition-colors hover:border-primary hover:bg-subtle"
          >
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-subtle text-primary"
              aria-hidden="true"
            >
              <Stethoscope className="h-6 w-6" />
            </span>
            <div className="min-w-0">
              <div className="text-base font-bold text-ink">Doctor demo</div>
              <div className="text-sm text-muted">
                Appointment requests, weekly availability, date overrides, and clinical tools.
              </div>
            </div>
          </button>
        </div>
      </BottomSheet>

      <EmergencySheet />
    </>
  );
}
