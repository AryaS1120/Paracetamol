import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Check, Clock, Eye, EyeOff, Pill } from 'lucide-react';
import { UtilityBar } from '../components/layout/UtilityBar';
import { UtilitySheets } from '../components/layout/UtilitySheets';
import { SessionStatusBanner } from '../components/layout/SessionStatusBanner';
import { PageListenBar } from '../components/layout/PageListenBar';
import { SiteFooter } from '../components/layout/SiteFooter';
import { BrandLogo } from '../components/brand/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useAppSettings } from '../context/AppSettingsContext';
import { supabase } from '../lib/supabase';
import {
  clearAuthUrlTokens,
  hasRecoveryErrorInUrl,
  hasRecoveryParamsInUrl,
  PASSWORD_CHANGED_NOTICE,
  RESET_LINK_EXPIRED_HEADING,
  validateNewPasswordFields,
  type ResetPasswordFieldErrors,
} from '../lib/passwordReset';

type RecoveryState = 'checking' | 'ready' | 'expired';

export function ResetPasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isConfigured, isPasswordRecovery, clearPasswordRecovery, signOut } = useAuth();
  const { language, announcement } = useAppSettings();

  const [recoveryState, setRecoveryState] = useState<RecoveryState>(() =>
    isPasswordRecovery ? 'ready' : 'checking',
  );
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<ResetPasswordFieldErrors>({});
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const isDraftLang = language === 'hi' || language === 'mr';

  useEffect(() => {
    if (isPasswordRecovery) {
      clearAuthUrlTokens();
      setRecoveryState('ready');
    }
  }, [isPasswordRecovery]);

  useEffect(() => {
    if (!supabase) {
      clearAuthUrlTokens();
      setRecoveryState('expired');
      return;
    }

    const search = location.search;
    const hash = location.hash;

    if (hasRecoveryErrorInUrl(search, hash)) {
      clearAuthUrlTokens();
      setRecoveryState('expired');
      return;
    }

    if (isPasswordRecovery) {
      clearAuthUrlTokens();
      setRecoveryState('ready');
      return;
    }

    const hadRecoveryParams = hasRecoveryParamsInUrl(search, hash);
    let settled = false;
    let mounted = true;

    const markReady = () => {
      if (!mounted || settled) return;
      settled = true;
      clearAuthUrlTokens();
      setRecoveryState('ready');
    };

    const markExpired = () => {
      if (!mounted || settled) return;
      settled = true;
      clearAuthUrlTokens();
      setRecoveryState('expired');
    };

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (event === 'PASSWORD_RECOVERY') {
        markReady();
      } else if (event === 'SIGNED_IN' && hadRecoveryParams && nextSession) {
        markReady();
      }
    });

    // Check if Supabase already parsed the recovery token into an active session before mount
    void supabase.auth
      .getSession()
      .then(({ data, error }) => {
        if (!mounted || settled) return;
        if (error) {
          markExpired();
          return;
        }
        if (data.session && hadRecoveryParams) {
          markReady();
          return;
        }
        if (!hadRecoveryParams) {
          markExpired();
        }
      })
      .catch(() => {
        markExpired();
      });

    // If URL had recovery params, allow a short window for Supabase to emit PASSWORD_RECOVERY
    const fallbackTimer = hadRecoveryParams
      ? window.setTimeout(() => {
          markExpired();
        }, 4000)
      : null;

    return () => {
      mounted = false;
      subscription.unsubscribe();
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer);
      }
    };
  }, [isPasswordRecovery, location.hash, location.search]);

  const clearFieldError = (key: keyof ResetPasswordFieldErrors) => {
    setFieldErrors((prev) => {
      if (!prev[key]) return prev;
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);

    const nextErrors = validateNewPasswordFields(newPassword, confirmPassword);
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      setErrorMsg('Please fix the highlighted fields before continuing.');
      return;
    }

    if (!supabase) {
      setErrorMsg('Could not reach the sign-in service. Check your internet connection and try again.');
      return;
    }

    setFieldErrors({});
    setSubmitting(true);

    try {
      const { error } = await supabase.auth.updateUser({ password: newPassword });
      if (error) {
        const lower = (error.message || '').toLowerCase();
        if (lower.includes('expired') || lower.includes('invalid') || lower.includes('session')) {
          setSubmitting(false);
          setRecoveryState('expired');
          return;
        }
        if (lower.includes('same password') || lower.includes('different from the old')) {
          setSubmitting(false);
          setFieldErrors({ password: 'Choose a new password different from your previous one.' });
          setErrorMsg('Choose a new password different from your previous one.');
          return;
        }
        if (lower.includes('at least') || lower.includes('weak')) {
          setSubmitting(false);
          setFieldErrors({ password: 'Choose a password with at least 8 characters.' });
          setErrorMsg('Choose a password with at least 8 characters.');
          return;
        }
        setSubmitting(false);
        setErrorMsg('Could not save your new password. Please try again.');
        return;
      }

      clearPasswordRecovery();
      await signOut();
      setSubmitting(false);
      navigate('/auth', {
        replace: true,
        state: { passwordChanged: true, notice: PASSWORD_CHANGED_NOTICE },
      });
    } catch {
      setSubmitting(false);
      setErrorMsg('Could not reach the sign-in service. Check your internet connection and try again.');
    }
  };

  return (
    <div className="app-depth-shell min-h-dvh text-ink">
      <div className="app-depth-blobs print:hidden" aria-hidden="true">
        <div className="app-depth-blob-teal" />
        <div className="app-depth-blob-seagreen" />
        <div className="app-depth-blob-blue" />
      </div>

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 type-caption font-bold text-on-primary"
      >
        Skip to main content
      </a>

      <div className="relative z-10">
        <UtilityBar showBrand />
      </div>

      <main
        id="main-content"
        tabIndex={-1}
        className="relative z-10 mx-auto max-w-6xl space-y-5 px-4 pb-16 pt-6 sm:px-6 lg:py-10"
      >
        <PageListenBar compact />
        <SessionStatusBanner />

        <div className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
          {/* Right panel matching /auth split-screen */}
          <aside
            aria-label="About Paracetamol"
            className="relative order-1 overflow-hidden rounded-[28px] bg-gradient-to-br from-[#0B4F5C] via-[#0E7C86] to-[#D9EEF0] p-4 sm:p-5 lg:order-2 lg:col-span-5 lg:flex lg:flex-col lg:justify-between lg:rounded-[32px] lg:p-7"
          >
            <div
              className="pointer-events-none absolute -right-12 -top-12 h-56 w-56 rounded-full bg-[#8CE6D5]/35 blur-3xl"
              aria-hidden="true"
            />
            <div
              className="pointer-events-none absolute -bottom-16 -left-12 h-64 w-64 rounded-full bg-[#3B82C4]/30 blur-3xl"
              aria-hidden="true"
            />

            <div className="glass-card relative z-10 flex flex-wrap items-center justify-between gap-3 p-4 sm:p-5 lg:flex-col lg:items-start lg:gap-4 lg:p-6">
              <Link
                to="/"
                className="inline-flex min-h-[48px] items-center rounded-[12px] px-1 no-underline"
              >
                <BrandLogo />
              </Link>
              <p className="max-w-[28ch] font-display text-[1.25rem] font-normal leading-snug tracking-[-0.015em] text-ink lg:text-[1.65rem] lg:leading-tight">
                What do I take now? Answered in seconds.
              </p>
              <span className="inline-flex items-center rounded-full bg-subtle px-3 py-1 text-[12px] font-bold text-accent-text lg:hidden">
                Example
              </span>
            </div>

            <div className="relative z-10 mt-6 hidden lg:block">
              <div
                aria-label="Example preview of Today screen"
                className="rounded-[28px] border border-border-subtle bg-card p-5 text-left shadow-[0_18px_44px_rgba(11,79,92,0.18)]"
              >
                <div className="flex items-center justify-between gap-2 border-b border-border-subtle pb-3">
                  <div>
                    <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-accent-text">
                      Today preview
                    </p>
                    <p className="mt-0.5 font-display text-[1.2rem] font-normal text-ink">
                      Sunita (Aaji)
                    </p>
                  </div>
                  <span className="inline-flex items-center rounded-full bg-subtle px-3 py-1 text-[12px] font-bold text-accent-text">
                    Example
                  </span>
                </div>

                <div className="mt-4 space-y-3 rounded-[20px] border border-border-subtle bg-subtle p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-accent-text">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Next at 1:30 PM</span>
                    </span>
                    <span className="h-2.5 w-2.5 rounded-full bg-soft-blue" aria-hidden="true" />
                  </div>
                  <div className="flex items-center gap-3">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-card text-accent-text"
                      aria-hidden="true"
                    >
                      <Pill className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="type-body font-bold text-ink">Dolo 650</p>
                      <p className="text-[13px] text-muted">After lunch, if knee aches</p>
                    </div>
                  </div>
                </div>

                <ul className="mt-4 space-y-2">
                  <li className="flex items-center justify-between rounded-[14px] border border-border-subtle bg-card px-3 py-2.5">
                    <div>
                      <p className="text-[14px] font-bold text-ink">Amlodipine 5 mg</p>
                      <p className="text-[12px] text-muted">8:00 AM · After breakfast</p>
                    </div>
                    <span className="inline-flex items-center gap-1 rounded-full bg-safe-bg px-2.5 py-1 text-[11.5px] font-bold text-safe-fg">
                      <Check className="h-3 w-3" aria-hidden="true" />
                      <span>Taken</span>
                    </span>
                  </li>
                </ul>
              </div>
            </div>
          </aside>

          {/* Left column: Reset password card */}
          <section className="glass-card order-2 space-y-6 p-6 sm:p-8 lg:order-1 lg:col-span-7">
            <div className="space-y-3">
              <Link
                to="/"
                className="inline-flex min-h-[48px] items-center rounded-[12px] px-1 no-underline"
              >
                <BrandLogo />
              </Link>

              {isDraftLang && (
                <p className="type-caption font-bold text-muted">
                  Draft translation, not yet reviewed
                </p>
              )}

              {recoveryState === 'checking' && (
                <div className="space-y-2" role="status" aria-live="polite">
                  <h1 className="font-display text-[clamp(2.25rem,5vw,3.15rem)] font-light leading-[0.98] tracking-[-0.025em] text-ink">
                    Checking your <em className="italic text-accent-text">link</em>
                  </h1>
                  <p className="max-w-[52ch] type-body text-muted">
                    Please wait a moment while we verify your password reset link.
                  </p>
                </div>
              )}

              {recoveryState === 'expired' && (
                <div className="space-y-4">
                  <h1 className="font-display text-[clamp(2.25rem,5vw,3.15rem)] font-light leading-[0.98] tracking-[-0.025em] text-ink">
                    {RESET_LINK_EXPIRED_HEADING}
                  </h1>
                  <p className="max-w-[54ch] type-body text-muted">
                    This password reset link is invalid, has expired, or has already been used.
                    Request a fresh link to choose a new password.
                  </p>
                  {!isConfigured && (
                    <div
                      role="note"
                      className="rounded-[20px] border border-caution-fg/30 bg-caution-bg p-4 type-caption font-bold text-caution-fg"
                    >
                      Supabase environment variables are not set in frontend/.env.local yet.
                    </div>
                  )}
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      type="button"
                      onClick={() => navigate('/auth', { state: { openForgot: true } })}
                      className="inline-flex min-h-[54px] items-center justify-center rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover"
                    >
                      Request a new reset link
                    </button>
                    <Link
                      to="/auth"
                      className="inline-flex min-h-[54px] items-center justify-center rounded-full border border-border-subtle bg-card px-6 type-body font-bold text-ink no-underline hover:bg-subtle"
                    >
                      Back to sign in
                    </Link>
                  </div>
                </div>
              )}

              {recoveryState === 'ready' && (
                <>
                  <div className="space-y-1.5">
                    <h1 className="font-display text-[clamp(2.25rem,5vw,3.15rem)] font-light leading-[0.98] tracking-[-0.025em] text-ink">
                      Set a new <em className="italic text-accent-text">password</em>
                    </h1>
                    <p className="max-w-[54ch] type-body text-muted">
                      Choose a new password for your Paracetamol account.
                    </p>
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="rounded-[20px] border border-danger-fg/30 bg-danger-bg p-4 type-caption font-bold text-danger-fg"
                    >
                      {errorMsg}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} noValidate className="space-y-4 pt-1">
                    <div>
                      <label
                        htmlFor="reset-new-password"
                        className="block type-caption font-bold text-ink"
                      >
                        New password
                      </label>
                      <input
                        id="reset-new-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        aria-invalid={Boolean(fieldErrors.password)}
                        aria-describedby={
                          ['reset-password-rule', fieldErrors.password ? 'reset-new-password-error' : '']
                            .filter(Boolean)
                            .join(' ')
                        }
                        value={newPassword}
                        onChange={(e) => {
                          setNewPassword(e.target.value);
                          clearFieldError('password');
                        }}
                        placeholder="At least 8 characters"
                        className={[
                          'mt-1.5 min-h-[52px] w-full rounded-[16px] border bg-card px-4 type-body text-ink',
                          fieldErrors.password ? 'border-danger-fg' : 'border-border-subtle',
                        ].join(' ')}
                      />
                      <p id="reset-password-rule" className="mt-1.5 type-caption text-muted">
                        Use at least 8 characters.
                      </p>
                      {fieldErrors.password && (
                        <p
                          id="reset-new-password-error"
                          role="alert"
                          className="mt-1.5 type-caption font-bold text-danger-fg"
                        >
                          {fieldErrors.password}
                        </p>
                      )}
                    </div>

                    <div>
                      <label
                        htmlFor="reset-confirm-password"
                        className="block type-caption font-bold text-ink"
                      >
                        Confirm password
                      </label>
                      <input
                        id="reset-confirm-password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        autoComplete="new-password"
                        aria-invalid={Boolean(fieldErrors.confirmPassword)}
                        aria-describedby={
                          fieldErrors.confirmPassword ? 'reset-confirm-password-error' : undefined
                        }
                        value={confirmPassword}
                        onChange={(e) => {
                          setConfirmPassword(e.target.value);
                          clearFieldError('confirmPassword');
                        }}
                        placeholder="Re-enter your new password"
                        className={[
                          'mt-1.5 min-h-[52px] w-full rounded-[16px] border bg-card px-4 type-body text-ink',
                          fieldErrors.confirmPassword ? 'border-danger-fg' : 'border-border-subtle',
                        ].join(' ')}
                      />
                      {fieldErrors.confirmPassword && (
                        <p
                          id="reset-confirm-password-error"
                          role="alert"
                          className="mt-1.5 type-caption font-bold text-danger-fg"
                        >
                          {fieldErrors.confirmPassword}
                        </p>
                      )}
                    </div>

                    <div>
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-pressed={showPassword}
                        aria-controls="reset-new-password reset-confirm-password"
                        className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-[16px] border border-border-subtle bg-subtle px-4 type-caption font-bold text-ink hover:bg-card"
                      >
                        {showPassword ? (
                          <EyeOff className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        ) : (
                          <Eye className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                        )}
                        <span>{showPassword ? 'Hide password' : 'Show password'}</span>
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting}
                      className="inline-flex min-h-[56px] w-full items-center justify-center rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover disabled:opacity-50"
                    >
                      {submitting ? 'Saving password...' : 'Save new password'}
                    </button>
                  </form>
                </>
              )}
            </div>
          </section>
        </div>
      </main>

      <SiteFooter />
      <UtilitySheets />
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}
