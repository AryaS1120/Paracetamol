import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  Check,
  Clock,
  HelpCircle,
  IdCard,
  Package,
  Pill,
  ScanLine,
  ShieldAlert,
  Stethoscope,
  Users,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ComputedDoseState } from '../../context/DoseLogContext';
import type { DemoDose, DoseLogStatus } from '../../data/demoDoses';
import type { SafetyCheckResponse } from '../../lib/safetyApi';
import type { AppTranslation } from '../../i18n/en';
import { translateFoodNote, translateOverallSafetyMessage, translateSafetyReason } from '../../i18n';
import { PillPicture } from '../today/PillPicture';
import {
  formatIstDateTime,
  formatIstTimeOnly,
  isWithinJoinWindow,
  VISIT_TYPE_LABELS,
  type AppointmentStatus,
  type VisitType,
} from '../../lib/appointmentsExport';

export interface HomeUpcomingAppointment {
  id: string;
  doctorName: string;
  visitType: VisitType;
  slotStart: string;
  slotEnd: string;
  status: AppointmentStatus;
  jitsiMeetingUrl: string | null;
}

export interface HomeLowStockItem {
  id: string;
  medicineName: string;
  quantityOnHand: number;
  unitLabel: string;
}

export interface HomeCaregiverMissedItem {
  id: string;
  personName: string;
  detail: string;
}

