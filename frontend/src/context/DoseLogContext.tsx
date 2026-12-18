import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  INITIAL_DEMO_DOSES,
  type DemoDose,
  type DoseLogStatus,
  type EffectiveDoseStatus,
} from '../data/demoDoses';
import { useAppSettings } from './AppSettingsContext';

export interface DoseLogEntry {
  doseId: string;
  profileId: string;
  medicineName: string;
  dateKey: string; // YYYY-MM-DD
  status: DoseLogStatus | 'missed';
  timestamp: string; // ISO string
  displayTime: string; // e.g. "1:35 PM"
}

export interface ComputedDoseState {
  dose: DemoDose;
  status: EffectiveDoseStatus;
  statusNote?: string;
  log?: DoseLogEntry;
  overdueMinutes: number;
}

export interface AdherenceCounts {
  taken: number;
  skipped: number;
  snoozed: number;
  missed: number;
  totalLoggedOrDue: number;
  adherencePercent: number;
}

interface DoseLogContextValue {
  doses: DemoDose[];
  logs: DoseLogEntry[];
  appMinutes: number;
  appClockLabel: string;
  todayDateKey: string;
  getTodayDoseState: (dose: DemoDose) => ComputedDoseState;
  getTodayStatesForProfile: (profileId: string) => ComputedDoseState[];
  getMissedDosesToday: () => ComputedDoseState[];
  logDoseAction: (dose: DemoDose, status: DoseLogStatus) => DoseLogEntry | undefined;
  restoreDoseLog: (doseId: string, previousLog: DoseLogEntry | undefined) => void;
  fastForwardOneHour: () => void;
  resetDemoLogsAndClock: () => void;
  getWeeklySummary: (profileId?: string) => AdherenceCounts;
}

const LOGS_STORAGE_KEY = 'paracetamol.doseLogs.v1';
const CLOCK_STORAGE_KEY = 'paracetamol.demoClockMinutes.v1';
const DEFAULT_APP_MINUTES = 13 * 60 + 15; // 1:15 PM

