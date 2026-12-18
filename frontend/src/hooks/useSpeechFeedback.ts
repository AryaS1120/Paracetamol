import { useCallback, useEffect, useState } from 'react';
import { useAppSettings, type SupportedLanguage } from '../context/AppSettingsContext';
import { getTranslation } from '../i18n';
import { speakShortText, stopSpeaking } from '../lib/speech';

interface PendingFallback {
  id: string;
  englishText: string;
}

export function useSpeechFeedback() {
  const { language, announce } = useAppSettings();
  const t = getTranslation(language);

  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [fallback, setFallback] = useState<PendingFallback | null>(null);

  useEffect(() => {
    stopSpeaking();
    setSpeakingId(null);
    setNotice(null);
    setFallback(null);
  }, [language]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const stop = useCallback(() => {
    stopSpeaking();
    setSpeakingId(null);
    setNotice(null);
  }, []);

  const speak = useCallback(
    async (
      id: string,
      buildText: (lang: SupportedLanguage) => string,
      overrideLang?: SupportedLanguage,
    ) => {
      if (speakingId === id && !overrideLang) {
        stop();
        return;
      }

      const targetLang = overrideLang ?? language;
      const text = buildText(targetLang);

      const outcome = await speakShortText({
        text,
        language: targetLang,
        onStart: (voiceName) => {
          setSpeakingId(id);
          setFallback(null);
          setNotice(`${t.today.readingNow} (${voiceName})`);
        },
        onEnd: () => {
          setSpeakingId(null);
          setNotice(null);
        },
        onError: () => {
          setSpeakingId(null);
          setNotice(t.today.noVoiceForLanguage);
          if (targetLang !== 'en') {
            setFallback({ id, englishText: buildText('en') });
          }
        },
      });

      if (!outcome.started) {
        const msg =
          outcome.reason === 'unsupported'
            ? t.today.noSpeechSupport
            : t.today.noVoiceForLanguage;
        setSpeakingId(null);
        setNotice(msg);
        if (outcome.reason === 'no-voice' && targetLang !== 'en') {
          setFallback({ id, englishText: buildText('en') });
        } else {
          setFallback(null);
        }
        announce(msg);
      }
    },
    [speakingId, language, stop, t, announce],
  );

  const readFallbackInEnglish = useCallback(async () => {
    if (!fallback) return;
    const { id, englishText } = fallback;
    await speak(id, () => englishText, 'en');
  }, [fallback, speak]);

  const dismissNotice = useCallback(() => {
    setNotice(null);
    setFallback(null);
  }, []);

  return {
    speakingId,
    notice,
    canFallbackToEnglish: Boolean(fallback),
    speak,
    stop,
    readFallbackInEnglish,
    dismissNotice,
  };
}
