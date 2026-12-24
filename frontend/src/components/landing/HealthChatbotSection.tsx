import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  Check,
  Clock,
  HelpCircle,
  Info,
  MapPin,
  PhoneCall,
  Send,
  ShieldAlert,
  Stethoscope,
  Trash2,
} from 'lucide-react';
import { useAppSettings } from '../../context/AppSettingsContext';
import type { ReasonSeverity, SafetyCheckResponse, SafetyStatus } from '../../lib/safetyApi';
import {
  streamHealthChat,
  type ChatHistoryTurn,
  type DoctorSearchMeta,
  type PublicDoctorCard,
  type TriageLevel,
} from '../../lib/chatApi';
import {
  checkWarningSignsClient,
  type ChatLanguage,
  type WarningMatch,
} from '../../lib/warningSigns';

const MAX_MESSAGE_CHARS = 500;

interface ChatBubble {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  triage?: TriageLevel;
  warningMatch?: WarningMatch | null;
  safetyCheck?: Omit<SafetyCheckResponse, 'backendReachable'> | null;
  doctors?: PublicDoctorCard[];
  doctorSearch?: DoctorSearchMeta | null;
  error?: string | null;
  streaming?: boolean;
}

const CITY_OPTIONS = [
  'Pune',
  'Mumbai',
  'Nagpur',
  'Nashik',
  'Bengaluru',
  'Hyderabad',
  'Delhi',
  'Chennai',
  'Kolkata',
];

const CONSULTATION_LABELS: Record<string, string> = {
  in_person: 'In-person',
  online: 'Online',
  both: 'In-person and online',
};

function formatDistanceBand(km: number | null): string | null {
  if (km === null || !Number.isFinite(km) || km < 0) return null;
  if (km <= 2) return 'within 2 km';
  if (km <= 5) return 'within 5 km';
  if (km <= 10) return 'within 10 km';
  if (km <= 25) return 'within 25 km';
  if (km <= 50) return 'within 50 km';
  if (km <= 100) return 'within 100 km';
  return null;
}

const LANGUAGE_OPTIONS: { code: ChatLanguage; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'hi', label: 'हिन्दी' },
  { code: 'mr', label: 'मराठी' },
];

const UI_COPY: Record<
  ChatLanguage,
  {
    placeholder: string;
    send: string;
    sending: string;
    clear: string;
    sessionNote: string;
    disclaimerLocal?: string;
    samplesLabel: string;
    samples: string[];
    triageLabels: Record<TriageLevel, string>;
  }
