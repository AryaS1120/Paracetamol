import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { useDemoFamily } from './DemoFamilyContext';
import {
  checkMedicinesSafety,
  type SafetyCheckResponse,
} from '../lib/safetyApi';

interface SafetyCheckContextValue {
  result: SafetyCheckResponse | null;
  isLoading: boolean;
  refreshCheck: () => Promise<void>;
}

const SafetyCheckContext = createContext<SafetyCheckContextValue | null>(null);

export function SafetyCheckProvider({ children }: { children: ReactNode }) {
  const { activeProfile } = useDemoFamily();
  const [result, setResult] = useState<SafetyCheckResponse | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const medicineNamesKey = activeProfile.medicines.map((m) => m.name).join('|');
  const allergiesKey = activeProfile.allergies.join('|');

  const runCheck = useCallback(
    async (signal?: AbortSignal) => {
      setIsLoading(true);
      const medNames = activeProfile.medicines.map((m) => m.name);
      const response = await checkMedicinesSafety(
        medNames,
        activeProfile.allergies,
        signal,
      );
      if (!signal?.aborted) {
        setResult(response);
        setIsLoading(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [activeProfile.id, medicineNamesKey, allergiesKey],
  );

  useEffect(() => {
    const controller = new AbortController();
    void runCheck(controller.signal);
    return () => controller.abort();
  }, [runCheck]);

  const refreshCheck = useCallback(async () => {
    await runCheck();
  }, [runCheck]);

  const value = useMemo<SafetyCheckContextValue>(
    () => ({
      result,
      isLoading,
      refreshCheck,
    }),
    [result, isLoading, refreshCheck],
  );

  return (
    <SafetyCheckContext.Provider value={value}>
      {children}
    </SafetyCheckContext.Provider>
  );
}

export function useSafetyCheck() {
  const ctx = useContext(SafetyCheckContext);
  if (!ctx) {
    throw new Error('useSafetyCheck must be used inside SafetyCheckProvider');
  }
  return ctx;
}
