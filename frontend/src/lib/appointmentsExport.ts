export type VisitType = 'clinic' | 'online' | 'follow_up';
export type DoctorGender = 'female' | 'male' | 'non_binary' | 'not_specified';
export type AppointmentStatus =
  | 'pending'
  | 'accepted'
  | 'declined'
  | 'reschedule_suggested'
  | 'cancelled';

export interface WeeklyAvailabilityRule {
  day_of_week: number; // 0 = Sun .. 6 = Sat (in India time)
  start_time: string; // "HH:MM" or "HH:MM:SS"
  end_time: string;
  slot_length_minutes: number;
  is_active: boolean;
}

export interface BookedSlotRange {
  slot_start: string;
  slot_end: string;
}

export interface TimeOffDateRange {
  start_date: string; // YYYY-MM-DD (dates only; never private notes)
  end_date: string;   // YYYY-MM-DD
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

/** India Standard Time (Asia/Kolkata) is UTC+05:30 year-round (no DST). */
export const IST_OFFSET_MINUTES = 330;
export const MAX_BOOKING_HORIZON_DAYS = 60;
export const MAX_UPCOMING_APPOINTMENTS = 5;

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

export function formatClockLabel(totalMinutes: number): string {
  const hh24 = Math.floor(totalMinutes / 60) % 24;
  const mm = totalMinutes % 60;
  const suffix = hh24 >= 12 ? 'PM' : 'AM';
  const hh12 = hh24 % 12 === 0 ? 12 : hh24 % 12;
  return `${hh12}:${pad2(mm)} ${suffix}`;
}

/** Return the YYYY-MM-DD calendar date in India time (Asia/Kolkata). */
export function getIstDateKey(utcMs: number = Date.now()): string {
  const shifted = new Date(utcMs + IST_OFFSET_MINUTES * 60_000);
  return `${shifted.getUTCFullYear()}-${pad2(shifted.getUTCMonth() + 1)}-${pad2(shifted.getUTCDate())}`;
}

/** Return day of week (0 = Sunday .. 6 = Saturday) for an IST dateKey YYYY-MM-DD. */
export function getIstDayOfWeek(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return -1;
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Convert an IST calendar date (YYYY-MM-DD) + minutes from midnight IST to a UTC ISO string. */
export function istDateTimeToUtcMs(dateKey: string, minutesFromMidnightIst: number): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return Number.NaN;
  const utcMidnightMs = Date.UTC(y, m - 1, d, 0, 0, 0, 0);
  return utcMidnightMs + (minutesFromMidnightIst - IST_OFFSET_MINUTES) * 60_000;
}

/** Format an ISO timestamp in India time (Asia/Kolkata) for display. */
export function formatIstDateTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return `${dt.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })} IST`;
}

export function formatIstTimeOnly(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  return `${dt.toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  })} IST`;
}

/**
 * Check whether any two active availability windows on the same day overlap.
 * Returns a plain-language error describing the first conflict, or null if valid.
 */
export function findOverlappingAvailabilityWindows(
  windows: WeeklyAvailabilityRule[],
): string | null {
  const byDay = new Map<number, { startMin: number; endMin: number }[]>();

  for (const win of windows) {
    if (!win.is_active) continue;
    const startMin = parseTimeToMinutes(win.start_time);
    const endMin = parseTimeToMinutes(win.end_time);
    const dayLabel = DAY_OF_WEEK_LABELS[win.day_of_week] ?? `Day ${win.day_of_week}`;
    if (startMin < 0 || endMin <= startMin) {
      return `On ${dayLabel}, end time must be after start time.`;
    }
    const list = byDay.get(win.day_of_week) ?? [];
    for (const existing of list) {
      if (rangesOverlap(startMin, endMin, existing.startMin, existing.endMin)) {
        return `On ${dayLabel}, ${formatClockLabel(startMin)}–${formatClockLabel(endMin)} overlaps with ${formatClockLabel(existing.startMin)}–${formatClockLabel(existing.endMin)}.`;
      }
    }
    list.push({ startMin, endMin });
    byDay.set(win.day_of_week, list);
  }

  return null;
}

