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

export type MedicineCheckInput =
  | string
  | {
      name: string;
      strength?: string;
      confirmed?: boolean;
      confidence?: number | null;
    };

export async function checkMedicinesSafety(
  medicines: MedicineCheckInput[],
  allergies: string[],
  signal?: AbortSignal,
  patientContext?: PatientCheckContext,
): Promise<SafetyCheckResponse> {
  const cleanedMedicines = medicines
    .map((entry) => {
      if (typeof entry === 'string') {
        const trimmed = entry.trim();
        return trimmed || null;
      }
      const trimmedName = entry.name.trim();
      if (!trimmedName) return null;
      const item: Record<string, unknown> = {
        name: trimmedName,
        confirmed: entry.confirmed ?? true,
      };
      if (entry.strength?.trim()) {
        item.strength = entry.strength.trim();
      }
      if (typeof entry.confidence === 'number') {
        item.confidence = entry.confidence;
      }
      return item;
    })
    .filter((m): m is string | Record<string, unknown> => m !== null);
  const cleanedMedicineNames = cleanedMedicines.map((entry) =>
    typeof entry === 'string' ? entry : String(entry.name),
  );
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
      return buildUnreachableFallback(cleanedMedicineNames);
    }

    const data = (await response.json()) as Omit<SafetyCheckResponse, 'backendReachable'>;
    if (
      !data ||
      !['red', 'yellow', 'green', 'grey'].includes(data.status) ||
      !Array.isArray(data.reasons)
    ) {
      return buildUnreachableFallback(cleanedMedicineNames);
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
    return buildUnreachableFallback(cleanedMedicineNames, timedOut);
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
export const SCAN_MAX_PASTED_TEXT_CHARS = 8000;
export const SCAN_ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
] as const;
export const SCAN_FAILURE_MESSAGE = 'We could not read this. Please type the medicine';

export type SignatureStatus = 'present' | 'missing' | 'unclear';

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
  duration: ScannedField;
  quantity: ScannedField;
  check_name: string;
  matched_in_checked_list: boolean;
  matched_ingredient: string | null;
  needs_review: boolean;
}

export interface PrescriptionDoctorDetails {
  doctor_name: ScannedField;
  clinic_name: ScannedField;
  registration_number: ScannedField;
  prescription_date: ScannedField;
  signature_status: SignatureStatus;
}

export interface PrescriptionFollowUp {
  follow_up_date: ScannedField;
  follow_up_instructions: ScannedField;
}

export interface ScanPrescriptionResponse {
  ok: boolean;
  error: string | null;
  low_confidence_threshold: number;
  items: ScannedMedicineItem[];
  doctor_details: PrescriptionDoctorDetails;
  follow_up: PrescriptionFollowUp;
  review_label: 'Needs review';
  unsigned_or_unclear: boolean;
  review_reasons: string[];
  source_type: 'image' | 'pdf' | 'text';
  note: string;
}

function emptyScannedField(): ScannedField {
  return { value: '', confidence: 0, low_confidence: true };
}

function emptyDoctorDetails(sourceType: 'image' | 'pdf' | 'text' = 'image'): PrescriptionDoctorDetails {
  return {
    doctor_name: emptyScannedField(),
    clinic_name: emptyScannedField(),
    registration_number: emptyScannedField(),
    prescription_date: emptyScannedField(),
    signature_status: sourceType === 'text' ? 'missing' : 'unclear',
  };
}

function emptyFollowUp(): PrescriptionFollowUp {
  return {
    follow_up_date: emptyScannedField(),
    follow_up_instructions: emptyScannedField(),
  };
}

function buildScanErrorResponse(
  error: string,
  sourceType: 'image' | 'pdf' | 'text' = 'image',
  lowConfidenceThreshold = 0.75,
): ScanPrescriptionResponse {
  return {
    ok: false,
    error,
    low_confidence_threshold: lowConfidenceThreshold,
    items: [],
    doctor_details: emptyDoctorDetails(sourceType),
    follow_up: emptyFollowUp(),
    review_label: 'Needs review',
    unsigned_or_unclear: true,
    review_reasons: [],
    source_type: sourceType,
    note: '',
  };
}

