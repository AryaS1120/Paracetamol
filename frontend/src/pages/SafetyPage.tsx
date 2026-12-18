import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  HelpCircle,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { useDemoFamily } from '../context/DemoFamilyContext';
import {
  checkMedicinesSafety,
  type ReasonSeverity,
  type SafetyCheckResponse,
  type SafetyStatus,
} from '../lib/safetyApi';

function statusPalette(status: SafetyStatus | ReasonSeverity) {
  if (status === 'red') {
    return {
      card: 'border-danger-fg/35 bg-danger-bg text-danger-fg',
      badge: 'border-danger-fg/30 bg-card text-danger-fg',
      label: 'Red — Stop and check',
      Icon: ShieldAlert,
    };
  }
  if (status === 'yellow') {
    return {
      card: 'border-caution-fg/35 bg-caution-bg text-caution-fg',
      badge: 'border-caution-fg/30 bg-card text-caution-fg',
      label: 'Yellow — Check first',
      Icon: AlertTriangle,
    };
  }
  if (status === 'green') {
    return {
      card: 'border-safe-fg/35 bg-safe-bg text-safe-fg',
      badge: 'border-safe-fg/30 bg-card text-safe-fg',
      label: 'Green — Checked',
      Icon: Check,
    };
  }
  return {
    card: 'border-unknown-fg/30 bg-unknown-bg text-unknown-fg',
    badge: 'border-unknown-fg/25 bg-card text-unknown-fg',
    label: 'Grey — Could not check',
    Icon: HelpCircle,
  };
}