export function HomeNextDoseCard({
  personName,
  nextDoseState,
  missedCount,
  totalTodayCount,
  t,
  onAction,
}: {
  personName: string;
  nextDoseState: ComputedDoseState | null;
  missedCount: number;
  totalTodayCount: number;
  t: AppTranslation;
  onAction: (dose: DemoDose, status: DoseLogStatus) => void;
}) {
  return (
    <section
      aria-labelledby="home-next-dose-heading"
      className="glass-card flex flex-col justify-between gap-5 p-6 sm:p-7"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="type-caption font-bold text-accent-text">{t.today.whatToTakeNow}</p>
          <Link
            to="/app/today"
            className="inline-flex min-h-[40px] items-center gap-1 type-caption font-bold text-primary no-underline hover:underline"
          >
            <span>Open Today</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {/* Missed-dose banner ONLY when real missed doses exist */}
        {missedCount > 0 && (
          <div
            role="status"
            className="flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-danger-fg/30 bg-danger-bg px-4 py-3 text-danger-fg"
          >
            <div className="flex items-center gap-2 type-caption font-bold">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {missedCount} {missedCount === 1 ? 'missed dose' : 'missed doses'} today for{' '}
                {personName}
              </span>
            </div>
            <Link
              to="/app/today"
              className="type-caption font-bold text-danger-fg underline"
            >
              Review now
            </Link>
          </div>
        )}

        {nextDoseState ? (
          <div className="space-y-4">
            <div className="flex flex-wrap items-start gap-4">
              <PillPicture shape={nextDoseState.dose.pillShape} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 id="home-next-dose-heading" className="type-heading text-ink">
                    {nextDoseState.dose.medicineName}
                  </h2>
                  {nextDoseState.status === 'missed' && (
                    <span className="rounded-full bg-danger-bg px-3 py-0.5 text-[12px] font-bold text-danger-fg">
                      Missed
                    </span>
                  )}
                  {nextDoseState.status === 'snoozed' && (
                    <span className="rounded-full bg-caution-bg px-3 py-0.5 text-[12px] font-bold text-caution-fg">
                      Snoozed
                    </span>
                  )}
                </div>
                <p className="type-body text-ink">
                  {nextDoseState.dose.timeLabel} · {nextDoseState.dose.doseDetail}
                </p>
                <p className="max-w-[56ch] type-caption text-muted">
                  {translateFoodNote(nextDoseState.dose.foodInstruction, t)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => onAction(nextDoseState.dose, 'taken')}
                className="inline-flex min-h-[56px] flex-1 items-center justify-center gap-2 rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover sm:flex-none"
              >
                <Check className="h-5 w-5" aria-hidden="true" />
                <span>{t.today.iTookIt}</span>
              </button>
              <button
                type="button"
                onClick={() => onAction(nextDoseState.dose, 'snoozed')}
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-ink hover:bg-subtle"
              >
                {t.today.snooze15}
              </button>
              <button
                type="button"
                onClick={() => onAction(nextDoseState.dose, 'skipped')}
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-muted hover:bg-subtle"
              >
                {t.today.skipShort}
              </button>
            </div>
          </div>
        ) : totalTodayCount === 0 ? (
          <div className="space-y-3">
            <h2 id="home-next-dose-heading" className="type-heading text-ink">
              No doses scheduled today
            </h2>
            <p className="max-w-[52ch] type-body text-muted">
              Add a medicine to build {personName}&apos;s daily schedule.
            </p>
            <Link
              to="/app/medicines"
              className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary px-5 type-caption font-bold text-on-primary no-underline hover:bg-primary-hover"
            >
              Add medicine
            </Link>
          </div>
        ) : (
          <div className="space-y-1.5">
            <h2 id="home-next-dose-heading" className="type-heading text-accent-text">
              {t.today.allDoneHeading}
            </h2>
            <p className="max-w-[54ch] type-body text-muted">
              {t.today.allDoneBody(personName)}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export function HomeSafetyStatusCard({
  personName,
  safetyResult,
  isLoading,
  t,
}: {
  personName: string;
  safetyResult: SafetyCheckResponse | null;
  isLoading: boolean;
  t: AppTranslation;
}) {
  const status = safetyResult?.status ?? 'grey';
  const topReason =
    safetyResult?.reasons.find((r) => r.severity === 'red') ??
    safetyResult?.reasons.find((r) => r.severity === 'yellow') ??
    safetyResult?.reasons[0] ??
    null;

  const localizedReason =
    topReason && safetyResult
      ? translateSafetyReason(topReason, safetyResult.backendReachable, t)
      : null;

  const overallMessage = safetyResult
    ? translateOverallSafetyMessage(safetyResult, t)
    : t.safety.statusMessageUnreachable;

  const tone =
    status === 'red'
      ? {
          wrap: 'border-danger-fg/35 bg-danger-bg text-danger-fg',
          pill: 'bg-card text-danger-fg',
          label: t.safety.badgeRed,
          Icon: ShieldAlert,
        }
      : status === 'yellow'
        ? {
            wrap: 'border-caution-fg/35 bg-caution-bg text-caution-fg',
            pill: 'bg-card text-caution-fg',
            label: t.safety.badgeYellow,
            Icon: AlertTriangle,
          }
        : status === 'green'
          ? {
              wrap: 'border-safe-fg/30 bg-safe-bg text-safe-fg',
              pill: 'bg-card text-safe-fg',
              label: t.safety.badgeGreen,
              Icon: Check,
            }
          : {
              wrap: 'border-unknown-fg/30 bg-unknown-bg text-unknown-fg',
              pill: 'bg-card text-unknown-fg',
              label: t.safety.badgeGrey,
              Icon: HelpCircle,
            };

  return (
    <section
      aria-labelledby="home-safety-heading"
      aria-busy={isLoading && !safetyResult}
      className={`flex flex-col justify-between gap-4 rounded-[28px] border p-6 ${tone.wrap}`}
    >
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="home-safety-heading" className="type-caption font-bold text-ink">
            Safety status · {personName}
          </h2>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold ${tone.pill}`}
          >
            <tone.Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{isLoading && !safetyResult ? t.safety.checking : tone.label}</span>
          </span>
        </div>

        {isLoading && !safetyResult ? (
          <div className="space-y-2" aria-label="Loading safety check">
            <div className="h-5 w-3/4 animate-pulse rounded-full bg-card/70" />
            <div className="h-4 w-full animate-pulse rounded-full bg-card/60" />
          </div>
        ) : (
          <div className="space-y-1.5">
            {localizedReason && (
              <p className="type-body font-bold text-current">{localizedReason.title}</p>
            )}
            <p className="type-body text-ink">{localizedReason?.what || overallMessage}</p>
            {!t.safetyTranslationReviewed && (
              <p className="inline-flex rounded-full border border-current/25 bg-card px-3 py-0.5 text-[12px] font-bold text-ink">
                {t.draftTranslationNotice}
              </p>
            )}
          </div>
        )}
      </div>

      <Link
        to="/app/safety"
        className="inline-flex min-h-[48px] w-full items-center justify-center rounded-full border border-current/25 bg-card px-5 type-caption font-bold text-ink no-underline hover:bg-canvas"
      >
        Open Safety check
      </Link>
    </section>
  );
}

export function HomeCompactTimelineCard({
  todayStates,
  isReading,
  speechNotice,
  canFallbackToEnglish,
  onListen,
  onReadEnglish,
  onDismissSpeech,
}: {
  todayStates: ComputedDoseState[];
  isReading: boolean;
  speechNotice: string | null;
  canFallbackToEnglish: boolean;
  onListen: () => void;
  onReadEnglish: () => void;
  onDismissSpeech: () => void;
}) {
  return (
    <section
      aria-labelledby="home-timeline-heading"
      className="glass-card flex flex-col justify-between gap-4 p-6"
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 id="home-timeline-heading" className="type-heading text-ink">
              Today&apos;s timeline
            </h2>
          </div>

          <button
            type="button"
            onClick={onListen}
            aria-pressed={isReading}
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-subtle"
          >
            {isReading ? (
              <VolumeX className="h-4 w-4 text-primary" aria-hidden="true" />
            ) : (
              <Volume2 className="h-4 w-4 text-primary" aria-hidden="true" />
            )}
            <span>{isReading ? 'Stop' : 'Listen'}</span>
          </button>
        </div>

        {speechNotice && (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] bg-subtle px-3.5 py-2.5 type-caption font-bold text-ink"
          >
            <span>{speechNotice}</span>
            <div className="flex flex-wrap gap-2">
              {canFallbackToEnglish && (
                <button
                  type="button"
                  onClick={onReadEnglish}
                  className="inline-flex min-h-[44px] items-center rounded-[10px] bg-card px-3 type-caption font-bold text-ink"
                >
                  Read in English
                </button>
              )}
              <button
                type="button"
                onClick={onDismissSpeech}
                className="inline-flex min-h-[44px] items-center rounded-[10px] bg-canvas px-3 type-caption font-bold text-muted"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}

        {todayStates.length === 0 ? (
          <p className="type-body text-muted">No scheduled doses for today.</p>
        ) : (
          <ol className="space-y-2">
            {todayStates.map((state) => {
              const statusLabel =
                state.status === 'taken'
                  ? 'Taken'
                  : state.status === 'missed'
                    ? 'Missed'
                    : state.status === 'snoozed'
                      ? 'Snoozed'
                      : state.status === 'skipped'
                        ? 'Skipped'
                        : 'Upcoming';
              return (
                <li
                  key={state.dose.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-[16px] border border-border-subtle bg-card/85 px-4 py-3"
                >
                  <div className="min-w-0">
                    <p className="type-caption font-bold text-accent-text">
                      {state.dose.timeLabel}
                    </p>
                    <p className="truncate type-body font-bold text-ink">
                      {state.dose.medicineName}
                    </p>
                  </div>
                  <span className="rounded-full bg-subtle px-3 py-1 text-[12px] font-bold text-ink">
                    {statusLabel}
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}

const HOME_FOUR_QUICK_ACTIONS = [
  { to: '/app/medicines', label: 'Add medicine', Icon: Pill },
  { to: '/app/scan', label: 'Scan', Icon: ScanLine },
  { to: '/app/doctors', label: 'Find a doctor', Icon: Stethoscope },
  { to: '/app/card', label: 'Emergency card', Icon: IdCard },
] as const;

export function HomeQuickActionsCard() {
  return (
    <section
      aria-labelledby="home-quick-actions-heading"
      className="glass-card flex flex-col justify-between gap-4 p-6"
    >
      <h2 id="home-quick-actions-heading" className="type-heading text-ink">
        Quick actions
      </h2>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {HOME_FOUR_QUICK_ACTIONS.map(({ to, label, Icon }) => (
          <Link
            key={to}
            to={to}
            className="flex min-h-[76px] items-center gap-3 rounded-[20px] border border-border-subtle bg-card px-4 py-3 type-body font-bold text-ink no-underline transition-colors hover:bg-subtle"
          >
            <span
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-subtle text-primary"
              aria-hidden="true"
            >
              <Icon className="h-5 w-5" />
            </span>
            <span>{label}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function HomeUpcomingAppointmentCard({
  appointment,
  loading,
  error,
}: {
  appointment: HomeUpcomingAppointment | null;
  loading: boolean;
  error: string | null;
}) {
  if (loading) {
    return (
      <section
        aria-busy="true"
        aria-label="Loading upcoming appointment"
        className="glass-card space-y-3 p-6"
      >
        <div className="h-4 w-40 animate-pulse rounded-full bg-subtle" />
        <div className="h-6 w-56 animate-pulse rounded-full bg-subtle" />
        <div className="h-10 w-36 animate-pulse rounded-full bg-subtle" />
      </section>
    );
  }

  if (error) {
    return (
      <section role="alert" className="glass-card space-y-2 p-6">
        <h2 className="type-heading text-ink">Upcoming appointment</h2>
        <p className="type-caption text-danger-fg">{error}</p>
      </section>
    );
  }

  if (!appointment) return null;

  const canJoinNow =
    appointment.visitType === 'online' &&
    appointment.status === 'accepted' &&
    Boolean(appointment.jitsiMeetingUrl) &&
    isWithinJoinWindow(appointment.slotStart, appointment.slotEnd);

  return (
    <section
      aria-labelledby="home-appt-heading"
      className="glass-card flex flex-col justify-between gap-4 p-6"
    >
      <div className="space-y-2">
        <div className="flex items-center gap-2 type-caption font-bold text-accent-text">
          <Calendar className="h-4 w-4" aria-hidden="true" />
          <span>Upcoming appointment</span>
        </div>
        <h2 id="home-appt-heading" className="type-heading text-ink">
          {appointment.doctorName}
        </h2>
        <p className="type-body text-ink">
          {formatIstDateTime(appointment.slotStart)} – {formatIstTimeOnly(appointment.slotEnd)}
        </p>
        <p className="type-caption text-muted">
          {VISIT_TYPE_LABELS[appointment.visitType]} · {appointment.status.replace('_', ' ')}
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {canJoinNow && appointment.jitsiMeetingUrl && (
          <a
            href={appointment.jitsiMeetingUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-primary px-5 type-caption font-bold text-on-primary no-underline hover:bg-primary-hover"
          >
            <Video className="h-4 w-4" aria-hidden="true" />
            <span>Join video call</span>
          </a>
        )}
        <Link
          to="/app/appointments"
          className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-ink no-underline hover:bg-subtle"
        >
          Open My appointments
        </Link>
      </div>
    </section>
  );
}

export function HomeWeeklyStreakCard({
  onTimePercent,
  takenCount,
  totalLoggedCount,
  currentStreak,
}: {
  onTimePercent: number;
  takenCount: number;
  totalLoggedCount: number;
  currentStreak: number;
}) {
  return (
    <section
      aria-labelledby="home-week-streak-heading"
      className="glass-card flex flex-col justify-between gap-4 p-6"
    >
      <div className="space-y-3">
        <h2 id="home-week-streak-heading" className="type-heading text-ink">
          This week and streak
        </h2>

        {totalLoggedCount === 0 ? (
          <p className="type-body text-muted">
            No saved dose logs this week yet. Mark doses on Today to track your real streak.
          </p>
        ) : (
          <div className="space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-[18px] bg-subtle p-4">
                <p className="type-caption font-bold text-accent-text">On time this week</p>
                <p className="mt-1 font-display text-[2rem] font-normal leading-none text-ink">
                  {onTimePercent}%
                </p>
                <p className="mt-1 text-[13px] text-muted">
                  {takenCount} of {totalLoggedCount} doses
                </p>
              </div>
              <div className="rounded-[18px] bg-subtle p-4">
                <p className="type-caption font-bold text-accent-text">Current streak</p>
                <p className="mt-1 font-display text-[2rem] font-normal leading-none text-ink">
                  {currentStreak}
                </p>
                <p className="mt-1 text-[13px] text-muted">
                  {currentStreak === 1 ? 'day' : 'days'}
                </p>
              </div>
            </div>

            {/* Teal palette bar — never safety colours */}
            <div
              className="h-2.5 w-full overflow-hidden rounded-full bg-subtle"
              aria-hidden="true"
            >
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${onTimePercent}%` }}
              />
            </div>
          </div>
        )}
      </div>

      <Link
        to="/app/history"
        className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-ink no-underline hover:bg-subtle"
      >
        Open dose history
      </Link>
    </section>
  );
}

