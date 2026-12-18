import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import {
  INITIAL_DEMO_PROFILES,
  type PatientProfile,
  type ProfileMedicine,
} from '../data/demoProfiles';
import { useAppSettings } from './AppSettingsContext';

interface DemoFamilyContextValue {
  profiles: PatientProfile[];
  activeProfile: PatientProfile;
  setActiveProfileId: (id: string) => void;
  updateActiveProfile: (updates: Partial<PatientProfile>) => void;
  addMedicineToActiveProfile: (medicine: Omit<ProfileMedicine, 'id'>) => void;
  removeMedicineFromActiveProfile: (medicineId: string) => void;
}

const DemoFamilyContext = createContext<DemoFamilyContextValue | null>(null);

function formatMedicineLine(med: ProfileMedicine): string {
  return med.scheduleNote ? `${med.name} — ${med.scheduleNote}` : med.name;
}

export function DemoFamilyProvider({ children }: { children: ReactNode }) {
  const { announce } = useAppSettings();
  const [profiles, setProfiles] = useState<PatientProfile[]>(INITIAL_DEMO_PROFILES);
  const [activeId, setActiveId] = useState<string>(INITIAL_DEMO_PROFILES[0].id);

  const activeProfile = useMemo(
    () => profiles.find((p) => p.id === activeId) ?? profiles[0],
    [profiles, activeId],
  );

  const setActiveProfileId = useCallback(
    (id: string) => {
      const target = profiles.find((p) => p.id === id);
      if (!target) return;
      setActiveId(id);
      announce(`Switched active profile to ${target.shortName}, age ${target.age}.`);
    },
    [profiles, announce],
  );

  const updateActiveProfile = useCallback(
    (updates: Partial<PatientProfile>) => {
      setProfiles((prev) =>
        prev.map((profile) =>
          profile.id === activeId ? { ...profile, ...updates } : profile,
        ),
      );
      announce('Health profile updated (demo data).');
    },
    [activeId, announce],
  );

  const addMedicineToActiveProfile = useCallback(
    (medicine: Omit<ProfileMedicine, 'id'>) => {
      const newEntry: ProfileMedicine = {
        ...medicine,
        id: `${activeId}-med-${Date.now()}`,
      };
      setProfiles((prev) =>
        prev.map((profile) => {
          if (profile.id !== activeId || profile.isChildManaged) return profile;
          const nextMedicines = [...profile.medicines, newEntry];
          return {
            ...profile,
            medicines: nextMedicines,
            currentMedicines: nextMedicines.map(formatMedicineLine),
          };
        }),
      );
      announce(`Added ${medicine.name} to ${activeProfile.shortName}'s medicines.`);
    },
    [activeId, activeProfile.shortName, announce],
  );

  const removeMedicineFromActiveProfile = useCallback(
    (medicineId: string) => {
      setProfiles((prev) =>
        prev.map((profile) => {
          if (profile.id !== activeId || profile.isChildManaged) return profile;
          const nextMedicines = profile.medicines.filter((m) => m.id !== medicineId);
          return {
            ...profile,
            medicines: nextMedicines,
            currentMedicines: nextMedicines.map(formatMedicineLine),
          };
        }),
      );
      announce('Removed medicine from list.');
    },
    [activeId, announce],
  );

  const value = useMemo<DemoFamilyContextValue>(
    () => ({
      profiles,
      activeProfile,
      setActiveProfileId,
      updateActiveProfile,
      addMedicineToActiveProfile,
      removeMedicineFromActiveProfile,
    }),
    [
      profiles,
      activeProfile,
      setActiveProfileId,
      updateActiveProfile,
      addMedicineToActiveProfile,
      removeMedicineFromActiveProfile,
    ],
  );

  return (
    <DemoFamilyContext.Provider value={value}>{children}</DemoFamilyContext.Provider>
  );
}

export function useDemoFamily() {
  const ctx = useContext(DemoFamilyContext);
  if (!ctx) {
    throw new Error('useDemoFamily must be used inside DemoFamilyProvider');
  }
  return ctx;
}
