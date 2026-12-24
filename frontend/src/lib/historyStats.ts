import type { TimeOfDay } from '../data/demoDoses';

export type HistoryRange = 'week' | 'month' | 'year';

export interface HistoryLogInput {
  doseId: string;
  profileId: string;
  medicineName: string;
  dateKey: string; // YYYY-MM-DD
  status: 'taken' | 'skipped' | 'snoozed' | 'missed';
  displayTime?: string;
}

export interface CalendarStripDay {
  dateKey: string;
  weekdayShort: string;
  dayNumber: number;
  monthShort: string;
  year: number;
  isToday: boolean;
}

export interface StatusBreakdown {
  taken: number;
  skipped: number;
  snoozed: number;
  missed: number;
  total: number;
  onTimePercent: number;
}

export interface StreakStats {
  currentStreak: number;
  bestStreak: number;
}

export interface MonthlyOnTimeBar {
  monthKey: string; // YYYY-MM
  label: string; // e.g. "Mar 2026"
  taken: number;
  total: number;
  onTimePercent: number;
}

export interface TimeOfDayBar {
  period: TimeOfDay;
  label: string;
  taken: number;
  total: number;
  onTimePercent: number;
}

export interface DailyLinePoint {
  dateKey: string;
  shortLabel: string; // e.g. "14 Mar"
  taken: number;
  total: number;
  onTimePercent: number | null;
}

/**
 * Non-safety chart palette: strictly teal, deep teal, sea green, and soft blue.
 * Safety colours (red, yellow, green, grey) are never used here.
 */
export const HISTORY_CHART_PALETTE = {
  taken: '#0E7C86', // Accent teal
  snoozed: '#2E9E83', // Sea green
  skipped: '#3B82C4', // Soft blue
  missed: '#0B4F5C', // Deep teal
} as const;

const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const MONTH_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