export function HomeFamilyCaregiverCard({
  missedItems,
}: {
  missedItems: HomeCaregiverMissedItem[];
}) {
  if (missedItems.length === 0) return null;

  return (
    <section
      aria-labelledby="home-family-heading"
      className="glass-card flex flex-col justify-between gap-4 p-6"
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2 type-caption font-bold text-accent-text">
          <Users className="h-4 w-4" aria-hidden="true" />
          <span>Family caregiver view</span>
        </div>
        <h2 id="home-family-heading" className="type-heading text-ink">
          Missed doses in shared family
        </h2>
        <ul className="space-y-2">
          {missedItems.slice(0, 4).map((item) => (
            <li
              key={item.id}
              className="rounded-[16px] border border-border-subtle bg-card px-4 py-3"
            >
              <p className="type-body font-bold text-ink">{item.personName}</p>
              <p className="type-caption text-muted">{item.detail}</p>
            </li>
          ))}
        </ul>
      </div>

      <Link
        to="/app/family"
        className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-ink no-underline hover:bg-subtle"
      >
        Open Family
      </Link>
    </section>
  );
}

export function HomeLowStockCard({
  items,
  loading,
}: {
  items: HomeLowStockItem[];
  loading: boolean;
}) {
  if (loading) {
    return (
      <section
        aria-busy="true"
        aria-label="Loading refill reminders"
        className="glass-card space-y-3 p-6"
      >
        <div className="h-4 w-36 animate-pulse rounded-full bg-subtle" />
        <div className="h-10 w-full animate-pulse rounded-[14px] bg-subtle" />
      </section>
    );
  }

  if (items.length === 0) return null;

  return (
    <section
      aria-labelledby="home-refills-heading"
      className="glass-card flex flex-col justify-between gap-4 p-6"
    >
      <div className="space-y-3">
        <div className="flex items-center gap-2 type-caption font-bold text-accent-text">
          <Package className="h-4 w-4" aria-hidden="true" />
          <span>Refill reminders</span>
        </div>
        <h2 id="home-refills-heading" className="type-heading text-ink">
          Low stock ({items.length})
        </h2>
        <ul className="space-y-2">
          {items.slice(0, 4).map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-2 rounded-[16px] bg-subtle px-4 py-3"
            >
              <span className="type-body font-bold text-ink">{item.medicineName}</span>
              <span className="type-caption font-bold text-accent-text">
                {item.quantityOnHand} {item.unitLabel} left
              </span>
            </li>
          ))}
        </ul>
      </div>

      <Link
        to="/app/inventory"
        className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-ink no-underline hover:bg-subtle"
      >
        Manage refills
      </Link>
    </section>
  );
}
