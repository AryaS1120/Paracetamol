import type { DemoDose } from '../data/demoDoses';
import type { ComputedDoseState, DoseLogEntry } from '../context/DoseLogContext';

export interface DailyAdherencePoint {
  dateKey: string; // YYYY-MM-DD
  shortLabel: string; // e.g. "Dec 19"
  taken: number;
  skipped: number;
  snoozed: number;
  missed: number;
  total: number;
  adherencePercent: number;
}

export interface CaregiverAlertItem {
  dateKey: string;
  medicineName: string;
  timeLabel: string;
  reason: string;
}

export interface WeeklyReportData {
  days: DailyAdherencePoint[];
  totals: {
    taken: number;
    skipped: number;
    snoozed: number;
    missed: number;
    total: number;
    adherencePercent: number;
  };
  caregiverAlerts: CaregiverAlertItem[];
  rows: {
    dateKey: string;
    profileName: string;
    medicineName: string;
    scheduledTime: string;
    status: string;
    loggedTime: string;
    caregiverAlert: string;
    dataSource: 'Demo data' | 'Account data';
  }[];
}

export function formatDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function formatShortDayLabel(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  const dt = new Date(y, m - 1, d);
  return dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}

export function getLastSevenDateKeys(todayDateKey: string): string[] {
  const [y, m, d] = todayDateKey.split('-').map(Number);
  const base = new Date(y, m - 1, d);
  const keys: string[] = [];
  for (let offset = 6; offset >= 0; offset--) {
    const dt = new Date(base);
    dt.setDate(base.getDate() - offset);
    keys.push(formatDateKey(dt));
  }
  return keys;
}

export function buildWeeklyReportData(params: {
  profileId: string;
  profileName: string;
  todayDateKey: string;
  logs: DoseLogEntry[];
  todayStates: ComputedDoseState[];
  isDemo: boolean;
}): WeeklyReportData {
  const { profileId, profileName, todayDateKey, logs, todayStates, isDemo } = params;
  const dateKeys = getLastSevenDateKeys(todayDateKey);
  const dataSource: 'Demo data' | 'Account data' = isDemo ? 'Demo data' : 'Account data';

  const dayMap = new Map<string, DailyAdherencePoint>();
  for (const key of dateKeys) {
    dayMap.set(key, {
      dateKey: key,
      shortLabel: formatShortDayLabel(key),
      taken: 0,
      skipped: 0,
      snoozed: 0,
      missed: 0,
      total: 0,
      adherencePercent: 0,
    });
  }

  const caregiverAlerts: CaregiverAlertItem[] = [];
  const rows: WeeklyReportData['rows'] = [];

  // Past 6 days from stored logs
  for (const entry of logs) {
    if (entry.profileId !== profileId) continue;
    if (entry.dateKey === todayDateKey) continue;
    const bucket = dayMap.get(entry.dateKey);
    if (!bucket) continue;

    if (entry.status === 'taken') bucket.taken += 1;
    else if (entry.status === 'skipped') bucket.skipped += 1;
    else if (entry.status === 'snoozed') bucket.snoozed += 1;
    else if (entry.status === 'missed') {
      bucket.missed += 1;
      caregiverAlerts.push({
        dateKey: entry.dateKey,
        medicineName: entry.medicineName,
        timeLabel: entry.displayTime || 'Scheduled',
        reason: 'Missed dose (caregiver alerted)',
      });
    }

    rows.push({
      dateKey: entry.dateKey,
      profileName,
      medicineName: entry.medicineName,
      scheduledTime: entry.displayTime || '',
      status: entry.status,
      loggedTime: entry.displayTime || '',
      caregiverAlert: entry.status === 'missed' ? 'Yes' : 'No',
      dataSource,
    });
  }

  // Today from live computed dose states (includes overdue missed doses)
  const todayBucket = dayMap.get(todayDateKey);
  for (const state of todayStates) {
    if (todayBucket) {
      if (state.status === 'taken') todayBucket.taken += 1;
      else if (state.status === 'skipped') todayBucket.skipped += 1;
      else if (state.status === 'snoozed') todayBucket.snoozed += 1;
      else if (state.status === 'missed') todayBucket.missed += 1;
    }

    if (state.status === 'missed') {
      caregiverAlerts.push({
        dateKey: todayDateKey,
        medicineName: state.dose.medicineName,
        timeLabel: state.dose.timeLabel,
        reason:
          state.statusNote ||
          `Missed (${state.overdueMinutes} min past ${state.dose.timeLabel})`,
      });
    }

    rows.push({
      dateKey: todayDateKey,
      profileName,
      medicineName: state.dose.medicineName,
      scheduledTime: state.dose.timeLabel,
      status: state.status,
      loggedTime: state.log?.displayTime || '',
      caregiverAlert: state.status === 'missed' ? 'Yes' : 'No',
      dataSource,
    });
  }

  let totalTaken = 0;
  let totalSkipped = 0;
  let totalSnoozed = 0;
  let totalMissed = 0;

  const days = dateKeys.map((key) => {
    const pt = dayMap.get(key)!;
    pt.total = pt.taken + pt.skipped + pt.snoozed + pt.missed;
    pt.adherencePercent = pt.total > 0 ? Math.round((pt.taken / pt.total) * 100) : 0;
    totalTaken += pt.taken;
    totalSkipped += pt.skipped;
    totalSnoozed += pt.snoozed;
    totalMissed += pt.missed;
    return pt;
  });

  const total = totalTaken + totalSkipped + totalSnoozed + totalMissed;
  const adherencePercent = total > 0 ? Math.round((totalTaken / total) * 100) : 0;

  // Sort rows chronologically (newest date first for readability)
  rows.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  caregiverAlerts.sort((a, b) => b.dateKey.localeCompare(a.dateKey));

  return {
    days,
    totals: {
      taken: totalTaken,
      skipped: totalSkipped,
      snoozed: totalSnoozed,
      missed: totalMissed,
      total,
      adherencePercent,
    },
    caregiverAlerts,
    rows,
  };
}

