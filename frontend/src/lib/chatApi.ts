import { API_BASE_URL } from './apiConfig';
import type { SafetyCheckResponse } from './safetyApi';
import type { ChatLanguage, WarningMatch } from './warningSigns';

export type TriageLevel =
  | 'emergency'
  | 'see_doctor_today'
  | 'see_doctor_soon'
  | 'general_information';

export interface ChatHistoryTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface PublicDoctorCard {
  name: string;
  speciality: string;
  city: string;
  languages: string[];
  consultation_mode: string;
  distance_km: number | null;
  is_demo?: boolean;
}

export interface DoctorSearchMeta {
  performed: boolean;
  speciality: string | null;
  city: string | null;
  language: string | null;
  used_location: boolean;
  requested_specific_name: string | null;
  total_found: number;
  error: string | null;
}

export interface ChatMetaEvent {
  ok: boolean;
  language: ChatLanguage;
  triage: TriageLevel;
  disclaimer: string;
  warning_match: WarningMatch | null;
  safety_check: Omit<SafetyCheckResponse, 'backendReachable'> | null;
  doctors?: PublicDoctorCard[];
  doctor_search?: DoctorSearchMeta | null;
}

export interface ChatStreamCallbacks {
  onMeta: (meta: ChatMetaEvent) => void;
  onDelta: (chunk: string) => void;
  onDone: (finalReply: string, meta: ChatMetaEvent) => void;
  onError: (message: string) => void;
}

const DEFAULT_ERROR_BY_LANG: Record<ChatLanguage, string> = {
  en: 'We could not get an answer right now. Please try again later or ask a doctor or pharmacist.',
  hi: 'अभी उत्तर प्राप्त नहीं हो सका। कृपया थोड़ी देर बाद फिर प्रयास करें या डॉक्टर या फार्मासिस्ट से पूछें।',
  mr: 'आत्ता उत्तर मिळू शकले नाही. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा किंवा डॉक्टर किंवा फार्मासिस्ट यांना विचारा.',
};

const TIMEOUT_ERROR_BY_LANG: Record<ChatLanguage, string> = {
  en: 'The connection is slow and this reply took too long. Please try again in a moment.',
  hi: 'इंटरनेट कनेक्शन धीमा है और उत्तर आने में बहुत समय लगा। कृपया थोड़ी देर बाद फिर प्रयास करें।',
  mr: 'इंटरनेट कनेक्शन हळू आहे आणि उत्तर येण्यास खूप वेळ लागला. कृपया थोड्या वेळाने पुन्हा प्रयत्न करा.',
};

export async function streamHealthChat(
  params: {
    message: string;
    language: ChatLanguage;
    history: ChatHistoryTurn[];
    city?: string | null;
    lat?: number | null;
    lng?: number | null;
  },
  callbacks: ChatStreamCallbacks,
  signal?: AbortSignal,
): Promise<void> {
  const fallbackErr = DEFAULT_ERROR_BY_LANG[params.language];
  const timeoutErr = TIMEOUT_ERROR_BY_LANG[params.language];
  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = window.setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 30000);
  const onExternalAbort = () => controller.abort();
  signal?.addEventListener('abort', onExternalAbort);

  try {
    const response = await fetch(`${API_BASE_URL}/chat/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'text/event-stream',
      },
      body: JSON.stringify({
        message: params.message,
        language: params.language,
        history: params.history.slice(-10),
        city: params.city || null,
        lat: params.lat ?? null,
        lng: params.lng ?? null,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      let detail = fallbackErr;
      try {
        const body = (await response.json()) as { detail?: string };
        if (typeof body.detail === 'string' && body.detail.trim()) {
          detail = body.detail.trim();
        }
      } catch {
        // Keep plain fallback error
      }
      callbacks.onError(detail);
      return;
    }

    const reader = response.body?.getReader();
    if (!reader) {
      callbacks.onError(fallbackErr);
      return;
    }

    const decoder = new TextDecoder('utf-8');
    let buffer = '';
    let latestMeta: ChatMetaEvent | null = null;
    let accumulated = '';
    let finished = false;

    const handleBlock = (rawBlock: string) => {
      const lines = rawBlock.split(/\r?\n/);
      let eventName = 'message';
      const dataLines: string[] = [];
      for (const line of lines) {
        if (line.startsWith('event:')) {
          eventName = line.slice(6).trim();
        } else if (line.startsWith('data:')) {
          dataLines.push(line.slice(5).trim());
        }
      }
      if (dataLines.length === 0) return;

      try {
        const payload = JSON.parse(dataLines.join('\n')) as Record<string, unknown>;
        if (eventName === 'meta') {
          latestMeta = payload as unknown as ChatMetaEvent;
          callbacks.onMeta(latestMeta);
        } else if (eventName === 'delta') {
          const text = typeof payload.text === 'string' ? payload.text : '';
          if (text) {
            accumulated += text;
            callbacks.onDelta(text);
          }
        } else if (eventName === 'done') {
          finished = true;
          const reply = typeof payload.reply === 'string' ? payload.reply : accumulated;
          const doneMeta = (latestMeta ?? (payload as unknown as ChatMetaEvent));
          callbacks.onDone(reply, doneMeta);
        } else if (eventName === 'error') {
          finished = true;
          const msg = typeof payload.error === 'string' && payload.error.trim()
            ? payload.error.trim()
            : fallbackErr;
          callbacks.onError(msg);
        }
      } catch {
        // Ignore malformed SSE frame
      }
    };

    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });

      const parts = buffer.split(/\r?\n\r?\n/);
      buffer = parts.pop() ?? '';
      for (const part of parts) {
        if (part.trim()) handleBlock(part);
      }
    }

    if (buffer.trim()) {
      handleBlock(buffer);
    }

    if (!finished) {
      if (accumulated && latestMeta) {
        callbacks.onDone(accumulated, latestMeta);
      } else {
        callbacks.onError(fallbackErr);
      }
    }
  } catch {
    callbacks.onError(timedOut ? timeoutErr : fallbackErr);
  } finally {
    window.clearTimeout(timeoutId);
    signal?.removeEventListener('abort', onExternalAbort);
  }
}
