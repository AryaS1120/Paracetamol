import { Link } from 'react-router-dom';

export function StepPlaceholderPage({
  title,
  stepLabel,
  summary,
}: {
  title: string;
  stepLabel: string;
  summary: string;
}) {
  return (
    <section className="space-y-5">
      <span className="inline-flex items-center rounded-full bg-unknown-bg px-3.5 py-1.5 type-caption font-bold text-unknown-fg">
        {stepLabel}
      </span>
      <h1 className="type-display text-ink">{title}</h1>
      <div className="rounded-[28px] border border-border-subtle bg-card p-6">
        <p className="max-w-[60ch] type-body text-muted">{summary}</p>
      </div>
    </section>
  );
}

export function AllStubPage() {
  return (
    <section className="space-y-8">
      <div>
        <h1 className="type-display text-ink">All features</h1>
        <p className="mt-2 max-w-[60ch] type-body text-muted">
          Every tool in one clear place, never hidden behind menus.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-12">
        <Link
          to="/app/profile"
          className="flex min-h-[120px] flex-col justify-between rounded-[28px] border border-border-subtle bg-card p-6 no-underline hover:bg-subtle lg:col-span-7"
        >
          <h2 className="type-heading text-ink">My health profile</h2>
          <p className="mt-2 max-w-[52ch] type-body text-muted">
            Blood group, allergies, conditions, weight, kidney and liver notes, and emergency contact.
          </p>
        </Link>

        <Link
          to="/app/card"
          className="flex min-h-[120px] flex-col justify-between rounded-[28px] border border-danger-fg/30 bg-danger-bg p-6 no-underline hover:opacity-95 lg:col-span-5"
        >
          <h2 className="type-heading text-danger-fg">Emergency health card</h2>
          <p className="mt-2 max-w-[42ch] type-body text-ink">
            One-page summary with allergies, current medicines, and a Print button.
          </p>
        </Link>
      </div>

      <div className="rounded-[28px] border border-border-subtle bg-subtle p-6 space-y-2">
        <span className="inline-flex items-center rounded-full bg-unknown-bg px-3 py-1 type-caption font-bold text-unknown-fg">
          Step 4 next
        </span>
        <p className="max-w-[60ch] type-body text-muted">
          The remaining grouped feature tiles and live search bar will be added in Step 4.
        </p>
      </div>
    </section>
  );
}
