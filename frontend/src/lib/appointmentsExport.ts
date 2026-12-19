export type VisitType = 'clinic' | 'online' | 'follow_up';
export type DoctorGender = 'female' | 'male' | 'non_binary' | 'not_specified';
export type AppointmentStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'reschedule_suggested'
  | 'cancelled';

export interface WeeklyAvailabilityRule {
  day_of_week: number; // 0 = Sun .. 6 = Sat
  start_time: string; // "HH:MM" or "HH:MM:SS"
  end_time: string;
  slot_length_minutes: number;
  is_active: boolean;
}

export interface BookedSlotRange {
  slot_start: string;
  slot_end: string;
}

export interface BookableSlot {
  startIso: string;
  endIso: string;
  label: string;
  dateKey: string;
}

export interface AppointmentExportItem {
  id: string;
  doctorName: string;
  doctorSpeciality?: string;
  doctorCity?: string;
  visitType: VisitType;
  status: AppointmentStatus;
  slotStart: string;
  slotEnd: string;
  patientNote?: string;
  doctorNote?: string;
  jitsiMeetingUrl?: string | null;
  isDemo?: boolean;
}

export const DAY_OF_WEEK_LABELS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
] as const;

export const SLOT_LENGTH_OPTIONS = [15, 20, 30, 45, 60] as const;

export const VISIT_TYPE_LABELS: Record<VisitType, string> = {
  clinic: 'Clinic visit',
  online: 'Online video (Jitsi)',
  follow_up: 'Follow-up visit',
};

export const GENDER_LABELS: Record<DoctorGender, string> = {
  female: 'Female',
  male: 'Male',
  non_binary: 'Non-binary',
  not_specified: 'Not specified',
};

export function formatDistanceBand(distanceKm: number | null | undefined): string | null {
  if (typeof distanceKm !== 'number' || !Number.isFinite(distanceKm) || distanceKm <= 0) {
    return null;
  }
  return `Within ${Math.round(distanceKm)} km`;
}

export function parseTimeToMinutes(timeStr: string): number {
  const parts = String(timeStr || '').trim().split(':');
  const hh = Number(parts[0]);
  const mm = Number(parts[1] ?? '0');
  if (!Number.isFinite(hh) || !Number.isFinite(mm)) return -1;
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return -1;
  return hh * 60 + mm;
}

