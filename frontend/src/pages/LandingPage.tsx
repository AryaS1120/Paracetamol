import { useState, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { UtilityBar } from '../components/layout/UtilityBar';
import { UtilitySheets } from '../components/layout/UtilitySheets';
import { useAppSettings } from '../context/AppSettingsContext';

const STEPS = [
  {
    number: '01',
    title: 'Add',
    description:
      'Type a medicine name, speak it, or scan a prescription. You always check and confirm each detail before saving.',
  },
  {
    number: '02',
    title: 'Check',
    description:
      'Fixed medical rules check for clashes, duplicate ingredients, and allergies. If a medicine is unknown, we show grey rather than guessing.',
  },
  {
    number: '03',
    title: 'Remind',
    description:
      'Follow a calm morning-to-night day path, tap I took it in one step, and let a family member know if a dose is missed.',
  },
];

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
    previewNote: 'Red: Do not take together · Yellow: Check · Green: No known problem in our list · Grey: Could not check',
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
      'English plus nine Indian languages planned, keeping medicine names untranslated.',
      'Read-aloud button in the top bar on every screen.',
      'Children cannot edit or add medicines on their own profile.',
    ],
    previewLabel: 'Child view note',
    previewNote: 'Parent only — managed by a parent, with short sentences and no streak shame.',
  },
];

export function LandingPage() {
  const { enterGuestDemo, announcement } = useAppSettings();
  const [activeTabIndex, setActiveTabIndex] = useState(0);
  const [signInNoteOpen, setSignInNoteOpen] = useState(false);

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

      <UtilityBar showBrand />

      <main id="main-content" tabIndex={-1} className="pb-24">
        {/* Hero: solid cream text beside a large rounded photo card */}
        <section className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 lg:pt-16">
          <div className="grid items-center gap-8 lg:grid-cols-12 lg:gap-12">
            <div className="space-y-6 lg:col-span-7">
              <p className="type-caption font-bold text-primary">
                Medication safety for Indian families
              </p>

              <h1 className="type-display text-ink">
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
                <button
                  type="button"
                  onClick={() => setSignInNoteOpen((prev) => !prev)}
                  aria-expanded={signInNoteOpen}
                  className="inline-flex min-h-[56px] items-center justify-center rounded-full border border-border-subtle bg-card px-7 type-body font-bold text-ink hover:bg-subtle"
                >
                  Sign in
                </button>
              </div>

              {signInNoteOpen && (
                <div
                  role="status"
                  className="max-w-[56ch] rounded-[20px] border border-border-subtle bg-card p-4 type-caption text-muted"
                >
                  Sign-in with phone OTP, email, or Google opens in a later phase. Use{' '}
                  <Link to="/app/today" onClick={enterGuestDemo} className="font-bold text-primary underline">
                    Try the demo
                  </Link>{' '}
                  to explore the full guest family right away.
                </div>
              )}

              <p className="max-w-[56ch] type-caption text-muted">
                Guest demo opens in one tap with sample Pune family data. No sign-up needed.
              </p>
            </div>

            <div className="lg:col-span-5">
              <div className="flex aspect-[4/3] w-full flex-col items-center justify-center rounded-[28px] border border-border-subtle bg-subtle p-8 text-center">
                <p className="type-heading text-ink">Add licensed photo</p>
                <p className="mt-2 max-w-[34ch] type-caption text-muted">
                  Warm family scene at home with morning tea and a medicine organiser.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Alternating warm band: 3 numbered steps (01 Add, 02 Check, 03 Remind) */}
        <section
          aria-labelledby="how-it-works-heading"
          className="mt-16 border-y border-border-subtle bg-subtle py-16 lg:mt-24 lg:py-24"
        >
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="max-w-[56ch]">
              <h2 id="how-it-works-heading" className="type-display text-ink">
                Simple steps for daily care
              </h2>
              <p className="mt-3 type-body text-muted">
                Built for older adults, busy caregivers, and children using a parent-managed profile.
              </p>
            </div>

            <ol className="mt-10 grid gap-5 lg:grid-cols-12">
              {STEPS.map((step, index) => (
                <li
                  key={step.number}
                  className={[
                    'rounded-[28px] border border-border-subtle bg-card p-6 sm:p-7',
                    index === 0 ? 'lg:col-span-5' : index === 1 ? 'lg:col-span-4' : 'lg:col-span-3',
                  ].join(' ')}
                >
                  <p className="type-caption font-bold text-primary">{step.number}</p>
                  <h3 className="mt-3 type-heading text-ink">{step.title}</h3>
                  <p className="mt-2.5 max-w-[46ch] type-body text-muted">{step.description}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Tabbed feature section */}
        <section
          aria-labelledby="features-heading"
          className="mx-auto mt-16 max-w-6xl px-4 sm:px-6 lg:mt-24"
        >
          <div className="max-w-[56ch]">
            <h2 id="features-heading" className="type-display text-ink">
              What Paracetamol helps you do
            </h2>
            <p className="mt-3 type-body text-muted">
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
                      'min-h-[56px] w-full rounded-[20px] border px-5 py-3.5 text-left type-body font-bold transition-colors',
                      isSelected
                        ? 'border-primary bg-primary text-on-primary'
                        : 'border-border-subtle bg-card text-ink hover:bg-subtle',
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
              className="rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8 lg:col-span-8 space-y-6"
            >
              <div className="space-y-2.5">
                <h3 className="type-heading text-ink">{activeTab.heading}</h3>
                <p className="max-w-[60ch] type-body text-muted">{activeTab.summary}</p>
              </div>

              <ul className="space-y-2.5 border-t border-border-subtle pt-5">
                {activeTab.points.map((point) => (
                  <li key={point} className="max-w-[60ch] type-body text-ink">
                    • {point}
                  </li>
                ))}
              </ul>

              <div className="rounded-[20px] border border-border-subtle bg-subtle p-4">
                <p className="type-caption font-bold text-primary">{activeTab.previewLabel}</p>
                <p className="mt-1 max-w-[60ch] type-caption text-ink">{activeTab.previewNote}</p>
              </div>
            </div>
          </div>
        </section>

        {/* Privacy, safety disclaimer, and limitations */}
        <section
          aria-labelledby="privacy-heading"
          className="mx-auto mt-16 max-w-6xl px-4 sm:px-6 lg:mt-24"
        >
          <div className="grid gap-6 rounded-[28px] border border-border-subtle bg-subtle p-6 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-4 space-y-2">
              <h2 id="privacy-heading" className="type-heading text-ink">
                Privacy, safety disclaimer, and limits
              </h2>
              <p className="type-caption text-muted">
                Read how we handle medical safety and your family&apos;s data.
              </p>
            </div>

            <div className="grid gap-4 sm:grid-cols-3 lg:col-span-8">
              <div className="rounded-[20px] border border-border-subtle bg-card p-5 space-y-2">
                <h3 className="type-caption font-bold text-primary">Safety disclaimer</h3>
                <p className="type-caption text-muted">
                  Paracetamol supports doctors and pharmacists and never replaces them. Never stop
                  or change a prescribed medicine without speaking to your doctor.
                </p>
              </div>

              <div className="rounded-[20px] border border-border-subtle bg-card p-5 space-y-2">
                <h3 className="type-caption font-bold text-primary">Known limitations</h3>
                <p className="type-caption text-muted">
                  Fixed rules only cover checked drug lists. Unknown medicines show grey, scans need
                  manual confirmation, and this app is not an ambulance service.
                </p>
              </div>

              <div className="rounded-[20px] border border-border-subtle bg-card p-5 space-y-2">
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

      <UtilitySheets />
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}
