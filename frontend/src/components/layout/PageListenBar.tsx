import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { Volume2, VolumeX } from 'lucide-react';
import { useDemoFamily } from '../../context/DemoFamilyContext';
import { useDoseLogs } from '../../context/DoseLogContext';
import { useSafetyCheck } from '../../context/SafetyCheckContext';
import { usePageSpeechData } from '../../context/PageSpeechContext';
import { useSpeechFeedback } from '../../hooks/useSpeechFeedback';
import { buildPageSpeechScript } from '../../lib/speech';

interface PageListenBarProps {
  compact?: boolean;
}

export function PageListenBar({ compact = false }: PageListenBarProps) {
  const { pathname } = useLocation();
  const { profiles, activeProfile, isSignedInMode } = useDemoFamily();
  const { getTodayStatesForProfile, getMissedDosesToday, getWeeklySummary } = useDoseLogs();
  const { result: safetyResult } = useSafetyCheck();
  const { data: livePageData } = usePageSpeechData();
  const {
    speakingId,
    notice,
    canFallbackToEnglish,
    speak,
    stop,
    readFallbackInEnglish,
    dismissNotice,
  } = useSpeechFeedback();

  // Stop any playing page speech cleanly when navigating to another page
  useEffect(() => {
    stop();
  }, [pathname, stop]);

  const isReading = speakingId === 'page-listen';

  const handleListen = () => {
    const todayStates = getTodayStatesForProfile(activeProfile.id);
    const nextState =
      todayStates.find(
        (s) => s.status === 'missed' || s.status === 'pending' || s.status === 'snoozed',
      ) ?? null;
    const takenDosesCount = todayStates.filter((s) => s.status === 'taken').length;
    const remainingDosesCount = Math.max(0, todayStates.length - takenDosesCount);
    const weekly = getWeeklySummary(activeProfile.id);
    const missedAlertsCount = getMissedDosesToday().length;

    void speak('page-listen', (lang) =>
      buildPageSpeechScript({
        pathname,
        language: lang,
        personName: activeProfile.shortName || activeProfile.fullName,
        isGuestDemo: !isSignedInMode,
        nextDose: nextState?.dose ?? null,
        remainingDosesCount,
        takenDosesCount,
        totalDosesCount: todayStates.length,
        medicines: activeProfile.medicines.map((m) => m.name),
        allergies: activeProfile.allergies,
        conditions: activeProfile.conditions,
        bloodGroup: activeProfile.bloodGroup,
        safetyResult,
        familyCount: profiles.length,
        missedAlertsCount,
        weeklyAdherencePercent: weekly.adherencePercent,
        matchingDoctorsCount: livePageData.matchingDoctorsCount,
        historyOnTimePercent: livePageData.historyOnTimePercent,
        historyCurrentStreak: livePageData.historyCurrentStreak,
        historyTotalLogs: livePageData.historyTotalLogs,
        doctorWorkspaceStatus: livePageData.doctorWorkspaceStatus,
        doctorIncomingCount: livePageData.doctorIncomingCount,
        adminPendingCount: livePageData.adminPendingCount,
      }),
    );
  };

  return (
    <div
      className={compact ? 'space-y-2.5 print:hidden' : 'mb-5 space-y-2.5 print:hidden'}
      aria-label="Read this page aloud"
    >
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleListen}
          aria-pressed={isReading}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-border-subtle bg-card px-4 py-2 type-caption font-bold text-ink transition-colors hover:bg-subtle"
        >
          <Volume2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span>Listen to this page</span>
        </button>

        {isReading && (
          <button
            type="button"
            onClick={stop}
            className="inline-flex min-h-[48px] items-center gap-2 rounded-full bg-primary px-4 py-2 type-caption font-bold text-on-primary transition-colors hover:bg-primary-hover"
          >
            <VolumeX className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Stop</span>
          </button>
        )}
      </div>

      {notice && (
        <div
          role="status"
          aria-live="polite"
          className="flex flex-wrap items-center justify-between gap-2.5 rounded-[18px] border border-border-subtle bg-subtle px-4 py-2.5 type-caption font-bold text-ink"
        >
          <span>{notice}</span>
          <div className="flex flex-wrap items-center gap-2">
            {canFallbackToEnglish && (
              <button
                type="button"
                onClick={() => void readFallbackInEnglish()}
                className="inline-flex min-h-[48px] items-center justify-center rounded-[12px] border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-canvas"
              >
                Read in English
              </button>
            )}
            <button
              type="button"
              onClick={dismissNotice}
              className="inline-flex min-h-[48px] items-center justify-center rounded-[12px] border border-border-subtle bg-canvas px-4 type-caption font-bold text-muted hover:bg-card"
            >
              Dismiss
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