function formatMinutesAsClock(totalMinutes: number): string {
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const hours24 = Math.floor(wrapped / 60);
  const mins = wrapped % 60;
  const period = hours24 >= 12 ? 'PM' : 'AM';
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${mins.toString().padStart(2, '0')} ${period}`;
}

function getDateKeyOffset(daysAgo: number): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildInitialSeedLogs(): DoseLogEntry[] {
  const todayKey = getDateKeyOffset(0);
  const seeded: DoseLogEntry[] = [];

  // Today's initial taken doses from INITIAL_DEMO_DOSES
  for (const dose of INITIAL_DEMO_DOSES) {
    if (dose.defaultStatus) {
      seeded.push({
        doseId: dose.id,
        profileId: dose.profileId,
        medicineName: dose.medicineName,
        dateKey: todayKey,
        status: dose.defaultStatus,
        timestamp: new Date().toISOString(),
        displayTime: dose.defaultStatusTime || dose.timeLabel,
      });
    }
  }

  // Previous 6 days of realistic demo logs so the 7-day weekly summary is populated
  for (let daysAgo = 1; daysAgo <= 6; daysAgo++) {
    const dateKey = getDateKeyOffset(daysAgo);
    for (const dose of INITIAL_DEMO_DOSES) {
      let status: DoseLogStatus | 'missed' = 'taken';
      if (dose.id === 'aaji-aft-1' && daysAgo === 2) status = 'skipped';
      else if (dose.id === 'aaji-eve-1' && daysAgo === 4) status = 'missed';
      else if (dose.id === 'rohan-night-1' && daysAgo === 3) status = 'snoozed';
      else if (dose.id === 'aarav-night-1' && daysAgo === 5) status = 'taken';

      seeded.push({
        doseId: dose.id,
        profileId: dose.profileId,
        medicineName: dose.medicineName,
        dateKey,
        status,
        timestamp: new Date(Date.now() - daysAgo * 86400000).toISOString(),
        displayTime: dose.timeLabel,
      });
    }
  }

  return seeded;
}

const DoseLogContext = createContext<DoseLogContextValue | null>(null);

export function DoseLogProvider({ children }: { children: ReactNode }) {
  const { announce } = useAppSettings();
  const todayDateKey = useMemo(() => getDateKeyOffset(0), []);

  const [logs, setLogs] = useState<DoseLogEntry[]>(() => {
    try {
      const raw = localStorage.getItem(LOGS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as DoseLogEntry[];
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      }
    } catch {
      // Fallback to initial demo logs if storage is unavailable
    }
    return buildInitialSeedLogs();
  });

  const [appMinutes, setAppMinutes] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(CLOCK_STORAGE_KEY);
      if (raw !== null) {
        const parsed = Number(raw);
        if (Number.isFinite(parsed) && parsed >= 0 && parsed < 1440) return parsed;
      }
    } catch {
      // Fallback to default clock
    }
    return DEFAULT_APP_MINUTES;
  });

  useEffect(() => {
    try {
      localStorage.setItem(LOGS_STORAGE_KEY, JSON.stringify(logs));
    } catch {
      // Ignore storage quota errors
    }
  }, [logs]);

  useEffect(() => {
    try {
      localStorage.setItem(CLOCK_STORAGE_KEY, String(appMinutes));
    } catch {
      // Ignore storage errors
    }
  }, [appMinutes]);

  const getTodayDoseState = useCallback(
    (dose: DemoDose): ComputedDoseState => {
      const todayLog = logs.find(
        (entry) => entry.doseId === dose.id && entry.dateKey === todayDateKey,
      );

      if (todayLog?.status === 'taken') {
        return {
          dose,
          status: 'taken',
          statusNote: `Taken at ${todayLog.displayTime}`,
          log: todayLog,
          overdueMinutes: 0,
        };
      }

      if (todayLog?.status === 'skipped') {
        return {
          dose,
          status: 'skipped',
          statusNote: `Skipped at ${todayLog.displayTime}`,
          log: todayLog,
          overdueMinutes: 0,
        };
      }

      const overdueMinutes = appMinutes - dose.scheduledMinutes;
      // Missed when scheduled time + 60 minutes has passed with no taken log
      if (overdueMinutes > 60) {
        return {
          dose,
          status: 'missed',
          statusNote: `Missed (${overdueMinutes} min past ${dose.timeLabel})`,
          log: todayLog,
          overdueMinutes,
        };
      }

      if (todayLog?.status === 'snoozed') {
        return {
          dose,
          status: 'snoozed',
          statusNote: `Snoozed at ${todayLog.displayTime}`,
          log: todayLog,
          overdueMinutes: Math.max(0, overdueMinutes),
        };
      }

      return {
        dose,
        status: 'pending',
        overdueMinutes: Math.max(0, overdueMinutes),
      };
    },
    [logs, todayDateKey, appMinutes],
  );

  const getTodayStatesForProfile = useCallback(
    (profileId: string) =>
      INITIAL_DEMO_DOSES.filter((d) => d.profileId === profileId).map(getTodayDoseState),
    [getTodayDoseState],
  );

  const getMissedDosesToday = useCallback(
    () =>
      INITIAL_DEMO_DOSES.map(getTodayDoseState).filter((state) => state.status === 'missed'),
    [getTodayDoseState],
  );

  const logDoseAction = useCallback(
    (dose: DemoDose, status: DoseLogStatus): DoseLogEntry | undefined => {
      const previous = logs.find(
        (entry) => entry.doseId === dose.id && entry.dateKey === todayDateKey,
      );
      const displayTime = formatMinutesAsClock(appMinutes);
      const newEntry: DoseLogEntry = {
        doseId: dose.id,
        profileId: dose.profileId,
        medicineName: dose.medicineName,
        dateKey: todayDateKey,
        status,
        timestamp: new Date().toISOString(),
        displayTime,
      };

      setLogs((prev) => [
        ...prev.filter((e) => !(e.doseId === dose.id && e.dateKey === todayDateKey)),
        newEntry,
      ]);

      return previous;
    },
    [logs, todayDateKey, appMinutes],
  );

  const restoreDoseLog = useCallback(
    (doseId: string, previousLog: DoseLogEntry | undefined) => {
      setLogs((prev) => {
        const withoutCurrent = prev.filter(
          (e) => !(e.doseId === doseId && e.dateKey === todayDateKey),
        );
        return previousLog ? [...withoutCurrent, previousLog] : withoutCurrent;
      });
    },
    [todayDateKey],
  );

  const fastForwardOneHour = useCallback(() => {
    setAppMinutes((prev) => {
      const next = Math.min(23 * 60 + 55, prev + 60);
      announce(`Demo clock moved forward to ${formatMinutesAsClock(next)}.`);
      return next;
    });
  }, [announce]);

  const resetDemoLogsAndClock = useCallback(() => {
    setLogs(buildInitialSeedLogs());
    setAppMinutes(DEFAULT_APP_MINUTES);
    announce('Reset demo clock to 1:15 PM and restored sample logs.');
  }, [announce]);

  const getWeeklySummary = useCallback(
    (profileId?: string): AdherenceCounts => {
      const validDates = new Set<string>();
      for (let i = 0; i < 7; i++) {
        validDates.add(getDateKeyOffset(i));
      }

      let taken = 0;
      let skipped = 0;
      let snoozed = 0;
      let missed = 0;

      // Historical logs (past 6 days)
      for (const entry of logs) {
        if (entry.dateKey === todayDateKey) continue;
        if (!validDates.has(entry.dateKey)) continue;
        if (profileId && entry.profileId !== profileId) continue;

        if (entry.status === 'taken') taken++;
        else if (entry.status === 'skipped') skipped++;
        else if (entry.status === 'snoozed') snoozed++;
        else if (entry.status === 'missed') missed++;
      }

      // Today's live computed states (includes live missed-dose detection)
      const todayDoses = profileId
        ? INITIAL_DEMO_DOSES.filter((d) => d.profileId === profileId)
        : INITIAL_DEMO_DOSES;

      for (const dose of todayDoses) {
        const state = getTodayDoseState(dose);
        if (state.status === 'taken') taken++;
        else if (state.status === 'skipped') skipped++;
        else if (state.status === 'snoozed') snoozed++;
        else if (state.status === 'missed') missed++;
      }

      const totalLoggedOrDue = taken + skipped + snoozed + missed;
      const adherencePercent =
        totalLoggedOrDue > 0 ? Math.round((taken / totalLoggedOrDue) * 100) : 0;

      return {
        taken,
        skipped,
        snoozed,
        missed,
        totalLoggedOrDue,
        adherencePercent,
      };
    },
    [logs, todayDateKey, getTodayDoseState],
  );

  const value = useMemo<DoseLogContextValue>(
    () => ({
      doses: INITIAL_DEMO_DOSES,
      logs,
      appMinutes,
      appClockLabel: formatMinutesAsClock(appMinutes),
      todayDateKey,
      getTodayDoseState,
      getTodayStatesForProfile,
      getMissedDosesToday,
      logDoseAction,
      restoreDoseLog,
      fastForwardOneHour,
      resetDemoLogsAndClock,
      getWeeklySummary,
    }),
    [
      logs,
      appMinutes,
      todayDateKey,
      getTodayDoseState,
      getTodayStatesForProfile,
      getMissedDosesToday,
      logDoseAction,
      restoreDoseLog,
      fastForwardOneHour,
      resetDemoLogsAndClock,
      getWeeklySummary,
    ],
  );

  return <DoseLogContext.Provider value={value}>{children}</DoseLogContext.Provider>;
}

export function useDoseLogs() {
  const ctx = useContext(DoseLogContext);
  if (!ctx) {
    throw new Error('useDoseLogs must be used inside DoseLogProvider');
  }
  return ctx;
}
