import type { SupportedLanguage } from '../context/AppSettingsContext';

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

export const LANGUAGE_ENGLISH_NAMES: Record<SupportedLanguage, string> = {
  en: 'English',
  hi: 'Hindi',
  mr: 'Marathi',
  bn: 'Bengali',
  te: 'Telugu',
  ta: 'Tamil',
  gu: 'Gujarati',
  kn: 'Kannada',
  ml: 'Malayalam',
  pa: 'Punjabi',
};

/**
 * Scores a SpeechSynthesisVoice for naturalness and language match.
 * Prefers names containing Natural, Neural, Online, Enhanced, or Google,
 * and picks female or male purely by availability without assuming gender.
 */
export function scoreVoiceNaturalness(
  voice: Pick<SpeechSynthesisVoice, 'name' | 'lang'>,
  targetLocale: string,
): number {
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
  if (name.includes('online')) score += 40;
  if (name.includes('enhanced') || name.includes('premium')) score += 40;
  if (name.includes('google')) score += 45;
  if (name.includes('espeak') || name.includes('compact')) score -= 30;

  return score;
}

export function pickBestHumanVoice<T extends Pick<SpeechSynthesisVoice, 'name' | 'lang'>>(
  voices: T[],
  language: SupportedLanguage,
): T | null {
  const targetLocale = LANGUAGE_LOCALE_MAP[language] || 'en-IN';
  let best: T | null = null;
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

export function getNoVoiceMessage(language: SupportedLanguage): string {
  const englishName = LANGUAGE_ENGLISH_NAMES[language] || 'selected language';
  if (language === 'hi') {
    return 'इस डिवाइस पर हिन्दी की आवाज़ उपलब्ध नहीं है। (No Hindi voice on this device)';
  }
  if (language === 'mr') {
    return 'या डिव्हाइसवर मराठी आवाज उपलब्ध नाही. (No Marathi voice on this device)';
  }
  return `No ${englishName} voice on this device`;
}

/**
 * Splits a multi-sentence script into clean individual sentences so each
 * sentence can be spoken with a short natural pause in between.
 */
export function splitIntoSentences(text: string): string[] {
  const normalized = text.replace(/\s+/g, ' ').trim();
  if (!normalized) return [];

  const rawParts = normalized
    .replace(/\bDr\.\s+/g, 'Dr__DOT__ ')
    .split(/(?<=[.।?!])\s+/u)
    .map((part) => part.replace(/Dr__DOT__/g, 'Dr.').trim())
    .filter(Boolean);

  return rawParts.length > 0 ? rawParts : [normalized];
}
