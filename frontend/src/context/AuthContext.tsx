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

export type PublicUserRole = 'patient' | 'caregiver' | 'doctor';
export type UserRole = PublicUserRole | 'admin';
export type ConsultationMode = 'in_person' | 'online' | 'both';

export interface DoctorSignUpDetails {
  speciality: string;
  registrationNumber: string;
  city: string;
  languages: string;
  consultationMode: ConsultationMode;
  clinicAddress: string;
  latitude: number | null;
  longitude: number | null;
}

export interface UserProfileRecord {
  id: string;
  role: UserRole;
  full_name: string;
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
  const [isLoading, setIsLoading] = useState<boolean>(isSupabaseConfigured);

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

    return {
      id: data.id as string,
      role: normalizeDbRole(data.role),
      full_name: (data.full_name as string) || fallback.full_name,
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
        const loaded = await fetchProfile(data.session.user);
        if (mounted) setProfile(loaded);
      } else {
        setProfile(null);
      }
      if (mounted) setIsLoading(false);
    });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      if (nextSession?.user) {
        void fetchProfile(nextSession.user).then((loaded) => {
          if (mounted) setProfile(loaded);
        });
      } else {
        setProfile(null);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchProfile]);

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

      if (safeRole === 'doctor' && doctorDetails) {
        metadata.speciality = doctorDetails.speciality.trim();
        metadata.registration_number = doctorDetails.registrationNumber.trim();
        metadata.city = doctorDetails.city.trim();
        metadata.languages = doctorDetails.languages.trim() || 'English';
        metadata.consultation_mode = doctorDetails.consultationMode;
        metadata.clinic_address = doctorDetails.clinicAddress.trim();
        if (doctorDetails.latitude !== null && doctorDetails.longitude !== null) {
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
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setProfile(null);
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      isConfigured: isSupabaseConfigured,
      isLoading,
      session,
      user: session?.user ?? null,
      profile,
      role: profile?.role ?? null,
      signUp,
      signIn,
      signOut,
    }),
    [isLoading, session, profile, signUp, signIn, signOut],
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
