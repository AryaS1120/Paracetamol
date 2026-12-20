import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { UtilityBar } from '../components/layout/UtilityBar';
import { UtilitySheets } from '../components/layout/UtilitySheets';
import { SiteFooter } from '../components/layout/SiteFooter';
import { HeroIllustration } from '../components/landing/HeroIllustration';
import { HealthChatbotSection } from '../components/landing/HealthChatbotSection';
import {
  AddMedicinesPreview,
  MedicineDriftAndChartBand,
  ReminderChipsPreview,
  SafetyCheckPreview,
} from '../components/landing/HowItWorksWidgets';
import { useAppSettings } from '../context/AppSettingsContext';

interface FeatureTab {
  id: string;
  label: string;
  heading: string;
  summary: string;
  points: string[];
  previewLabel: string;
  previewNote: string;
}

const FEATURE_TABS: FeatureTab[] = [
  {
    id: 'day-path',
    label: "Today's day path",
    heading: 'See what to take now in seconds',
    summary:
      'Morning, afternoon, evening, and night doses sit on one vertical path with pill pictures, meal notes, and a large I took it button.',
    points: [
      'Undo toast after taking, snoozing, or skipping a dose.',
      'Large 18px or 22px text that stays clear on small phones.',
      'Works without hunting through menus.',
    ],
    previewLabel: 'Day path preview',
    previewNote: '1:30 PM · Dolo 650 · After lunch, only if knee aches · I took it',
  },
  {
    id: 'safety-checks',
    label: 'Rule-based safety',
    heading: 'Fixed rules decide every warning',
    summary:
      'Every clash, duplicate brand check, and allergy warning comes from versioned medical rules, never from AI guesses.',
    points: [
      'Plain words like Medicines that clash, with What, Why, and What to do.',
      'Unknown medicines always show grey, never green.',
      'Indian brand names map to active ingredients (for example Crocin and Dolo 650).',
    ],
    previewLabel: 'Four honest states',
    previewNote:
      'Red: Do not take together · Yellow: Check · Green: No known problem in our list · Grey: Could not check',
  },
  {
    id: 'family-care',
    label: 'Family and caregivers',
    heading: 'Quiet alerts when someone misses a dose',
    summary:
      'Switch between family profiles in one tap, share only what each adult agrees to share, and keep an emergency card ready.',
    points: [
      'Caregivers see missed doses or risky additions.',
      'Emergency help for 112 and 108 works without sign-in.',
      'One-page printable Emergency health card.',
    ],
    previewLabel: 'Family sharing preview',
    previewNote: 'Aaji (68) · Rohan (41, Caregiver) · Aarav (10, Parent-managed)',
  },
  {
    id: 'every-age',
    label: 'Made for every age',
    heading: 'Calm for older adults and children',
    summary:
      'Designed for older readers with weak eyesight, Indian languages, and parent-managed child profiles without pressure or streaks.',
    points: [
      'English plus nine Indian languages available, keeping medicine names untranslated.',
      'Read-aloud button in the top bar and on each dose.',
      'Children cannot edit or add medicines on their own profile.',
    ],
    previewLabel: 'Child view note',
    previewNote: 'Parent only — managed by a parent, with short sentences and no streak shame.',
  },
];

function useRevealOnce<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    if (
      typeof window === 'undefined' ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
      !('IntersectionObserver' in window)
    ) {
      setVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.14 },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  return { ref, visible };
}