> = {
  en: {
    placeholder: 'Ask a health or medicine question (up to 500 characters)',
    send: 'Ask',
    sending: 'Replying...',
    clear: 'Clear chat',
    sessionNote: 'Kept in this browser session only. Chats are never saved.',
    samplesLabel: 'Try a sample question',
    samples: [
      'Can I take Warfarin and Ibuprofen together?',
      'Can I take Crocin and Dolo 650 together?',
      'How can I manage mild stress and poor sleep?',
    ],
    triageLabels: {
      emergency: 'Emergency',
      see_doctor_today: 'See a doctor today',
      see_doctor_soon: 'See a doctor soon',
      general_information: 'General information',
    },
  },
  hi: {
    placeholder: 'स्वास्थ्य या दवा से जुड़ा सवाल पूछें (अधिकतम 500 अक्षर)',
    send: 'पूछें',
    sending: 'जवाब आ रहा है...',
    clear: 'चैट साफ करें',
    sessionNote: 'केवल इस ब्राउज़र सत्र तक सीमित। चैट कभी सेव नहीं होती।',
    disclaimerLocal: 'केवल सामान्य जानकारी। यह चिकित्सकीय सलाह नहीं है और डॉक्टर का विकल्प नहीं है।',
    samplesLabel: 'उदाहरण सवाल चुनें',
    samples: [
      'क्या मैं Warfarin और Ibuprofen एक साथ ले सकता हूँ?',
      'क्या मैं Crocin और Dolo 650 एक साथ ले सकता हूँ?',
      'हल्के तनाव और नींद की कमी में सामान्य उपाय क्या हैं?',
    ],
    triageLabels: {
      emergency: 'आपातकाल',
      see_doctor_today: 'आज डॉक्टर को दिखाएं',
      see_doctor_soon: 'जल्द डॉक्टर को दिखाएं',
      general_information: 'सामान्य जानकारी',
    },
  },
  mr: {
    placeholder: 'आरोग्य किंवा औषधाबद्दल प्रश्न विचारा (कमाल 500 अक्षरे)',
    send: 'विचारा',
    sending: 'उत्तर येत आहे...',
    clear: 'चॅट पुसा',
    sessionNote: 'फक्त या ब्राउझर सत्रापुरते. चॅट कधीही सेव्ह होत नाही.',
    disclaimerLocal: 'फक्त सामान्य माहिती. हा वैद्यकीय सल्ला नाही आणि डॉक्टरांचा पर्याय नाही.',
    samplesLabel: 'नमुना प्रश्न निवडा',
    samples: [
      'मी Warfarin आणि Ibuprofen एकत्र घेऊ शकतो का?',
      'मी Crocin आणि Dolo 650 एकत्र घेऊ शकतो का?',
      'ताण आणि झोपेच्या त्रासासाठी सामान्य उपाय कोणते?',
    ],
    triageLabels: {
      emergency: 'आणीबाणी',
      see_doctor_today: 'आज डॉक्टरांना भेटा',
      see_doctor_soon: 'लवकरच डॉक्टरांना भेटा',
      general_information: 'सामान्य माहिती',
    },
  },
};

function triageStyle(level: TriageLevel) {
  if (level === 'emergency') {
    return {
      pill: 'border-danger-fg/40 bg-danger-bg text-danger-fg',
      Icon: ShieldAlert,
    };
  }
  if (level === 'see_doctor_today') {
    return {
      pill: 'border-caution-fg/40 bg-caution-bg text-caution-fg',
      Icon: AlertTriangle,
    };
  }
  if (level === 'see_doctor_soon') {
    return {
      pill: 'border-primary/35 bg-subtle text-primary',
      Icon: Clock,
    };
  }
  return {
    pill: 'border-safe-fg/35 bg-safe-bg text-safe-fg',
    Icon: Info,
  };
}

function safetyCheckPalette(status: SafetyStatus | ReasonSeverity) {
  if (status === 'red') {
    return {
      card: 'border-danger-fg/40 bg-danger-bg text-danger-fg',
      label: 'Red · Do not take together',
      Icon: ShieldAlert,
    };
  }
  if (status === 'yellow') {
    return {
      card: 'border-caution-fg/40 bg-caution-bg text-caution-fg',
      label: 'Yellow · Check carefully',
      Icon: AlertTriangle,
    };
  }
  if (status === 'green') {
    return {
      card: 'border-safe-fg/35 bg-safe-bg text-safe-fg',
      label: 'Green · Checked list clear',
      Icon: Check,
    };
  }
  return {
    card: 'border-unknown-fg/35 bg-unknown-bg text-unknown-fg',
    label: 'Grey · Could not verify',
    Icon: HelpCircle,
  };
}

function SimpleFormattedText({ text }: { text: string }) {
  const blocks = text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  return (
    <div className="space-y-2 type-body text-ink">
      {blocks.map((line, idx) => {
        if (line.startsWith('- ') || line.startsWith('• ')) {
          return (
            <p key={idx} className="pl-4">
              • {line.slice(2)}
            </p>
          );
        }
        return <p key={idx}>{line}</p>;
      })}
    </div>
  );
}

