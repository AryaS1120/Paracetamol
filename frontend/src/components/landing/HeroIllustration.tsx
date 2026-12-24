import { useEffect, useState } from 'react';
import { ArrowRight, Check, Clock, Pill } from 'lucide-react';
import { Link } from 'react-router-dom';
import { PageListenBar } from '../layout/PageListenBar';
import { UndoToast } from '../ui/UndoToast';

interface HeroSectionProps {
  onEnterGuestDemo: () => void;
}

export function HeroIllustration({ onEnterGuestDemo }: HeroSectionProps) {
  const [photoUnavailable, setPhotoUnavailable] = useState(false);
  // Demo-only state for the hero Dolo 650 preview card. Never writes real data.
  const [demoTaken, setDemoTaken] = useState(false);
  const [showDemoToast, setShowDemoToast] = useState(false);

  // Auto-reset the demo card after ~6 seconds so visitors can replay it cleanly
  useEffect(() => {
    if (!demoTaken) return;
    const resetTimer = window.setTimeout(() => {
      setDemoTaken(false);
    }, 6000);
    return () => window.clearTimeout(resetTimer);
  }, [demoTaken]);

  const handleDemoTake = () => {
    if (demoTaken) return;
    setDemoTaken(true);
    setShowDemoToast(true);
  };

  const handleDemoUndo = () => {
    setDemoTaken(false);
    setShowDemoToast(false);
  };

  return (
    <section
      aria-label="Paracetamol overview"
      className="group hero-fallback-gradient relative w-full overflow-hidden border-b border-border-subtle"
    >
      {/* Full-width bright softly blurred real family photo across the whole hero (blur 7px on image only, no white mask, no dark overlay). Falls back to mint-to-teal gradient if file is missing. */}
      {!photoUnavailable && (
        <img
          src="/images/hero-family.jpg"
          alt="Four members of an Indian family standing together in front of carved stone arches: a grandmother in a teal sari, a grandfather in a pale blue shirt, a smiling mother, and a young girl"
          width={1920}
          height={1280}
          onError={() => setPhotoUnavailable(true)}
          className="landing-img-zoom absolute inset-0 block h-full w-full scale-[1.04] object-cover object-[center_28%] blur-[6px] md:blur-[7px]"
        />
      )}

      {/* Phone: frosted panel overlaps the lower part of the full-bleed blurred photo. Desktop: unchanged (>= 768px). */}
      <div
        className={[
          'relative z-10 mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:min-h-[680px] lg:pb-24',
          photoUnavailable
            ? 'pt-[clamp(120px,13vw,140px)]'
            : 'pt-[clamp(88px,26vw,140px)] md:pt-[clamp(124px,12.5vw,140px)]',
        ].join(' ')}
      >
        <div className="grid items-center gap-8 md:gap-10 lg:grid-cols-12">
          <div className="hero-frosted-panel max-w-[580px] space-y-4 p-4 text-left sm:p-8 md:space-y-5 md:p-9 lg:col-span-7">
            <PageListenBar compact />

            <div className="inline-flex items-center gap-2.5 text-[0.78rem] font-bold uppercase tracking-[0.14em] text-accent-frost">
              <span>Family medicine safety</span>
              <svg
                width="28"
                height="14"
                viewBox="0 0 28 14"
                fill="none"
                aria-hidden="true"
                className="shrink-0 text-accent-frost"
              >
                <path
                  d="M1 8.5C8 6.5 16 6 25 6.5M20.5 2.5C22.5 4.2 24.5 5.4 26 6.5C24 7.8 22 9.4 20.2 11.5"
                  stroke="currentColor"
                  strokeWidth="1.75"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </div>

            <h1 className="landing-hero-title">
              What do I take{' '}
              <em className="italic text-accent-frost">now?</em>
            </h1>

            <p className="max-w-[46ch] type-body text-ink">
              Paracetamol checks your family&rsquo;s medicines, reminds you on time, and shows a
              caregiver when a dose is missed.
            </p>

            <div className="flex flex-col gap-2.5 pt-1 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3">
              <Link
                to="/app/today"
                onClick={onEnterGuestDemo}
                className="inline-flex min-h-[52px] w-full items-center justify-between gap-2.5 rounded-full bg-primary py-1.5 pl-6 pr-2 type-body font-bold text-on-primary no-underline transition-colors hover:bg-primary-hover sm:min-h-[56px] sm:w-auto sm:justify-center sm:gap-3 sm:py-2 sm:pl-7 sm:pr-2.5"
              >
                <span>Try the demo</span>
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/18 text-on-primary sm:h-9 sm:w-9"
                  aria-hidden="true"
                >
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>

              <Link
                to="/auth"
                className="inline-flex min-h-[52px] w-full items-center justify-between gap-2.5 rounded-full border border-border-subtle bg-card py-1.5 pl-6 pr-2 type-body font-bold text-ink no-underline transition-colors hover:bg-subtle sm:min-h-[56px] sm:w-auto sm:justify-center sm:gap-3 sm:py-2 sm:pl-7 sm:pr-2.5"
              >
                <span>Sign in</span>
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-subtle text-accent-text sm:h-9 sm:w-9"
                  aria-hidden="true"
                >
                  <ArrowRight className="h-4 w-4" />
                </span>
              </Link>
            </div>

            <p className="type-caption font-bold text-ink">
              Try sample data with no sign-up.
            </p>
          </div>

          {/* Crisp, interactive Today screen demo phone mockup (never writes real data, resets after ~6s) */}
          <div className="flex justify-center lg:col-span-5 lg:justify-end">
            <div
              aria-label="Preview of Today screen showing Aaji's next dose"
              className="w-full max-w-[324px] rounded-[34px] border border-border-subtle bg-card p-5 text-left shadow-[0_20px_50px_rgba(14,42,47,0.14)]"
            >
              <div className="flex items-center justify-between border-b border-border-subtle pb-3">
                <div>
                  <p className="text-[12px] font-bold uppercase tracking-[0.08em] text-accent-text">
                    Today · Example
                  </p>
                  <p className="mt-0.5 font-display text-[1.25rem] font-normal text-ink">
                    Sunita (Aaji)
                  </p>
                </div>
                <span className="inline-flex items-center rounded-full bg-subtle px-2.5 py-1 text-[12px] font-bold text-ink">
                  1:15 PM
                </span>
              </div>

              {/* Dolo 650 demo card: switches to muted lighter surface when done (text colour unchanged for >= 4.5:1 contrast, never lowers opacity) */}
              <div
                className={[
                  'mt-4 space-y-3 rounded-[22px] border p-4 transition-colors duration-300 ease-[cubic-bezier(0.25,1,0.5,1)]',
                  demoTaken
                    ? 'border-border-subtle bg-card'
                    : 'border-border-subtle bg-subtle',
                ].join(' ')}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[12px] font-bold text-accent-text">
                    <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{demoTaken ? 'Logged at 1:30 PM' : 'Next at 1:30 PM'}</span>
                  </span>
                  <span
                    className={[
                      'h-2.5 w-2.5 rounded-full transition-colors duration-300',
                      demoTaken ? 'bg-sea-green' : 'bg-soft-blue',
                    ].join(' ')}
                    aria-hidden="true"
                  />
                </div>

                <div className="flex items-center gap-3">
                  <span
                    className={[
                      'flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] transition-colors duration-300',
                      demoTaken
                        ? 'hero-pill-pulse bg-[#E3F4EE] text-ink'
                        : 'bg-card text-accent-text',
                    ].join(' ')}
                    aria-hidden="true"
                  >
                    {demoTaken ? <Check className="h-5 w-5" /> : <Pill className="h-5 w-5" />}
                  </span>
                  <div className="min-w-0">
                    <p className="type-body font-bold text-ink">Dolo 650</p>
                    <p className="text-[13px] text-muted">After lunch, if knee aches</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDemoTake}
                  aria-pressed={demoTaken}
                  className={[
                    'hero-demo-take-btn flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full py-2.5 text-[14px] font-bold transition-[transform,background-color,border-color] duration-200 ease-[cubic-bezier(0.25,1,0.5,1)]',
                    demoTaken
                      ? 'border border-sea-green bg-[#E3F4EE] text-ink'
                      : 'bg-primary text-on-primary hover:scale-[1.02] hover:bg-primary-hover active:scale-95',
                  ].join(' ')}
                >
                  {demoTaken && <Check className="h-4 w-4 shrink-0" aria-hidden="true" />}
                  <span>{demoTaken ? 'Taken' : 'I took it'}</span>
                </button>
              </div>

              <ul className="mt-4 space-y-2">
                <li className="flex items-center justify-between rounded-[14px] border border-border-subtle bg-card px-3 py-2.5">
                  <div>
                    <p className="text-[14px] font-bold text-ink">Amlodipine 5 mg</p>
                    <p className="text-[12px] text-muted">8:00 AM · After breakfast</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8E6] bg-card px-2.5 py-1 text-[11.5px] font-semibold text-[#102B2C]">
                    <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#067647]" aria-hidden="true" />
                    <span>Taken</span>
                  </span>
                </li>

                {/* Warfarin 2 mg: soft highlight entrance when Dolo 650 is marked taken */}
                <li
                  data-highlighted={demoTaken ? 'true' : 'false'}
                  className={[
                    'hero-next-med-row flex items-center justify-between rounded-[14px] border px-3 py-2.5 transition-[transform,background-color,border-color,box-shadow] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)]',
                    demoTaken
                      ? 'border-[#087F83]/45 bg-[#F8FCFA] shadow-[0_8px_22px_rgba(14,124,134,0.12)]'
                      : 'border-[#E2E8E6] bg-card',
                  ].join(' ')}
                >
                  <div>
                    <p className="text-[14px] font-bold text-ink">Warfarin 2 mg</p>
                    <p className="text-[12px] text-muted">9:00 PM · Same time nightly</p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E2E8E6] bg-card px-2.5 py-1 text-[11.5px] font-semibold text-[#102B2C] transition-colors duration-300">
                    <span
                      className={[
                        'h-1.5 w-1.5 shrink-0 rounded-full',
                        demoTaken ? 'bg-[#087F83]' : 'bg-[#667085]',
                      ].join(' ')}
                      aria-hidden="true"
                    />
                    <span>{demoTaken ? 'Next up' : 'Later'}</span>
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Compact bottom-centre Undo toast when "I took it" is tapped on the demo card */}
      {showDemoToast && (
        <UndoToast
          message="Dose logged: Dolo 650"
          undoLabel="Undo"
          onUndo={handleDemoUndo}
          onDismiss={() => setShowDemoToast(false)}
          durationMs={8000}
          showProgress
          positionClass="bottom-6 left-1/2 w-[min(420px,calc(100vw-2rem))] -translate-x-1/2"
        />
      )}
    </section>
  );
}
