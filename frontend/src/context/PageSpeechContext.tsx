import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export interface LivePageSpeechData {
  matchingDoctorsCount?: number | null;
  historyOnTimePercent?: number | null;
  historyCurrentStreak?: number | null;
  historyTotalLogs?: number | null;
  doctorWorkspaceStatus?: string | null;
  doctorIncomingCount?: number | null;
  adminPendingCount?: number | null;
}

interface PageSpeechContextValue {
  data: LivePageSpeechData;
  updatePageSpeechData: (patch: Partial<LivePageSpeechData>) => void;
}

const PageSpeechContext = createContext<PageSpeechContextValue | null>(null);

export function PageSpeechProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<LivePageSpeechData>({});

  const updatePageSpeechData = useCallback((patch: Partial<LivePageSpeechData>) => {
    setData((prev) => {
      let changed = false;
      for (const [key, value] of Object.entries(patch)) {
        if (prev[key as keyof LivePageSpeechData] !== value) {
          changed = true;
          break;
        }
      }
      return changed ? { ...prev, ...patch } : prev;
    });
  }, []);

  const value = useMemo(
    () => ({ data, updatePageSpeechData }),
    [data, updatePageSpeechData],
  );

  return (
    <PageSpeechContext.Provider value={value}>{children}</PageSpeechContext.Provider>
  );
}

export function usePageSpeechData() {
  const ctx = useContext(PageSpeechContext);
  if (!ctx) {
    return {
      data: {} as LivePageSpeechData,
      updatePageSpeechData: () => {},
    };
  }
  return ctx;
}
