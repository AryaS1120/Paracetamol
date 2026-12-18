import { Link } from 'react-router-dom';
import { UtilityBar } from '../components/layout/UtilityBar';
import { UtilitySheets } from '../components/layout/UtilitySheets';
import { useAppSettings } from '../context/AppSettingsContext';

const STEPS = [
  {
    number: '01',
    title: 'Add your medicines',
    description:
      'Type a medicine name, speak it, or scan a prescription. You always check and confirm each detail before saving.',
  },
  {
    number: '02',
    title: 'Check with fixed rules',
    description:
      'Fixed medical rules check for clashes, duplicate ingredients, and allergies. If a medicine is unknown, we show grey rather than guessing.',
  },
  {
    number: '03',
    title: 'Follow a calm day path',
    description:
      'See morning to night doses in plain language, tap I took it in one step, and let a family member know if a dose is missed.',
  },
];

export function LandingPage() {
  const { enterGuestDemo, announcement } = useAppSettings();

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
                <Link
                  to="/app/today"
                  onClick={enterGuestDemo}
                  className="inline-flex min-h-[56px] items-center justify-center rounded-full border border-border-subtle bg-card px-7 type-body font-bold text-ink no-underline hover:bg-subtle"
                >
                  Sign in
                </Link>
              </div>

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

        {/* Alternating warm band: 3 numbered steps */}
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

        {/* Calm cream section: Privacy and safety boundaries */}
        <section
          aria-labelledby="privacy-heading"
          className="mx-auto mt-16 max-w-6xl px-4 sm:px-6 lg:mt-24"
        >
          <div className="grid gap-6 rounded-[28px] border border-border-subtle bg-card p-6 sm:p-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <h2 id="privacy-heading" className="type-heading text-ink">
                Honest about privacy and limits
              </h2>
            </div>
            <div className="space-y-4 lg:col-span-7">
              <p className="max-w-[60ch] type-body text-muted">
                Paracetamol supports doctors and pharmacists and never replaces them. Fixed rules
                make every medicine safety check. When a medicine is not in our checked list, we
                mark it grey so you know to ask a professional.
              </p>
              <p className="max-w-[60ch] type-caption text-muted">
                Designed with India&apos;s DPDP Act in mind. You choose what to share with family
                members or doctors, and you can export or remove your data at any time.
              </p>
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