export function HealthChatbotSection({
  variant = 'section',
}: {
  variant?: 'section' | 'drawer';
} = {}) {
  const { language: appLanguage } = useAppSettings();
  const initialLang: ChatLanguage =
    appLanguage === 'hi' || appLanguage === 'mr' ? appLanguage : 'en';

  const [chatLang, setChatLang] = useState<ChatLanguage>(initialLang);
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<ChatBubble[]>([]);
  const [activeWarning, setActiveWarning] = useState<WarningMatch | null>(null);
  const [warningTriggerCount, setWarningTriggerCount] = useState(0);
  const [isStreaming, setIsStreaming] = useState(false);

  // Sync chatbot UI language immediately when global app language changes
  useEffect(() => {
    if (appLanguage === 'en' || appLanguage === 'hi' || appLanguage === 'mr') {
      setChatLang(appLanguage);
    }
  }, [appLanguage]);

  // Transient location state: never stored, and coordinates are never sent to the AI
  const [selectedCity, setSelectedCity] = useState<string>('');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [showLocationPrompt, setShowLocationPrompt] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  const abortRef = useRef<AbortController | null>(null);
  const warningBannerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!activeWarning || !warningBannerRef.current) return;
    const bannerEl = warningBannerRef.current;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    bannerEl.scrollIntoView({
      behavior: prefersReducedMotion ? 'auto' : 'smooth',
      block: 'start',
    });
    bannerEl.focus({ preventScroll: true });
  }, [activeWarning, warningTriggerCount]);

  const copy = UI_COPY[chatLang];

  const handleRequestGeolocation = () => {
    setLocationNotice(null);
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setLocationNotice('Location is not available in this browser. Choose a city from the list instead.');
      setShowLocationPrompt(false);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({
          lat: Number(pos.coords.latitude.toFixed(4)),
          lng: Number(pos.coords.longitude.toFixed(4)),
        });
        setShowLocationPrompt(false);
        setLocationNotice(
          'Approximate location active for sorting nearby doctors by distance. Not saved and never sent to the AI.',
        );
      },
      () => {
        setShowLocationPrompt(false);
        setLocationNotice('Location permission was not granted. You can pick a city from the dropdown instead.');
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 60000 },
    );
  };

  const sendQuestion = async (rawText: string) => {
    const trimmed = rawText.trim().slice(0, MAX_MESSAGE_CHARS);
    if (!trimmed || isStreaming) return;

    const userMsgId = `u-${Date.now()}`;
    const assistantMsgId = `a-${Date.now() + 1}`;

    // Build history from current browser-session messages only (never stored externally)
    const history: ChatHistoryTurn[] = messages
      .filter((m) => m.content.trim().length > 0 && !m.error)
      .slice(-10)
      .map((m) => ({ role: m.role, content: m.content }));

    setInput('');

    // 1. Run fixed warning-sign rules FIRST on the frontend — do NOT wait for the AI
    const clientWarning = checkWarningSignsClient(trimmed, chatLang);
    if (clientWarning) {
      setActiveWarning(clientWarning);
      setWarningTriggerCount((c) => c + 1);
      setMessages((prev) => [
        ...prev,
        { id: userMsgId, role: 'user', content: trimmed },
        {
          id: assistantMsgId,
          role: 'assistant',
          content: clientWarning.banner_message,
          triage: 'emergency',
          warningMatch: clientWarning,
          streaming: false,
        },
      ]);
      return;
    }

    // Add user bubble + live streaming assistant bubble
    setMessages((prev) => [
      ...prev,
      { id: userMsgId, role: 'user', content: trimmed },
      {
        id: assistantMsgId,
        role: 'assistant',
        content: '',
        streaming: true,
      },
    ]);
    setIsStreaming(true);

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    await streamHealthChat(
      {
        message: trimmed,
        language: chatLang,
        history,
        city: selectedCity || null,
        lat: coords?.lat ?? null,
        lng: coords?.lng ?? null,
      },
      {
        onMeta: (meta) => {
          if (meta.warning_match) {
            setActiveWarning(meta.warning_match);
            setWarningTriggerCount((c) => c + 1);
          }
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    triage: meta.triage,
                    warningMatch: meta.warning_match,
                    safetyCheck: meta.safety_check,
                    doctors: meta.doctors ?? [],
                    doctorSearch: meta.doctor_search ?? null,
                  }
                : m,
            ),
          );
        },
        onDelta: (chunk) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId ? { ...m, content: m.content + chunk } : m,
            ),
          );
        },
        onDone: (finalReply, meta) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    content: finalReply,
                    triage: meta.triage,
                    warningMatch: meta.warning_match,
                    safetyCheck: meta.safety_check,
                    doctors: meta.doctors ?? m.doctors ?? [],
                    doctorSearch: meta.doctor_search ?? m.doctorSearch ?? null,
                    streaming: false,
                  }
                : m,
            ),
          );
          setIsStreaming(false);
        },
        onError: (errMsg) => {
          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantMsgId
                ? {
                    ...m,
                    error: errMsg,
                    streaming: false,
                  }
                : m,
            ),
          );
          setIsStreaming(false);
        },
      },
      controller.signal,
    );
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void sendQuestion(input);
  };

  const handleClear = () => {
    abortRef.current?.abort();
    setIsStreaming(false);
    setMessages([]);
    setActiveWarning(null);
  };

  const isDrawer = variant === 'drawer';
  const inputId = isDrawer ? 'drawer-health-chat-input' : 'health-chat-input';
  const citySelectId = isDrawer ? 'drawer-chat-city-select' : 'chat-city-select';

  return (
    <section
      id={isDrawer ? undefined : 'ask-health-question'}
      aria-labelledby={isDrawer ? undefined : 'ask-health-heading'}
      aria-label={isDrawer ? 'Ask a health question' : undefined}
      className={isDrawer ? 'w-full' : 'mx-auto max-w-6xl px-4 sm:px-6'}
    >
      <div className={isDrawer ? 'space-y-5' : 'glass-card space-y-6 p-6 sm:p-10'}>
        {/* Section header + language switch */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          {!isDrawer && (
            <div className="space-y-2.5">
              <div className="inline-flex items-center gap-2.5 text-[0.78rem] font-bold uppercase tracking-[0.14em] text-accent-text">
                <span>Health questions</span>
                <svg
                  width="28"
                  height="14"
                  viewBox="0 0 28 14"
                  fill="none"
                  aria-hidden="true"
                  className="shrink-0 text-sea-green"
                >
                  <path
                    d="M1 8.5C8 6.5 16 6 25 6.5M20.5 2.5C22.5 4.2 24.5 5.4 26 6.5C24 7.8 22 9.4 20.2 11.5"
                    stroke="currentColor"
                    strokeWidth="1.75"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </div>
              <h2 id="ask-health-heading" className="landing-section-title">
                Ask a <em className="italic text-accent-text">health question</em>
              </h2>
              <p className="max-w-[60ch] type-body text-muted">
                General physical and mental health information in English, Hindi, or Marathi.
                Medicine pair questions run our fixed safety rules.
              </p>
            </div>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Chat language"
              className="inline-flex max-w-full flex-wrap rounded-[24px] border border-ink/[0.1] bg-card p-1 sm:rounded-full"
            >
              {LANGUAGE_OPTIONS.map((opt) => {
                const active = chatLang === opt.code;
                return (
                  <button
                    key={opt.code}
                    type="button"
                    onClick={() => setChatLang(opt.code)}
                    aria-pressed={active}
                    className={[
                      'min-h-[48px] rounded-full px-3 type-caption font-bold transition-colors sm:px-4',
                      active
                        ? 'bg-primary text-on-primary'
                        : 'text-ink hover:bg-subtle',
                    ].join(' ')}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-ink/[0.1] bg-card px-4 type-caption font-bold text-ink hover:bg-canvas"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>{copy.clear}</span>
              </button>
            )}
          </div>
        </div>

        {/* Always-visible medical disclaimer */}
        <div
          role="note"
          className="rounded-[20px] border border-ink/[0.08] bg-card px-5 py-3.5 space-y-1"
        >
          <p className="type-body font-bold text-ink">
            Information only. Not medical advice. This does not replace a doctor.
          </p>
          {copy.disclaimerLocal && (
            <p className="type-caption font-bold text-muted">{copy.disclaimerLocal}</p>
          )}
          {(chatLang === 'hi' || chatLang === 'mr') && (
            <p className="type-caption font-bold text-caution-fg">
              {chatLang === 'hi'
                ? 'ड्राफ्ट अनुवाद, अभी तक समीक्षा नहीं हुई (Draft translation, not yet reviewed)'
                : 'मसुदा भाषांतर, अद्याप तपासलेले नाही (Draft translation, not yet reviewed)'}
            </p>
          )}
          <p className="type-caption text-muted">{copy.sessionNote}</p>
        </div>

        {/* Optional location controls for doctor recommendations (never stored, never sent to AI) */}
        <div className="rounded-[20px] border border-ink/[0.08] bg-card p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <label htmlFor={citySelectId} className="type-caption font-bold text-ink">
                City for doctor search
              </label>
              <select
                id={citySelectId}
                value={selectedCity}
                onChange={(e) => setSelectedCity(e.target.value)}
                className="min-h-[44px] rounded-full border border-ink/[0.12] bg-canvas px-4 type-caption font-bold text-ink"
              >
                <option value="">Any city</option>
                {CITY_OPTIONS.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {coords ? (
                <button
                  type="button"
                  onClick={() => {
                    setCoords(null);
                    setLocationNotice(null);
                  }}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-safe-fg/35 bg-safe-bg px-4 type-caption font-bold text-safe-fg"
                >
                  <MapPin className="h-4 w-4" aria-hidden="true" />
                  <span>Nearby distance on · Clear</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowLocationPrompt((v) => !v)}
                  className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-ink/[0.12] bg-canvas px-4 type-caption font-bold text-ink hover:bg-subtle"
                >
                  <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Use my location for distance</span>
                </button>
              )}
            </div>
          </div>

          {showLocationPrompt && !coords && (
            <div className="rounded-[16px] border border-border-subtle bg-subtle p-4 space-y-3">
              <p className="type-caption text-ink">
                <strong>Why we ask:</strong> Your approximate location is used only by the doctor
                search database to calculate distance to approved clinics. Coordinates are never
                saved and are never sent to the AI. You can also just pick a city above.
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleRequestGeolocation}
                  className="inline-flex min-h-[44px] items-center rounded-full bg-primary px-4 type-caption font-bold text-on-primary hover:bg-primary-hover"
                >
                  Allow approximate location
                </button>
                <button
                  type="button"
                  onClick={() => setShowLocationPrompt(false)}
                  className="inline-flex min-h-[44px] items-center rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink"
                >
                  Use city dropdown instead
                </button>
              </div>
            </div>
          )}

          {locationNotice && (
            <p className="text-[14px] text-muted">{locationNotice}</p>
          )}
        </div>

        {/* Immediate fixed-rule Emergency Banner (never waits for AI) */}
        {activeWarning && (
          <div
            ref={warningBannerRef}
            tabIndex={-1}
            role="alert"
            aria-labelledby="chat-emergency-banner-title"
            className="scroll-mt-28 rounded-[24px] border-2 border-danger-fg/50 bg-danger-bg p-5 sm:p-6 space-y-4 focus:outline-none focus-visible:ring-4 focus-visible:ring-primary/40"
          >
            <div className="flex items-start gap-3">
              <ShieldAlert className="mt-1 h-6 w-6 shrink-0 text-danger-fg" aria-hidden="true" />
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 id="chat-emergency-banner-title" className="type-heading text-danger-fg">
                    {activeWarning.banner_title}
                  </h3>
                  {activeWarning.translation_needs_review && (
                    <span className="inline-flex rounded-full border border-caution-fg/35 bg-caution-bg px-3 py-0.5 text-[13px] font-bold text-caution-fg">
                      Draft translation — needs review
                    </span>
                  )}
                </div>
                <p className="max-w-[62ch] type-body text-ink">{activeWarning.banner_message}</p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              {activeWarning.helplines.map((line) => (
                <a
                  key={line.number}
                  href={`tel:${line.number}`}
                  className="inline-flex min-h-[52px] items-center gap-2 rounded-full bg-danger-fg px-6 type-body font-bold text-card no-underline hover:opacity-90"
                >
                  <PhoneCall className="h-5 w-5" aria-hidden="true" />
                  <span>
                    Call {line.number} ({line.label})
                  </span>
                </a>
              ))}
            </div>
          </div>
        )}

        {/* Quick sample prompts when empty */}
        {messages.length === 0 && (
          <div className="space-y-2.5">
            <p className="type-caption font-bold text-muted">{copy.samplesLabel}</p>
            <div className="flex flex-wrap gap-2.5">
              {copy.samples.map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => void sendQuestion(sample)}
                  className="min-h-[48px] rounded-full border border-ink/[0.1] bg-card px-4 py-2 text-left type-caption font-bold text-ink hover:bg-canvas"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Multi-turn browser-session conversation */}
        {messages.length > 0 && (
          <div
            aria-live="polite"
            className="space-y-4 rounded-[24px] border border-ink/[0.08] bg-canvas p-4 sm:p-6 max-h-[540px] overflow-y-auto"
          >
            {messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] rounded-[22px] bg-primary px-5 py-3.5 type-body text-on-primary">
                      {msg.content}
                    </div>
                  </div>
                );
              }

              const triageInfo = msg.triage ? triageStyle(msg.triage) : null;
              const checkInfo = msg.safetyCheck
                ? safetyCheckPalette(msg.safetyCheck.status)
                : null;

              return (
                <article
                  key={msg.id}
                  className="max-w-[94%] rounded-[24px] border border-ink/[0.08] bg-card p-5 space-y-4"
                >
                  {msg.triage && triageInfo && (
                    <span
                      className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 type-caption font-bold ${triageInfo.pill}`}
                    >
                      <triageInfo.Icon className="h-4 w-4" aria-hidden="true" />
                      <span>{copy.triageLabels[msg.triage]}</span>
                    </span>
                  )}

                  {msg.error ? (
                    <div
                      role="alert"
                      className="rounded-[18px] border border-unknown-fg/30 bg-unknown-bg p-4 type-body font-bold text-unknown-fg"
                    >
                      {msg.error}
                    </div>
                  ) : msg.content ? (
                    <SimpleFormattedText text={msg.content} />
                  ) : msg.streaming ? (
                    <p className="type-body text-muted">{copy.sending}</p>
                  ) : null}

                  {/* Authoritative deterministic POST /check card */}
                  {msg.safetyCheck && checkInfo && (
                    <div className={`rounded-[20px] border p-4 sm:p-5 space-y-3 ${checkInfo.card}`}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 type-caption font-bold">
                          <checkInfo.Icon className="h-4 w-4" aria-hidden="true" />
                          <span>Fixed safety check · {checkInfo.label}</span>
                        </span>
                      </div>
                      <p className="type-body font-bold text-ink">{msg.safetyCheck.message}</p>

                      {msg.safetyCheck.reasons.length > 0 && (
                        <ul className="space-y-2.5 border-t border-ink/[0.1] pt-3">
                          {msg.safetyCheck.reasons.map((reason, idx) => (
                            <li key={`${reason.type}-${idx}`} className="space-y-1 type-caption text-ink">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="font-bold">{reason.title}</span>
                                {!reason.verified && (
                                  <span className="rounded-full border border-border-subtle bg-card px-2.5 py-0.5 text-[12px] font-bold text-muted">
                                    Not yet verified
                                  </span>
                                )}
                              </div>
                              <p>
                                <strong>What:</strong> {reason.what}
                              </p>
                              <p>
                                <strong>Why:</strong> {reason.why}
                              </p>
                              <p>
                                <strong>What to do:</strong> {reason.what_to_do}
                              </p>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  )}
                  {/* Admin-approved doctor cards from search_approved_doctors() RPC */}
                  {msg.doctorSearch?.performed && (
                    <div className="space-y-3 border-t border-ink/[0.08] pt-3">
                      <div className="flex items-center gap-2 type-caption font-bold text-primary">
                        <Stethoscope className="h-4 w-4" aria-hidden="true" />
                        <span>
                          Approved doctors from our directory
                          {msg.doctorSearch.speciality ? ` · ${msg.doctorSearch.speciality}` : ''}
                          {msg.doctorSearch.city ? ` · ${msg.doctorSearch.city}` : ''}
                        </span>
                      </div>

                      {msg.doctors && msg.doctors.filter((d) => !d.is_demo).length > 0 ? (
                        <ul className="grid gap-3 sm:grid-cols-2">
                          {msg.doctors
                            .filter((d) => !d.is_demo)
                            .map((doc, idx) => {
                              const distanceBand = formatDistanceBand(doc.distance_km);
                              return (
                                <li
                                  key={`${doc.name}-${idx}`}
                                  className="rounded-[18px] border border-ink/[0.08] bg-canvas p-4 space-y-1.5"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="type-body font-bold text-ink">{doc.name}</p>
                                    {distanceBand && (
                                      <span className="rounded-full bg-subtle px-2.5 py-0.5 text-[13px] font-bold text-primary">
                                        {distanceBand}
                                      </span>
                                    )}
                                  </div>
                                  <p className="type-caption font-bold text-ink">
                                    {doc.speciality} · {doc.city}
                                  </p>
                                  <p className="text-[14px] text-muted">
                                    Languages: {doc.languages.join(', ') || 'Not listed'} ·{' '}
                                    {CONSULTATION_LABELS[doc.consultation_mode] || doc.consultation_mode}
                                  </p>
                                </li>
                              );
                            })}
                        </ul>
                      ) : (
                        <div className="rounded-[16px] bg-unknown-bg px-4 py-3 space-y-2">
                          <p className="type-caption font-bold text-unknown-fg">
                            No doctors have joined yet.
                          </p>
                          <a
                            href="/auth"
                            className="inline-flex min-h-[44px] items-center rounded-full bg-primary px-4 type-caption font-bold text-on-primary no-underline hover:bg-primary-hover"
                          >
                            Join as a doctor
                          </a>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}

        {/* Composer with 500-char cap */}
        <form onSubmit={handleSubmit} className="space-y-3">
          <label htmlFor={inputId} className="sr-only">
            Ask a health question
          </label>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1 space-y-1.5">
              <textarea
                id={inputId}
                rows={2}
                maxLength={MAX_MESSAGE_CHARS}
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, MAX_MESSAGE_CHARS))}
                placeholder={copy.placeholder}
                className="min-h-[64px] w-full resize-y rounded-[16px] border border-ink/[0.12] bg-card px-4 py-3 type-body text-ink placeholder:text-muted"
              />
              <p className="text-right type-caption text-muted">
                {input.length} / {MAX_MESSAGE_CHARS}
              </p>
            </div>

            <button
              type="submit"
              disabled={isStreaming || !input.trim()}
              className="inline-flex min-h-[56px] shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-7 type-body font-bold text-on-primary hover:bg-primary-hover disabled:opacity-50"
            >
              <Send className="h-5 w-5" aria-hidden="true" />
              <span>{isStreaming ? copy.sending : copy.send}</span>
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