export function isDateInTimeOff(
  dateKey: string,
  timeOffRanges: TimeOffDateRange[] = [],
): boolean {
  return timeOffRanges.some(
    (range) => range.start_date <= dateKey && range.end_date >= dateKey,
  );
}

export function getActiveTimeOffRange(
  dateKey: string,
  timeOffRanges: TimeOffDateRange[] = [],
): TimeOffDateRange | null {
  return (
    timeOffRanges.find(
      (range) => range.start_date <= dateKey && range.end_date >= dateKey,
    ) ?? null
  );
}

export function formatShortDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  if (!y || !m || !d) return dateKey;
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'short',
  });
}

export function isWithinJoinWindow(
  slotStartIso: string,
  slotEndIso: string,
  nowMs: number = Date.now(),
): boolean {
  const startMs = new Date(slotStartIso).getTime();
  const endMs = new Date(slotEndIso).getTime();
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return false;
  const fifteenMinMs = 15 * 60 * 1000;
  return nowMs >= startMs - fifteenMinMs && nowMs <= endMs;
}

export function getDoctorAvailabilityBadge(params: {
  isDemo: boolean;
  acceptingNewBookings?: boolean;
  sameDayAvailable?: boolean;
  timeOffRanges?: TimeOffDateRange[];
  rules?: WeeklyAvailabilityRule[];
  bookedSlots?: BookedSlotRange[];
  nowMs?: number;
}): string {
  const {
    isDemo,
    acceptingNewBookings = true,
    sameDayAvailable = false,
    timeOffRanges = [],
    rules = [],
    bookedSlots = [],
    nowMs = Date.now(),
  } = params;

  if (isDemo) return 'Demo data';
  if (!acceptingNewBookings) return 'Not accepting bookings';

  const todayKey = getIstDateKey(nowMs);
  const activeLeave = getActiveTimeOffRange(todayKey, timeOffRanges);
  if (activeLeave) {
    return `On leave until ${formatShortDateKey(activeLeave.end_date)}`;
  }

  if (rules.length > 0) {
    const todaySlots = generateBookableSlots({
      dateKey: todayKey,
      rules,
      bookedSlots,
      timeOffRanges,
      acceptingNewBookings,
      isDemo: false,
      nowMs,
    });
    if (todaySlots.length > 0) return 'Available today';

    const upcoming = getUpcomingAppointmentDates(14, nowMs);
    for (const day of upcoming.slice(1)) {
      const slots = generateBookableSlots({
        dateKey: day.dateKey,
        rules,
        bookedSlots,
        timeOffRanges,
        acceptingNewBookings,
        isDemo: false,
        nowMs,
      });
      if (slots.length > 0) {
        const dt = new Date(slots[0].startIso);
        const weekday = dt.toLocaleDateString('en-IN', {
          timeZone: 'Asia/Kolkata',
          weekday: 'short',
        });
        const timeText = dt.toLocaleTimeString('en-IN', {
          timeZone: 'Asia/Kolkata',
          hour: 'numeric',
          minute: '2-digit',
          hour12: true,
        });
        return `Next free: ${weekday} ${timeText}`;
      }
    }
    return 'No open slots soon';
  }

  if (sameDayAvailable) return 'Available today';
  return 'Check open slots';
}

/**
 * Deterministically generate bookable slots in India time (Asia/Kolkata) for a given
 * IST dateKey (YYYY-MM-DD), across ALL active availability windows on that weekday,
 * strictly matching weekly hours, slot length, 60-day booking horizon, excluding
 * time-off dates, past slots, and overlapping booked slots.
 * Always returns [] for demo doctors or when not accepting new bookings.
 */
