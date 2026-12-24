import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, PhoneCall } from 'lucide-react';
import { BottomSheet } from '../ui/BottomSheet';
import { useAppSettings } from '../../context/AppSettingsContext';
import { getTranslation } from '../../i18n';

interface EmergencyService {
  number: '112' | '108' | '104' | '14416';
  title: string;
  subtitle: string;
  group: 'emergency' | 'helpline';
}

export function EmergencySheet() {
  const { language, emergencyOpen, closeEmergency, announce } = useAppSettings();
  const [pendingService, setPendingService] = useState<EmergencyService | null>(null);
  const t = getTranslation(language);

  const emergencyServices: EmergencyService[] = [
    {
      number: '112',
      title: t.emergency.service112Title,
      subtitle: t.emergency.service112Subtitle,
      group: 'emergency',
    },
    {
      number: '108',
      title: t.emergency.service108Title,
      subtitle: t.emergency.service108Subtitle,
      group: 'emergency',
    },
  ];

  const healthHelplines: EmergencyService[] = [
    {
      number: '104',
      title: t.emergency.service104Title,
      subtitle: t.emergency.service104Subtitle,
      group: 'helpline',
    },
    {
      number: '14416',
      title: t.emergency.service14416Title,
      subtitle: t.emergency.service14416Subtitle,
      group: 'helpline',
    },
  ];

  useEffect(() => {
    if (!emergencyOpen) {
      setPendingService(null);
    }
  }, [emergencyOpen]);

  const handleSelectService = (service: EmergencyService) => {
    setPendingService(service);
    announce(t.emergency.confirmCallHeading(service.number));
  };

  const handleCancelConfirm = () => {
    setPendingService(null);
    announce(t.emergency.cancelButton);
  };

  return (
    <BottomSheet
      open={emergencyOpen}
      onClose={closeEmergency}
      title={t.emergency.sheetTitle}
      description={t.emergency.sheetDescription}
    >
      <div className="space-y-5">
        <div
          className="flex items-start gap-3 rounded-[20px] border border-danger-fg/25 bg-danger-bg p-4 text-danger-fg"
          role="note"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <p className="type-caption font-bold">{t.emergency.notAmbulanceNotice}</p>
        </div>

        <section aria-labelledby="emergency-call-heading" className="space-y-3">
          <h3 id="emergency-call-heading" className="type-heading text-ink">
            {t.emergency.numbersHeading}
          </h3>

          {pendingService ? (
            <div
              role="alert"
              className="space-y-4 rounded-[28px] border-2 border-danger-fg bg-danger-bg p-5"
            >
              <div className="flex items-start gap-2.5 text-danger-fg">
                <PhoneCall className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                <div>
                  <p className="type-body font-bold">
                    {t.emergency.confirmCallHeading(pendingService.number)}
                  </p>
                  <p className="mt-0.5 type-caption text-ink">
                    {t.emergency.confirmCallBody(pendingService.title)}
                  </p>
                </div>
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row">
                <a
                  href={`tel:${pendingService.number}`}
                  className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-full bg-danger-fg px-5 type-body font-bold text-on-primary no-underline hover:opacity-95"
                >
                  <PhoneCall className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>{t.emergency.callNowButton(pendingService.number)}</span>
                </a>
                <button
                  type="button"
                  onClick={handleCancelConfirm}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-body font-bold text-ink hover:bg-subtle"
                >
                  {t.emergency.cancelButton}
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid gap-3">
                {emergencyServices.map((service) => (
                  <button
                    key={service.number}
                    type="button"
                    onClick={() => handleSelectService(service)}
                    className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[24px] border border-danger-fg/30 bg-card px-4 py-3.5 text-left hover:bg-danger-bg/50"
                  >
                    <span className="flex items-center gap-3">
                      <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-danger-bg text-danger-fg">
                        <PhoneCall className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span>
                        <span className="block type-body font-bold text-ink">{service.title}</span>
                        <span className="block type-caption text-muted">{service.subtitle}</span>
                      </span>
                    </span>
                    <span className="shrink-0 rounded-full bg-danger-bg px-3 py-1 type-caption font-bold text-danger-fg">
                      {t.emergency.confirmTapLabel}
                    </span>
                  </button>
                ))}
              </div>

              <div className="space-y-3 border-t border-border-subtle pt-4">
                <h4 className="type-caption font-bold text-ink">
                  {t.emergency.healthHelplinesHeading}
                </h4>
                <div className="grid gap-3">
                  {healthHelplines.map((service) => (
                    <button
                      key={service.number}
                      type="button"
                      onClick={() => handleSelectService(service)}
                      className="flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[24px] border border-border-subtle bg-card px-4 py-3.5 text-left hover:bg-subtle"
                    >
                      <span className="flex items-center gap-3">
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-subtle text-primary">
                          <PhoneCall className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <span>
                          <span className="block type-body font-bold text-ink">{service.title}</span>
                          <span className="block type-caption text-muted">{service.subtitle}</span>
                        </span>
                      </span>
                      <span className="shrink-0 rounded-full border border-border-subtle bg-canvas px-3 py-1 type-caption font-bold text-ink">
                        {t.emergency.confirmTapLabel}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </section>

        <div className="border-t border-border-subtle pt-4">
          <Link
            to="/app/card"
            onClick={closeEmergency}
            className="inline-flex min-h-[56px] w-full items-center justify-center rounded-full border border-border-subtle bg-canvas px-5 type-body font-bold text-ink no-underline hover:bg-subtle"
          >
            {t.emergency.openCardButton}
          </Link>
        </div>
      </div>
    </BottomSheet>
  );
}
