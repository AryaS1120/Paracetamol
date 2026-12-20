import { API_BASE_URL } from './apiConfig';

export type SafetyStatus = 'red' | 'yellow' | 'green' | 'grey';
export type ReasonSeverity = 'red' | 'yellow' | 'grey';
export type ReasonType =
  | 'interaction'
  | 'duplicate'
  | 'allergy'
  | 'contraindication'
  | 'food_alcohol'
  | 'unknown'
  | 'unconfirmed'
  | 'empty';

export interface SafetyReason {
  type: ReasonType;
  severity: ReasonSeverity;
  title: string;
  what: string;
  why: string;
  what_to_do: string;
  medicines: string[];
  source_link: string;
  verified: boolean;
  is_example?: boolean;
}

export interface FoodAlcoholCaution {
  medicine: string;
  ingredient: string;
  trigger_type: 'food' | 'alcohol';
  trigger_label: string;
  severity: ReasonSeverity;
  message: string;
  what_to_do: string;
  is_example: boolean;
  source_link: string;
  verified: boolean;
}

export interface GenericAlternativeNote {
  medicine: string;
  generic_name: string;
  note: string;
  is_example: boolean;
  source_link: string;
  verified: boolean;
}

export interface PatientCheckContext {
  age?: number | null;
  kidney_notes?: string;
  liver_notes?: string;
  conditions?: string[];
  pregnant?: boolean | null;
  breastfeeding?: boolean | null;
  alcohol_use?: boolean | null;
}

export interface ResolvedMedicine {
  input_name: string;
  ingredient: string | null;
  known: boolean;
  confirmed: boolean;
}

export interface SafetyCheckResponse {
  status: SafetyStatus;
  message: string;
  reasons: SafetyReason[];
  resolved_medicines: ResolvedMedicine[];
  food_alcohol_cautions: FoodAlcoholCaution[];
  generic_alternatives: GenericAlternativeNote[];
  backendReachable: boolean;
}

/**
 * Extract clean allergen names (e.g. "Penicillin (causes rash)" -> "Penicillin")
 * so the deterministic rules engine can match allergy groups accurately.
 */
export function normalizeAllergiesForApi(allergies: string[]): string[] {
  return allergies
    .map((entry) => entry.split('(')[0].trim())
    .filter(Boolean);
}

function buildUnreachableFallback(
  medicines: string[],
  timedOut = false,
): SafetyCheckResponse {
  return {
    status: 'grey',
    message: timedOut
      ? 'We could not check this (slow connection)'
      : 'We could not check this',
    backendReachable: false,
    reasons: [
      {
        type: 'unknown',
        severity: 'grey',
        title: timedOut
          ? 'The safety check took too long on a slow connection'
          : 'We could not check this',
        what: timedOut
          ? 'The safety service did not reply in time because the network is slow.'
          : 'The safety check service could not be reached right now.',
        why: 'Without running the fixed safety rules, Paracetamol cannot tell whether these medicines clash or match an allergy.',
        what_to_do:
          'Check your internet connection, try again in a moment, or ask your pharmacist or doctor.',
        medicines,
        source_link: '',
        verified: false,
      },
    ],
    resolved_medicines: medicines.map((name) => ({
      input_name: name,
      ingredient: null,
      known: false,
      confirmed: true,
    })),
    food_alcohol_cautions: [],
    generic_alternatives: [],
  };
}