export function generateBookableSlots(params: {
  dateKey: string;
  rules: WeeklyAvailabilityRule[];
  bookedSlots: BookedSlotRange[];
  timeOffRanges?: TimeOffDateRange[];
  acceptingNewBookings?: boolean;
  isDemo?: boolean;
  nowMs?: number;
}): BookableSlot[] {
  const {
    dateKey,
    rules,
    bookedSlots,
    timeOffRanges = [],
    acceptingNewBookings = true,
    isDemo = false,
    nowMs = Date.now(),
  } = params;
  if (isDemo || !acceptingNewBookings) return [];
  if (isDateInTimeOff(dateKey, timeOffRanges)) return [];

  const dow = getIstDayOfWeek(dateKey);
  if (dow < 0) return [];

  const matchingRules = rules
    .filter((r) => r.is_active && r.day_of_week === dow)
    .sort((a, b) => parseTimeToMinutes(a.start_time) - parseTimeToMinutes(b.start_time));
  if (matchingRules.length === 0) return [];

  const maxHorizonMs = nowMs + MAX_BOOKING_HORIZON_DAYS * 24 * 60 * 60 * 1000;

  const parsedBooked = bookedSlots
    .map((b) => ({
      startMs: new Date(b.slot_start).getTime(),
      endMs: new Date(b.slot_end).getTime(),
    }))
    .filter((b) => Number.isFinite(b.startMs) && Number.isFinite(b.endMs) && b.endMs > b.startMs);

  const slots: BookableSlot[] = [];
  for (const matchingRule of matchingRules) {
    const startMin = parseTimeToMinutes(matchingRule.start_time);
    const endMin = parseTimeToMinutes(matchingRule.end_time);
    const step = Number(matchingRule.slot_length_minutes);
    if (
      startMin < 0 ||
      endMin <= startMin ||
      !Number.isFinite(step) ||
      !(SLOT_LENGTH_OPTIONS as readonly number[]).includes(step)
    ) {
      continue;
    }

    for (let cur = startMin; cur + step <= endMin; cur += step) {
      const sMs = istDateTimeToUtcMs(dateKey, cur);
      const eMs = istDateTimeToUtcMs(dateKey, cur + step);
      if (!Number.isFinite(sMs) || !Number.isFinite(eMs)) continue;

      // Must be strictly in the future and within the 60-day booking horizon (matching 010/012 SQL)
      if (sMs <= nowMs) continue;
      if (sMs > maxHorizonMs) continue;

      const conflicts = parsedBooked.some((b) => rangesOverlap(sMs, eMs, b.startMs, b.endMs));
      if (conflicts) continue;

      slots.push({
        startIso: new Date(sMs).toISOString(),
        endIso: new Date(eMs).toISOString(),
        label: `${formatClockLabel(cur)} – ${formatClockLabel(cur + step)} IST`,
        dateKey,
      });
    }
  }

  return slots;
}

/** Count a patient's upcoming active appointments (matching 010's 5-appointment limit). */
export function countUpcomingPatientAppointments(
  appointments: { status: AppointmentStatus; slot_end: string }[],
  nowMs: number = Date.now(),
): number {
  return appointments.filter(
    (a) =>
      (a.status === 'pending' || a.status === 'accepted' || a.status === 'reschedule_suggested') &&
      new Date(a.slot_end).getTime() > nowMs,
  ).length;
}

