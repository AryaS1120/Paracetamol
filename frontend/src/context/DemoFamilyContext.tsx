import {
  createContext,
  useCallback,
  useContext,
  useEffect,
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
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';
import { isSessionExpiredError, withTimeout } from '../lib/plainErrors';
import { formatMedicineLineText } from '../lib/formatMedicineText';

interface DemoFamilyContextValue {
  isSignedInMode: boolean;
  profiles: PatientProfile[];
  activeProfile: PatientProfile;
  setActiveProfileId: (id: string) => void;
  updateActiveProfile: (updates: Partial<PatientProfile>) => void;
  addMedicineToActiveProfile: (medicine: Omit<ProfileMedicine, 'id'>) => void;
  removeMedicineFromActiveProfile: (medicineId: string) => void;
}

const DemoFamilyContext = createContext<DemoFamilyContextValue | null>(null);

function formatMedicineLine(med: ProfileMedicine): string {
  const cleanedNote = formatMedicineLineText(med.scheduleNote);
  return cleanedNote ? `${med.name} — ${cleanedNote}` : med.name;
}

export function buildEmptySignedInProfile(
  userId: string,
  fullName: string,
  role: string,
): PatientProfile {
  const cleanedName = fullName.trim();
  const shortName = cleanedName.split(/\s+/)[0] || 'You';
  return {
    id: userId,
    shortName,
    fullName: cleanedName || 'Your profile',
    age: 0,
    roleLabel: role === 'caregiver' ? 'Caregiver' : 'Patient',
    isChildManaged: false,
    city: '',
    bloodGroup: '',
    weightKg: '',
    allergies: [],
    conditions: [],
    kidneyNotes: '',
    liverNotes: '',
    medicines: [],
    currentMedicines: [],
    emergencyContactName: '',
    emergencyContactRelation: '',
    emergencyContactPhone: '',
  };
}

export function DemoFamilyProvider({ children }: { children: ReactNode }) {
  const { announce } = useAppSettings();
  const { user, profile: authProfile, role, handleSessionExpired } = useAuth();

  const isSignedInMode = Boolean(user && supabase && role !== 'doctor' && role !== 'admin');

  const [demoProfiles, setDemoProfiles] = useState<PatientProfile[]>(INITIAL_DEMO_PROFILES);
  const [activeDemoId, setActiveDemoId] = useState<string>(INITIAL_DEMO_PROFILES[0].id);

  const [signedInProfile, setSignedInProfile] = useState<PatientProfile | null>(null);

  // Load signed-in user's profile & medicines from Supabase
  useEffect(() => {
    if (!isSignedInMode || !user || !supabase) {
      setSignedInProfile(null);
      return;
    }

    let cancelled = false;
    const base = buildEmptySignedInProfile(
      user.id,
      authProfile?.full_name ?? '',
      role || 'patient',
    );
    setSignedInProfile(base);

    void (async () => {
      try {
        const [{ data: healthRow, error: healthErr }, { data: medRows, error: medErr }] =
          await withTimeout(
            Promise.all([
              supabase
                .from('patient_profiles')
                .select('*')
                .eq('user_id', user.id)
                .maybeSingle(),
              supabase
                .from('medicines')
                .select('id, name, schedule_note, resolved_ingredient')
                .eq('patient_user_id', user.id)
                .order('created_at', { ascending: true }),
            ]),
            12000,
          );

        if (cancelled) return;

        if (isSessionExpiredError(healthErr) || isSessionExpiredError(medErr)) {
          void handleSessionExpired();
          return;
        }

        const medicines: ProfileMedicine[] = (medRows ?? []).map((row) => ({
          id: String(row.id),
          name: String(row.name),
          scheduleNote: formatMedicineLineText(String(row.schedule_note || '')),
          resolvedIngredient: (row.resolved_ingredient as string | null) ?? null,
        }));

        setSignedInProfile({
          ...base,
          age: typeof healthRow?.age === 'number' ? healthRow.age : 0,
          city: String(healthRow?.city || ''),
          bloodGroup: String(healthRow?.blood_group || ''),
          weightKg: String(healthRow?.weight_kg || ''),
          allergies: Array.isArray(healthRow?.allergies) ? (healthRow.allergies as string[]) : [],
          conditions: Array.isArray(healthRow?.conditions) ? (healthRow.conditions as string[]) : [],
          kidneyNotes: String(healthRow?.kidney_notes || ''),
          liverNotes: String(healthRow?.liver_notes || ''),
          emergencyContactName: String(healthRow?.emergency_contact_name || ''),
          emergencyContactRelation: String(healthRow?.emergency_contact_relation || ''),
          emergencyContactPhone: String(healthRow?.emergency_contact_phone || ''),
          medicines,
          currentMedicines: medicines.map(formatMedicineLine),
        });
      } catch {
        // Keep base profile rendered cleanly if Supabase is slow or unreachable
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [isSignedInMode, user, authProfile?.full_name, role, handleSessionExpired]);

  const profiles = useMemo(
    () => (isSignedInMode && signedInProfile ? [signedInProfile] : demoProfiles),
    [isSignedInMode, signedInProfile, demoProfiles],
  );

  const activeProfile = useMemo(() => {
    if (isSignedInMode && signedInProfile) return signedInProfile;
    return demoProfiles.find((p) => p.id === activeDemoId) ?? demoProfiles[0];
  }, [isSignedInMode, signedInProfile, demoProfiles, activeDemoId]);

  const setActiveProfileId = useCallback(
    (id: string) => {
      if (isSignedInMode) return;
      const target = demoProfiles.find((p) => p.id === id);
      if (!target) return;
      setActiveDemoId(id);
      announce(`Switched active profile to ${target.shortName}, age ${target.age}.`);
    },
    [isSignedInMode, demoProfiles, announce],
  );

  const updateActiveProfile = useCallback(
    (updates: Partial<PatientProfile>) => {
      if (isSignedInMode && user && supabase) {
        const client = supabase;
        setSignedInProfile((prev) => {
          if (!prev) return prev;
          const next = { ...prev, ...updates };
          void client.from('patient_profiles').upsert(
            {
              user_id: user.id,
              blood_group: next.bloodGroup,
              weight_kg: next.weightKg,
              allergies: next.allergies,
              conditions: next.conditions,
              kidney_notes: next.kidneyNotes,
              liver_notes: next.liverNotes,
              emergency_contact_name: next.emergencyContactName,
              emergency_contact_relation: next.emergencyContactRelation,
              emergency_contact_phone: next.emergencyContactPhone,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id' },
          );
          return next;
        });
        announce('Health profile saved to your account.');
        return;
      }

      setDemoProfiles((prev) =>
        prev.map((profile) =>
          profile.id === activeDemoId ? { ...profile, ...updates } : profile,
        ),
      );
      announce('Health profile updated (demo data).');
    },
    [isSignedInMode, user, activeDemoId, announce],
  );

  const addMedicineToActiveProfile = useCallback(
    (medicine: Omit<ProfileMedicine, 'id'>) => {
      if (isSignedInMode && user && supabase) {
        const tempId = `temp-${Date.now()}`;
        const optimistic: ProfileMedicine = { ...medicine, id: tempId };

        setSignedInProfile((prev) => {
          if (!prev) return prev;
          const nextMeds = [...prev.medicines, optimistic];
          return {
            ...prev,
            medicines: nextMeds,
            currentMedicines: nextMeds.map(formatMedicineLine),
          };
        });

        void supabase
          .from('medicines')
          .insert({
            patient_user_id: user.id,
            name: medicine.name,
            schedule_note: medicine.scheduleNote,
            resolved_ingredient: medicine.resolvedIngredient ?? null,
          })
          .select('id')
          .single()
          .then(({ data }) => {
            if (!data?.id) return;
            setSignedInProfile((prev) => {
              if (!prev) return prev;
              const nextMeds = prev.medicines.map((m) =>
                m.id === tempId ? { ...m, id: String(data.id) } : m,
              );
              return {
                ...prev,
                medicines: nextMeds,
                currentMedicines: nextMeds.map(formatMedicineLine),
              };
            });
          });

        announce(`Saved ${medicine.name} to your account.`);
        return;
      }

      const newEntry: ProfileMedicine = {
        ...medicine,
        id: `${activeDemoId}-med-${Date.now()}`,
      };
      setDemoProfiles((prev) =>
        prev.map((profile) => {
          if (profile.id !== activeDemoId || profile.isChildManaged) return profile;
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
    [isSignedInMode, user, activeDemoId, activeProfile.shortName, announce],
  );

  const removeMedicineFromActiveProfile = useCallback(
    (medicineId: string) => {
      if (isSignedInMode && user && supabase) {
        setSignedInProfile((prev) => {
          if (!prev) return prev;
          const nextMeds = prev.medicines.filter((m) => m.id !== medicineId);
          return {
            ...prev,
            medicines: nextMeds,
            currentMedicines: nextMeds.map(formatMedicineLine),
          };
        });

        if (!medicineId.startsWith('temp-')) {
          void supabase
            .from('medicines')
            .delete()
            .eq('id', medicineId)
            .eq('patient_user_id', user.id);
        }

        announce('Removed medicine from your account.');
        return;
      }

      setDemoProfiles((prev) =>
        prev.map((profile) => {
          if (profile.id !== activeDemoId || profile.isChildManaged) return profile;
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
    [isSignedInMode, user, activeDemoId, announce],
  );

  const value = useMemo<DemoFamilyContextValue>(
    () => ({
      isSignedInMode,
      profiles,
      activeProfile,
      setActiveProfileId,
      updateActiveProfile,
      addMedicineToActiveProfile,
      removeMedicineFromActiveProfile,
    }),
    [
      isSignedInMode,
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