export async function checkMedicinesSafety(
  medicines: string[],
  allergies: string[],
  signal?: AbortSignal,
  patientContext?: PatientCheckContext,
): Promise<SafetyCheckResponse> {
  const cleanedMedicines = medicines.map((m) => m.trim()).filter(Boolean);
  const cleanedAllergies = normalizeAllergiesForApi(allergies);

  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 8000);

  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort);

  try {
    const bodyPayload: Record<string, unknown> = {
      medicines: cleanedMedicines,
      allergies: cleanedAllergies,
    };
    if (patientContext) {
      if (typeof patientContext.age === 'number') {
        bodyPayload.age = patientContext.age;
      }
      if (patientContext.kidney_notes) {
        bodyPayload.kidney_notes = patientContext.kidney_notes;
      }
      if (patientContext.liver_notes) {
        bodyPayload.liver_notes = patientContext.liver_notes;
      }
      if (Array.isArray(patientContext.conditions) && patientContext.conditions.length > 0) {
        bodyPayload.conditions = patientContext.conditions;
      }
      if (typeof patientContext.pregnant === 'boolean') {
        bodyPayload.pregnant = patientContext.pregnant;
      }
      if (typeof patientContext.breastfeeding === 'boolean') {
        bodyPayload.breastfeeding = patientContext.breastfeeding;
      }
      if (typeof patientContext.alcohol_use === 'boolean') {
        bodyPayload.alcohol_use = patientContext.alcohol_use;
      }
    }

    const response = await fetch(`${API_BASE_URL}/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(bodyPayload),
      signal: controller.signal,
    });

    if (!response.ok) {
      return buildUnreachableFallback(cleanedMedicines);
    }

    const data = (await response.json()) as Omit<SafetyCheckResponse, 'backendReachable'>;
    if (
      !data ||
      !['red', 'yellow', 'green', 'grey'].includes(data.status) ||
      !Array.isArray(data.reasons)
    ) {
      return buildUnreachableFallback(cleanedMedicines);
    }

    return {
      ...data,
      food_alcohol_cautions: Array.isArray(data.food_alcohol_cautions)
        ? data.food_alcohol_cautions
        : [],
      generic_alternatives: Array.isArray(data.generic_alternatives)
        ? data.generic_alternatives
        : [],
      backendReachable: true,
    };
  } catch {
    return buildUnreachableFallback(cleanedMedicines, timedOut);
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}

export interface MedicineLookupPreview {
  inputName: string;
  ingredient: string | null;
  known: boolean;
  backendReachable: boolean;
}

export async function lookupMedicineIngredient(
  medicineName: string,
): Promise<MedicineLookupPreview> {
  const trimmed = medicineName.trim();
  const result = await checkMedicinesSafety([trimmed], []);
  const first = result.resolved_medicines[0];

  return {
    inputName: trimmed,
    ingredient: first?.ingredient ?? null,
    known: Boolean(first?.known),
    backendReachable: result.backendReachable,
  };
}

export const SCAN_MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB
export const SCAN_ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png'] as const;
export const SCAN_FAILURE_MESSAGE = 'We could not read this. Please type the medicine';

export interface ScannedField {
  value: string;
  confidence: number;
  low_confidence: boolean;
}

export interface ScannedMedicineItem {
  medicine_name: ScannedField;
  strength: ScannedField;
  timing: ScannedField;
  food_instruction: ScannedField;
  needs_review: boolean;
}

export interface ScanPrescriptionResponse {
  ok: boolean;
  error: string | null;
  low_confidence_threshold: number;
  items: ScannedMedicineItem[];
  note: string;
}

export async function scanPrescriptionFile(file: File): Promise<ScanPrescriptionResponse> {
  const formData = new FormData();
  formData.append('file', file);

  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 30000);

  try {
    const response = await fetch(`${API_BASE_URL}/scan-prescription`, {
      method: 'POST',
      body: formData,
      signal: controller.signal,
    });

    if (response.status === 400 || response.status === 413 || response.status === 429) {
      let detail = SCAN_FAILURE_MESSAGE;
      try {
        const body = (await response.json()) as { detail?: string };
        if (typeof body.detail === 'string' && body.detail.trim()) {
          detail = body.detail.trim();
        }
      } catch {
        // Keep fallback
      }
      return {
        ok: false,
        error: detail,
        low_confidence_threshold: 0.75,
        items: [],
        note: '',
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        error: SCAN_FAILURE_MESSAGE,
        low_confidence_threshold: 0.75,
        items: [],
        note: '',
      };
    }

    const data = (await response.json()) as ScanPrescriptionResponse;
    if (!data || typeof data.ok !== 'boolean' || !Array.isArray(data.items)) {
      return {
        ok: false,
        error: SCAN_FAILURE_MESSAGE,
        low_confidence_threshold: 0.75,
        items: [],
        note: '',
      };
    }

    if (!data.ok || data.items.length === 0) {
      return {
        ok: false,
        error: data.error || SCAN_FAILURE_MESSAGE,
        low_confidence_threshold: data.low_confidence_threshold ?? 0.75,
        items: [],
        note: '',
      };
    }

    return data;
  } catch {
    return {
      ok: false,
      error: timedOut
        ? 'The connection is slow and the scan timed out. Please try again or type the medicine.'
        : SCAN_FAILURE_MESSAGE,
      low_confidence_threshold: 0.75,
      items: [],
      note: '',
    };
  } finally {
    window.clearTimeout(timeoutId);
  }
}


export const MEDICINE_INFO_LABEL = 'AI-written general information';
export const MEDICINE_INFO_FAILURE_MESSAGE =
  'We could not load medicine information right now. Please ask your doctor or pharmacist.';

export interface MedicineInfoResponse {
  ok: boolean;
  medicine_name: string;
  label: string;
  purpose: string;
  common_side_effects: string;
  food_timing: string;
  disclaimer: string;
  can_override_safety_status: false;
  error: string | null;
}

export async function fetchMedicineInfo(
  medicineName: string,
  ingredient?: string | null,
  language: 'en' | 'hi' | 'mr' = 'en',
): Promise<MedicineInfoResponse> {
  const trimmed = medicineName.trim();
  const fallback: MedicineInfoResponse = {
    ok: false,
    medicine_name: trimmed,
    label: MEDICINE_INFO_LABEL,
    purpose: '',
    common_side_effects: '',
    food_timing: '',
    disclaimer:
      'General information only. This can never change your safety check result and is not medical advice.',
    can_override_safety_status: false,
    error: MEDICINE_INFO_FAILURE_MESSAGE,
  };

  if (!trimmed || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return fallback;
  }

  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 16000);

  try {
    const response = await fetch(`${API_BASE_URL}/medicine-info`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        medicine_name: trimmed,
        ingredient: ingredient || null,
        language,
      }),
      signal: controller.signal,
    });

    if (response.status === 429) {
      let detail = 'Too many requests right now. Please wait a minute and try again.';
      try {
        const body = (await response.json()) as { detail?: string };
        if (typeof body.detail === 'string' && body.detail.trim()) {
          detail = body.detail.trim();
        }
      } catch {
        // Keep default rate-limit fallback
      }
      return {
        ...fallback,
        error: detail,
      };
    }

    if (!response.ok) {
      return fallback;
    }

    const data = (await response.json()) as Partial<MedicineInfoResponse>;
    if (
      !data ||
      data.ok !== true ||
      !data.purpose?.trim() ||
      !data.common_side_effects?.trim() ||
      !data.food_timing?.trim()
    ) {
      return {
        ...fallback,
        error: data?.error || MEDICINE_INFO_FAILURE_MESSAGE,
      };
    }

    return {
      ok: true,
      medicine_name: trimmed,
      label: MEDICINE_INFO_LABEL,
      purpose: data.purpose.trim(),
      common_side_effects: data.common_side_effects.trim(),
      food_timing: data.food_timing.trim(),
      disclaimer:
        data.disclaimer ||
        'General information only. This can never change your safety check result and is not medical advice.',
      can_override_safety_status: false,
      error: null,
    };
  } catch {
    return timedOut
      ? {
          ...fallback,
          error:
            'The connection is slow and medicine information timed out. Please try again in a moment.',
        }
      : fallback;
  } finally {
    window.clearTimeout(timeoutId);
  }
}