export function escapeCsvCell(raw: string): string {
  let val = String(raw ?? '');
  // Neutralize spreadsheet formula injection
  if (/^[=+\-@\t\r]/.test(val)) {
    val = `'${val}`;
  }
  if (/[",\r\n]/.test(val)) {
    return `"${val.replace(/"/g, '""')}"`;
  }
  return val;
}

export function buildWeeklyReportCsv(report: WeeklyReportData): string {
  const header = [
    'date',
    'profile',
    'medicine',
    'scheduled_time',
    'status',
    'logged_time',
    'caregiver_alert',
    'data_source',
  ];
  const lines = [header.join(',')];
  for (const row of report.rows) {
    lines.push(
      [
        row.dateKey,
        row.profileName,
        row.medicineName,
        row.scheduledTime,
        row.status,
        row.loggedTime,
        row.caregiverAlert,
        row.dataSource,
      ]
        .map(escapeCsvCell)
        .join(','),
    );
  }
  return `${lines.join('\r\n')}\r\n`;
}

function escapeIcsText(raw: string): string {
  return String(raw ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatIcsLocalDateTime(dateKey: string, totalMinutes: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const wrapped = ((totalMinutes % 1440) + 1440) % 1440;
  const hh = Math.floor(wrapped / 60);
  const mm = wrapped % 60;
  return `${y}${pad2(m)}${pad2(d)}T${pad2(hh)}${pad2(mm)}00`;
}

function formatIcsUtcStamp(now: Date): string {
  return (
    `${now.getUTCFullYear()}${pad2(now.getUTCMonth() + 1)}${pad2(now.getUTCDate())}` +
    `T${pad2(now.getUTCHours())}${pad2(now.getUTCMinutes())}${pad2(now.getUTCSeconds())}Z`
  );
}

export function buildDoseScheduleIcs(params: {
  profileName: string;
  doses: DemoDose[];
  startDateKey: string;
  isDemo: boolean;
  daysCount?: number;
  now?: Date;
}): string {
  const { profileName, doses, startDateKey, isDemo, daysCount = 30, now = new Date() } = params;
  const dtStamp = formatIcsUtcStamp(now);
  const calName = isDemo
    ? `Paracetamol Schedule (${profileName} - Demo data)`
    : `Paracetamol Schedule (${profileName})`;

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Paracetamol//Medication Dose Schedule//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(calName)}`,
  ];

  for (const dose of doses) {
    const startDt = formatIcsLocalDateTime(startDateKey, dose.scheduledMinutes);
    const endDt = formatIcsLocalDateTime(startDateKey, Math.min(1439, dose.scheduledMinutes + 15));
    const summaryPrefix = isDemo ? '[Demo data] ' : '';
    const summary = `${summaryPrefix}${dose.medicineName}`;
    const descParts = [
      `Profile: ${profileName}${isDemo ? ' (Demo data)' : ''}`,
      dose.doseDetail ? `Dose: ${dose.doseDetail}` : '',
      dose.foodInstruction ? `Instructions: ${dose.foodInstruction}` : '',
      'Information only. Not medical advice.',
    ].filter(Boolean);

    const safeUid = `${dose.profileId}-${dose.id}`.replace(/[^a-zA-Z0-9_-]/g, '');

    lines.push(
      'BEGIN:VEVENT',
      `UID:paracetamol-${safeUid}@paracetamol.local`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART:${startDt}`,
      `DTEND:${endDt}`,
      `RRULE:FREQ=DAILY;COUNT=${Math.max(1, Math.min(365, Math.floor(daysCount)))}`,
      `SUMMARY:${escapeIcsText(summary)}`,
      `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      'TRIGGER:-PT5M',
      `DESCRIPTION:${escapeIcsText(`Reminder: ${summary}`)}`,
      'END:VALARM',
      'END:VEVENT',
    );
  }

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
