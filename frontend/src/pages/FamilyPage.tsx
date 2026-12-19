import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  Clock,
  FastForward,
  RotateCcw,
  SkipForward,
} from 'lucide-react';
import { useDemoFamily } from '../context/DemoFamilyContext';
import { useDoseLogs } from '../context/DoseLogContext';
import { SignedInFamilySection } from '../components/family/SignedInFamilySection';
import type { EffectiveDoseStatus } from '../data/demoDoses';

function DosePillStatus({ status, note }: { status: EffectiveDoseStatus; note?: string }) {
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
      <span>Upcoming</span>
    </span>
  );
}

export function FamilyPage() {
  const navigate = useNavigate();
  const { isSignedInMode, profiles, setActiveProfileId } = useDemoFamily();
  const {
    appClockLabel,
    getTodayStatesForProfile,
    getMissedDosesToday,
    fastForwardOneHour,
    resetDemoLogsAndClock,
    getWeeklySummary,
  } = useDoseLogs();

  if (isSignedInMode) {
    return <SignedInFamilySection />;
  }

  const missedDoses = getMissedDosesToday();
  const familyWeekly = getWeeklySummary();

  const openPersonToday = (profileId: string) => {
    setActiveProfileId(profileId);
    navigate('/app/today');
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-display text-ink">Family and caregivers</h1>
          <p className="mt-2 max-w-[60ch] type-body text-muted">
            Caregiver view of today&apos;s doses, missed-dose alerts (60 minutes past schedule),
            and seven-day adherence from saved logs.
          </p>
        </div>

        <Link
          to="/app/doctors"
          className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-ink no-underline hover:bg-subtle"
        >
          Find an approved doctor
        </Link>
      </div>

      {/* Demo clock control */}
      <section
        aria-label="Demo time controls"
        className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] border border-border-subtle bg-subtle p-5 sm:p-6"
      >
        <div>
          <p className="type-caption font-bold text-primary">Demo clock</p>
          <p className="mt-0.5 type-heading text-ink">{appClockLabel}</p>
          <p className="mt-0.5 max-w-[50ch] type-caption text-muted">
            Move time forward to test missed-dose alerts (triggers 60 minutes after a dose time).
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={fastForwardOneHour}
            className="inline-flex min-h-[56px] items-center gap-2 rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover"
          >
            <FastForward className="h-5 w-5" aria-hidden="true" />
            <span>Fast-forward time (+1 hr)</span>
          </button>

          <button
            type="button"
            onClick={resetDemoLogsAndClock}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-ink hover:bg-canvas"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span>Reset demo clock</span>
          </button>
        </div>
      </section>

      {/* Missed-dose alerts */}
      <section aria-labelledby="missed-alerts-heading" className="space-y-3">
        <h2 id="missed-alerts-heading" className="type-heading text-ink">
          Missed-dose alerts ({missedDoses.length})
        </h2>

        {missedDoses.length === 0 ? (
          <div className="rounded-[28px] border border-safe-fg/30 bg-safe-bg p-5 text-safe-fg">
            <p className="flex items-center gap-2 type-body font-bold">
              <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>No missed doses right now at {appClockLabel}</span>
            </p>
            <p className="mt-1 type-caption text-ink">
              Tap &ldquo;Fast-forward time (+1 hr)&rdquo; to see how a caregiver alert appears when
              a dose passes its time by more than 60 minutes.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {missedDoses.map((item) => {
              const person = profiles.find((p) => p.id === item.dose.profileId);
              return (
                <li
                  key={item.dose.id}
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] border border-danger-fg/35 bg-danger-bg p-5 text-danger-fg"
                >
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                    <div className="space-y-0.5">
                      <p className="type-body font-bold">
                        {person?.shortName || item.dose.profileId} missed {item.dose.medicineName}
                      </p>
                      <p className="type-caption text-ink">
                        Scheduled for {item.dose.timeLabel} · Overdue by {item.overdueMinutes}{' '}
                        minutes with no taken log.
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => openPersonToday(item.dose.profileId)}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-danger-fg/35 bg-card px-5 type-caption font-bold text-ink hover:bg-canvas"
                  >
                    Open {person?.shortName}&apos;s Today
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Today's doses per person */}
      <section aria-labelledby="family-doses-heading" className="space-y-4">
        <h2 id="family-doses-heading" className="type-heading text-ink">
          Today&apos;s doses by person
        </h2>

        <div className="space-y-4">
          {profiles.map((person) => {
            const personStates = getTodayStatesForProfile(person.id);
            const taken = personStates.filter((s) => s.status === 'taken').length;

            return (
              <article
                key={person.id}
                className="rounded-[28px] border border-border-subtle bg-card p-6 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle pb-4">
                  <div>
                    <h3 className="type-heading text-ink">
                      {person.fullName} ({person.shortName})
                    </h3>
                    <p className="type-caption text-muted">
                      Age {person.age} · {person.roleLabel} · {taken} of {personStates.length} taken
                      today
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => openPersonToday(person.id)}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-ink hover:bg-subtle"
                  >
                    View Today
                  </button>
                </div>

                <ul className="divide-y divide-border-subtle">
                  {personStates.map((state) => (
                    <li
                      key={state.dose.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div>
                        <p className="type-body font-bold text-ink">{state.dose.medicineName}</p>
                        <p className="type-caption text-muted">
                          {state.dose.timeLabel} · {state.dose.foodInstruction}
                        </p>
                      </div>
                      <DosePillStatus status={state.status} note={state.statusNote} />
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </section>

      {/* Weekly adherence summary (7 days) */}
      <section
        aria-labelledby="weekly-summary-heading"
        className="rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8 space-y-6"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="type-caption font-bold text-primary">
              Seven-day summary from saved logs (Demo data)
            </p>
            <h2 id="weekly-summary-heading" className="mt-1 type-heading text-ink">
              Weekly adherence: {familyWeekly.adherencePercent}%
            </h2>
          </div>
          <p className="type-caption text-muted">
            {familyWeekly.totalLoggedOrDue} total doses logged or due
          </p>
        </div>

        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-[20px] border border-safe-fg/25 bg-safe-bg p-4">
            <dt className="type-caption font-bold text-safe-fg">Taken</dt>
            <dd className="mt-1 type-display text-safe-fg">{familyWeekly.taken}</dd>
          </div>
          <div className="rounded-[20px] border border-unknown-fg/25 bg-unknown-bg p-4">
            <dt className="type-caption font-bold text-unknown-fg">Skipped</dt>
            <dd className="mt-1 type-display text-unknown-fg">{familyWeekly.skipped}</dd>
          </div>
          <div className="rounded-[20px] border border-caution-fg/25 bg-caution-bg p-4">
            <dt className="type-caption font-bold text-caution-fg">Snoozed</dt>
            <dd className="mt-1 type-display text-caution-fg">{familyWeekly.snoozed}</dd>
          </div>
          <div className="rounded-[20px] border border-danger-fg/25 bg-danger-bg p-4">
            <dt className="type-caption font-bold text-danger-fg">Missed</dt>
            <dd className="mt-1 type-display text-danger-fg">{familyWeekly.missed}</dd>
          </div>
        </dl>

        <div className="border-t border-border-subtle pt-5 space-y-3">
          <h3 className="type-caption font-bold text-muted">By family member (past 7 days)</h3>
          <ul className="grid gap-3 sm:grid-cols-3">
            {profiles.map((person) => {
              const summary = getWeeklySummary(person.id);
              return (
                <li
                  key={person.id}
                  className="rounded-[20px] border border-border-subtle bg-canvas p-4 space-y-1"
                >
                  <p className="type-body font-bold text-ink">
                    {person.shortName} · {summary.adherencePercent}%
                  </p>
                  <p className="type-caption text-muted">
                    {summary.taken} taken · {summary.skipped} skipped · {summary.snoozed} snoozed ·{' '}
                    {summary.missed} missed
                  </p>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
