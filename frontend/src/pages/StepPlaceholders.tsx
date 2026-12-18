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