export function rangesOverlap(
  aStartMs: number,
  aEndMs: number,
  bStartMs: number,
  bEndMs: number,
): boolean {
  return aStartMs < bEndMs && bStartMs < aEndMs;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function formatClockLabel(totalMinutes: number): string {
  const hh24 = Math.floor(totalMinutes / 60) % 24;
  const mm = totalMinutes % 60;
  const suffix = hh24 >= 12 ? 'PM' : 'AM';
  const hh12 = hh24 % 12 === 0 ? 12 : hh24 % 12;
  return `${hh12}:${pad2(mm)} ${suffix}`;
}

/**
 * Deterministically generate bookable slots for a given local date (YYYY-MM-DD),
 * excluding past times and any slot that overlaps an already-booked slot.
 * Always returns [] for demo doctors (demo doctors cannot receive bookings).
 */
export function generateBookableSlots(params: {
  dateKey: string;
  rules: WeeklyAvailabilityRule[];
  bookedSlots: BookedSlotRange[];
  isDemo?: boolean;
  nowMs?: number;
}): BookableSlot[] {
  const { dateKey, rules, bookedSlots, isDemo = false, nowMs = Date.now() } = params;
  if (isDemo) return [];

  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return [];
  const dayDate = new Date(y, m - 1, d, 0, 0, 0, 0);
  const dow = dayDate.getDay();

  const matchingRule = rules.find((r) => r.is_active && r.day_of_week === dow);
  if (!matchingRule) return [];

  const startMin = parseTimeToMinutes(matchingRule.start_time);
  const endMin = parseTimeToMinutes(matchingRule.end_time);
  const step = Number(matchingRule.slot_length_minutes);
  if (startMin < 0 || endMin <= startMin || !Number.isFinite(step) || step <= 0) {
    return [];
  }

  const parsedBooked = bookedSlots
    .map((b) => ({
      startMs: new Date(b.slot_start).getTime(),
      endMs: new Date(b.slot_end).getTime(),
    }))
    .filter((b) => Number.isFinite(b.startMs) && Number.isFinite(b.endMs) && b.endMs > b.startMs);

  const slots: BookableSlot[] = [];
  for (let cur = startMin; cur + step <= endMin; cur += step) {
    const startDate = new Date(y, m - 1, d, Math.floor(cur / 60), cur % 60, 0, 0);
    const endDate = new Date(
      y,
      m - 1,
      d,
      Math.floor((cur + step) / 60),
      (cur + step) % 60,
      0,
      0,
    );
    const sMs = startDate.getTime();
    const eMs = endDate.getTime();

    if (sMs <= nowMs) continue;

    const conflicts = parsedBooked.some((b) => rangesOverlap(sMs, eMs, b.startMs, b.endMs));
    if (conflicts) continue;

    slots.push({
      startIso: startDate.toISOString(),
      endIso: endDate.toISOString(),
      label: `${formatClockLabel(cur)} – ${formatClockLabel(cur + step)}`,
      dateKey,
    });
  }

  return slots;
}

function escapeIcsText(raw: string): string {
  return String(raw ?? '')
    .replace(/\\/g, '\\\\')
    .replace(/\r?\n/g, '\\n')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,');
}

function formatIcsUtcDateTime(dt: Date): string {
  return (
    `${dt.getUTCFullYear()}${pad2(dt.getUTCMonth() + 1)}${pad2(dt.getUTCDate())}` +
    `T${pad2(dt.getUTCHours())}${pad2(dt.getUTCMinutes())}${pad2(dt.getUTCSeconds())}Z`
  );
}

function buildAppointmentVEvent(item: AppointmentExportItem, dtStamp: string): string[] {
  const startDt = new Date(item.slotStart);
  const endDt = new Date(item.slotEnd);
  const visitLabel = VISIT_TYPE_LABELS[item.visitType] || item.visitType;
  const demoPrefix = item.isDemo ? '[Demo data] ' : '';
  const summary = `${demoPrefix}${visitLabel} with ${item.doctorName}`;

  const location =
    item.visitType === 'online' && item.jitsiMeetingUrl
      ? item.jitsiMeetingUrl
      : item.doctorCity || 'Clinic';

  const descParts = [
    `Doctor: ${item.doctorName}`,
    item.doctorSpeciality ? `Speciality: ${item.doctorSpeciality}` : '',
    `Visit type: ${visitLabel}`,
    `Status: ${item.status}`,
    item.visitType === 'online' && item.jitsiMeetingUrl
      ? `Online video link (Jitsi): ${item.jitsiMeetingUrl}`
      : '',
    item.patientNote ? `Your note: ${item.patientNote}` : '',
    item.doctorNote ? `Doctor note: ${item.doctorNote}` : '',
    'Information only. Not medical advice.',
  ].filter(Boolean);

  const safeUid = String(item.id || 'appt').replace(/[^a-zA-Z0-9_-]/g, '');

  return [
    'BEGIN:VEVENT',
    `UID:paracetamol-appt-${safeUid}@paracetamol.local`,
    `DTSTAMP:${dtStamp}`,
    `DTSTART:${formatIcsUtcDateTime(startDt)}`,
    `DTEND:${formatIcsUtcDateTime(endDt)}`,
    `SUMMARY:${escapeIcsText(summary)}`,
    `LOCATION:${escapeIcsText(location)}`,
    `DESCRIPTION:${escapeIcsText(descParts.join('\n'))}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-PT24H',
    `DESCRIPTION:${escapeIcsText(`Tomorrow: ${summary}`)}`,
    'END:VALARM',
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'TRIGGER:-PT30M',
    `DESCRIPTION:${escapeIcsText(`In 30 minutes: ${summary}`)}`,
    'END:VALARM',
    'END:VEVENT',
  ];
}

export function buildAppointmentIcs(
  item: AppointmentExportItem,
  now: Date = new Date(),
): string {
  return buildAppointmentsListIcs([item], now);
}

export function buildAppointmentsListIcs(
  items: AppointmentExportItem[],
  now: Date = new Date(),
): string {
  const dtStamp = formatIcsUtcDateTime(now);
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Paracetamol//Doctor Appointments//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:Paracetamol Appointments',
  ];

  for (const item of items) {
    lines.push(...buildAppointmentVEvent(item, dtStamp));
  }

  lines.push('END:VCALENDAR');
  return `${lines.join('\r\n')}\r\n`;
}

export function getUpcomingAppointmentDates(daysAhead = 7): { dateKey: string; label: string }[] {
  const today = new Date();
  const out: { dateKey: string; label: string }[] = [];
  for (let i = 0; i < daysAhead; i++) {
    const dt = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const dateKey = `${dt.getFullYear()}-${pad2(dt.getMonth() + 1)}-${pad2(dt.getDate())}`;
    const label =
      i === 0
        ? `Today (${dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })})`
        : i === 1
          ? `Tomorrow (${dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })})`
          : dt.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    out.push({ dateKey, label });
  }
  return out;
}
