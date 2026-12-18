import { Link } from 'react-router-dom';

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
