import { useEffect, useMemo, useState } from 'react';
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
  Volume2,
  VolumeX,
} from 'lucide-react';
import {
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
import {
  getTranslation,
  translateFoodNote,
  translateOverallSafetyMessage,
  translateSafetyReason,
} from '../i18n';
import { EN_STRINGS } from '../i18n/en';
import { speakHumanText } from '../lib/speech';

const TIME_ORDER: TimeOfDay[] = ['morning', 'afternoon', 'evening', 'night'];

interface UndoSnapshot {
  doseId: string;
  previousLog: DoseLogEntry | undefined;
  message: string;
}

function StatusBadge({
  status,
  label,
}: {
  status: EffectiveDoseStatus;
  label: string;
}) {
  if (status === 'taken') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-safe-bg px-3 py-1 type-caption font-bold text-safe-fg">
        <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === 'missed') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-danger-bg px-3 py-1 type-caption font-bold text-danger-fg">
        <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === 'snoozed') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-caution-bg px-3 py-1 type-caption font-bold text-caution-fg">
        <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  if (status === 'skipped') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-unknown-bg px-3 py-1 type-caption font-bold text-unknown-fg">
        <SkipForward className="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-3 py-1 type-caption font-bold text-muted">
      <Clock className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function TodayPage() {
  const { activeProfile } = useDemoFamily();
  const { language, announce } = useAppSettings();
  const { result: safetyResult, isLoading: safetyLoading } = useSafetyCheck();
  const {
    appClockLabel,
    getTodayStatesForProfile,
    logDoseAction,
    restoreDoseLog,
    fastForwardOneHour,
  } = useDoseLogs();

  const t = getTranslation(language);

  const [undoSnapshot, setUndoSnapshot] = useState<UndoSnapshot | null>(null);
  const [recentlyTakenId, setRecentlyTakenId] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechNotice, setSpeechNotice] = useState<string | null>(null);
  const [showEnglishVoiceFallback, setShowEnglishVoiceFallback] = useState(false);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const loadVoices = () => setVoices(window.speechSynthesis.getVoices());
    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    setSpeechNotice(null);
    setShowEnglishVoiceFallback(false);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [language, activeProfile.id]);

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

  const formatStatusLabel = (
    status: EffectiveDoseStatus,
    displayTime: string | undefined,
    overdueMinutes: number,
    scheduledTimeLabel: string,
  ) => {
    if (status === 'taken') {
      return displayTime ? t.today.status.takenAt(displayTime) : t.today.status.taken;
    }
    if (status === 'missed') {
      return t.today.status.missed(overdueMinutes, scheduledTimeLabel);
    }
    if (status === 'snoozed') {
      return displayTime ? t.today.status.snoozedAt(displayTime) : t.today.status.snoozed;
    }
    if (status === 'skipped') {
      return displayTime ? t.today.status.skippedAt(displayTime) : t.today.status.skipped;
    }
    return t.today.status.dueToday;
  };

  const handleReadAloudToday = (useEnglishFallback = false) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSpeechNotice(t.today.noSpeechSupport);
      setShowEnglishVoiceFallback(false);
      announce(t.today.noSpeechSupport);
      return;
    }

    if (isSpeaking && !useEnglishFallback) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      setSpeechNotice(null);
      setShowEnglishVoiceFallback(false);
      return;
    }

    const spokenText = useEnglishFallback
      ? nextDoseState
        ? EN_STRINGS.today.speechSummaryNext(
            activeProfile.shortName,
            nextDoseState.dose.medicineName,
            nextDoseState.dose.timeLabel,
            nextDoseState.dose.foodInstruction,
          )
        : EN_STRINGS.today.speechSummaryAllDone(activeProfile.shortName)
      : nextDoseState
        ? t.today.speechSummaryNext(
            activeProfile.shortName,
            nextDoseState.dose.medicineName,
            nextDoseState.dose.timeLabel,
            translateFoodNote(nextDoseState.dose.foodInstruction, t),
          )
        : t.today.speechSummaryAllDone(activeProfile.shortName);

    const outcome = speakHumanText({
      text: spokenText,
      language: useEnglishFallback ? 'en' : language,
      voices,
      fallbackToEnglish: false,
      onStart: (voiceName) => {
        setIsSpeaking(true);
        setShowEnglishVoiceFallback(false);
        setSpeechNotice(`${t.today.readingNow} (${voiceName})`);
      },
      onEnd: () => {
        setIsSpeaking(false);
        setSpeechNotice(null);
      },
      onError: () => {
        setIsSpeaking(false);
        setSpeechNotice(t.today.noVoiceForLanguage);
        setShowEnglishVoiceFallback(language !== 'en');
      },
    });

    if (!outcome.started) {
      const msg =
        outcome.reason === 'unsupported'
          ? t.today.noSpeechSupport
          : t.today.noVoiceForLanguage;
      setSpeechNotice(msg);
      setShowEnglishVoiceFallback(outcome.reason === 'no-voice' && language !== 'en');
      announce(msg);
    }
  };

  const handleAction = (dose: DemoDose, nextStatus: DoseLogStatus) => {
    const previousLog = logDoseAction(dose, nextStatus);

    const actionMessage =
      nextStatus === 'taken'
        ? t.today.toast.taken(dose.medicineName)
        : nextStatus === 'snoozed'
          ? t.today.toast.snoozed(dose.medicineName)
          : t.today.toast.skipped(dose.medicineName);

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
    announce(t.today.toast.undone);
    setUndoSnapshot(null);
  };

  // Live banner synced with Safety screen (/check result)
  const safetyBanner = useMemo(() => {
    if (safetyLoading && !safetyResult) {
      return {
        styles: 'border-unknown-fg/25 bg-unknown-bg text-unknown-fg',
        Icon: HelpCircle,
        title: t.today.checkingSafety,
        summary: t.today.checkingSafetyBody,
        showDraftNotice: false,
      };
    }
    if (!safetyResult) return null;

    const firstReason = safetyResult.reasons[0]
      ? translateSafetyReason(safetyResult.reasons[0], safetyResult.backendReachable, t)
      : null;
    const overallMessage = translateOverallSafetyMessage(safetyResult, t);
    const showDraftNotice = !t.safetyTranslationReviewed;

    if (safetyResult.status === 'red') {
      return {
        styles: 'border-danger-fg/35 bg-danger-bg text-danger-fg',
        Icon: ShieldAlert,
        title: firstReason?.title || t.safety.badgeRed,
        summary: firstReason?.what || overallMessage,
        showDraftNotice,
      };
    }
    if (safetyResult.status === 'yellow') {
      return {
        styles: 'border-caution-fg/35 bg-caution-bg text-caution-fg',
        Icon: AlertTriangle,
        title: firstReason?.title || t.safety.badgeYellow,
        summary: firstReason?.what || overallMessage,
        showDraftNotice,
      };
    }
    if (safetyResult.status === 'green') {
      return {
        styles: 'border-safe-fg/30 bg-safe-bg text-safe-fg',
        Icon: Check,
        title: t.today.checkedMedicinesTitle,
        summary: overallMessage,
        showDraftNotice,
      };
    }
    return {
      styles: 'border-unknown-fg/30 bg-unknown-bg text-unknown-fg',
      Icon: HelpCircle,
      title: firstReason?.title || t.safety.statusMessageUnreachable,
      summary: overallMessage,
      showDraftNotice,
    };
  }, [safetyLoading, safetyResult, t]);

  return (
    <div className="space-y-8">
      {/* Page title + read-aloud + demo clock control */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="type-caption font-bold text-muted">
              {t.today.dosesProgress(takenCount, profileStates.length, appClockLabel)}
            </p>
            <h1 className="mt-1 type-display text-ink">{t.today.title}</h1>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => handleReadAloudToday(false)}
              aria-pressed={isSpeaking}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-subtle"
            >
              {isSpeaking ? (
                <VolumeX className="h-4 w-4 text-primary" aria-hidden="true" />
              ) : (
                <Volume2 className="h-4 w-4 text-primary" aria-hidden="true" />
              )}
              <span>{isSpeaking ? t.today.stopReading : t.today.readAloud}</span>
            </button>

            <button
              type="button"
              onClick={fastForwardOneHour}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-subtle"
            >
              <FastForward className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>{t.today.fastForward}</span>
            </button>
          </div>
        </div>

        {speechNotice && (
          <div
            role="status"
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-border-subtle bg-subtle px-4 py-3 type-caption font-bold text-ink"
          >
            <span>{speechNotice}</span>
            {showEnglishVoiceFallback && (
              <button
                type="button"
                onClick={() => handleReadAloudToday(true)}
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-canvas"
              >
                Read in English voice instead
              </button>
            )}
          </div>
        )}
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
              <div className="max-w-[60ch] space-y-1.5">
                <h2 className="type-heading text-current">{safetyBanner.title}</h2>
                <p className="type-body text-ink">{safetyBanner.summary}</p>
                {safetyBanner.showDraftNotice && (
                  <p className="inline-flex rounded-full border border-current/25 bg-card px-3 py-1 type-caption font-bold text-ink">
                    {t.draftTranslationNotice}
                  </p>
                )}
              </div>
            </div>

            <Link
              to="/app/safety"
              className="inline-flex min-h-[48px] shrink-0 items-center justify-center rounded-full border border-current/30 bg-card px-5 type-caption font-bold text-ink no-underline hover:bg-canvas"
            >
              {t.today.openSafetyWarnings}
            </Link>
          </div>
        </section>
      )}

      {/* Next-dose card: answers "What do I take now?" */}
      <section
        aria-labelledby="next-dose-heading"
        className="rounded-[28px] border border-border-subtle bg-subtle p-6 sm:p-7"
      >
        <p className="type-caption font-bold text-primary">{t.today.whatToTakeNow}</p>

        {nextDoseState ? (
          <div className="mt-3 space-y-5">
            <div className="flex flex-wrap items-start gap-4">
              <PillPicture shape={nextDoseState.dose.pillShape} />
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 id="next-dose-heading" className="type-heading text-ink">
                    {nextDoseState.dose.medicineName}
                  </h2>
                  <StatusBadge
                    status={nextDoseState.status}
                    label={formatStatusLabel(
                      nextDoseState.status,
                      nextDoseState.log?.displayTime,
                      nextDoseState.overdueMinutes,
                      nextDoseState.dose.timeLabel,
                    )}
                  />
                </div>
                <p className="type-body text-ink">
                  {nextDoseState.dose.timeLabel} · {nextDoseState.dose.doseDetail}
                </p>
                <p className="max-w-[60ch] type-caption text-muted">
                  {translateFoodNote(nextDoseState.dose.foodInstruction, t)}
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
                <span>{t.today.iTookIt}</span>
              </button>
              <button
                type="button"
                onClick={() => handleAction(nextDoseState.dose, 'snoozed')}
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-ink hover:bg-canvas"
              >
                {t.today.snooze15}
              </button>
              <button
                type="button"
                onClick={() => handleAction(nextDoseState.dose, 'skipped')}
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-muted hover:bg-canvas"
              >
                {t.today.skipThisDose}
              </button>
            </div>
          </div>
        ) : (
          <div className="mt-3 space-y-1">
            <h2 id="next-dose-heading" className="type-heading text-safe-fg">
              {t.today.allDoneHeading}
            </h2>
            <p className="max-w-[60ch] type-body text-muted">
              {t.today.allDoneBody(activeProfile.shortName)}
            </p>
          </div>
        )}
      </section>

      {/* Signature "Today" day path: morning to night */}
      <section aria-labelledby="day-path-heading" className="space-y-5">
        <div>
          <h2 id="day-path-heading" className="type-heading text-ink">
            {t.today.dayPathHeading}
          </h2>
          <p className="mt-1 max-w-[62ch] type-caption text-muted">
            {t.today.dayPathSubtitle}
          </p>
        </div>

        <ol className="relative space-y-6 border-l-2 border-border-subtle pl-5 sm:pl-7">
          {TIME_ORDER.map((period) => {
            const periodStates = profileStates.filter((s) => s.dose.timeOfDay === period);
            if (periodStates.length === 0) return null;
            const meta = t.today.periods[period];

            return (
              <li key={period} className="relative space-y-3">
                <span
                  className="absolute -left-[29px] top-1.5 h-3.5 w-3.5 rounded-full border-2 border-primary bg-canvas sm:-left-[37px]"
                  aria-hidden="true"
                />

                <div className="flex flex-wrap items-baseline gap-2">
                  <h3 className="type-heading text-ink">{meta.label}</h3>
                  <span className="type-caption text-muted">{meta.window}</span>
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
                              <StatusBadge
                                status={state.status}
                                label={formatStatusLabel(
                                  state.status,
                                  state.log?.displayTime,
                                  state.overdueMinutes,
                                  dose.timeLabel,
                                )}
                              />
                            </div>

                            <h4 className="font-display text-[1.375rem] font-semibold leading-tight tracking-[-0.015em] text-ink">
                              {dose.medicineName}
                            </h4>
                            <p className="type-body text-ink">{dose.doseDetail}</p>
                            <p className="max-w-[60ch] type-caption text-muted">
                              {translateFoodNote(dose.foodInstruction, t)}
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
                              <span>{t.today.iTookIt}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAction(dose, 'snoozed')}
                              className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-ink hover:bg-subtle"
                            >
                              {t.today.snooze15}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAction(dose, 'skipped')}
                              className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-muted hover:bg-subtle"
                            >
                              {t.today.skipShort}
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
            <span>{t.today.undo}</span>
          </button>
        </div>
      )}
    </div>
  );
}
