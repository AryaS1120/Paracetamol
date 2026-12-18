import { Link } from 'react-router-dom';
import { AlertTriangle, Check, HelpCircle, ShieldAlert } from 'lucide-react';

export function MedicinesPlaceholderPage() {
  return (
    <section aria-labelledby="medicines-heading" className="space-y-8">
      <div className="space-y-2">
        <span className="inline-flex items-center rounded-full bg-unknown-bg px-3.5 py-1.5 type-caption font-bold text-unknown-fg">
          Coming in Phase 2
        </span>
        <h1 id="medicines-heading" className="type-display text-ink">
          My medicines
        </h1>
        <p className="max-w-[60ch] type-body text-muted">
          Add medicines by typing, voice, or prescription photo, with a confirm screen before saving.
        </p>
      </div>

      <div className="rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8 space-y-5">
        <h2 className="type-heading text-ink">What arrives here next</h2>
        <ul className="space-y-2.5 max-w-[60ch] type-body text-muted">
          <li>• Brand-to-ingredient matching for Indian medicines (for example Crocin and Dolo 650).</li>
          <li>• Schedule times and food instructions linked to your Today day path.</li>
          <li>• Confirmation step whenever a scanned prescription is unclear.</li>
        </ul>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/app/today"
            className="inline-flex min-h-[56px] items-center justify-center rounded-full bg-primary px-6 type-body font-bold text-on-primary no-underline hover:bg-primary-hover"
          >
            Back to Today
          </Link>
          <Link
            to="/app/profile"
            className="inline-flex min-h-[56px] items-center justify-center rounded-full border border-border-subtle bg-canvas px-6 type-body font-bold text-ink no-underline hover:bg-subtle"
          >
            View my health profile
          </Link>
        </div>
      </div>
    </section>
  );
}

export function SafetyPlaceholderPage() {
  return (
    <section aria-labelledby="safety-heading" className="space-y-8">
      <div className="space-y-2">
        <span className="inline-flex items-center rounded-full bg-unknown-bg px-3.5 py-1.5 type-caption font-bold text-unknown-fg">
          Coming in Phase 2
        </span>
        <h1 id="safety-heading" className="type-display text-ink">
          Safety warnings
        </h1>
        <p className="max-w-[60ch] type-body text-muted">
          Fixed medical rules check for clashes, duplicate ingredients, allergies, and conditions. AI
          never decides whether a medicine is safe.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-[28px] border border-danger-fg/30 bg-danger-bg p-5 space-y-1.5">
          <p className="flex items-center gap-2 type-body font-bold text-danger-fg">
            <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Red — Do not take together</span>
          </p>
          <p className="type-caption text-ink">
            Speak to your doctor or pharmacist before taking these medicines together.
          </p>
        </div>

        <div className="rounded-[28px] border border-caution-fg/30 bg-caution-bg p-5 space-y-1.5">
          <p className="flex items-center gap-2 type-body font-bold text-caution-fg">
            <AlertTriangle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Yellow — Check first</span>
          </p>
          <p className="type-caption text-ink">
            Needs timing advice, food guidance, or a quick check with your pharmacist.
          </p>
        </div>

        <div className="rounded-[28px] border border-safe-fg/30 bg-safe-bg p-5 space-y-1.5">
          <p className="flex items-center gap-2 type-body font-bold text-safe-fg">
            <Check className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Green — No known problem found</span>
          </p>
          <p className="type-caption text-ink">
            No known problem found in our checked list. Always keep your doctor informed.
          </p>
        </div>

        <div className="rounded-[28px] border border-unknown-fg/25 bg-unknown-bg p-5 space-y-1.5">
          <p className="flex items-center gap-2 type-body font-bold text-unknown-fg">
            <HelpCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>Grey — Could not check</span>
          </p>
          <p className="type-caption text-ink">
            Unknown or missing medicine data always stays grey and never shows green.
          </p>
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        <Link
          to="/app/today"
          className="inline-flex min-h-[56px] items-center justify-center rounded-full bg-primary px-6 type-body font-bold text-on-primary no-underline hover:bg-primary-hover"
        >
          Back to Today
        </Link>
        <Link
          to="/app/all"
          className="inline-flex min-h-[56px] items-center justify-center rounded-full border border-border-subtle bg-card px-6 type-body font-bold text-ink no-underline hover:bg-subtle"
        >
          Open All features
        </Link>
      </div>
    </section>
  );
}

export function FamilyPlaceholderPage() {
  return (
    <section aria-labelledby="family-heading" className="space-y-8">
      <div className="space-y-2">
        <span className="inline-flex items-center rounded-full bg-unknown-bg px-3.5 py-1.5 type-caption font-bold text-unknown-fg">
          Coming in Phase 3
        </span>
        <h1 id="family-heading" className="type-display text-ink">
          Family and caregivers
        </h1>
        <p className="max-w-[60ch] type-body text-muted">
          See missed-dose alerts, manage sharing permissions for each adult, and oversee child
          profiles from one calm screen.
        </p>
      </div>

      <div className="rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8 space-y-5">
        <h2 className="type-heading text-ink">What arrives here next</h2>
        <ul className="space-y-2.5 max-w-[60ch] type-body text-muted">
          <li>• Caregiver alert escalation when a scheduled dose is missed or a risky medicine is added.</li>
          <li>• Expiring family invite codes where each adult chooses what to share.</li>
          <li>• Parent controls for under-18 profiles such as Aarav.</li>
        </ul>
        <div className="flex flex-wrap gap-3 pt-2">
          <Link
            to="/app/profile"
            className="inline-flex min-h-[56px] items-center justify-center rounded-full bg-primary px-6 type-body font-bold text-on-primary no-underline hover:bg-primary-hover"
          >
            View my health profile
          </Link>
          <Link
            to="/app/card"
            className="inline-flex min-h-[56px] items-center justify-center rounded-full border border-border-subtle bg-canvas px-6 type-body font-bold text-ink no-underline hover:bg-subtle"
          >
            Open Emergency card
          </Link>
        </div>
      </div>
    </section>
  );
}
