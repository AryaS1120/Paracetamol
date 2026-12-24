export type SugarContext = '' | 'fasting' | 'after_meal' | 'random';

export interface VitalReading {
  id: string;
  memberKey: string; // demo profile id OR 'self' OR child_profile_id
  recordedAt: string; // ISO timestamp
  bpSystolic: number | null;
  bpDiastolic: number | null;
  bloodSugarMgDl: number | null;
  sugarContext: SugarContext;
  weightKg: number | null;
  temperatureC: number | null;
  notes: string;
}

export interface VitalInputDraft {
  bpSystolic: string;
  bpDiastolic: string;
  bloodSugarMgDl: string;
  sugarContext: SugarContext;
  weightKg: string;
  temperatureC: string;
  recordedAt: string;
  notes: string;
}

export interface ParsedVitalPayload {
  bpSystolic: number | null;
  bpDiastolic: number | null;
  bloodSugarMgDl: number | null;
  sugarContext: SugarContext;
  weightKg: number | null;
  temperatureC: number | null;
  recordedAt: string;
  notes: string;
}

const STORAGE_KEY = 'paracetamol.demo.vitals.v1';

export const SUGAR_CONTEXT_LABELS: Record<SugarContext, string> = {
  '': 'Not specified',
  fasting: 'Fasting',
  after_meal: 'After meal',
  random: 'Random',
};

function parseOptionalNumber(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : Number.NaN;
}

/**
 * Validates numeric input bounds strictly without any clinical interpretation.
 */
export function validateVitalInput(
  draft: VitalInputDraft,
): { ok: true; value: ParsedVitalPayload } | { ok: false; error: string } {
  const sys = parseOptionalNumber(draft.bpSystolic);
  const dia = parseOptionalNumber(draft.bpDiastolic);
  const sugar = parseOptionalNumber(draft.bloodSugarMgDl);
  const weight = parseOptionalNumber(draft.weightKg);
  const temp = parseOptionalNumber(draft.temperatureC);

  if (
    Number.isNaN(sys) ||
    Number.isNaN(dia) ||
    Number.isNaN(sugar) ||
    Number.isNaN(weight) ||
    Number.isNaN(temp)
  ) {
    return { ok: false, error: 'Please enter valid numbers for your measurements.' };
  }

  if ((sys !== null && dia === null) || (sys === null && dia !== null)) {
    return {
      ok: false,
      error: 'Enter both top (systolic) and bottom (diastolic) blood pressure numbers together.',
    };
  }

  if (sys !== null && (!Number.isInteger(sys) || sys < 40 || sys > 300)) {
    return { ok: false, error: 'Systolic BP must be a whole number between 40 and 300 mmHg.' };
  }
  if (dia !== null && (!Number.isInteger(dia) || dia < 20 || dia > 200)) {
    return { ok: false, error: 'Diastolic BP must be a whole number between 20 and 200 mmHg.' };
  }
  if (sugar !== null && (sugar < 10 || sugar > 1200)) {
    return { ok: false, error: 'Blood sugar must be between 10 and 1200 mg/dL.' };
  }
  if (weight !== null && (weight < 1 || weight > 400)) {
    return { ok: false, error: 'Weight must be between 1 and 400 kg.' };
  }
  if (temp !== null && (temp < 30 || temp > 45)) {
    return { ok: false, error: 'Temperature must be between 30.0 and 45.0 °C.' };
  }

  if (sys === null && sugar === null && weight === null && temp === null) {
    return { ok: false, error: 'Enter at least one measurement before saving.' };
  }

  const parsedDate = draft.recordedAt ? new Date(draft.recordedAt) : new Date();
  const recordedAt = Number.isNaN(parsedDate.getTime())
    ? new Date().toISOString()
    : parsedDate.toISOString();

  return {
    ok: true,
    value: {
      bpSystolic: sys,
      bpDiastolic: dia,
      bloodSugarMgDl: sugar !== null ? Math.round(sugar * 10) / 10 : null,
      sugarContext: sugar !== null ? draft.sugarContext : '',
      weightKg: weight !== null ? Math.round(weight * 10) / 10 : null,
      temperatureC: temp !== null ? Math.round(temp * 10) / 10 : null,
      recordedAt,
      notes: draft.notes.trim().slice(0, 500),
    },
  };
}

/**
 * Formats a reading as neutral numbers only (no clinical labels).
 */