export function SafetyPage() {
  const { activeProfile } = useDemoFamily();
  const [result, setResult] = useState<SafetyCheckResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const medicineNamesKey = activeProfile.medicines.map((m) => m.name).join('|');
  const allergiesKey = activeProfile.allergies.join('|');

  const runCheck = useCallback(
    async (signal?: AbortSignal) => {
      setIsLoading(true);
      const medNames = activeProfile.medicines.map((m) => m.name);
      const response = await checkMedicinesSafety(medNames, activeProfile.allergies, signal);
      if (!signal?.aborted) {
        setResult(response);
        setIsLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeProfile.id, medicineNamesKey, allergiesKey],
  );

  useEffect(() => {
    const controller = new AbortController();
    void runCheck(controller.signal);
    return () => controller.abort();
  }, [runCheck]);

  const overall = result ? statusPalette(result.status) : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-display text-ink">Safety warnings</h1>
          <p className="mt-2 max-w-[60ch] type-body text-muted">
            Fixed safety rules check {activeProfile.shortName}&apos;s medicines and recorded
            allergies. AI never decides whether a medicine is safe.
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => void runCheck()}
            disabled={isLoading}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-ink hover:bg-subtle disabled:opacity-50"
          >
            <RefreshCw
              className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            <span>{isLoading ? 'Checking...' : 'Check again'}</span>
          </button>

          <Link
            to="/app/medicines"
            className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary px-5 type-caption font-bold text-on-primary no-underline hover:bg-primary-hover"
          >
            Add or edit medicines
          </Link>
        </div>
      </div>

      {/* Overall safety state banner */}
      {isLoading && !result ? (
        <section
          aria-live="polite"
          className="rounded-[28px] border border-unknown-fg/25 bg-unknown-bg p-6 text-unknown-fg"
        >
          <p className="type-body font-bold">Running fixed safety rules...</p>
        </section>
      ) : (
        result &&
        overall && (
          <section
            aria-label="Overall safety result"
            aria-live="polite"
            className={`rounded-[28px] border p-6 sm:p-7 space-y-3 ${overall.card}`}
          >
            <div className="flex flex-wrap items-center gap-2.5">
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1 type-caption font-bold ${overall.badge}`}
              >
                <overall.Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{overall.label}</span>
              </span>
              {!result.backendReachable && (
                <span className="inline-flex items-center rounded-full border border-unknown-fg/30 bg-card px-3 py-1 type-caption font-bold text-unknown-fg">
                  Safety server unreachable
                </span>
              )}
            </div>

            <h2 className="type-heading text-current">{result.message}</h2>
            <p className="max-w-[60ch] type-caption text-ink">
              Checked {activeProfile.medicines.length}{' '}
              {activeProfile.medicines.length === 1 ? 'medicine' : 'medicines'} and{' '}
              {activeProfile.allergies.length}{' '}
              {activeProfile.allergies.length === 1 ? 'allergy' : 'allergies'} for{' '}
              {activeProfile.shortName}.
            </p>
          </section>
        )
      )}

      {/* Detailed reasons */}
      {result && result.reasons.length > 0 && (
        <section aria-labelledby="findings-heading" className="space-y-4">
          <h2 id="findings-heading" className="type-heading text-ink">
            Details ({result.reasons.length})
          </h2>

          <div className="space-y-4">
            {result.reasons.map((reason, idx) => {
              const palette = statusPalette(reason.severity);
              return (
                <article
                  key={`${reason.type}-${reason.title}-${idx}`}
                  className={`rounded-[28px] border p-6 space-y-4 ${palette.card}`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 type-caption font-bold ${palette.badge}`}
                      >
                        <palette.Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{palette.label}</span>
                      </span>

                      {!reason.verified && (
                        <span className="inline-flex items-center rounded-full border border-current/30 bg-card px-3 py-1 type-caption font-bold text-ink">
                          Not yet verified
                        </span>
                      )}
                    </div>

                    {reason.medicines.length > 0 && (
                      <p className="type-caption font-bold text-ink">
                        {reason.medicines.join(' + ')}
                      </p>
                    )}
                  </div>

                  <h3 className="type-heading text-current">{reason.title}</h3>

                  <dl className="grid gap-3 rounded-[20px] border border-border-subtle bg-card p-5 text-ink">
                    <div>
                      <dt className="type-caption font-bold text-muted">What</dt>
                      <dd className="mt-0.5 max-w-[60ch] type-body">{reason.what}</dd>
                    </div>
                    <div>
                      <dt className="type-caption font-bold text-muted">Why</dt>
                      <dd className="mt-0.5 max-w-[60ch] type-body">{reason.why}</dd>
                    </div>
                    <div>
                      <dt className="type-caption font-bold text-muted">What to do</dt>
                      <dd className="mt-0.5 max-w-[60ch] type-body font-bold">
                        {reason.what_to_do}
                      </dd>
                    </div>
                    <div className="border-t border-border-subtle pt-3">
                      <dt className="type-caption font-bold text-muted">Source</dt>
                      <dd className="mt-0.5 type-caption text-muted">
                        {reason.source_link ? (
                          <a
                            href={reason.source_link}
                            target="_blank"
                            rel="noreferrer"
                            className="font-bold text-primary underline"
                          >
                            {reason.source_link}
                          </a>
                        ) : (
                          <span>Source link pending clinical verification</span>
                        )}
                      </dd>
                    </div>
                  </dl>
                </article>
              );
            })}
          </div>
        </section>
      )}

      {/* Checked medicines summary */}
      {result && result.resolved_medicines.length > 0 && (
        <section
          aria-labelledby="resolved-heading"
          className="rounded-[28px] border border-border-subtle bg-card p-6 space-y-4"
        >
          <h2 id="resolved-heading" className="type-heading text-ink">
            Medicines included in this check
          </h2>

          <ul className="divide-y divide-border-subtle">
            {result.resolved_medicines.map((med, idx) => (
              <li
                key={`${med.input_name}-${idx}`}
                className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
              >
                <span className="type-body font-bold text-ink">{med.input_name}</span>
                {med.known && med.ingredient ? (
                  <span className="rounded-full bg-subtle px-3 py-1 type-caption font-bold text-ink">
                    Ingredient: {med.ingredient}
                  </span>
                ) : (
                  <span className="rounded-full bg-unknown-bg px-3 py-1 type-caption font-bold text-unknown-fg">
                    Not in our checked list (grey)
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
