import { useCallback, useEffect, useState } from 'react';
import { Check, HelpCircle, RefreshCw, X } from 'lucide-react';
import { API_BASE_URL } from '../lib/apiConfig';
import type { SafetyStatus } from '../lib/safetyApi';

interface EvaluationCase {
  id: string;
  medicines: string[];
  allergies: string[];
  expected_status: SafetyStatus;
  actual_status: SafetyStatus;
  passed: boolean;
  note: string;
  response_ms: number;
}

interface EvaluationReport {
  total_cases: number;
  passed_cases: number;
  failed_cases: number;
  red_precision: number;
  red_recall: number;
  false_greens: number;
  unknown_grey_passed: number;
  unknown_grey_total: number;
  avg_response_ms: number;
  cases: EvaluationCase[];
}

function StatusChip({ status }: { status: SafetyStatus }) {
  const styles =
    status === 'red'
      ? 'bg-danger-bg text-danger-fg border-danger-fg/30'
      : status === 'yellow'
        ? 'bg-caution-bg text-caution-fg border-caution-fg/30'
        : status === 'green'
          ? 'bg-safe-bg text-safe-fg border-safe-fg/30'
          : 'bg-unknown-bg text-unknown-fg border-unknown-fg/25';

  return (
    <span className={`inline-flex rounded-full border px-2.5 py-0.5 type-caption font-bold uppercase ${styles}`}>
      {status}
    </span>
  );
}

