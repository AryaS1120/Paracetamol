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

function scoreVoiceNaturalness(voice: SpeechSynthesisVoice, targetLocale: string): number {
  const name = voice.name.toLowerCase();
  const lang = voice.lang.toLowerCase();
  const target = targetLocale.toLowerCase();
  const prefix = target.split('-')[0];

  if (!lang.startsWith(prefix)) return -1;

  let score = 10;
  // Exact regional match (e.g. hi-IN, en-IN)
  if (lang === target) score += 25;
  else if (lang.startsWith(`${prefix}-in`)) score += 20;

  // Strongly prefer neural / natural / online / high-quality voices
  if (name.includes('natural')) score += 60;
  if (name.includes('neural')) score += 55;
  if (name.includes('online')) score += 35;
  if (name.includes('google')) score += 45;
  if (name.includes('enhanced') || name.includes('premium') || name.includes('siri')) score += 40;
  if (name.includes('microsoft')) score += 15;

  // Prefer warm Indian / natural female or clear voices when tied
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

export function speakHumanText({
  text,
  language,
  voices,
  fallbackToEnglish = false,
  onStart,
  onEnd,
  onError,
}: {
  text: string;
  language: SupportedLanguage;
  voices: SpeechSynthesisVoice[];
  fallbackToEnglish?: boolean;
  onStart?: (voiceName: string, usedFallback: boolean) => void;
  onEnd?: () => void;
  onError?: () => void;
}): { started: boolean; reason?: 'unsupported' | 'no-voice'; voiceName?: string; usedFallback?: boolean } {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return { started: false, reason: 'unsupported' };
  }

  const allVoices = voices.length > 0 ? voices : window.speechSynthesis.getVoices();
  let chosen = pickBestHumanVoice(allVoices, language);
  let usedFallback = false;

  if (!chosen && fallbackToEnglish && language !== 'en') {
    chosen = pickBestHumanVoice(allVoices, 'en');
    usedFallback = Boolean(chosen);
  }

  if (!chosen) {
    return { started: false, reason: 'no-voice' };
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.voice = chosen;
  utterance.lang = chosen.lang || LANGUAGE_LOCALE_MAP[usedFallback ? 'en' : language];
  // Slightly calmer rate sounds noticeably more natural and easier for older adults
  utterance.rate = 0.93;
  utterance.pitch = 1.0;

  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onError?.();

  onStart?.(chosen.name, usedFallback);
  window.speechSynthesis.speak(utterance);

  return { started: true, voiceName: chosen.name, usedFallback };
}
