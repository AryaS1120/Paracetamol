import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Clock, Pill } from 'lucide-react';
import { UtilityBar } from '../layout/UtilityBar';
import { UtilitySheets } from '../layout/UtilitySheets';
import { SessionStatusBanner } from '../layout/SessionStatusBanner';
import { SiteFooter } from '../layout/SiteFooter';
import { useAuth } from '../../context/AuthContext';
import { useAppSettings } from '../../context/AppSettingsContext';

function BrandMark() {
  return (
    <Link
      to="/"
      className="inline-flex min-h-[48px] items-center gap-2.5 rounded-[12px] px-1 font-display text-[1.375rem] font-semibold tracking-[-0.02em] text-ink no-underline"
    >
      <span
        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-primary type-caption font-bold text-on-primary"
        aria-hidden="true"
      >
        P
      </span>
      <span>Paracetamol</span>
    </Link>
  );
}

export function FirstSignInConsentScreen() {
  const navigate = useNavigate();
  const { profile, user, saveConsent, signOut } = useAuth();
  const { announcement } = useAppSettings();

  // Strictly NO pre-ticked boxes
  const [storageChecked, setStorageChecked] = useState(false);
  const [aiChecked, setAiChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const canContinue = storageChecked && aiChecked && !saving;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!canContinue) {
      setErrorMsg('Tick both boxes to confirm before continuing.');
      return;
    }
    setSaving(true);
    setErrorMsg(null);

    const res = await saveConsent();
    setSaving(false);

    if (!res.ok) {
      setErrorMsg(res.error || 'Could not save your consent right now. Please try again.');
    }
  };

  const handleDecline = async () => {
    await signOut();
    navigate('/', { replace: true });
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
        className="relative z-10 mx-auto max-w-6xl px-4 pb-16 pt-6 sm:px-6 lg:py-10 space-y-5"
      >
        <SessionStatusBanner />

        <div className="grid gap-6 lg:grid-cols-12 lg:items-stretch">
          {/* Right panel: short strip on phone, rounded glass panel on desktop */}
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
              <BrandMark />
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

          {/* Left column: consent form */}
          <section className="glass-card order-2 space-y-6 p-6 sm:p-8 lg:order-1 lg:col-span-7">
            <div className="space-y-3">
              <BrandMark />
              <div className="space-y-2">
                <p className="type-caption font-bold text-primary">First sign-in consent</p>
                <h1 className="font-display text-[clamp(2.25rem,5vw,3.15rem)] font-light leading-[0.98] tracking-[-0.025em] text-ink">
                  How Paracetamol uses your <em className="italic text-accent-text">data</em>
                </h1>
                <p className="max-w-[58ch] type-body text-muted">
                  Welcome, {profile?.full_name || user?.email}. Before you continue, read these
                  three plain-language points and tick both boxes if you agree.
                </p>
              </div>
            </div>

            <div className="space-y-3.5">
              <section className="space-y-1.5 rounded-[20px] border border-border-subtle bg-card p-5">
                <h2 className="type-heading text-ink">1. What we store</h2>
                <p className="type-body text-ink">
                  We store your account name and role, your health profile (blood group, allergies,
                  conditions, weight, kidney and liver notes, emergency contact), saved medicines,
                  daily dose logs, child profiles you add, family sharing choices, and doctor
                  sharing requests. Front-page health chat messages are kept only in your browser
                  session and are not stored in our database.
                </p>
              </section>

              <section className="space-y-1.5 rounded-[20px] border border-border-subtle bg-card p-5">
                <h2 className="type-heading text-ink">2. Who can see your data</h2>
                <p className="type-body text-ink">
                  Only you can read or edit your records. Family members see only the specific items
                  you turn on for them. Approved doctors see only the items you choose in a sharing
                  request, read-only, after they accept, and only until it expires or you withdraw
                  it. You can export or delete your data at any time from Privacy and data control.
                </p>
              </section>

              <section className="space-y-1.5 rounded-[20px] border border-border-subtle bg-card p-5">
                <h2 className="type-heading text-ink">3. Prescription scans and chat use AI</h2>
                <p className="type-body text-ink">
                  If you upload a prescription photo or ask a health question on the front page,
                  that image or message is sent through our server to an AI service (Google Gemini)
                  to extract text or give general information. Fixed rules, never AI, decide
                  medicine safety warnings.
                </p>
              </section>
            </div>

            {errorMsg && (
              <div
                id="consent-error"
                role="alert"
                className="rounded-[20px] border border-danger-fg/30 bg-danger-bg p-4 type-caption font-bold text-danger-fg"
              >
                {errorMsg}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 border-t border-border-subtle pt-5">
              <fieldset
                aria-describedby={errorMsg ? 'consent-error' : undefined}
                className="space-y-3"
              >
                <legend className="type-caption font-bold text-ink">
                  Confirm both choices to continue
                </legend>

                <label className="flex min-h-[52px] cursor-pointer items-start gap-3 rounded-[18px] border border-border-subtle bg-card p-4">
                  <input
                    type="checkbox"
                    checked={storageChecked}
                    onChange={(e) => {
                      setStorageChecked(e.target.checked);
                      setErrorMsg(null);
                    }}
                    className="mt-1 h-5 w-5 shrink-0 accent-[#0E7C86]"
                  />
                  <span className="type-body text-ink">
                    I understand what Paracetamol stores and who can see my shared data.
                  </span>
                </label>

                <label className="flex min-h-[52px] cursor-pointer items-start gap-3 rounded-[18px] border border-border-subtle bg-card p-4">
                  <input
                    type="checkbox"
                    checked={aiChecked}
                    onChange={(e) => {
                      setAiChecked(e.target.checked);
                      setErrorMsg(null);
                    }}
                    className="mt-1 h-5 w-5 shrink-0 accent-[#0E7C86]"
                  />
                  <span className="type-body text-ink">
                    I understand that prescription scan photos and front-page health questions are
                    sent to an AI service.
                  </span>
                </label>
              </fieldset>

              <div className="flex flex-wrap gap-3 pt-1">
                <button
                  type="submit"
                  disabled={!canContinue}
                  className="inline-flex min-h-[56px] flex-1 items-center justify-center rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover disabled:opacity-50"
                >
                  {saving ? 'Saving your consent...' : 'I agree and continue'}
                </button>

                <button
                  type="button"
                  onClick={() => void handleDecline()}
                  className="inline-flex min-h-[56px] items-center justify-center rounded-full border border-border-subtle bg-card px-6 type-body font-bold text-ink hover:bg-subtle"
                >
                  Sign out
                </button>
              </div>
            </form>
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