export function formatVitalSummaryParts(reading: VitalReading): string[] {
  const parts: string[] = [];
  if (reading.bpSystolic !== null && reading.bpDiastolic !== null) {
    parts.push(`BP ${reading.bpSystolic}/${reading.bpDiastolic} mmHg`);
  }
  if (reading.bloodSugarMgDl !== null) {
    const ctx = reading.sugarContext ? ` (${SUGAR_CONTEXT_LABELS[reading.sugarContext]})` : '';
    parts.push(`Sugar ${reading.bloodSugarMgDl} mg/dL${ctx}`);
  }
  if (reading.weightKg !== null) {
    parts.push(`Weight ${reading.weightKg} kg`);
  }
  if (reading.temperatureC !== null) {
    parts.push(`Temp ${reading.temperatureC} °C`);
  }
  return parts;
}

function daysAgoIso(daysAgo: number, hour: number, minute = 0): string {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

export function buildSeedDemoVitals(): VitalReading[] {
  return [
    {
      id: 'demo-vital-aaji-1',
      memberKey: 'aaji',
      recordedAt: daysAgoIso(6, 8, 15),
      bpSystolic: 134,
      bpDiastolic: 84,
      bloodSugarMgDl: 118,
      sugarContext: 'fasting',
      weightKg: 58.4,
      temperatureC: 36.6,
      notes: 'Before breakfast, seated 5 minutes',
    },
    {
      id: 'demo-vital-aaji-2',
      memberKey: 'aaji',
      recordedAt: daysAgoIso(4, 8, 20),
      bpSystolic: 128,
      bpDiastolic: 80,
      bloodSugarMgDl: 124,
      sugarContext: 'fasting',
      weightKg: 58.2,
      temperatureC: 36.7,
      notes: 'After morning walk',
    },
    {
      id: 'demo-vital-aaji-3',
      memberKey: 'aaji',
      recordedAt: daysAgoIso(2, 8, 10),
      bpSystolic: 132,
      bpDiastolic: 82,
      bloodSugarMgDl: 146,
      sugarContext: 'after_meal',
      weightKg: 58.1,
      temperatureC: 36.8,
      notes: 'Checked 2 hours after lunch',
    },
    {
      id: 'demo-vital-aaji-4',
      memberKey: 'aaji',
      recordedAt: daysAgoIso(0, 8, 5),
      bpSystolic: 126,
      bpDiastolic: 78,
      bloodSugarMgDl: 115,
      sugarContext: 'fasting',
      weightKg: 58.0,
      temperatureC: 36.6,
      notes: 'Morning log before tea',
    },
    {
      id: 'demo-vital-rohan-1',
      memberKey: 'rohan',
      recordedAt: daysAgoIso(5, 7, 45),
      bpSystolic: 122,
      bpDiastolic: 78,
      bloodSugarMgDl: 98,
      sugarContext: 'fasting',
      weightKg: 74.5,
      temperatureC: 36.7,
      notes: 'Morning check',
    },
    {
      id: 'demo-vital-rohan-2',
      memberKey: 'rohan',
      recordedAt: daysAgoIso(1, 7, 50),
      bpSystolic: 118,
      bpDiastolic: 76,
      bloodSugarMgDl: 102,
      sugarContext: 'fasting',
      weightKg: 74.1,
      temperatureC: 36.6,
      notes: 'Home cuff reading',
    },
    {
      id: 'demo-vital-aarav-1',
      memberKey: 'aarav',
      recordedAt: daysAgoIso(3, 19, 30),
      bpSystolic: null,
      bpDiastolic: null,
      bloodSugarMgDl: null,
      sugarContext: '',
      weightKg: 31.2,
      temperatureC: 36.8,
      notes: 'Measured by parent before dinner',
    },
    {
      id: 'demo-vital-aarav-2',
      memberKey: 'aarav',
      recordedAt: daysAgoIso(0, 18, 0),
      bpSystolic: null,
      bpDiastolic: null,
      bloodSugarMgDl: null,
      sugarContext: '',
      weightKg: 31.4,
      temperatureC: 36.7,
      notes: 'Measured by parent after school',
    },
  ];
}

export function loadDemoVitals(): VitalReading[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = buildSeedDemoVitals();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as VitalReading[];
    return Array.isArray(parsed) ? parsed : buildSeedDemoVitals();
  } catch {
    return buildSeedDemoVitals();
  }
}

export function saveDemoVitals(items: VitalReading[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}