export function toLocalDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKeyToUtcDayNumber(dateKey: string): number {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return NaN;
  const [y, m, d] = parts;
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function dateKeyOffsetFrom(baseDateKey: string, deltaDays: number): string {
  const parts = baseDateKey.split('-').map(Number);
  const dt = new Date(Date.UTC(parts[0], parts[1] - 1, parts[2] + deltaDays));
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, '0');
  const d = String(dt.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Builds a real calendar strip from the visitor's current device date,
 * highlighting today at `todayIndex`.
 */
export function buildDeviceCalendarStrip(
  referenceDate: Date = new Date(),
  totalDays = 7,
  todayIndex = Math.floor(totalDays / 2),
): CalendarStripDay[] {
  const safeTotal = Math.max(1, totalDays);
  const clampedTodayIndex = Math.max(0, Math.min(safeTotal - 1, todayIndex));
  const todayKey = toLocalDateKey(referenceDate);

  const days: CalendarStripDay[] = [];
  for (let i = 0; i < safeTotal; i++) {
    const offset = i - clampedTodayIndex;
    const d = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() + offset,
    );
    const key = toLocalDateKey(d);
    days.push({
      dateKey: key,
      weekdayShort: WEEKDAY_SHORT[d.getDay()],
      dayNumber: d.getDate(),
      monthShort: MONTH_SHORT[d.getMonth()],
      year: d.getFullYear(),
      isToday: key === todayKey,
    });
  }

  return days;
}

export function filterLogsByRange(
  logs: HistoryLogInput[],
  range: HistoryRange,
  todayDateKey: string,
): HistoryLogInput[] {
  const windowDays = range === 'week' ? 7 : range === 'month' ? 30 : 365;
  const startKey = dateKeyOffsetFrom(todayDateKey, -(windowDays - 1));
  return logs.filter((entry) => entry.dateKey >= startKey && entry.dateKey <= todayDateKey);
}

export function computeStatusBreakdown(logs: HistoryLogInput[]): StatusBreakdown {
  let taken = 0;
  let skipped = 0;
  let snoozed = 0;
  let missed = 0;

  for (const entry of logs) {
    if (entry.status === 'taken') taken += 1;
    else if (entry.status === 'skipped') skipped += 1;
    else if (entry.status === 'snoozed') snoozed += 1;
    else if (entry.status === 'missed') missed += 1;
  }

  const total = taken + skipped + snoozed + missed;
  const onTimePercent = total > 0 ? Math.round((taken / total) * 100) : 0;

  return { taken, skipped, snoozed, missed, total, onTimePercent };
}

/**
 * Computes current streak and best streak in consecutive calendar days.
 * A day qualifies for the streak when it has at least one logged dose and
 * every logged dose on that day has status "taken".
 * If today has no logged doses yet, current streak still counts consecutive
 * qualifying days ending yesterday so an active streak is not broken early in the day.
 */
export function computeStreaks(
  logs: HistoryLogInput[],
  todayDateKey: string,
): StreakStats {
  if (logs.length === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  const byDate = new Map<string, { taken: number; other: number }>();
  for (const entry of logs) {
    if (entry.dateKey > todayDateKey) continue;
    const bucket = byDate.get(entry.dateKey) ?? { taken: 0, other: 0 };
    if (entry.status === 'taken') bucket.taken += 1;
    else bucket.other += 1;
    byDate.set(entry.dateKey, bucket);
  }

  const qualifyingDayNums: number[] = [];
  const qualifyingSet = new Set<string>();

  for (const [dateKey, counts] of byDate.entries()) {
    if (counts.taken > 0 && counts.other === 0) {
      const dayNum = parseDateKeyToUtcDayNumber(dateKey);
      if (Number.isFinite(dayNum)) {
        qualifyingDayNums.push(dayNum);
        qualifyingSet.add(dateKey);
      }
    }
  }

  if (qualifyingDayNums.length === 0) {
    return { currentStreak: 0, bestStreak: 0 };
  }

  qualifyingDayNums.sort((a, b) => a - b);

  let bestStreak = 1;
  let running = 1;
  for (let i = 1; i < qualifyingDayNums.length; i++) {
    if (qualifyingDayNums[i] === qualifyingDayNums[i - 1] + 1) {
      running += 1;
      if (running > bestStreak) bestStreak = running;
    } else {
      running = 1;
    }
  }

  const todayHasLogs = byDate.has(todayDateKey);
  const startKey = todayHasLogs
    ? todayDateKey
    : dateKeyOffsetFrom(todayDateKey, -1);

  let currentStreak = 0;
  let cursor = startKey;
  while (qualifyingSet.has(cursor)) {
    currentStreak += 1;
    cursor = dateKeyOffsetFrom(cursor, -1);
  }

  return { currentStreak, bestStreak };
}

export function computeMonthlyOnTimeBars(
  logs: HistoryLogInput[],
  maxMonths = 12,
): MonthlyOnTimeBar[] {
  if (logs.length === 0) return [];

  const buckets = new Map<string, { taken: number; total: number }>();
  for (const entry of logs) {
    const monthKey = entry.dateKey.slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(monthKey)) continue;
    const bucket = buckets.get(monthKey) ?? { taken: 0, total: 0 };
    bucket.total += 1;
    if (entry.status === 'taken') bucket.taken += 1;
    buckets.set(monthKey, bucket);
  }

  const sortedKeys = Array.from(buckets.keys()).sort().slice(-maxMonths);
  return sortedKeys.map((monthKey) => {
    const [yStr, mStr] = monthKey.split('-');
    const monthIdx = Math.max(0, Math.min(11, Number(mStr) - 1));
    const bucket = buckets.get(monthKey)!;
    return {
      monthKey,
      label: `${MONTH_SHORT[monthIdx]} ${yStr}`,
      taken: bucket.taken,
      total: bucket.total,
      onTimePercent: bucket.total > 0 ? Math.round((bucket.taken / bucket.total) * 100) : 0,
    };
  });
}

function inferTimeOfDayFromClock(displayTime?: string): TimeOfDay {
  if (!displayTime) return 'morning';
  const match = displayTime.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return 'morning';
  let hours = Number(match[1]);
  const ampm = match[3].toUpperCase();
  if (ampm === 'PM' && hours !== 12) hours += 12;
  if (ampm === 'AM' && hours === 12) hours = 0;

  if (hours >= 5 && hours < 12) return 'morning';
  if (hours >= 12 && hours < 17) return 'afternoon';
  if (hours >= 17 && hours < 21) return 'evening';
  return 'night';
}

export function computeTimeOfDayBars(
  logs: HistoryLogInput[],
  dosePeriodLookup: Record<string, TimeOfDay> = {},
): TimeOfDayBar[] {
  const order: { period: TimeOfDay; label: string }[] = [
    { period: 'morning', label: 'Morning' },
    { period: 'afternoon', label: 'Afternoon' },
    { period: 'evening', label: 'Evening' },
    { period: 'night', label: 'Night' },
  ];

  const counts: Record<TimeOfDay, { taken: number; total: number }> = {
    morning: { taken: 0, total: 0 },
    afternoon: { taken: 0, total: 0 },
    evening: { taken: 0, total: 0 },
    night: { taken: 0, total: 0 },
  };

  for (const entry of logs) {
    const period =
      dosePeriodLookup[entry.doseId] ?? inferTimeOfDayFromClock(entry.displayTime);
    counts[period].total += 1;
    if (entry.status === 'taken') counts[period].taken += 1;
  }

  return order.map(({ period, label }) => {
    const { taken, total } = counts[period];
    return {
      period,
      label,
      taken,
      total,
      onTimePercent: total > 0 ? Math.round((taken / total) * 100) : 0,
    };
  });
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  return dateKeyOffsetFrom(dateKey, deltaDays);
}

export function formatDateKeyReadable(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) return dateKey;
  const dt = new Date(parts[0], parts[1] - 1, parts[2]);
  return dt.toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

export function computeLast30DaysLine(
  logs: HistoryLogInput[],
  todayDateKey: string,
): DailyLinePoint[] {
  const byDate = new Map<string, { taken: number; total: number }>();
  for (const entry of logs) {
    const bucket = byDate.get(entry.dateKey) ?? { taken: 0, total: 0 };
    bucket.total += 1;
    if (entry.status === 'taken') bucket.taken += 1;
    byDate.set(entry.dateKey, bucket);
  }

  const points: DailyLinePoint[] = [];
  for (let daysAgo = 29; daysAgo >= 0; daysAgo--) {
    const dateKey = dateKeyOffsetFrom(todayDateKey, -daysAgo);
    const parts = dateKey.split('-').map(Number);
    const shortLabel = `${parts[2]} ${MONTH_SHORT[parts[1] - 1]}`;
    const bucket = byDate.get(dateKey);
    if (!bucket || bucket.total === 0) {
      points.push({
        dateKey,
        shortLabel,
        taken: 0,
        total: 0,
        onTimePercent: null,
      });
    } else {
      points.push({
        dateKey,
        shortLabel,
        taken: bucket.taken,
        total: bucket.total,
        onTimePercent: Math.round((bucket.taken / bucket.total) * 100),
      });
    }
  }

  return points;
}