export function LandingPage() {
  const { enterGuestDemo, announcement } = useAppSettings();
  const [activeTabIndex, setActiveTabIndex] = useState(0);

  const stepsReveal = useRevealOnce<HTMLElement>();
  const chartReveal = useRevealOnce<HTMLDivElement>();
  const featuresReveal = useRevealOnce<HTMLElement>();
  const privacyReveal = useRevealOnce<HTMLElement>();

  const activeTab = FEATURE_TABS[activeTabIndex];

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
      event.preventDefault();
      setActiveTabIndex((index + 1) % FEATURE_TABS.length);
    } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
      event.preventDefault();
      setActiveTabIndex((index - 1 + FEATURE_TABS.length) % FEATURE_TABS.length);
    }
  };

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 type-caption font-bold text-on-primary"
      >
        Skip to main content
      </a>

      {/* Floating 65px rounded semi-opaque cream navbar with light blur — Landing only */}
      <UtilityBar showBrand variant="landing" />

      <main id="main-content" tabIndex={-1} className="pb-24">
        {/* Hero: text strictly on solid warm cream beside warm placeholder illustration */}
        <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:pt-16">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-6 lg:col-span-7">
              <p className="type-caption font-bold text-primary">
                Medication safety for Indian families
              </p>

              <h1 className="landing-hero-title">
                Every medicine, <em className="italic text-primary">safely</em> on time.
              </h1>

              <p className="max-w-[54ch] type-body text-muted">
                Know what to take now, whether it is safe with your other medicines, and who in
                your family knows if a dose is missed.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to="/app/today"
                  onClick={enterGuestDemo}
                  className="inline-flex min-h-[56px] items-center justify-center rounded-full bg-primary px-7 type-body font-bold text-on-primary no-underline hover:bg-primary-hover"
                >
                  Try the demo
                </Link>
                <Link
                  to="/auth"
                  className="inline-flex min-h-[56px] items-center justify-center rounded-full border border-ink/[0.1] bg-card px-7 type-body font-bold text-ink no-underline hover:bg-subtle"
                >
                  Sign in
                </Link>
              </div>

              <p className="max-w-[56ch] type-caption text-muted">
                Guest demo opens in one tap with sample Pune family data. No sign-up needed.
              </p>
            </div>

            <div className="lg:col-span-5">
              <HeroIllustration />
            </div>
          </div>
        </section>

        {/* Visible Landing-only health Q&A section (never mounted on /app/*) */}
        <HealthChatbotSection />

        {/* How it works: 3 numbered tinted-cream cards (01 Add, 02 Check, 03 Remind) */}
        <section
          ref={stepsReveal.ref}
          data-visible={stepsReveal.visible ? 'true' : 'false'}
          aria-labelledby="how-it-works-heading"
          className="landing-reveal mx-auto mt-20 max-w-6xl px-4 sm:px-6 lg:mt-28"
        >
          <div className="mx-auto max-w-[48ch] text-center">
            <h2 id="how-it-works-heading" className="landing-section-title">
              Safe care, made <em className="italic text-primary">simple</em>
            </h2>
            <p className="mt-4 type-body text-muted">
              Add your medicines, check them against fixed rules, and follow a calm daily schedule.
            </p>
          </div>

          <ol className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-3">
            {/* 01 Add */}
            <li className="flex min-w-0 flex-col justify-between overflow-hidden rounded-[28px] border border-ink/[0.06] bg-[#F5EEE1] p-6 text-center sm:p-8">
              <div>
                <p className="type-caption font-bold text-primary">01</p>
                <h3 className="mt-2 font-display text-[1.6rem] font-normal leading-tight tracking-[-0.02em] text-[#2A2B2F]">
                  Add
                </h3>
                <p className="mx-auto mt-2 max-w-[32ch] type-caption text-muted">
                  Confirm each medicine name and active ingredient.
                </p>
              </div>
              <AddMedicinesPreview />
            </li>

            {/* 02 Check */}
            <li className="flex min-w-0 flex-col justify-between overflow-hidden rounded-[28px] border border-ink/[0.06] bg-[#F5EEE1] p-6 text-center sm:p-8">
              <div>
                <p className="type-caption font-bold text-primary">02</p>
                <h3 className="mt-2 font-display text-[1.6rem] font-normal leading-tight tracking-[-0.02em] text-[#2A2B2F]">
                  Check
                </h3>
                <p className="mx-auto mt-2 max-w-[32ch] type-caption text-muted">
                  Fixed medical rules flag clashes; unknowns stay grey.
                </p>
              </div>
              <SafetyCheckPreview />
            </li>

            {/* 03 Remind */}
            <li className="flex min-w-0 flex-col justify-between overflow-hidden rounded-[28px] border border-ink/[0.06] bg-[#F5EEE1] p-6 text-center sm:p-8">
              <div>
                <p className="type-caption font-bold text-primary">03</p>
                <h3 className="mt-2 font-display text-[1.6rem] font-normal leading-tight tracking-[-0.02em] text-[#2A2B2F]">
                  Remind
                </h3>
                <p className="mx-auto mt-2 max-w-[32ch] type-caption text-muted">
                  One-tap Undo and caregiver alerts for missed doses.
                </p>
              </div>
              <ReminderChipsPreview />
            </li>
          </ol>

          {/* Drifting row of faint medicine & condition names + draw-once chart + Pause button */}
          <div ref={chartReveal.ref}>
            <MedicineDriftAndChartBand drawn={chartReveal.visible} />
          </div>
        </section>

        {/* Tabbed feature section */}
        <section
          ref={featuresReveal.ref}
          data-visible={featuresReveal.visible ? 'true' : 'false'}
          aria-labelledby="features-heading"
          className="landing-reveal mx-auto mt-20 max-w-6xl px-4 sm:px-6 lg:mt-28"
        >
          <div className="max-w-[56ch]">
            <h2 id="features-heading" className="landing-section-title">
              Know what to do <em className="italic text-primary">next</em>
            </h2>
            <p className="mt-4 type-body text-muted">
              Select a topic to see how daily doses, safety rules, and family alerts fit together.
            </p>
          </div>

          <div className="mt-10 grid gap-6 lg:grid-cols-12">
            <div
              role="tablist"
              aria-label="Paracetamol features"
              className="flex flex-col gap-2.5 lg:col-span-4"
            >
              {FEATURE_TABS.map((tab, index) => {
                const isSelected = index === activeTabIndex;
                return (
                  <button
                    key={tab.id}
                    id={`tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    aria-controls={`panel-${tab.id}`}
                    onClick={() => setActiveTabIndex(index)}
                    onKeyDown={(e) => handleTabKeyDown(e, index)}
                    className={[
                      'min-h-[56px] w-full rounded-full border px-5 py-3.5 text-left type-body font-bold transition-colors',
                      isSelected
                        ? 'border-primary bg-primary text-on-primary'
                        : 'border-ink/[0.06] bg-[#F5EEE1] text-ink hover:bg-[#ECE3D5]',
                    ].join(' ')}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            <div
              id={`panel-${activeTab.id}`}
              role="tabpanel"
              aria-labelledby={`tab-${activeTab.id}`}
              className="space-y-6 rounded-[28px] border border-ink/[0.06] bg-[#F5EEE1] p-6 sm:p-8 lg:col-span-8"
            >
              <div className="space-y-2.5">
                <h3 className="type-heading text-[#2A2B2F]">{activeTab.heading}</h3>
                <p className="max-w-[60ch] type-body text-muted">{activeTab.summary}</p>
              </div>

              <ul className="space-y-2.5 border-t border-ink/[0.08] pt-5">
                {activeTab.points.map((point) => (
                  <li key={point} className="max-w-[60ch] type-body text-ink">
                    • {point}
                  </li>
                ))}
              </ul>

              <div className="rounded-[20px] border border-ink/[0.07] bg-card p-4">
                <p className="type-caption font-bold text-primary">{activeTab.previewLabel}</p>
                <p className="mt-1 max-w-[60ch] type-caption text-ink">{activeTab.previewNote}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy, safety disclaimer, and limitations */}
        <section
          ref={privacyReveal.ref}
          data-visible={privacyReveal.visible ? 'true' : 'false'}
          aria-labelledby="privacy-heading"
          className="landing-reveal mx-auto mt-20 max-w-6xl px-4 sm:px-6 lg:mt-28"
        >
          <div className="grid gap-6 rounded-[28px] border border-ink/[0.06] bg-[#F5EEE1] p-6 sm:p-10 lg:grid-cols-12">
            <div className="space-y-2 lg:col-span-4">
              <h2 id="privacy-heading" className="type-heading text-[#2A2B2F]">
                Honest about safety and <em className="italic text-primary">limits</em>
              </h2>
              <p className="type-caption text-muted">
                Read how we handle medical safety and your family&apos;s data.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-8">
              <div className="space-y-2 rounded-[20px] border border-ink/[0.07] bg-card p-5">
                <h3 className="type-caption font-bold text-primary">Safety disclaimer</h3>
                <p className="type-caption text-muted">
                  Paracetamol supports doctors and pharmacists and never replaces them. Never stop
                  or change a prescribed medicine without speaking to your doctor.
                </p>
              </div>

              <div className="space-y-2 rounded-[20px] border border-ink/[0.07] bg-card p-5">
                <h3 className="type-caption font-bold text-primary">Known limitations</h3>
                <p className="type-caption text-muted">
                  Fixed rules only cover checked drug lists. Unknown medicines show grey, scans need
                  manual confirmation, and this app is not an ambulance service.
                </p>
              </div>

              <div className="space-y-2 rounded-[20px] border border-ink/[0.07] bg-card p-5">
                <h3 className="type-caption font-bold text-primary">Privacy</h3>
                <p className="type-caption text-muted">
                  Designed with India&apos;s DPDP Act in mind. You choose what to share with family
                  or doctors, and you can export or delete your data.
                </p>
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />
      <UtilitySheets />
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}
