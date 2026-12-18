import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Droplets,
  HeartPulse,
  PhoneCall,
  Pill,
  ShieldAlert,
  UserRound,
} from 'lucide-react';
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

const DEMO_EMERGENCY_CARD = {
  patientName: 'Sunita Deshmukh (Aaji)',
  ageAndCity: '68 years · Pune',
  bloodGroup: 'B+',
  allergies: ['Penicillin (causes rash and swelling)'],
  conditions: ['Atrial fibrillation', 'High blood pressure'],
  medicines: ['Warfarin 2 mg (evening)', 'Amlodipine 5 mg (morning)', 'Dolo 650 (as needed)'],
  emergencyContactName: 'Rohan Deshmukh (Son)',
  emergencyContactPhone: '+91 98200 00000 (Demo number)',
};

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
            Paracetamol is not an ambulance service. If someone has chest pain, trouble
            breathing, or sudden weakness, call 112 or 108 right away.
          </p>
        </div>

        {/* Two-step confirm call controls */}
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

        {/* Emergency Health Card */}
        <section
          aria-labelledby="emergency-card-heading"
          className="rounded-[24px] border border-border-subtle bg-canvas p-4 sm:p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 id="emergency-card-heading" className="font-display text-lg font-semibold text-ink">
              Emergency health card
            </h3>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-caution-fg/25 bg-caution-bg px-3 py-1 text-xs font-bold text-caution-fg">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Demo data</span>
            </span>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle pb-3">
            <div className="flex items-center gap-2.5">
              <UserRound className="h-5 w-5 text-primary shrink-0" aria-hidden="true" />
              <div>
                <p className="text-base font-bold text-ink">{DEMO_EMERGENCY_CARD.patientName}</p>
                <p className="text-xs text-muted">{DEMO_EMERGENCY_CARD.ageAndCity}</p>
              </div>
            </div>
            <div className="inline-flex items-center gap-1.5 rounded-full bg-card border border-border-subtle px-3 py-1 text-sm font-bold text-ink">
              <Droplets className="h-4 w-4 text-danger-fg" aria-hidden="true" />
              <span>Blood group: {DEMO_EMERGENCY_CARD.bloodGroup}</span>
            </div>
          </div>

          <dl className="space-y-3 text-sm">
            <div>
              <dt className="flex items-center gap-1.5 font-bold text-danger-fg">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Allergies</span>
              </dt>
              <dd className="mt-1 rounded-xl bg-danger-bg px-3 py-2 font-bold text-danger-fg">
                {DEMO_EMERGENCY_CARD.allergies.join(', ')}
              </dd>
            </div>

            <div>
              <dt className="flex items-center gap-1.5 font-bold text-ink">
                <HeartPulse className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Health conditions</span>
              </dt>
              <dd className="mt-1 text-muted">{DEMO_EMERGENCY_CARD.conditions.join(' · ')}</dd>
            </div>

            <div>
              <dt className="flex items-center gap-1.5 font-bold text-ink">
                <Pill className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Current medicines</span>
              </dt>
              <dd className="mt-1 text-muted">
                <ul className="list-disc pl-5 space-y-0.5">
                  {DEMO_EMERGENCY_CARD.medicines.map((med) => (
                    <li key={med}>{med}</li>
                  ))}
                </ul>
              </dd>
            </div>

            <div className="border-t border-border-subtle pt-3">
              <dt className="font-bold text-ink">Emergency contact</dt>
              <dd className="mt-0.5 text-muted">
                {DEMO_EMERGENCY_CARD.emergencyContactName} — {DEMO_EMERGENCY_CARD.emergencyContactPhone}
              </dd>
            </div>
          </dl>

          <p className="text-xs text-muted">
            When you create an account, you choose which fields are shown on this card.
          </p>
        </section>
      </div>
    </BottomSheet>
  );
}
