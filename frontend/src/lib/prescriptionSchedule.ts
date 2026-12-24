export interface ParsedFrequency {
  tabletsPerDay: number;
  dosesPerDay: number;
  defaultTimes: string[];
  label: string;
}

export interface TabletTotalSuggestion {
  totalTablets: number;
  tabletsPerDay: number;
  days: number;
  formattedTotal: string;
  explanation: string;
}

export interface SchedulePreviewInput {
  id: string;
  medicineName: string;
  strength: string;
  foodInstruction: string;
  duration: string;
  quantity: string;
  reminderTimes: string[];
}

export interface SchedulePreviewSlotEntry {
  id: string;
  medicineName: string;
  strength: string;
  foodInstruction: string;
  duration: string;
  quantity: string;
}

export interface SchedulePreviewGroup {
  time24: string;
  timeLabel: string;
  entries: SchedulePreviewSlotEntry[];
}

export interface SchedulePreviewResult {
  timedGroups: SchedulePreviewGroup[];
  unscheduled: SchedulePreviewSlotEntry[];
}

function parseSlotNumber(raw: string): number {
  const cleaned = raw.trim();
  if (cleaned === '1/2' || cleaned === '½') return 0.5;
  if (cleaned === '1/4' || cleaned === '¼') return 0.25;
  const val = Number.parseFloat(cleaned);
  return Number.isFinite(val) && val >= 0 ? val : 0;
}

const FORM_PREFIX_RE =
  /^\s*(?:tab(?:let)?s?|cap(?:sule)?s?|syp|syrup|inj(?:ection)?)\.?\s+(?=\S)/i;

/**
 * Strip leading dosage-form prefixes (Tab., Cap., Syp., Inj., Tablet, Capsule)
 * without guessing or fuzzy-matching the medicine name.
 */
export function stripFormPrefix(rawName: string): string {
  let cleaned = (rawName || '').trim().replace(/\s+/g, ' ');
  while (true) {
    const updated = cleaned.replace(FORM_PREFIX_RE, '').trim();
    if (!updated || updated === cleaned) break;
    cleaned = updated;
  }
  return cleaned;
}

const UNCOUNTABLE_FREQUENCY_RE =
  /\b(sos|s\.o\.s|prn|p\.r\.n|as needed|when needed|if needed|as required|if required|weekly|once a week|per week|every week|each week|twice a week|times a week|days a week|qwk|alternate days?|every alternate|every other day|other day|qod|q\.o\.d|eod|e\.o\.d|every 2 days|every two days|every 48 hours|fortnightly|every 2 weeks|monthly|once a month|per month|every month|stat|single dose|one time|once only|every (?:sunday|monday|tuesday|wednesday|thursday|friday|saturday)|on (?:sundays|mondays|tuesdays|wednesdays|thursdays|fridays|saturdays))\b|\/(?:week|wk|month|mo)\b/i;

/**
 * Returns true when a prescription timing cannot be converted into a fixed daily
 * tablet total (for example SOS, as needed, weekly, alternate days, or monthly).
 * The tablet-total calculator must leave the total blank for these schedules.
 */
export function isUncountableFrequency(timing: string): boolean {
  const text = (timing || '').trim();
  if (!text) return false;
  return UNCOUNTABLE_FREQUENCY_RE.test(text);
}

/**
 * Parse prescription timing strings (e.g. "1-0-1", "1-1-1", "Morning and night",
 * "Once at night", "BD", "TDS") into doses/tablets per day and editable default times.
 * Returns null when frequency is missing, unclear, or uncountable (SOS, as needed,
 * weekly, alternate days, monthly, etc.).
 */