/** Translate database / RPC booking errors from 009 & 010 into plain, patient-friendly wording. */
export function formatBookingError(rawMessage: string | null | undefined): string {
  const msg = String(rawMessage || '').trim();
  const lower = msg.toLowerCase();

  if (!msg) {
    return 'We could not book this slot right now. Please try again.';
  }
  if (lower.includes('already have 5 upcoming appointments')) {
    return 'You already have 5 upcoming appointments. Cancel one of your open bookings before booking another.';
  }
  if (lower.includes('up to 60 days ahead')) {
    return 'Appointments can only be booked up to 60 days ahead. Please pick an earlier date.';
  }
  if (lower.includes('on leave')) {
    return 'This doctor is on leave on that date. Please choose another date.';
  }
  if (lower.includes('not accepting new bookings')) {
    return 'This doctor is not accepting new bookings right now.';
  }
  if (lower.includes('not available on that day')) {
    return 'This doctor does not have clinic or online hours on that day. Please pick one of their open days.';
  }
  if (lower.includes('outside the doctor')) {
    return 'That time is outside this doctor’s weekly hours in India time. Please pick one of the open slots shown.';
  }
  if (lower.includes('standard slot of') || lower.includes('listed slot times')) {
    return 'That slot does not match this doctor’s schedule length. Refresh the open slots and choose one from the list.';
  }
  if (lower.includes('start and end on the same day')) {
    return 'An appointment must start and end on the same day in India time. Please choose one of the listed slots.';
  }
  if (lower.includes('already booked') || lower.includes('appointments_no_overlapping')) {
    return 'Someone just booked that slot. Please pick another open time.';
  }
  if (
    lower.includes('cannot overlap') ||
    lower.includes('doctor_availability_no_overlapping_windows')
  ) {
    return 'Two availability windows on the same day cannot overlap. Adjust the times and try again.';
  }
  if (lower.includes('short reason')) {
    return 'Please include a short note so the patient knows why the appointment was cancelled.';
  }
  if (lower.includes('exclusion') || lower.includes('unique')) {
    return 'Someone just booked that slot. Please pick another open time.';
  }
  if (lower.includes('demo doctors cannot receive bookings')) {
    return 'Demo doctors are sample listings and cannot be booked.';
  }
  if (lower.includes('future appointment slot')) {
    return 'That time has already passed. Please pick a later slot.';
  }
  if (lower.includes('only accepts in-person')) {
    return 'This doctor only offers clinic visits. Switch the visit type to Clinic visit.';
  }
  if (lower.includes('only accepts online')) {
    return 'This doctor only offers online video visits. Switch the visit type to Online video.';
  }
  if (lower.includes('jwt expired') || lower.includes('invalid jwt') || lower.includes('pgrst301')) {
    return 'Your sign-in session expired. Please sign in again to continue.';
  }
  if (lower.includes('permission denied') || lower.includes('must be signed in')) {
    return 'Please sign in with your patient or caregiver account to book an appointment.';
  }
  if (
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('load failed') ||
    lower.includes('timed out') ||
    lower.includes('timeout')
  ) {
    return 'We could not reach the booking service right now. Check your internet connection and try again.';
  }
  if (
    lower.includes('row-level security') ||
    lower.includes('syntax error') ||
    lower.includes('does not exist') ||
    lower.includes('violates ') ||
    lower.includes('traceback') ||
    lower.includes('pgrst')
  ) {
    return 'We could not update this appointment right now. Please try again in a moment.';
  }

  return msg;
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

/** Return upcoming IST calendar dates within the 60-day booking window. */
export function getUpcomingAppointmentDates(
  daysAhead = MAX_BOOKING_HORIZON_DAYS,
  nowMs: number = Date.now(),
): { dateKey: string; label: string }[] {
  const cappedDays = Math.max(1, Math.min(MAX_BOOKING_HORIZON_DAYS, Math.floor(daysAhead)));
  const todayIstKey = getIstDateKey(nowMs);
  const [y, m, d] = todayIstKey.split('-').map(Number);

  const out: { dateKey: string; label: string }[] = [];
  for (let i = 0; i < cappedDays; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d + i));
    const dateKey = `${dt.getUTCFullYear()}-${pad2(dt.getUTCMonth() + 1)}-${pad2(dt.getUTCDate())}`;
    const pretty = dt.toLocaleDateString('en-IN', {
      timeZone: 'UTC',
      weekday: 'short',
      day: 'numeric',
      month: 'short',
    });
    const label = i === 0 ? `Today (${pretty})` : i === 1 ? `Tomorrow (${pretty})` : pretty;
    out.push({ dateKey, label });
  }
  return out;
}
