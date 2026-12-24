import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, BookOpen, ExternalLink } from 'lucide-react';
import { useAppSettings } from '../context/AppSettingsContext';
import {
  EDUCATION_PAGES,
  EDUCATION_UI_LABELS,
  type EducationLanguage,
} from '../data/educationPages';

function resolveEduLang(appLang: string): EducationLanguage {
  if (appLang === 'hi' || appLang === 'mr') return appLang;
  return 'en';
}

export function EducationHubPage() {
  const { slug } = useParams<{ slug?: string }>();
  const { language } = useAppSettings();
  const [eduLang, setEduLang] = useState<EducationLanguage>(() => resolveEduLang(language));

  useEffect(() => {
    setEduLang(resolveEduLang(language));
  }, [language]);

  const ui = EDUCATION_UI_LABELS[eduLang];
  const selectedPage = slug ? EDUCATION_PAGES.find((p) => p.slug === slug) ?? null : null;

  return (
    <div className="space-y-8">
      {/* Header + EN/HI/MR toggle */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-display text-ink">{ui.hubTitle}</h1>
          <p className="mt-2 max-w-[62ch] type-body text-muted">{ui.hubSubtitle}</p>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Choose guide language"
        >
          {(
            [
              { code: 'en', label: 'English' },
              { code: 'hi', label: 'हिन्दी (Hindi)' },
              { code: 'mr', label: 'मराठी (Marathi)' },
            ] as { code: EducationLanguage; label: string }[]
          ).map((opt) => {
            const active = eduLang === opt.code;
            return (
              <button
                key={opt.code}
                type="button"
                onClick={() => setEduLang(opt.code)}
                aria-pressed={active}
                className={[
                  'min-h-[48px] rounded-full border px-4 type-caption font-bold',
                  active
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-border-subtle bg-card text-ink hover:bg-subtle',
                ].join(' ')}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Prominent Needs review + info-only notice */}
      <section
        aria-label="Clinical review status"
        className="flex items-start gap-3 rounded-[24px] border border-caution-fg/35 bg-caution-bg p-5 text-caution-fg"
      >
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
        <div className="space-y-1">
          <p className="type-caption font-bold uppercase tracking-wide">{ui.needsReviewBadge}</p>
          <p className="max-w-[66ch] type-caption text-ink">{ui.infoOnlyNote}</p>
        </div>
      </section>

      {selectedPage ? (
        /* Single article detail view */
        <article className="rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              to="/app/learn"
              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-ink no-underline hover:bg-subtle"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              <span>{ui.backToHub}</span>
            </Link>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-caution-fg/35 bg-caution-bg px-3.5 py-1 type-caption font-bold text-caution-fg">
              <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{ui.needsReviewBadge}</span>
            </span>
          </div>

          <header className="space-y-2">
            <h2 className="type-display text-ink">{selectedPage.content[eduLang].title}</h2>
            <p className="max-w-[62ch] type-body text-muted">
              {selectedPage.content[eduLang].summary}
            </p>
          </header>

          <ul className="space-y-3 border-t border-border-subtle pt-5">
            {selectedPage.content[eduLang].keyPoints.map((point, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-[18px] border border-border-subtle bg-canvas p-4"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary type-caption font-bold text-on-primary">
                  {idx + 1}
                </span>
                <p className="type-body text-ink">{point}</p>
              </li>
            ))}
          </ul>

          <div className="rounded-[20px] border border-border-subtle bg-subtle p-5 space-y-1.5">
            <h3 className="type-caption font-bold text-primary">{ui.askDoctorHeading}</h3>
            <p className="max-w-[64ch] type-body text-ink">
              {selectedPage.content[eduLang].whenToAskDoctor}
            </p>
          </div>

          <section aria-labelledby="article-sources-heading" className="border-t border-border-subtle pt-5 space-y-3">
            <h3 id="article-sources-heading" className="type-caption font-bold text-ink">
              {ui.sourcesHeading}
            </h3>
            <ul className="space-y-2">
              {selectedPage.sources.map((src) => (
                <li key={src.url}>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[48px] items-center gap-2 rounded-[16px] border border-border-subtle bg-canvas px-4 py-2 type-caption font-bold text-primary underline underline-offset-4 hover:bg-subtle"
                  >
                    <span>
                      [{src.organization}] {src.label}
                    </span>
                    <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
                  </a>
                </li>
              ))}
            </ul>
          </section>
        </article>
      ) : (
        /* 6-page hub index */
        <section aria-label="Health education guides" className="grid gap-4 md:grid-cols-2">
          {EDUCATION_PAGES.map((page, index) => {
            const copy = page.content[eduLang];
            return (
              <article
                key={page.slug}
                className="flex flex-col justify-between gap-4 rounded-[28px] border border-border-subtle bg-card p-6"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 type-caption font-bold text-primary">
                      <BookOpen className="h-4 w-4" aria-hidden="true" />
                      <span>Guide 0{index + 1}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full border border-caution-fg/35 bg-caution-bg px-3 py-0.5 type-caption font-bold text-caution-fg">
                      <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{ui.needsReviewBadge}</span>
                    </span>
                  </div>

                  <h2 className="type-heading text-ink">{copy.title}</h2>
                  <p className="type-body text-muted">{copy.summary}</p>
                </div>

                <div className="space-y-3 border-t border-border-subtle pt-4">
                  <p className="type-caption text-muted">
                    {ui.sourcesHeading}:{' '}
                    {page.sources.map((s) => s.organization).join(' · ')}
                  </p>
                  <Link
                    to={`/app/learn/${page.slug}`}
                    className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary px-5 type-caption font-bold text-on-primary no-underline hover:bg-primary-hover"
                  >
                    {ui.readPage}
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      )}
    </div>
  );
}