export function parseFrequencyPerDay(timing: string): ParsedFrequency | null {
  const text = (timing || '').trim();
  if (!text) return null;
  const lowered = text.toLowerCase();

  // Never compute or invent a daily total for SOS, as needed, weekly, or alternate-day schedules
  if (isUncountableFrequency(lowered)) {
    return null;
  }

  // 4-slot Rx notation like 1-1-1-1
  const fourSlotMatch = lowered.match(
    /\b(\d+(?:\.\d+)?|1\/2|½)\s*-\s*(\d+(?:\.\d+)?|1\/2|½)\s*-\s*(\d+(?:\.\d+)?|1\/2|½)\s*-\s*(\d+(?:\.\d+)?|1\/2|½)\b/,
  );
  if (fourSlotMatch) {
    const slotValues = fourSlotMatch.slice(1, 5).map(parseSlotNumber);
    const slotTimes = ['08:00', '12:00', '17:00', '21:00'];
    const times = slotTimes.filter((_, idx) => slotValues[idx] > 0);
    const total = slotValues.reduce((sum, v) => sum + v, 0);
    if (total > 0 && times.length > 0) {
      return {
        tabletsPerDay: total,
        dosesPerDay: times.length,
        defaultTimes: times,
        label: `${total}/day (${times.length} dose${times.length === 1 ? '' : 's'})`,
      };
    }
  }

  // 3-slot Indian Rx notation like 1-0-1, 1-1-1, 0-0-1, 0.5-0-0.5
  const threeSlotMatch = lowered.match(
    /\b(\d+(?:\.\d+)?|1\/2|½)\s*-\s*(\d+(?:\.\d+)?|1\/2|½)\s*-\s*(\d+(?:\.\d+)?|1\/2|½)\b/,
  );
  if (threeSlotMatch) {
    const slotValues = threeSlotMatch.slice(1, 4).map(parseSlotNumber);
    const slotTimes = ['08:00', '14:00', '20:00'];
    const times = slotTimes.filter((_, idx) => slotValues[idx] > 0);
    const total = slotValues.reduce((sum, v) => sum + v, 0);
    if (total > 0 && times.length > 0) {
      return {
        tabletsPerDay: total,
        dosesPerDay: times.length,
        defaultTimes: times,
        label: `${total}/day (${times.length} dose${times.length === 1 ? '' : 's'})`,
      };
    }
  }

  // Word / abbreviation patterns
  if (/\b(qid|four times|4 times|every 6 hours|q6h)\b/i.test(lowered)) {
    return {
      tabletsPerDay: 4,
      dosesPerDay: 4,
      defaultTimes: ['08:00', '12:00', '17:00', '21:00'],
      label: '4 times a day',
    };
  }

  if (
    /\b(tds|tid|thrice|three times|3 times|every 8 hours|q8h)\b/i.test(lowered) ||
    (lowered.includes('morning') && lowered.includes('afternoon') && lowered.includes('night'))
  ) {
    return {
      tabletsPerDay: 3,
      dosesPerDay: 3,
      defaultTimes: ['08:00', '14:00', '20:00'],
      label: '3 times a day',
    };
  }

  if (
    /\b(bd|bid|twice|two times|2 times|every 12 hours|q12h)\b/i.test(lowered) ||
    (lowered.includes('morning') && (lowered.includes('night') || lowered.includes('evening')))
  ) {
    return {
      tabletsPerDay: 2,
      dosesPerDay: 2,
      defaultTimes: ['08:00', '20:00'],
      label: '2 times a day',
    };
  }

  if (/\b(hs|bedtime|once at night|at night|after dinner|night only)\b/i.test(lowered)) {
    return {
      tabletsPerDay: 1,
      dosesPerDay: 1,
      defaultTimes: ['20:00'],
      label: 'Once at night',
    };
  }

  if (/\b(afternoon only|once in the afternoon|after lunch)\b/i.test(lowered)) {
    return {
      tabletsPerDay: 1,
      dosesPerDay: 1,
      defaultTimes: ['14:00'],
      label: 'Once in the afternoon',
    };
  }

  if (/\b(od|once daily|once a day|1 time|daily|every morning|morning only|before breakfast)\b/i.test(lowered)) {
    return {
      tabletsPerDay: 1,
      dosesPerDay: 1,
      defaultTimes: ['08:00'],
      label: 'Once a day',
    };
  }

  return null;
}

/**
 * Parse a duration string like "5 days", "2 weeks", or "1 month" into whole days.
 * Returns null if missing or unreadable.
 */
