import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type SupportedLanguage =
  | 'en'
  | 'hi'
  | 'mr'
  | 'bn'
  | 'te'
  | 'ta'
  | 'gu'
  | 'kn'
  | 'ml'
  | 'pa';
export type TextSizeMode = 'normal' | 'large';
export type ContrastMode = 'standard' | 'high';

export interface LanguageOption {
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
  statusNote: string;
}

export const ENABLE_EXTENDED_INDIC_LANGUAGES = true;

const CORE_LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'en', label: 'English', nativeLabel: 'English', statusNote: 'Active' },
  {
    code: 'hi',
    label: 'Hindi',
    nativeLabel: 'हिन्दी',
    statusNote: 'Full app in Hindi (draft)',
  },
  {
    code: 'mr',
    label: 'Marathi',
    nativeLabel: 'मराठी',
    statusNote: 'Full app in Marathi (draft)',
  },
];

const EXTENDED_LANGUAGE_OPTIONS: LanguageOption[] = [
  { code: 'bn', label: 'Bengali', nativeLabel: 'বাংলা', statusNote: 'Today, Safety & Emergency (draft)' },
  { code: 'te', label: 'Telugu', nativeLabel: 'తెలుగు', statusNote: 'Today, Safety & Emergency (draft)' },
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', statusNote: 'Today, Safety & Emergency (draft)' },
  { code: 'gu', label: 'Gujarati', nativeLabel: 'ગુજરાતી', statusNote: 'Today, Safety & Emergency (draft)' },
  { code: 'kn', label: 'Kannada', nativeLabel: 'ಕನ್ನಡ', statusNote: 'Today, Safety & Emergency (draft)' },
  { code: 'ml', label: 'Malayalam', nativeLabel: 'മലയാളം', statusNote: 'Today, Safety & Emergency (draft)' },
  { code: 'pa', label: 'Punjabi', nativeLabel: 'ਪੰਜਾਬੀ', statusNote: 'Today, Safety & Emergency (draft)' },
];

export const LANGUAGE_OPTIONS: LanguageOption[] = ENABLE_EXTENDED_INDIC_LANGUAGES
  ? [...CORE_LANGUAGE_OPTIONS, ...EXTENDED_LANGUAGE_OPTIONS]
  : CORE_LANGUAGE_OPTIONS;

const SUPPORTED_LANGUAGE_CODES = new Set<string>(LANGUAGE_OPTIONS.map((item) => item.code));

interface AppSettingsContextValue {
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  textSize: TextSizeMode;
  setTextSize: (size: TextSizeMode) => void;
  toggleTextSize: () => void;
  contrastMode: ContrastMode;
  setContrastMode: (mode: ContrastMode) => void;
  toggleContrastMode: () => void;
  isGuestDemo: boolean;
  enterGuestDemo: () => void;
  exitGuestDemo: () => void;
  emergencyOpen: boolean;
  openEmergency: () => void;
  closeEmergency: () => void;
  helpOpen: boolean;
  openHelp: () => void;
  closeHelp: () => void;
  languageOpen: boolean;
  openLanguage: () => void;
  closeLanguage: () => void;
  demoChooserOpen: boolean;
  openDemoChooser: () => void;
  closeDemoChooser: () => void;
  announcement: string;
  announce: (message: string) => void;
}

const AppSettingsContext = createContext<AppSettingsContextValue | null>(null);

const STORAGE_LANG_KEY = 'paracetamol.language';
const STORAGE_TEXT_KEY = 'paracetamol.textSize';
const STORAGE_CONTRAST_KEY = 'paracetamol.contrastMode';

