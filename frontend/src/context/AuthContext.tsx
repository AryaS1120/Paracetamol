import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { clearOfflineSnapshot } from '../lib/remindersAndOffline';

export type PublicUserRole = 'patient' | 'caregiver' | 'doctor';
export type UserRole = PublicUserRole | 'admin';
export type ConsultationMode = 'in_person' | 'online' | 'both';
export type DoctorGenderOption = 'female' | 'male' | 'non_binary' | 'not_specified';

export interface DoctorSignUpDetails {
  speciality: string;
  registrationNumber: string;
  city: string;
  languages: string;
  consultationMode: ConsultationMode;
  gender: DoctorGenderOption;
  clinicAddress: string;
  latitude: number | null;
  longitude: number | null;
}

export interface UserProfileRecord {
  id: string;
  role: UserRole;
  full_name: string;
}

export interface UserConsentRecord {
  user_id: string;
  consent_version: string;
  accepted_storage_and_sharing: boolean;
  accepted_ai_processing: boolean;
  consented_at: string;
}

interface AuthActionResult {
  ok: boolean;
  error?: string;
  needsEmailConfirm?: boolean;
  role?: UserRole;
}

interface AuthContextValue {
  isConfigured: boolean;
  isLoading: boolean;
  session: Session | null;
  user: User | null;
  profile: UserProfileRecord | null;
  role: UserRole | null;
  consent: UserConsentRecord | null;
  isConsentLoading: boolean;
  saveConsent: () => Promise<{ ok: boolean; error?: string }>;
  signUp: (params: {
    email: string;
    password: string;
    fullName: string;
    role: PublicUserRole;
    doctorDetails?: DoctorSignUpDetails;
  }) => Promise<AuthActionResult>;
  signIn: (params: { email: string; password: string }) => Promise<AuthActionResult>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function homePathForRole(role: UserRole | null | undefined): string {
  if (role === 'admin') return '/admin';
  if (role === 'doctor') return '/doctor';
  return '/app/today';
}

function toPlainAuthError(message: string | undefined): string {
  if (!message) return 'Something went wrong. Please try again.';
  const lower = message.toLowerCase();
  if (lower.includes('invalid login credentials')) {
    return 'That email and password did not match. Check both and try again.';
  }
  if (lower.includes('email not confirmed')) {
    return 'Please open the confirmation link in your email before signing in.';
  }
  if (lower.includes('user already registered') || lower.includes('already been registered')) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (lower.includes('password should be at least') || lower.includes('weak password')) {
    return 'Please choose a password with at least 8 characters.';
  }
  if (lower.includes('rate limit') || lower.includes('too many requests')) {
    return 'Too many attempts right now. Wait a minute and try again.';
  }
  if (lower.includes('network') || lower.includes('fetch')) {
    return 'Could not reach the sign-in service. Check your internet connection and try again.';
  }
  return message;
}

function normalizePublicRole(value: unknown): PublicUserRole {
  if (value === 'caregiver' || value === 'doctor') return value;
  return 'patient';
}

function normalizeDbRole(value: unknown): UserRole {
  if (value === 'admin' || value === 'caregiver' || value === 'doctor') return value;
  return 'patient';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<UserProfileRecord | null>(null);
  const [consent, setConsent] = useState<UserConsentRecord | null>(null);
  const [isConsentLoading, setIsConsentLoading] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);

  const fetchConsent = useCallback(async (userId: string): Promise<UserConsentRecord | null> => {
    if (!supabase) return null;
    const { data, error } = await supabase
      .from('user_consents')
      .select(
        'user_id, consent_version, accepted_storage_and_sharing, accepted_ai_processing, consented_at',
      )
      .eq('user_id', userId)
      .maybeSingle();

    if (error || !data) {
      return null;
    }

    const row = data as UserConsentRecord;
    if (!row.accepted_storage_and_sharing || !row.accepted_ai_processing) {
      return null;
    }
    return row;
  }, []);

  const fetchProfile = useCallback(async (user: User): Promise<UserProfileRecord> => {
    const fallback: UserProfileRecord = {
      id: user.id,
      role: normalizePublicRole(user.user_metadata?.role),
      full_name:
        (typeof user.user_metadata?.full_name === 'string' && user.user_metadata.full_name.trim()) ||
        user.email?.split('@')[0] ||
        'User',
    };

    if (!supabase) return fallback;

    const { data, error } = await supabase
      .from('profiles')
      .select('id, role, full_name')
      .eq('id', user.id)
      .maybeSingle();

    if (error || !data) {
      return fallback;
    }

    // Preserve a blank full_name (e.g. after "Delete my data" keeps a blank profile row)
    // so deleted metadata is never resurrected on the next sign-in.
    return {
      id: data.id as string,
      role: normalizeDbRole(data.role),
      full_name: typeof data.full_name === 'string' ? data.full_name.trim() : '',
    };
  }, []);