export function parseDurationDays(duration: string): number | null {
  const text = (duration || '').trim().toLowerCase();
  if (!text) return null;

  const weekMatch = text.match(/\b(\d+)\s*(?:weeks?|wks?|w)\b/);
  if (weekMatch) {
    const weeks = Number.parseInt(weekMatch[1], 10);
    const days = weeks * 7;
    return days >= 1 && days <= 365 ? days : null;
  }

  const monthMatch = text.match(/\b(\d+)\s*(?:months?|mos?)\b/);
  if (monthMatch) {
    const months = Number.parseInt(monthMatch[1], 10);
    const days = months * 30;
    return days >= 1 && days <= 365 ? days : null;
  }

  const dayMatch = text.match(/\b(\d+)\s*(?:days?|d)\b/);
  if (dayMatch) {
    const days = Number.parseInt(dayMatch[1], 10);
    return days >= 1 && days <= 365 ? days : null;
  }

  return null;
}

/**
 * Calculate a suggested tablet total ONLY when both frequency and duration are known.
 * Always presented as an editable suggestion for the user.
 */
export function calculateTabletTotalSuggestion(
  timing: string,
  duration: string,
): TabletTotalSuggestion | null {
  const freq = parseFrequencyPerDay(timing);
  const days = parseDurationDays(duration);
  if (!freq || !days) return null;

  const rawTotal = freq.tabletsPerDay * days;
  const totalTablets = Math.ceil(rawTotal);
  if (!Number.isFinite(totalTablets) || totalTablets <= 0) return null;

  const unit = totalTablets === 1 ? 'tablet' : 'tablets';
  const perDayText = Number.isInteger(freq.tabletsPerDay)
    ? `${freq.tabletsPerDay}`
    : `${freq.tabletsPerDay.toFixed(1)}`;
  const dayText = days === 1 ? '1 day' : `${days} days`;

  return {
    totalTablets,
    tabletsPerDay: freq.tabletsPerDay,
    days,
    formattedTotal: `${totalTablets} ${unit}`,
    explanation: `${perDayText}/day × ${dayText} = ${totalTablets} ${unit} (suggestion — edit if needed)`,
  };
}

export function formatReminderTime12h(hhmm: string): string {
  const match = (hhmm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return hhmm || 'Unscheduled';
  const h = Number.parseInt(match[1], 10);
  const m = Number.parseInt(match[2], 10);
  if (h < 0 || h > 23 || m < 0 || m > 59) return hhmm;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function normalizeReminderTimes(times: string[]): string[] {
  const valid = times
    .map((t) => t.trim())
    .filter((t) => /^\d{2}:\d{2}$/.test(t));
  return Array.from(new Set(valid)).sort();
}

export function buildSchedulePreview(items: SchedulePreviewInput[]): SchedulePreviewResult {
  const byTime = new Map<string, SchedulePreviewSlotEntry[]>();
  const unscheduled: SchedulePreviewSlotEntry[] = [];

  for (const item of items) {
    const entry: SchedulePreviewSlotEntry = {
      id: item.id,
      medicineName: item.medicineName.trim() || 'Unnamed medicine',
      strength: item.strength.trim(),
      foodInstruction: item.foodInstruction.trim(),
      duration: item.duration.trim(),
      quantity: item.quantity.trim(),
    };
    const validTimes = normalizeReminderTimes(item.reminderTimes);
    if (validTimes.length === 0) {
      unscheduled.push(entry);
      continue;
    }
    for (const time24 of validTimes) {
      const list = byTime.get(time24) ?? [];
      list.push(entry);
      byTime.set(time24, list);
    }
  }

  const timedGroups: SchedulePreviewGroup[] = Array.from(byTime.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([time24, entries]) => ({
      time24,
      timeLabel: formatReminderTime12h(time24),
      entries,
    }));

  return { timedGroups, unscheduled };
}

/**
 * Build a safe navigation URL to open the existing booking screen for a follow-up visit.
 * Never auto-creates an appointment.
 */
export function buildFollowUpBookingUrl(
  followUpDate: string,
  doctorName?: string,
  followUpInstructions?: string,
): string {
  const params = new URLSearchParams();
  params.set('visitType', 'follow_up');
  if (followUpDate.trim()) {
    params.set('followUpDate', followUpDate.trim());
  }
  if (doctorName?.trim()) {
    params.set('doctor', doctorName.trim());
  }
  if (followUpInstructions?.trim()) {
    params.set('note', followUpInstructions.trim().slice(0, 140));
  }
  return `/app/appointments?${params.toString()}`;
}
