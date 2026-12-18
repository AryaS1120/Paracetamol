import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UtilityBar } from '../components/layout/UtilityBar';
import { UtilitySheets } from '../components/layout/UtilitySheets';
import { useAuth, type PublicUserRole } from '../context/AuthContext';
import { useAppSettings } from '../context/AppSettingsContext';

const ROLE_CHOICES: { value: PublicUserRole; title: string; summary: string }[] = [
  {
    value: 'patient',
    title: 'Patient',
    summary: 'Manage your own medicines, daily doses, and safety checks.',
  },
  {
    value: 'caregiver',
    title: 'Caregiver',
    summary: 'Follow doses and alerts that a family member explicitly shares with you.',
  },
  {
    value: 'doctor',
    title: 'Doctor',
    summary: 'Separate doctor workspace. Cannot view patient data without explicit sharing.',
  },
];

export function AuthPage() {
  const navigate = useNavigate();
  const { isConfigured, user, role, signIn, signUp } = useAuth();
  const { enterGuestDemo, announcement } = useAppSettings();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [selectedRole, setSelectedRole] = useState<PublicUserRole>('patient');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);

  useEffect(() => {
    if (user && role) {
      navigate(role === 'doctor' ? '/doctor' : '/app/today', { replace: true });
    }
  }, [user, role, navigate]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    setInfoMsg(null);
    setSubmitting(true);

    if (mode === 'signup') {
      if (password.length < 8) {
        setErrorMsg('Please choose a password with at least 8 characters.');
        setSubmitting(false);
        return;
      }

      const res = await signUp({
        email,
        password,
        fullName,
        role: selectedRole,
      });
      setSubmitting(false);

      if (!res.ok) {
        setErrorMsg(res.error || 'Could not create your account.');
        return;
      }

      if (res.needsEmailConfirm) {
        setInfoMsg(
          'Account created. Open the confirmation link in your email, then come back here to sign in.',
        );
        setMode('signin');
        return;
      }

      navigate(res.role === 'doctor' ? '/doctor' : '/app/today', { replace: true });
      return;
    }

    const res = await signIn({ email, password });
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Could not sign in.');
      return;
    }

    navigate(res.role === 'doctor' ? '/doctor' : '/app/today', { replace: true });
  };

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 type-caption font-bold text-on-primary"
      >
        Skip to main content
      </a>

      <UtilityBar showBrand />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-xl px-4 py-10 sm:px-6">
        <div className="space-y-6 rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8">
          <div className="space-y-2">
            <h1 className="type-display text-ink">
              {mode === 'signin' ? 'Sign in' : 'Create an account'}
            </h1>
            <p className="max-w-[54ch] type-body text-muted">
              {mode === 'signin'
                ? 'Sign in with your email and password to access your saved medicines.'
                : 'Choose your role and create an account. You can also try the guest demo without signing up.'}
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Sign in or create account"
            className="grid grid-cols-2 gap-2 rounded-full border border-border-subtle bg-subtle p-1.5"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signin'}
              onClick={() => {
                setMode('signin');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={[
                'min-h-[48px] rounded-full type-caption font-bold transition-colors',
                mode === 'signin'
                  ? 'bg-primary text-on-primary'
                  : 'text-ink hover:bg-canvas',
              ].join(' ')}
            >
              Sign in
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === 'signup'}
              onClick={() => {
                setMode('signup');
                setErrorMsg(null);
                setInfoMsg(null);
              }}
              className={[
                'min-h-[48px] rounded-full type-caption font-bold transition-colors',
                mode === 'signup'
                  ? 'bg-primary text-on-primary'
                  : 'text-ink hover:bg-canvas',
              ].join(' ')}
            >
              Create account
            </button>
          </div>

          {!isConfigured && (
            <div
              role="note"
              className="rounded-[20px] border border-caution-fg/30 bg-caution-bg p-4 type-caption font-bold text-caution-fg"
            >
              Supabase environment variables are not set in frontend/.env.local yet. You can still
              use the Guest Demo below.
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="rounded-[20px] border border-danger-fg/30 bg-danger-bg p-4 type-caption font-bold text-danger-fg"
            >
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div
              role="status"
              className="rounded-[20px] border border-safe-fg/30 bg-safe-bg p-4 type-caption font-bold text-safe-fg"
            >
              {infoMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <div>
                <label htmlFor="auth-fullname" className="block type-caption font-bold text-ink">
                  Full name
                </label>
                <input
                  id="auth-fullname"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Sunita Deshmukh"
                  className="mt-1.5 min-h-[52px] w-full rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
                />
              </div>
            )}

            <div>
              <label htmlFor="auth-email" className="block type-caption font-bold text-ink">
                Email address
              </label>
              <input
                id="auth-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="mt-1.5 min-h-[52px] w-full rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
              />
            </div>

            <div>
              <label htmlFor="auth-password" className="block type-caption font-bold text-ink">
                Password
              </label>
              <input
                id="auth-password"
                type="password"
                required
                minLength={8}
                autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
                className="mt-1.5 min-h-[52px] w-full rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
              />
            </div>

            {mode === 'signup' && (
              <fieldset className="space-y-2.5 pt-1">
                <legend className="type-caption font-bold text-ink">
                  Choose your role (cannot be changed later)
                </legend>
                <div className="space-y-2">
                  {ROLE_CHOICES.map((choice) => {
                    const active = selectedRole === choice.value;
                    return (
                      <label
                        key={choice.value}
                        className={[
                          'flex min-h-[56px] cursor-pointer items-start gap-3 rounded-[20px] border p-4 transition-colors',
                          active
                            ? 'border-primary bg-subtle'
                            : 'border-border-subtle bg-canvas hover:bg-subtle/60',
                        ].join(' ')}
                      >
                        <input
                          type="radio"
                          name="role"
                          value={choice.value}
                          checked={active}
                          onChange={() => setSelectedRole(choice.value)}
                          className="mt-1 h-4 w-4 accent-[#A84B2B]"
                        />
                        <span>
                          <span className="block type-body font-bold text-ink">{choice.title}</span>
                          <span className="block type-caption text-muted">{choice.summary}</span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[56px] w-full items-center justify-center rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover disabled:opacity-50"
            >
              {submitting
                ? 'Please wait...'
                : mode === 'signin'
                  ? 'Sign in with email'
                  : 'Create my account'}
            </button>
          </form>

          <div className="border-t border-border-subtle pt-5 space-y-3">
            <p className="type-caption text-muted">
              Want to explore without creating an account?
            </p>
            <Link
              to="/app/today"
              onClick={enterGuestDemo}
              className="inline-flex min-h-[52px] w-full items-center justify-center rounded-full border border-border-subtle bg-canvas px-6 type-body font-bold text-ink no-underline hover:bg-subtle"
            >
              Continue with Guest Demo
            </Link>
          </div>
        </div>
      </main>

      <UtilitySheets />
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}
