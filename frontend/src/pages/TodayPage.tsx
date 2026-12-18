import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  Clock,
  FastForward,
  HelpCircle,
  RotateCcw,
  ShieldAlert,
  SkipForward,
} from 'lucide-react';
import {
  TIME_OF_DAY_META,
  type DemoDose,
  type DoseLogStatus,
  type EffectiveDoseStatus,
  type TimeOfDay,
} from '../data/demoDoses';
import { useDemoFamily } from '../context/DemoFamilyContext';
import { useAppSettings } from '../context/AppSettingsContext';
import { useSafetyCheck } from '../context/SafetyCheckContext';
import { useDoseLogs, type DoseLogEntry } from '../context/DoseLogContext';
import { PatientSummaryCard } from '../components/today/PatientSummaryCard';
import { PillPicture } from '../components/today/PillPicture';

const TIME_ORDER: TimeOfDay[] = ['morning', 'afternoon', 'evening', 'night'];

interface UndoSnapshot {
  doseId: string;
  previousLog: DoseLogEntry | undefined;
  message: string;
}

function StatusBadge({ status, note }: { status: EffectiveDoseStatus; note?: string }) {
  if (status === 'taken') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-safe-bg px-3 py-1 type-caption font-bold text-safe-fg">
        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{note || 'Taken'}</span>
      </span>
    );
  }
  if (status === 'missed') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-bg px-3 py-1 type-caption font-bold text-danger-fg">
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{note || 'Missed'}</span>
      </span>
    );
  }
  if (status === 'snoozed') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-caution-bg px-3 py-1 type-caption font-bold text-caution-fg">
        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{note || 'Snoozed'}</span>
      </span>
    );
  }
  if (status === 'skipped') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-unknown-bg px-3 py-1 type-caption font-bold text-unknown-fg">
        <SkipForward className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{note || 'Skipped'}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-3 py-1 type-caption font-bold text-muted">
      <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>Due today</span>
    </span>
  );
}