function normalizeScanResponse(
  raw: Partial<ScanPrescriptionResponse> | null | undefined,
  sourceType: 'image' | 'pdf' | 'text',
): ScanPrescriptionResponse {
  if (!raw || typeof raw.ok !== 'boolean' || !Array.isArray(raw.items)) {
    return buildScanErrorResponse(SCAN_FAILURE_MESSAGE, sourceType);
  }
  if (!raw.ok || raw.items.length === 0) {
    return buildScanErrorResponse(
      raw.error || SCAN_FAILURE_MESSAGE,
      sourceType,
      raw.low_confidence_threshold ?? 0.75,
    );
  }

  const normalizedItems: ScannedMedicineItem[] = raw.items.map((item) => ({
    medicine_name: item.medicine_name ?? emptyScannedField(),
    strength: item.strength ?? emptyScannedField(),
    timing: item.timing ?? emptyScannedField(),
    food_instruction: item.food_instruction ?? emptyScannedField(),
    duration: item.duration ?? emptyScannedField(),
    quantity: item.quantity ?? emptyScannedField(),
    check_name:
      typeof item.check_name === 'string' && item.check_name.trim()
        ? item.check_name.trim()
        : (item.medicine_name?.value ?? '').trim(),
    matched_in_checked_list: Boolean(item.matched_in_checked_list),
    matched_ingredient:
      typeof item.matched_ingredient === 'string' && item.matched_ingredient.trim()
        ? item.matched_ingredient.trim()
        : null,
    needs_review: true,
  }));

  const rawDoc = raw.doctor_details;
  const doctorDetails: PrescriptionDoctorDetails = {
    doctor_name: rawDoc?.doctor_name ?? emptyScannedField(),
    clinic_name: rawDoc?.clinic_name ?? emptyScannedField(),
    registration_number: rawDoc?.registration_number ?? emptyScannedField(),
    prescription_date: rawDoc?.prescription_date ?? emptyScannedField(),
    signature_status:
      rawDoc?.signature_status === 'present' ||
      rawDoc?.signature_status === 'missing' ||
      rawDoc?.signature_status === 'unclear'
        ? rawDoc.signature_status
        : sourceType === 'text'
          ? 'missing'
          : 'unclear',
  };

  const rawFollowUp = raw.follow_up;
  const followUp: PrescriptionFollowUp = {
    follow_up_date: rawFollowUp?.follow_up_date ?? emptyScannedField(),
    follow_up_instructions: rawFollowUp?.follow_up_instructions ?? emptyScannedField(),
  };

  return {
    ok: true,
    error: null,
    low_confidence_threshold: raw.low_confidence_threshold ?? 0.75,
    items: normalizedItems,
    doctor_details: doctorDetails,
    follow_up: followUp,
    review_label: 'Needs review',
    unsigned_or_unclear: Boolean(raw.unsigned_or_unclear),
    review_reasons: Array.isArray(raw.review_reasons) ? raw.review_reasons : [],
    source_type: raw.source_type ?? sourceType,
    note: raw.note || '',
  };
}

export async function scanPrescriptionFile(file: File): Promise<ScanPrescriptionResponse> {
  const sourceType: 'image' | 'pdf' = file.type === 'application/pdf' ? 'pdf' : 'image';
  const formData = new FormData();
  formData.append('file', file);

  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 35000);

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
      return buildScanErrorResponse(detail, sourceType);
    }

    if (!response.ok) {
      return buildScanErrorResponse(SCAN_FAILURE_MESSAGE, sourceType);
    }

    const data = (await response.json()) as Partial<ScanPrescriptionResponse>;
    return normalizeScanResponse(data, sourceType);
  } catch {
    return buildScanErrorResponse(
      timedOut
        ? 'The connection is slow and the scan timed out. Please try again or type the medicine.'
        : SCAN_FAILURE_MESSAGE,
      sourceType,
    );
  } finally {
    window.clearTimeout(timeoutId);
  }
}

export async function scanPrescriptionText(rawText: string): Promise<ScanPrescriptionResponse> {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return buildScanErrorResponse('Please paste prescription text before reading.', 'text');
  }
  if (trimmed.length > SCAN_MAX_PASTED_TEXT_CHARS) {
    return buildScanErrorResponse(
      `Pasted text is too long. Please keep it under ${SCAN_MAX_PASTED_TEXT_CHARS} characters.`,
      'text',
    );
  }

  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 30000);

  try {
    const response = await fetch(`${API_BASE_URL}/scan-prescription/text`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: trimmed }),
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
      return buildScanErrorResponse(detail, 'text');
    }

    if (!response.ok) {
      return buildScanErrorResponse(SCAN_FAILURE_MESSAGE, 'text');
    }

    const data = (await response.json()) as Partial<ScanPrescriptionResponse>;
    return normalizeScanResponse(data, 'text');
  } catch {
    return buildScanErrorResponse(
      timedOut
        ? 'The connection is slow and reading timed out. Please try again or type the medicine.'
        : SCAN_FAILURE_MESSAGE,
      'text',
    );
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