export function TestingPage() {
  const [report, setReport] = useState<EvaluationReport | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorReason, setErrorReason] = useState<'unreachable' | 'slow' | null>(null);

  const loadEvaluation = useCallback(async () => {
    setIsLoading(true);
    setErrorReason(null);
    const controller = new AbortController();
    let timedOut = false;
    const timeoutId = window.setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, 8000);

    try {
      const res = await fetch(`${API_BASE_URL}/evaluation`, {
        signal: controller.signal,
      });
      if (!res.ok) {
        setReport(null);
        setErrorReason('unreachable');
      } else {
        const data = (await res.json()) as EvaluationReport;
        setReport(data);
      }
    } catch {
      setReport(null);
      setErrorReason(timedOut ? 'slow' : 'unreachable');
    } finally {
      window.clearTimeout(timeoutId);
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEvaluation();
  }, [loadEvaluation]);

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-display text-ink">How we tested</h1>
          <p className="mt-2 max-w-[62ch] type-body text-muted">
            Real test results from running <code className="font-bold">backend/tests/cases.csv</code>{' '}
            directly against the deterministic safety rules engine. No invented numbers.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadEvaluation()}
          disabled={isLoading}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-ink hover:bg-subtle disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>{isLoading ? 'Running tests...' : 'Run tests again'}</span>
        </button>
      </div>

      {/* Live results or unreachable grey notice */}
      {isLoading && !report ? (
        <section className="rounded-[28px] border border-unknown-fg/25 bg-unknown-bg p-6 text-unknown-fg">
          <p className="type-body font-bold">Running evaluation cases against the safety engine...</p>
        </section>
      ) : errorReason || !report ? (
        <section
          role="alert"
          className="flex items-start gap-3 rounded-[28px] border border-unknown-fg/30 bg-unknown-bg p-6 text-unknown-fg"
        >
          <HelpCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="type-heading text-current">
              {errorReason === 'slow'
                ? 'The connection is slow right now'
                : 'We could not load live test results'}
            </h2>
            <p className="max-w-[60ch] type-body text-ink">
              {errorReason === 'slow'
                ? 'The safety server took too long to respond. Wait a moment and tap "Run tests again".'
                : 'The safety service could not be reached right now. Check your internet connection or try again in a moment.'}
            </p>
          </div>
        </section>
      ) : (
        <>
          {/* Summary metrics */}
          <section aria-labelledby="metrics-heading" className="space-y-4">
            <h2 id="metrics-heading" className="type-heading text-ink">
              Measured summary ({report.passed_cases} of {report.total_cases} passed)
            </h2>

            <dl className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <div className="rounded-[28px] border border-border-subtle bg-card p-5">
                <dt className="type-caption font-bold text-muted">Total cases</dt>
                <dd className="mt-1 type-display text-ink">{report.total_cases}</dd>
              </div>

              <div className="rounded-[28px] border border-border-subtle bg-card p-5">
                <dt className="type-caption font-bold text-muted">Red alert precision</dt>
                <dd className="mt-1 type-display text-ink">
                  {(report.red_precision * 100).toFixed(1)}%
                </dd>
              </div>

              <div className="rounded-[28px] border border-border-subtle bg-card p-5">
                <dt className="type-caption font-bold text-muted">Red alert recall</dt>
                <dd className="mt-1 type-display text-ink">
                  {(report.red_recall * 100).toFixed(1)}%
                </dd>
              </div>

              <div
                className={`rounded-[28px] border p-5 ${
                  report.false_greens === 0
                    ? 'border-safe-fg/30 bg-safe-bg text-safe-fg'
                    : 'border-danger-fg/35 bg-danger-bg text-danger-fg'
                }`}
              >
                <dt className="type-caption font-bold">False greens (target 0)</dt>
                <dd className="mt-1 type-display text-current">{report.false_greens}</dd>
              </div>

              <div className="rounded-[28px] border border-unknown-fg/25 bg-unknown-bg p-5 text-unknown-fg">
                <dt className="type-caption font-bold">Unknown handled as grey</dt>
                <dd className="mt-1 type-display text-current">
                  {report.unknown_grey_passed} / {report.unknown_grey_total}
                </dd>
              </div>

              <div className="rounded-[28px] border border-border-subtle bg-card p-5">
                <dt className="type-caption font-bold text-muted">Average response time</dt>
                <dd className="mt-1 type-display text-ink">
                  {report.avg_response_ms.toFixed(2)} ms
                </dd>
              </div>
            </dl>
          </section>

          {/* Per-case table */}
          <section aria-labelledby="cases-table-heading" className="space-y-4">
            <h2 id="cases-table-heading" className="type-heading text-ink">
              Every test case
            </h2>

            <div className="overflow-x-auto rounded-[28px] border border-border-subtle bg-card">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border-subtle bg-subtle type-caption font-bold text-ink">
                    <th scope="col" className="px-4 py-3.5">ID</th>
                    <th scope="col" className="px-4 py-3.5">Medicines</th>
                    <th scope="col" className="px-4 py-3.5">Allergies</th>
                    <th scope="col" className="px-4 py-3.5">Expected</th>
                    <th scope="col" className="px-4 py-3.5">Actual</th>
                    <th scope="col" className="px-4 py-3.5">Result</th>
                    <th scope="col" className="px-4 py-3.5">Note</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border-subtle type-caption">
                  {report.cases.map((item) => (
                    <tr key={item.id} className="align-top">
                      <td className="px-4 py-3.5 font-bold text-ink whitespace-nowrap">
                        {item.id}
                      </td>
                      <td className="px-4 py-3.5 text-ink">
                        {item.medicines.length > 0 ? item.medicines.join(', ') : '(empty)'}
                      </td>
                      <td className="px-4 py-3.5 text-muted">
                        {item.allergies.length > 0 ? item.allergies.join(', ') : 'None'}
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusChip status={item.expected_status} />
                      </td>
                      <td className="px-4 py-3.5">
                        <StatusChip status={item.actual_status} />
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        {item.passed ? (
                          <span className="inline-flex items-center gap-1 rounded-full bg-safe-bg px-2.5 py-0.5 font-bold text-safe-fg">
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Pass</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full bg-danger-bg px-2.5 py-0.5 font-bold text-danger-fg">
                            <X className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Fail</span>
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-muted">{item.note}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}

      {/* Assumptions and limitations */}
      <section
        aria-labelledby="limitations-heading"
        className="rounded-[28px] border border-border-subtle bg-subtle p-6 sm:p-8 space-y-5"
      >
        <h2 id="limitations-heading" className="type-heading text-ink">
          Assumptions and limitations
        </h2>

        <ul className="space-y-3 max-w-[64ch] type-body text-ink">
          <li>
            <strong>Small, unverified data set:</strong> Our current CSV tables contain only seed
            rows for demo verification, and every row is marked{' '}
            <code className="font-bold">verified = false</code> until reviewed against cited
            clinical sources.
          </li>
          <li>
            <strong>Not medical advice:</strong> Paracetamol supports doctors, pharmacists, and
            families and never replaces professional healthcare advice. Never stop or change a
            prescribed medicine without speaking to your doctor.
          </li>
          <li>
            <strong>Unknown medicines stay grey:</strong> Any medicine outside our checked list,
            any empty list, or any unconfirmed scan returns grey rather than guessing green.
          </li>
          <li>
            <strong>Scope of timing metrics:</strong> Response times reflect local in-process
            rule checks on this machine and do not include mobile network latency.
          </li>
        </ul>
      </section>
    </div>
  );
}
