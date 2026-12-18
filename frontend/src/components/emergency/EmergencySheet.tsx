import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CreditCard, PhoneCall } from 'lucide-react';
import { BottomSheet } from '../ui/BottomSheet';
import { useAppSettings } from '../../context/AppSettingsContext';

interface EmergencyService {
  number: '112' | '108';
  title: string;
  subtitle: string;
}

const EMERGENCY_SERVICES: EmergencyService[] = [
  {
    number: '112',
    title: 'Call 112 — National Emergency',
    subtitle: 'All-India emergency helpline (medical, police, fire)',
  },
  {
    number: '108',
    title: 'Call 108 — Ambulance',
    subtitle: 'Emergency medical ambulance response',
  },
];

export function EmergencySheet() {
  const { emergencyOpen, closeEmergency, announce } = useAppSettings();
  const [pendingService, setPendingService] = useState<EmergencyService | null>(null);

  useEffect(() => {
    if (!emergencyOpen) {
      setPendingService(null);
    }
  }, [emergencyOpen]);

  const handleSelectService = (service: EmergencyService) => {
    setPendingService(service);
    announce(`Confirm calling ${service.number} before dialling.`);
  };

  const handleCancelConfirm = () => {
    setPendingService(null);
    announce('Call cancelled.');
  };

  return (
    <BottomSheet
      open={emergencyOpen}
      onClose={closeEmergency}
      title="Emergency help"
      description="Works without sign-in. Tap a number, then confirm to place the call."
    >
      <div className="space-y-5">
        <div
          className="flex items-start gap-3 rounded-2xl border border-danger-fg/25 bg-danger-bg p-4 text-danger-fg"
          role="note"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p className="text-sm font-bold leading-snug">
            Paracetamol is not an ambulance service. In a medical emergency, call 112 or 108 first.
          </p>
        </div>

        <section aria-labelledby="emergency-call-heading" className="space-y-3">
          <h3 id="emergency-call-heading" className="font-display text-lg font-semibold text-ink">
            Emergency numbers (India)
          </h3>

          {pendingService ? (
            <div
              role="alert"
              className="rounded-[24px] border-2 border-danger-fg bg-danger-bg p-4 space-y-4"
            >
              <div className="flex items-start gap-2.5 text-danger-fg">
                <PhoneCall className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="text-base font-bold">
                    Confirm call to {pendingService.number}?
                  </p>
                  <p className="mt-0.5 text-sm text-ink">
                    {pendingService.title}. This will open your phone dialler.
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <a
                  href={`tel:${pendingService.number}`}
                  className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-full bg-danger-fg px-5 text-base font-bold text-on-primary no-underline hover:opacity-95"
                >
                  <PhoneCall className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>Yes, call {pendingService.number} now</span>
                </a>
                <button
                  type="button"
                  onClick={handleCancelConfirm}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 text-base font-bold text-ink hover:bg-subtle"
                >
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="grid gap-3">
              {EMERGENCY_SERVICES.map((service) => (
                <button
                  key={service.number}
                  type="button"
                  onClick={() => handleSelectService(service)}
                  className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[20px] border border-danger-fg/30 bg-card px-4 py-3.5 text-left hover:bg-danger-bg/50"
                >
                  <span className="flex items-center gap-3">
                    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-danger-bg text-danger-fg">
                      <PhoneCall className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <span>
                      <span className="block text-base font-bold text-ink">{service.title}</span>
                      <span className="block text-xs text-muted">{service.subtitle}</span>
                    </span>
                  </span>
                  <span className="shrink-0 rounded-full bg-danger-bg px-3 py-1 text-sm font-bold text-danger-fg">
                    Tap to confirm
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        <div className="border-t border-border-subtle pt-4">
          <Link
            to="/card"
            onClick={closeEmergency}
            className="inline-flex min-h-[56px] w-full items-center justify-center gap-2 rounded-full border border-border-subtle bg-canvas px-5 text-base font-bold text-ink no-underline hover:bg-subtle"
          >
            <CreditCard className="h-5 w-5 text-primary" aria-hidden="true" />
            <span>Open Emergency health card</span>
          </Link>
        </div>
      </div>
    </BottomSheet>
  );
}