  useEffect(() => {
    if (!supabase) {
      setIsLoading(false);
      return;
    }

    let mounted = true;

    void supabase.auth.getSession().then(async ({ data }) => {
      if (!mounted) return;
      setSession(data.session ?? null);
      if (data.session?.user) {
        setIsConsentLoading(true);
        const [loaded, loadedConsent] = await Promise.all([
          fetchProfile(data.session.user),
          fetchConsent(data.session.user.id),
        ]);
        if (mounted) {
          setProfile(loaded);
          setConsent(loadedConsent);
          setIsConsentLoading(false);
        }
      } else {
        setProfile(null);
        setConsent(null);
        setIsConsentLoading(false);
      }
      if (mounted) setIsLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      if (nextSession?.user) {
        setIsConsentLoading(true);
        void Promise.all([
          fetchProfile(nextSession.user),
          fetchConsent(nextSession.user.id),
        ]).then(([loaded, loadedConsent]) => {
          if (mounted) {
            setProfile(loaded);
            setConsent(loadedConsent);
            setIsConsentLoading(false);
          }
        });
      } else {
        setProfile(null);
        setConsent(null);
        setIsConsentLoading(false);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile, fetchConsent]);

  const saveConsent = useCallback(async (): Promise<{ ok: boolean; error?: string }> => {
    const activeUser = session?.user;
    if (!supabase || !activeUser) {
      return { ok: false, error: 'You must be signed in to save consent.' };
    }

    const nowIso = new Date().toISOString();
    const { data, error } = await supabase
      .from('user_consents')
      .upsert(
        {
          user_id: activeUser.id,
          consent_version: 'v1',
          accepted_storage_and_sharing: true,
          accepted_ai_processing: true,
          consented_at: nowIso,
        },
        { onConflict: 'user_id' },
      )
      .select(
        'user_id, consent_version, accepted_storage_and_sharing, accepted_ai_processing, consented_at',
      )
      .single();

    if (error) {
      return { ok: false, error: error.message };
    }

    setConsent(data as UserConsentRecord);
    return { ok: true };
  }, [session]);

  const signUp = useCallback(
    async ({
      email,
      password,
      fullName,
      role,
      doctorDetails,
    }: {
      email: string;
      password: string;
      fullName: string;
      role: PublicUserRole;
      doctorDetails?: DoctorSignUpDetails;
    }): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          ok: false,
          error:
            'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to frontend/.env.local.',
        };
      }

      const safeRole: PublicUserRole = normalizePublicRole(role);
      const metadata: Record<string, string> = {
        full_name: fullName.trim(),
        role: safeRole,
      };

      if (safeRole === 'doctor') {
        const cleanSpec = doctorDetails?.speciality?.trim() || '';
        const cleanReg = doctorDetails?.registrationNumber?.trim() || '';
        const cleanCity = doctorDetails?.city?.trim() || '';
        if (!cleanSpec || !cleanCity || !cleanReg) {
          return {
            ok: false,
            error:
              'Please enter your speciality, city, and registration number to create a doctor account.',
          };
        }

        metadata.speciality = cleanSpec;
        metadata.registration_number = cleanReg;
        metadata.city = cleanCity;
        metadata.languages = doctorDetails?.languages?.trim() || 'English';
        metadata.consultation_mode = doctorDetails?.consultationMode || 'both';
        metadata.gender = doctorDetails?.gender || 'not_specified';
        metadata.clinic_address = doctorDetails?.clinicAddress?.trim() || '';
        if (
          doctorDetails &&
          doctorDetails.latitude !== null &&
          doctorDetails.longitude !== null
        ) {
          metadata.latitude = String(doctorDetails.latitude);
          metadata.longitude = String(doctorDetails.longitude);
        }
      }

      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: { data: metadata },
      });

      if (error) {
        return { ok: false, error: toPlainAuthError(error.message) };
      }

      if (data.session?.user) {
        const loaded = await fetchProfile(data.session.user);
        setProfile(loaded);
        return { ok: true, role: loaded.role };
      }

      return { ok: true, needsEmailConfirm: true, role: safeRole };
    },
    [fetchProfile],
  );

  const signIn = useCallback(
    async ({
      email,
      password,
    }: {
      email: string;
      password: string;
    }): Promise<AuthActionResult> => {
      if (!supabase) {
        return {
          ok: false,
          error:
            'Supabase is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY to frontend/.env.local.',
        };
      }

      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error) {
        return { ok: false, error: toPlainAuthError(error.message) };
      }

      if (data.user) {
        const loaded = await fetchProfile(data.user);
        setProfile(loaded);
        return { ok: true, role: loaded.role };
      }

      return { ok: true };
    },
    [fetchProfile],
  );

  const signOut = useCallback(async () => {
    clearOfflineSnapshot();
    try {
      if (supabase) {
        await supabase.auth.signOut();
      }
    } finally {
      setSession(null);
      setProfile(null);
      setConsent(null);
      setIsConsentLoading(false);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      isConfigured: isSupabaseConfigured,
      isLoading,
      session,
      user: session?.user ?? null,
      profile,
      role: profile?.role ?? null,
      consent,
      isConsentLoading,
      saveConsent,
      signUp,
      signIn,
      signOut,
    }),
    [
      isLoading,
      session,
      profile,
      consent,
      isConsentLoading,
      saveConsent,
      signUp,
      signIn,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
