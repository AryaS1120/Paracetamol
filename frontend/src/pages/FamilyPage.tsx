import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Clock,
  FastForward,
  Lock,
  RotateCcw,
  SkipForward,
  User,
} from 'lucide-react';
import { useDemoFamily } from '../context/DemoFamilyContext';
import { useDoseLogs } from '../context/DoseLogContext';
import { SignedInFamilySection } from '../components/family/SignedInFamilySection';
import { PageHeaderBand, type HeaderSummaryItem } from '../components/layout/PageHeaderBand';
import type { EffectiveDoseStatus } from '../data/demoDoses';

interface MemberSharingMeta {
  relationship: string;
  sharingSummary: string;
}

const SAMPLE_MEMBER_META: Record<string, MemberSharingMeta> = {
  aaji: {
    relationship: 'Grandmother · Patient',
    sharingSummary: 'Shares medicines, doses, and health profile.',
  },
  rohan: {
    relationship: 'Adult · Caregiver',
    sharingSummary: 'Manages caregiver alerts for Aaji and Aarav.',
  },
  aarav: {
    relationship: 'Child · Parent-managed',
    sharingSummary: 'Parent-managed routine; medicines locked.',
  },
};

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
    <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1 type-caption font-bold text-muted">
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

  const headerSummary: HeaderSummaryItem[] = [
    { label: `${profiles.length} family members` },
    {
      label: `${missedDoses.length} ${missedDoses.length === 1 ? 'missed dose' : 'missed doses'}`,
      tone: missedDoses.length > 0 ? 'danger' : 'safe',
    },
    { label: `${familyWeekly.adherencePercent}% 7-day adherence` },
  ];

  const openPersonToday = (profileId: string) => {
    setActiveProfileId(profileId);
    navigate('/app/today');
  };

  return (
    <div className="space-y-8">
      {/* Frosted header card over blurred uploaded family-band.webp */}
      <PageHeaderBand backgroundImage="/images/family-band.webp" summaryItems={headerSummary}>
        <div className="flex flex-wrap items-end justify-between gap-4 text-left">
          <div>
            <h1 className="type-display text-ink">Family and caregivers</h1>
            <p className="mt-2 max-w-[54ch] type-body text-muted">
              Select a family member to view their day.
            </p>
          </div>

          <Link
            to="/app/doctors"
            className="inline-flex min-h-[48px] items-center justify-center rounded-[12px] bg-subtle px-4 type-caption font-bold text-ink no-underline hover:bg-card"
          >
            Find a doctor
          </Link>
        </div>
      </PageHeaderBand>

      <div className="two-col-layout">
        <div className="min-w-0 space-y-8">
          {/* Family member cards (Surface A: crisp white card, no heavy borders) */}
          <section aria-labelledby="family-members-heading" className="space-y-4">
            <h2 id="family-members-heading" className="type-heading text-ink">
              Family members
            </h2>

            <div className="grid gap-4 sm:grid-cols-2">
              {profiles.map((person) => {
                const personStates = getTodayStatesForProfile(person.id);
                const takenCount = personStates.filter((s) => s.status === 'taken').length;
                const latestLogged =
                  [...personStates]
                    .reverse()
                    .find(
                      (s) =>
                        s.status === 'missed' ||
                        s.status === 'taken' ||
                        s.status === 'snoozed' ||
                        s.status === 'skipped',
                    ) ??
                  personStates[0] ??
                  null;

                const meta = SAMPLE_MEMBER_META[person.id] ?? {
                  relationship: person.roleLabel,
                  sharingSummary: 'Shares daily dose status.',
                };

                return (
                  <button
                    key={person.id}
                    type="button"
                    onClick={() => openPersonToday(person.id)}
                    className="flex h-full flex-col justify-between gap-4 rounded-[24px] bg-card p-6 text-left transition-colors hover:bg-subtle"
                  >
                    <div className="space-y-3">
                      <div className="flex items-start gap-3">
                        <span
                          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-subtle text-primary"
                          aria-hidden="true"
                        >
                          <User className="h-5 w-5" />
                        </span>
                        <div>
                          <h3 className="type-heading text-ink">{person.fullName}</h3>
                          <p className="type-caption font-bold text-muted">
                            {[meta.relationship, person.age > 0 ? `Age ${person.age}` : null]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        </div>
                      </div>

                      <p className="type-body text-muted">{meta.sharingSummary}</p>

                      <div className="space-y-2 rounded-[16px] bg-subtle p-3.5">
                        <p className="type-caption font-bold text-muted">
                          Last dose status · {takenCount} of {personStates.length} taken
                        </p>
                        {latestLogged ? (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="type-caption font-bold text-ink">
                              {latestLogged.dose.medicineName} ({latestLogged.dose.timeLabel})
                            </span>
                            <DosePillStatus
                              status={latestLogged.status}
                              note={latestLogged.statusNote}
                            />
                          </div>
                        ) : (
                          <p className="type-caption text-muted">No doses today</p>
                        )}
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1.5 type-caption font-bold text-primary">
                      <span>Open {person.shortName}&apos;s Today</span>
                      <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Missed-dose alerts */}
          <section aria-labelledby="missed-alerts-heading" className="space-y-3">
            <h2 id="missed-alerts-heading" className="type-heading text-ink">
              Missed-dose alerts ({missedDoses.length})
            </h2>

            {missedDoses.length === 0 ? (
              <div className="rounded-[24px] bg-safe-bg p-5 text-safe-fg">
                <p className="flex items-center gap-2 type-body font-bold">
                  <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>No missed doses at {appClockLabel}</span>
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
                      className="flex flex-wrap items-center justify-between gap-4 rounded-[24px] bg-danger-bg p-5 text-danger-fg"
                    >
                      <div className="flex items-start gap-3">
                        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                        <div className="space-y-0.5">
                          <p className="type-body font-bold">
                            {person?.shortName || item.dose.profileId} missed{' '}
                            {item.dose.medicineName}
                          </p>
                          <p className="type-caption text-ink">
                            Due at {item.dose.timeLabel} · {item.overdueMinutes} minutes overdue.
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => openPersonToday(item.dose.profileId)}
                        className="inline-flex min-h-[48px] items-center justify-center rounded-[12px] bg-card px-4 type-caption font-bold text-ink hover:bg-canvas"
                      >
                        Open {person?.shortName}&apos;s Today
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Weekly adherence (Surface B: soft tint card) */}
          <section
            aria-labelledby="weekly-summary-heading"
            className="space-y-5 rounded-[24px] bg-subtle p-6 sm:p-8"
          >
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h2 id="weekly-summary-heading" className="type-heading text-ink">
                Weekly adherence: {familyWeekly.adherencePercent}%
              </h2>
              <p className="type-caption text-muted">
                {familyWeekly.totalLoggedOrDue} doses logged or due
              </p>
            </div>

            <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded-[18px] bg-safe-bg p-4">
                <dt className="type-caption font-bold text-safe-fg">Taken</dt>
                <dd className="mt-1 type-display text-safe-fg">{familyWeekly.taken}</dd>
              </div>
              <div className="rounded-[18px] bg-unknown-bg p-4">
                <dt className="type-caption font-bold text-unknown-fg">Skipped</dt>
                <dd className="mt-1 type-display text-unknown-fg">{familyWeekly.skipped}</dd>
              </div>
              <div className="rounded-[18px] bg-caution-bg p-4">
                <dt className="type-caption font-bold text-caution-fg">Snoozed</dt>
                <dd className="mt-1 type-display text-caution-fg">{familyWeekly.snoozed}</dd>
              </div>
              <div className="rounded-[18px] bg-danger-bg p-4">
                <dt className="type-caption font-bold text-danger-fg">Missed</dt>
                <dd className="mt-1 type-display text-danger-fg">{familyWeekly.missed}</dd>
              </div>
            </dl>

            <div className="space-y-3 pt-2">
              <h3 className="type-caption font-bold text-muted">Past 7 days by person</h3>
              <ul className="grid gap-3 sm:grid-cols-3">
                {profiles.map((person) => {
                  const summary = getWeeklySummary(person.id);
                  return (
                    <li key={person.id} className="space-y-1 rounded-[18px] bg-card p-4">
                      <p className="type-body font-bold text-ink">
                        {person.shortName} · {summary.adherencePercent}%
                      </p>
                      <p className="type-caption text-muted">
                        {summary.taken} taken · {summary.skipped} skipped · {summary.snoozed}{' '}
                        snoozed · {summary.missed} missed
                      </p>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        </div>

        {/* Right-hand context rail (320px at >=1100px, stacks below on phones): Sharing summary & Clock */}
        <aside aria-label="Family sharing summary" className="space-y-4">
          <section
            aria-labelledby="sharing-summary-heading"
            className="space-y-4 rounded-[24px] bg-card p-5"
          >
            <h2
              id="sharing-summary-heading"
              className="flex items-center gap-2 type-caption font-bold text-ink"
            >
              <Lock className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Sharing summary</span>
            </h2>

            <ul className="space-y-3">
              {profiles.map((person) => {
                const meta = SAMPLE_MEMBER_META[person.id];
                return (
                  <li key={`share-${person.id}`} className="space-y-0.5 rounded-[14px] bg-subtle p-3">
                    <p className="type-caption font-bold text-ink">
                      {person.shortName}
                      {person.age > 0 ? ` (${person.age})` : ''}
                    </p>
                    <p className="type-caption text-muted">
                      {meta?.sharingSummary || 'Shares daily dose status.'}
                    </p>
                  </li>
                );
              })}
            </ul>

            <p className="type-caption text-muted">
              Sign in to invite family with a 48-hour code and control sharing per person.
            </p>

            <Link
              to="/app/privacy"
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-subtle px-4 type-caption font-bold text-ink no-underline hover:bg-canvas"
            >
              Privacy and my data
            </Link>
          </section>

          <section
            aria-label="Sample time controls"
            className="space-y-3 rounded-[24px] bg-subtle p-5"
          >
            <p className="type-heading text-ink">{appClockLabel}</p>
            <p className="type-caption text-muted">
              Move time forward to test missed-dose alerts.
            </p>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={fastForwardOneHour}
                className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-full bg-primary px-5 type-caption font-bold text-on-primary hover:bg-primary-hover"
              >
                <FastForward className="h-4 w-4" aria-hidden="true" />
                <span>Fast-forward time (+1 hr)</span>
              </button>

              <button
                type="button"
                onClick={resetDemoLogsAndClock}
                className="inline-flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-[12px] bg-card px-4 type-caption font-bold text-ink hover:bg-canvas"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
                <span>Reset clock</span>
              </button>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
