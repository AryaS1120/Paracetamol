import type { SupportedLanguage } from '../context/AppSettingsContext';
import type { DemoDose } from '../data/demoDoses';
import type { SafetyCheckResponse, SafetyReason } from './safetyApi';
import { getTranslation, translateFoodNote, translateSafetyReason } from '../i18n';
import { formatMedicineForSpeech } from '../i18n/speechMedicineNames';

export const LANGUAGE_LOCALE_MAP: Record<SupportedLanguage, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  mr: 'mr-IN',
  bn: 'bn-IN',
  te: 'te-IN',
  ta: 'ta-IN',
  gu: 'gu-IN',
  kn: 'kn-IN',
  ml: 'ml-IN',
  pa: 'pa-IN',
};

function scoreVoiceNaturalness(voice: SpeechSynthesisVoice, targetLocale: string): number {
  const name = voice.name.toLowerCase();
  const lang = voice.lang.toLowerCase();
  const target = targetLocale.toLowerCase();
  const prefix = target.split('-')[0];

  if (!lang.startsWith(prefix)) return -1;

  let score = 10;
  if (lang === target) score += 25;
  else if (lang.startsWith(`${prefix}-in`)) score += 20;

  if (name.includes('natural')) score += 60;
  if (name.includes('neural')) score += 55;
  if (name.includes('online')) score += 35;
  if (name.includes('google')) score += 45;
  if (name.includes('enhanced') || name.includes('premium') || name.includes('siri')) score += 40;
  if (name.includes('microsoft')) score += 15;
  if (name.includes('neerja') || name.includes('swara') || name.includes('aarohi')) score += 20;
  if (name.includes('espeak') || name.includes('compact')) score -= 30;

  return score;
}

export function pickBestHumanVoice(
  voices: SpeechSynthesisVoice[],
  language: SupportedLanguage,
): SpeechSynthesisVoice | null {
  const targetLocale = LANGUAGE_LOCALE_MAP[language] || 'en-IN';
  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;

  for (const voice of voices) {
    const score = scoreVoiceNaturalness(voice, targetLocale);
    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }

  return best;
}

/**
 * Waits for browser speechSynthesis voices via the voiceschanged event
 * before choosing a voice (with a 1.5s fallback timeout).
 */
export function waitForVoices(): Promise<SpeechSynthesisVoice[]> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return Promise.resolve([]);
  }

  const existing = window.speechSynthesis.getVoices();
  if (existing.length > 0) {
    return Promise.resolve(existing);
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.speechSynthesis.removeEventListener('voiceschanged', handleChanged);
      window.clearTimeout(timer);
      resolve(window.speechSynthesis.getVoices());
    };
    const handleChanged = () => finish();
    const timer = window.setTimeout(finish, 1500);
    window.speechSynthesis.addEventListener('voiceschanged', handleChanged);
  });
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export interface SpeakOutcome {
  started: boolean;
  reason?: 'unsupported' | 'no-voice';
  voiceName?: string;
}

/**
 * Speaks short data-driven text in the requested language.
 * Always waits for voiceschanged, sets both utterance.lang and utterance.voice,
 * and never speaks if no matching voice exists for that language.
 */
export async function speakShortText({
  text,
  language,
  onStart,
  onEnd,
  onError,
}: {
  text: string;
  language: SupportedLanguage;
  onStart?: (voiceName: string) => void;
  onEnd?: () => void;
  onError?: () => void;
}): Promise<SpeakOutcome> {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { started: false, reason: 'unsupported' };
  }

  const voices = await waitForVoices();
  const chosen = pickBestHumanVoice(voices, language);

  if (!chosen) {
    return { started: false, reason: 'no-voice' };
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = chosen;
  utterance.lang = chosen.lang || LANGUAGE_LOCALE_MAP[language];
  utterance.rate = 0.93;
  utterance.pitch = 1.0;

  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onError?.();

  onStart?.(chosen.name);
  window.speechSynthesis.speak(utterance);

  return { started: true, voiceName: chosen.name };
}

/**
 * Builds 1 short sentence for a single dose:
 * "[Name], it is time for [medicine], [food instruction]."
 */
export function buildDoseSpeechText(
  personName: string,
  dose: DemoDose,
  language: SupportedLanguage,
): string {
  const t = getTranslation(language);
  const medSpoken = formatMedicineForSpeech(dose.medicineName, language);
  const food = translateFoodNote(dose.foodInstruction, t);

  if (language === 'hi') {
    return `${personName}, ${medSpoken} लेने का समय है, ${food}।`;
  }
  if (language === 'mr') {
    return `${personName}, ${medSpoken} घेण्याची वेळ झाली आहे, ${food}.`;
  }
  return `${personName}, it is time for ${medSpoken}, ${food}.`;
}

/**
 * Builds at most 2 short sentences for a single warning (What + What to do).
 */
export function buildWarningSpeechText(
  reason: SafetyReason,
  backendReachable: boolean,
  language: SupportedLanguage,
): string {
  const t = getTranslation(language);
  const spokenMeds = reason.medicines.map((m) => formatMedicineForSpeech(m, language));
  const localized = translateSafetyReason(
    { ...reason, medicines: spokenMeds },
    backendReachable,
    t,
  );
  return `${localized.title}. ${localized.what} ${localized.whatToDo}`;
}

/**
 * Builds the top-bar / next-dose spoken summary from data ONLY (max 3 short sentences):
 * Sentence 1: "[Name], it is time for [medicine], [food instruction]." (or all done)
 * Sentence 2-3: Single most urgent warning (if red/yellow/grey).
 */
export function buildNextDoseAndWarningSpeech(
  personName: string,
  nextDose: DemoDose | null,
  safetyResult: SafetyCheckResponse | null,
  language: SupportedLanguage,
): string {
  const t = getTranslation(language);
  const parts: string[] = [];

  if (nextDose) {
    parts.push(buildDoseSpeechText(personName, nextDose, language));
  } else {
    parts.push(t.today.speechSummaryAllDone(personName));
  }

  if (safetyResult && safetyResult.status !== 'green' && safetyResult.reasons.length > 0) {
    // Pick single most urgent warning (red > yellow > grey)
    const urgent =
      safetyResult.reasons.find((r) => r.severity === 'red') ??
      safetyResult.reasons.find((r) => r.severity === 'yellow') ??
      safetyResult.reasons[0];

    const spokenMeds = urgent.medicines.map((m) => formatMedicineForSpeech(m, language));
    const localized = translateSafetyReason(
      { ...urgent, medicines: spokenMeds },
      safetyResult.backendReachable,
      t,
    );
    parts.push(`${localized.what} ${localized.whatToDo}`);
  }

  return parts.join(' ');
}