export function AppSettingsProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>(() => {
    const saved = localStorage.getItem(STORAGE_LANG_KEY);
    return saved && SUPPORTED_LANGUAGE_CODES.has(saved) ? (saved as SupportedLanguage) : 'en';
  });

  const [textSize, setTextSizeState] = useState<TextSizeMode>(() => {
    const saved = localStorage.getItem(STORAGE_TEXT_KEY);
    return saved === 'large' ? 'large' : 'normal';
  });

  const [contrastMode, setContrastModeState] = useState<ContrastMode>(() => {
    const saved = localStorage.getItem(STORAGE_CONTRAST_KEY);
    return saved === 'high' ? 'high' : 'standard';
  });

  const [isGuestDemo, setIsGuestDemo] = useState<boolean>(true);
  const [emergencyOpen, setEmergencyOpen] = useState<boolean>(false);
  const [helpOpen, setHelpOpen] = useState<boolean>(false);
  const [languageOpen, setLanguageOpen] = useState<boolean>(false);
  const [demoChooserOpen, setDemoChooserOpen] = useState<boolean>(false);
  const [announcement, setAnnouncement] = useState<string>('');

  useEffect(() => {
    document.documentElement.dataset.textSize = textSize;
    localStorage.setItem(STORAGE_TEXT_KEY, textSize);
  }, [textSize]);

  useEffect(() => {
    document.documentElement.dataset.contrast = contrastMode;
    localStorage.setItem(STORAGE_CONTRAST_KEY, contrastMode);
  }, [contrastMode]);

  useEffect(() => {
    document.documentElement.lang = language;
    localStorage.setItem(STORAGE_LANG_KEY, language);
  }, [language]);

  const announce = useCallback((message: string) => {
    setAnnouncement('');
    window.setTimeout(() => setAnnouncement(message), 30);
  }, []);

  const setLanguage = useCallback(
    (lang: SupportedLanguage) => {
      setLanguageState(lang);
      const found = LANGUAGE_OPTIONS.find((item) => item.code === lang);
      if (found) {
        announce(`Language set to ${found.label}.`);
      }
    },
    [announce],
  );

  const setTextSize = useCallback(
    (size: TextSizeMode) => {
      setTextSizeState(size);
      announce(size === 'large' ? 'Larger text enabled (22px).' : 'Standard text enabled (18px).');
    },
    [announce],
  );

  const toggleTextSize = useCallback(() => {
    setTextSizeState((prev) => {
      const next = prev === 'normal' ? 'large' : 'normal';
      announce(next === 'large' ? 'Larger text enabled (22px).' : 'Standard text enabled (18px).');
      return next;
    });
  }, [announce]);

  const setContrastMode = useCallback(
    (mode: ContrastMode) => {
      setContrastModeState(mode);
      announce(mode === 'high' ? 'High-contrast mode enabled.' : 'Standard contrast mode enabled.');
    },
    [announce],
  );

  const toggleContrastMode = useCallback(() => {
    setContrastModeState((prev) => {
      const next = prev === 'standard' ? 'high' : 'standard';
      announce(next === 'high' ? 'High-contrast mode enabled.' : 'Standard contrast mode enabled.');
      return next;
    });
  }, [announce]);

  const enterGuestDemo = useCallback(() => {
    setIsGuestDemo(true);
    announce('Entered guest demo with sample family data.');
  }, [announce]);

  const exitGuestDemo = useCallback(() => {
    setIsGuestDemo(false);
  }, []);

  const openEmergency = useCallback(() => {
    setHelpOpen(false);
    setLanguageOpen(false);
    setDemoChooserOpen(false);
    setEmergencyOpen(true);
  }, []);

  const closeEmergency = useCallback(() => setEmergencyOpen(false), []);

  const openHelp = useCallback(() => {
    setEmergencyOpen(false);
    setLanguageOpen(false);
    setDemoChooserOpen(false);
    setHelpOpen(true);
  }, []);

  const closeHelp = useCallback(() => setHelpOpen(false), []);

  const openLanguage = useCallback(() => {
    setEmergencyOpen(false);
    setHelpOpen(false);
    setDemoChooserOpen(false);
    setLanguageOpen(true);
  }, []);

  const closeLanguage = useCallback(() => setLanguageOpen(false), []);

  const openDemoChooser = useCallback(() => {
    setEmergencyOpen(false);
    setHelpOpen(false);
    setLanguageOpen(false);
    setDemoChooserOpen(true);
  }, []);

  const closeDemoChooser = useCallback(() => setDemoChooserOpen(false), []);

  const value = useMemo<AppSettingsContextValue>(
    () => ({
      language,
      setLanguage,
      textSize,
      setTextSize,
      toggleTextSize,
      contrastMode,
      setContrastMode,
      toggleContrastMode,
      isGuestDemo,
      enterGuestDemo,
      exitGuestDemo,
      emergencyOpen,
      openEmergency,
      closeEmergency,
      helpOpen,
      openHelp,
      closeHelp,
      languageOpen,
      openLanguage,
      closeLanguage,
      demoChooserOpen,
      openDemoChooser,
      closeDemoChooser,
      announcement,
      announce,
    }),
    [
      language,
      setLanguage,
      textSize,
      setTextSize,
      toggleTextSize,
      contrastMode,
      setContrastMode,
      toggleContrastMode,
      isGuestDemo,
      enterGuestDemo,
      exitGuestDemo,
      emergencyOpen,
      openEmergency,
      closeEmergency,
      helpOpen,
      openHelp,
      closeHelp,
      languageOpen,
      openLanguage,
      closeLanguage,
      demoChooserOpen,
      openDemoChooser,
      closeDemoChooser,
      announcement,
      announce,
    ],
  );

  return <AppSettingsContext.Provider value={value}>{children}</AppSettingsContext.Provider>;
}

export function useAppSettings() {
  const ctx = useContext(AppSettingsContext);
  if (!ctx) {
    throw new Error('useAppSettings must be used inside AppSettingsProvider');
  }
  return ctx;
}
