export type SafetyStatus = 'red' | 'yellow' | 'green' | 'grey';
export type ReasonSeverity = 'red' | 'yellow' | 'grey';
export type ReasonType =
  | 'interaction'
  | 'duplicate'
  | 'allergy'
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
  backendReachable: boolean;
}

const API_BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined)?.replace(/\/$/, '') ||
  'http://localhost:8000';

/**
 * Extract clean allergen names (e.g. "Penicillin (causes rash)" -> "Penicillin")
 * so the deterministic rules engine can match allergy groups accurately.
 */
export function normalizeAllergiesForApi(allergies: string[]): string[] {
  return allergies
    .map((entry) => entry.split('(')[0].trim())
    .filter(Boolean);
}

function buildUnreachableFallback(medicines: string[]): SafetyCheckResponse {
  return {
    status: 'grey',
    message: 'We could not check this',
    backendReachable: false,
    reasons: [
      {
        type: 'unknown',
        severity: 'grey',
        title: 'We could not check this',
        what: 'The safety check service could not be reached right now.',
        why: 'Without running the fixed safety rules, Paracetamol cannot tell whether these medicines clash or match an allergy.',
        what_to_do:
          'Check that the safety server is running, try again, or ask your pharmacist or doctor.',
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
  };
}

export async function checkMedicinesSafety(
  medicines: string[],
  allergies: string[],
  signal?: AbortSignal,
): Promise<SafetyCheckResponse> {
  const cleanedMedicines = medicines.map((m) => m.trim()).filter(Boolean);
  const cleanedAllergies = normalizeAllergiesForApi(allergies);

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), 6000);

  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort);

  try {
    const response = await fetch(`${API_BASE_URL}/check`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        medicines: cleanedMedicines,
        allergies: cleanedAllergies,
      }),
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
      backendReachable: true,
    };
  } catch {
    return buildUnreachableFallback(cleanedMedicines);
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
