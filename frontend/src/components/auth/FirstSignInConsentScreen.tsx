import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { UtilityBar } from '../layout/UtilityBar';
import { UtilitySheets } from '../layout/UtilitySheets';
import { SessionStatusBanner } from '../layout/SessionStatusBanner';
import { SiteFooter } from '../layout/SiteFooter';
import { useAuth } from '../../context/AuthContext';
import { useAppSettings } from '../../context/AppSettingsContext';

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
    if (!canContinue) return;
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
    <div className="min-h-dvh bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 type-caption font-bold text-on-primary"
      >
        Skip to main content
      </a>

      <UtilityBar showBrand />

      <main id="main-content" tabIndex={-1} className="mx-auto max-w-2xl px-4 py-10 sm:px-6 space-y-6">
        <SessionStatusBanner />
        <div className="space-y-6 rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8">
          <div className="space-y-2">
            <p className="type-caption font-bold text-primary">First sign-in consent</p>
            <h1 className="type-display text-ink">How Paracetamol uses your data</h1>
            <p className="max-w-[58ch] type-body text-muted">
              Welcome, {profile?.full_name || user?.email}. Before you continue, read these three
              plain-language points and tick both boxes if you agree.
            </p>
          </div>

          <div className="space-y-4">
            <section className="rounded-[20px] border border-border-subtle bg-canvas p-5 space-y-1.5">
              <h2 className="type-heading text-ink">1. What we store</h2>
              <p className="type-body text-ink">
                We store your account name and role, your health profile (blood group, allergies,
                conditions, weight, kidney and liver notes, emergency contact), saved medicines,
                daily dose logs, child profiles you add, family sharing choices, and doctor sharing
                requests. Front-page health chat messages are kept only in your browser session and
                are not stored in our database.
              </p>
            </section>

            <section className="rounded-[20px] border border-border-subtle bg-canvas p-5 space-y-1.5">
              <h2 className="type-heading text-ink">2. Who can see your data</h2>
              <p className="type-body text-ink">
                Only you can read or edit your records. Family members see only the specific items
                you turn on for them. Approved doctors see only the items you choose in a sharing
                request, read-only, after they accept, and only until it expires or you withdraw it.
                You can export or delete your data at any time from Privacy and data control.
              </p>
            </section>

            <section className="rounded-[20px] border border-border-subtle bg-canvas p-5 space-y-1.5">
              <h2 className="type-heading text-ink">3. Prescription scans and chat use AI</h2>
              <p className="type-body text-ink">
                If you upload a prescription photo or ask a health question on the front page, that
                image or message is sent through our server to an AI service (Google Gemini) to
                extract text or give general information. Fixed rules, never AI, decide medicine
                safety warnings.
              </p>
            </section>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="rounded-[20px] border border-danger-fg/30 bg-danger-bg p-4 type-caption font-bold text-danger-fg"
            >
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 border-t border-border-subtle pt-5">
            <fieldset className="space-y-3">
              <legend className="type-caption font-bold text-ink">
                Confirm both choices to continue
              </legend>

              <label className="flex min-h-[52px] cursor-pointer items-start gap-3 rounded-[18px] border border-border-subtle bg-canvas p-4">
                <input
                  type="checkbox"
                  checked={storageChecked}
                  onChange={(e) => setStorageChecked(e.target.checked)}
                  className="mt-1 h-5 w-5 shrink-0 accent-[#A84B2B]"
                />
                <span className="type-body text-ink">
                  I understand what Paracetamol stores and who can see my shared data.
                </span>
              </label>

              <label className="flex min-h-[52px] cursor-pointer items-start gap-3 rounded-[18px] border border-border-subtle bg-canvas p-4">
                <input
                  type="checkbox"
                  checked={aiChecked}
                  onChange={(e) => setAiChecked(e.target.checked)}
                  className="mt-1 h-5 w-5 shrink-0 accent-[#A84B2B]"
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
                className="inline-flex min-h-[56px] items-center justify-center rounded-full border border-border-subtle bg-canvas px-6 type-body font-bold text-ink hover:bg-subtle"
              >
                Sign out
              </button>
            </div>
          </form>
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