export function TodayPage() {
  const { activeProfile } = useDemoFamily();
  const { announce } = useAppSettings();
  const { result: safetyResult, isLoading: safetyLoading } = useSafetyCheck();
  const {
    appClockLabel,
    getTodayStatesForProfile,
    logDoseAction,
    restoreDoseLog,
    fastForwardOneHour,
  } = useDoseLogs();

  const [undoSnapshot, setUndoSnapshot] = useState<UndoSnapshot | null>(null);
  const [recentlyTakenId, setRecentlyTakenId] = useState<string | null>(null);

  const profileStates = useMemo(
    () => getTodayStatesForProfile(activeProfile.id),
    [getTodayStatesForProfile, activeProfile.id],
  );

  const nextDoseState = useMemo(
    () =>
      profileStates.find(
        (s) => s.status === 'missed' || s.status === 'pending' || s.status === 'snoozed',
      ) ?? null,
    [profileStates],
  );

  const takenCount = profileStates.filter((s) => s.status === 'taken').length;

  const handleAction = (dose: DemoDose, nextStatus: DoseLogStatus) => {
    const previousLog = logDoseAction(dose, nextStatus);

    const actionMessage =
      nextStatus === 'taken'
        ? `Marked ${dose.medicineName} as taken.`
        : nextStatus === 'snoozed'
          ? `Snoozed ${dose.medicineName} for 15 minutes.`
          : `Skipped ${dose.medicineName} for now.`;

    setUndoSnapshot({
      doseId: dose.id,
      previousLog,
      message: actionMessage,
    });

    if (nextStatus === 'taken') {
      setRecentlyTakenId(dose.id);
      window.setTimeout(() => setRecentlyTakenId(null), 320);
    }

    announce(actionMessage);
  };

  const handleUndo = () => {
    if (!undoSnapshot) return;
    restoreDoseLog(undoSnapshot.doseId, undoSnapshot.previousLog);
    announce('Undid last medicine action.');
    setUndoSnapshot(null);
  };

  // Live banner synced with Safety screen (/check result)
  const safetyBanner = useMemo(() => {
    if (safetyLoading && !safetyResult) {
      return {
        styles: 'border-unknown-fg/25 bg-unknown-bg text-unknown-fg',
        Icon: HelpCircle,
        title: 'Checking medicine safety...',
        summary: 'Running fixed safety rules for your current medicines.',
      };
    }
    if (!safetyResult) return null;

    if (safetyResult.status === 'red') {
      return {
        styles: 'border-danger-fg/35 bg-danger-bg text-danger-fg',
        Icon: ShieldAlert,
        title: safetyResult.reasons[0]?.title || 'Urgent safety warning',
        summary: safetyResult.reasons[0]?.what || safetyResult.message,
      };
    }
    if (safetyResult.status === 'yellow') {
      return {
        styles: 'border-caution-fg/35 bg-caution-bg text-caution-fg',
        Icon: AlertTriangle,
        title: safetyResult.reasons[0]?.title || 'Check before taking',
        summary: safetyResult.reasons[0]?.what || safetyResult.message,
      };
    }
    if (safetyResult.status === 'green') {
      return {
        styles: 'border-safe-fg/30 bg-safe-bg text-safe-fg',
        Icon: Check,
        title: 'Checked medicines',
        summary: safetyResult.message,
      };
    }
    return {
      styles: 'border-unknown-fg/30 bg-unknown-bg text-unknown-fg',
      Icon: HelpCircle,
      title: safetyResult.reasons[0]?.title || 'We could not check this',
      summary: safetyResult.message,
    };
  }, [safetyLoading, safetyResult]);

  return (
    <div className="space-y-8">
      {/* Page title + demo clock control */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="type-caption font-bold text-muted">
            {takenCount} of {profileStates.length} doses taken today · App clock {appClockLabel}
          </p>
          <h1 className="mt-1 type-display text-ink">Today&apos;s medicines</h1>
        </div>

        <button
          type="button"
          onClick={fastForwardOneHour}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-subtle"
        >
          <FastForward className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Fast-forward time (+1 hr)</span>
        </button>
      </div>

      {/* Patient card */}
      <PatientSummaryCard />

      {/* Live safety banner synced with POST /check */}
      {safetyBanner && (
        <section
          aria-label="Safety status"
          className={`rounded-[28px] border p-5 sm:p-6 ${safetyBanner.styles}`}
        >
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <safetyBanner.Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
              <div className="max-w-[60ch] space-y-1">
                <h2 className="type-heading text-current">{safetyBanner.title}</h2>
                <p className="type-body text-ink">{safetyBanner.summary}</p>
              </div>
            </div>

            <Link
              to="/app/safety"
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-full border border-current/30 bg-card px-5 type-caption font-bold text-ink no-underline hover:bg-canvas"
            >
              Open Safety warnings
            </Link>
          </div>
        </section>
      )}

      {/* Next-dose card: answers "What do I take now?" */}
      <section
        aria-labelledby="next-dose-heading"
        className="rounded-[28px] border border-border-subtle bg-subtle p-6 sm:p-7"
      >
        <p className="type-caption font-bold text-primary">What to take now</p>

        {nextDoseState ? (
          <div className="mt-3 space-y-5">
            <div className="flex flex-wrap items-start gap-4">
              <PillPicture shape={nextDoseState.dose.pillShape} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 id="next-dose-heading" className="type-heading text-ink">
                    {nextDoseState.dose.medicineName}
                  </h2>
                  <StatusBadge status={nextDoseState.status} note={nextDoseState.statusNote} />
                </div>
                <p className="type-body text-ink">
                  {nextDoseState.dose.timeLabel} · {nextDoseState.dose.doseDetail}
                </p>
                <p className="max-w-[60ch] type-caption text-muted">
                  {nextDoseState.dose.foodInstruction}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => handleAction(nextDoseState.dose, 'taken')}
                className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover sm:flex-none"
              >
                <Check className="h-5 w-5" aria-hidden="true" />
                <span>I took it</span>
              </button>
              <button
                type="button"
                onClick={() => handleAction(nextDoseState.dose, 'snoozed')}
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-ink hover:bg-canvas"
              >
                Snooze 15 min
              </button>
              <button
                type="button"
                onClick={() => handleAction(nextDoseState.dose, 'skipped')}
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-muted hover:bg-canvas"
              >
                Skip this dose
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-1">
            <h2 id="next-dose-heading" className="type-heading text-safe-fg">
              All scheduled doses are done for today
            </h2>
            <p className="max-w-[60ch] type-body text-muted">
              No further doses are due today for {activeProfile.shortName}. Logs are saved in this browser.
            </p>
          </div>
        )}
      </section>

      {/* Signature "Today" day path: morning to night */}
      <section aria-labelledby="day-path-heading" className="space-y-5">
        <div>
          <h2 id="day-path-heading" className="type-heading text-ink">
            Day path from morning to night
          </h2>
          <p className="mt-1 max-w-[62ch] type-caption text-muted">
            Tap &ldquo;I took it&rdquo; as you go through the day. Actions are saved locally with a timestamp.
          </p>
        </div>

        <ol className="relative space-y-6 border-l-2 border-border-subtle pl-5 sm:pl-7">
          {TIME_ORDER.map((period) => {
            const periodStates = profileStates.filter((s) => s.dose.timeOfDay === period);
            if (periodStates.length === 0) return null;
            const meta = TIME_OF_DAY_META[period];

            return (
              <li key={period} className="relative space-y-3">
                <span
                  className="absolute -left-[29px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-primary bg-canvas sm:-left-[37px]"
                  aria-hidden="true"
                />

                <div className="flex flex-wrap items-baseline gap-2">
                  <h3 className="type-heading text-ink">{meta.label}</h3>
                  <span className="type-caption text-muted">{meta.windowLabel}</span>
                </div>

                <div className="space-y-3">
                  {periodStates.map((state) => {
                    const { dose } = state;
                    const isTaken = state.status === 'taken';
                    const isTicking = recentlyTakenId === dose.id;

                    return (
                      <article
                        key={dose.id}
                        className={[
                          'rounded-[28px] border border-border-subtle bg-card p-5 transition-colors',
                          isTicking ? 'animate-dose-tick' : '',
                        ].join(' ')}
                      >
                        <div className="flex flex-wrap items-start gap-4">
                          <PillPicture shape={dose.pillShape} />

                          <div className="min-w-0 flex-1 space-y-1.5">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="type-caption font-bold text-primary">
                                {dose.timeLabel}
                              </p>
                              <StatusBadge status={state.status} note={state.statusNote} />
                            </div>

                            <h4 className="font-display text-[1.375rem] font-semibold leading-tight tracking-[-0.015em] text-ink">
                              {dose.medicineName}
                            </h4>
                            <p className="type-body text-ink">{dose.doseDetail}</p>
                            <p className="max-w-[60ch] type-caption text-muted">
                              {dose.foodInstruction}
                            </p>
                          </div>
                        </div>

                        {!isTaken && (
                          <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-border-subtle pt-4">
                            <button
                              type="button"
                              onClick={() => handleAction(dose, 'taken')}
                              className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover sm:flex-none"
                            >
                              <Check className="h-5 w-5" aria-hidden="true" />
                              <span>I took it</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAction(dose, 'snoozed')}
                              className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-ink hover:bg-subtle"
                            >
                              Snooze 15 min
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAction(dose, 'skipped')}
                              className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-muted hover:bg-subtle"
                            >
                              Skip
                            </button>
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Undo toast */}
      {undoSnapshot && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-x-4 bottom-20 z-40 mx-auto flex max-w-xl flex-wrap items-center justify-between gap-3 rounded-full border border-ink/20 bg-ink px-5 py-3 text-on-primary md:bottom-6"
        >
          <span className="type-caption font-bold">{undoSnapshot.message}</span>
          <button
            type="button"
            onClick={handleUndo}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-card px-4 type-caption font-bold text-ink hover:bg-subtle"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Undo</span>
          </button>
        </div>
      )}
    </div>
  );
}
