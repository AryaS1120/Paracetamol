import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { useAppSettings } from '../context/AppSettingsContext';

type FeatureGroupId = 'daily' | 'safety' | 'family' | 'about';

interface FeatureTile {
  id: string;
  group: FeatureGroupId;
  title: string;
  description: string;
  to?: string;
  action?: 'emergency';
  status: 'ready' | 'later';
}

const GROUPS: { id: FeatureGroupId; title: string; subtitle: string }[] = [
  {
    id: 'daily',
    title: 'Daily Care',
    subtitle: 'Day path, medicines, trackers, and routine reminders.',
  },
  {
    id: 'safety',
    title: 'Safety and Records',
    subtitle: 'Health profile, emergency card, safety checks, and reports.',
  },
  {
    id: 'family',
    title: 'Family and Doctors',
    subtitle: 'Caregivers, emergency numbers, doctors, and visits.',
  },
  {
    id: 'about',
    title: 'About and Testing',
    subtitle: 'Test results, data privacy, sources, limitations, and offline access.',
  },
];

const FEATURE_TILES: FeatureTile[] = [
  // Daily Care
  {
    id: 'today',
    group: 'daily',
    title: "Today's medicines",
    description: 'Morning to night day path, next dose, and one-tap Undo.',
    to: '/app/today',
    status: 'ready',
  },
  {
    id: 'medicines',
    group: 'daily',
    title: 'My medicines',
    description: 'Add a medicine by typing with a confirm step and resolved ingredient.',
    to: '/app/medicines',
    status: 'ready',
  },
  {
    id: 'trackers',
    group: 'daily',
    title: 'Health trackers',
    description: 'Log blood pressure, sugar, weight, heart rate, and temperature.',
    status: 'later',
  },
  {
    id: 'refills',
    group: 'daily',
    title: 'Refill reminders',
    description: 'Get a gentle nudge before a regular medicine runs low.',
    status: 'later',
  },
  {
    id: 'calendar',
    group: 'daily',
    title: 'Calendar export',
    description: 'Download doses as a recurring .ics calendar file.',
    to: '/app/reports#calendar-export',
    status: 'ready',
  },

  // Safety and Records
  {
    id: 'profile',
    group: 'safety',
    title: 'My health profile',
    description: 'Blood group, allergies, conditions, weight, kidney and liver notes.',
    to: '/app/profile',
    status: 'ready',
  },
  {
    id: 'card',
    group: 'safety',
    title: 'Emergency health card',
    description: 'One-page emergency summary with allergies, medicines, and Print.',
    to: '/app/card',
    status: 'ready',
  },
  {
    id: 'safety',
    group: 'safety',
    title: 'Safety warnings',
    description: 'Fixed-rule checks for clashes, duplicate ingredients, and allergies.',
    to: '/app/safety',
    status: 'ready',
  },
  {
    id: 'scan',
    group: 'safety',
    title: 'Prescription scan',
    description: 'Read a prescription photo, confirm every field, and run fixed safety checks.',
    to: '/app/scan',
    status: 'ready',
  },
  {
    id: 'labs',
    group: 'safety',
    title: 'Lab report explainer',
    description: 'Plain-language notes after you verify each extracted value.',
    status: 'later',
  },
  {
    id: 'reports',
    group: 'safety',
    title: 'Weekly report and doctor PDF',
    description: 'Printable one-page doctor summary, 7-day chart, CSV, and .ics calendar export.',
    to: '/app/reports',
    status: 'ready',
  },
  {
    id: 'records',
    group: 'safety',
    title: 'Digital medical records',
    description: 'Store past prescriptions, lab files, and medicine history.',
    status: 'later',
  },
  {
    id: 'insurance',
    group: 'safety',
    title: 'Insurance tracker',
    description: 'Keep policy details, claim notes, and official scheme links.',
    status: 'later',
  },

  // Family and Doctors
  {
    id: 'emergency',
    group: 'family',
    title: 'Emergency help (112 and 108)',
    description: 'Two-step confirm call buttons and quick link to your card.',
    action: 'emergency',
    status: 'ready',
  },
  {
    id: 'family',
    group: 'family',
    title: 'Family and caregivers',
    description: 'Today doses per person, missed-dose alerts, fast-forward clock, and weekly summary.',
    to: '/app/family',
    status: 'ready',
  },
  {
    id: 'doctors',
    group: 'family',
    title: 'Doctor directory',
    description: 'Search approved doctors by name, speciality, city, and language, and share selected data.',
    to: '/app/doctors',
    status: 'ready',
  },
  {
    id: 'appointments',
    group: 'family',
    title: 'Appointments and online visits',
    description:
      'Book clinic, Jitsi online, or follow-up slots with approved real doctors, with reminders and .ics export.',
    to: '/app/appointments',
    status: 'ready',
  },
  {
    id: 'chat',
    group: 'family',
    title: 'Medicine question helper',
    description: 'Plain-language medicine guidance that never diagnoses or prescribes.',
    status: 'later',
  },

  // About and Testing
  {
    id: 'testing',
    group: 'about',
    title: 'How we tested',
    description: 'Live test cases, precision, recall, false greens, and clear limits.',
    to: '/app/testing',
    status: 'ready',
  },
  {
    id: 'privacy',
    group: 'about',
    title: 'Privacy and data control',
    description: 'Consent record, doctor view log, export JSON, and delete my data.',
    to: '/app/privacy',
    status: 'ready',
  },
  {
    id: 'sources',
    group: 'about',
    title: 'Safety rules and sources',
    description: 'How fixed rules check medicines and why unknown drugs show grey.',
    status: 'later',
  },
  {
    id: 'offline',
    group: 'about',
    title: 'Reminders and offline',
    description:
      'Browser dose notifications, WhatsApp/SMS caregiver links, and offline schedule and emergency card.',
    to: '/app/offline',
    status: 'ready',
  },
];

export function AllPage() {
  const { openEmergency } = useAppSettings();
  const [query, setQuery] = useState('');

  const trimmedQuery = query.trim().toLowerCase();

  const filteredGroups = useMemo(() => {
    return GROUPS.map((group) => {
      const tiles = FEATURE_TILES.filter((tile) => {
        if (tile.group !== group.id) return false;
        if (!trimmedQuery) return true;
        const haystack = `${tile.title} ${tile.description} ${group.title}`.toLowerCase();
        return haystack.includes(trimmedQuery);
      });
      return { ...group, tiles };
    }).filter((group) => group.tiles.length > 0);
  }, [trimmedQuery]);

  const totalMatches = filteredGroups.reduce((sum, g) => sum + g.tiles.length, 0);

  return (
    <div className="space-y-10">
      <div className="space-y-4">
        <div>
          <h1 className="type-display text-ink">All features</h1>
          <p className="mt-2 max-w-[60ch] type-body text-muted">
            Every tool in Paracetamol, grouped clearly so nothing is hidden.
          </p>
        </div>

        {/* Search box */}
        <div className="max-w-xl">
          <label htmlFor="all-search" className="block type-caption font-bold text-ink">
            Search features
          </label>
          <div className="relative mt-1.5 flex items-center">
            <Search
              className="pointer-events-none absolute left-4 h-5 w-5 text-muted"
              aria-hidden="true"
            />
            <input
              id="all-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search for profile, card, scan, doctors, or privacy"
              className="min-h-[52px] w-full rounded-[16px] border border-border-subtle bg-card pl-12 pr-24 type-body text-ink placeholder:text-muted"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2 inline-flex min-h-[40px] items-center gap-1 rounded-full border border-border-subtle bg-canvas px-3 type-caption font-bold text-ink hover:bg-subtle"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>
          {trimmedQuery && (
            <p className="mt-2 type-caption text-muted" role="status" aria-live="polite">
              Showing {totalMatches} {totalMatches === 1 ? 'feature' : 'features'} for &ldquo;
              {query.trim()}&rdquo;.
            </p>
          )}
        </div>
      </div>

      {filteredGroups.length === 0 ? (
        <section className="rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8 space-y-3">
          <h2 className="type-heading text-ink">No matching features</h2>
          <p className="max-w-[56ch] type-body text-muted">
            Try searching with simpler words like profile, card, medicines, family, or privacy.
          </p>
          <button
            type="button"
            onClick={() => setQuery('')}
            className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary px-5 type-caption font-bold text-on-primary hover:bg-primary-hover"
          >
            Show all features
          </button>
        </section>
      ) : (
        <div className="space-y-10">
          {filteredGroups.map((group) => (
            <section
              key={group.id}
              aria-labelledby={`group-${group.id}`}
              className="space-y-4"
            >
              <div>
                <h2 id={`group-${group.id}`} className="type-heading text-ink">
                  {group.title}
                </h2>
                <p className="mt-1 max-w-[60ch] type-caption text-muted">{group.subtitle}</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                {group.tiles.map((tile) => {
                  const badge =
                    tile.status === 'later' ? (
                      <span className="inline-flex self-start rounded-full bg-unknown-bg px-3 py-1 type-caption font-bold text-unknown-fg">
                        Coming in a later phase
                      </span>
                    ) : null;

                  const baseCardClass =
                    'flex min-h-[124px] flex-col justify-between gap-3 rounded-[28px] border border-border-subtle p-6 text-left transition-colors';

                  if (tile.action === 'emergency') {
                    return (
                      <button
                        key={tile.id}
                        type="button"
                        onClick={openEmergency}
                        className={`${baseCardClass} border-danger-fg/30 bg-danger-bg hover:opacity-95`}
                      >
                        <div className="space-y-1.5">
                          <h3 className="type-heading text-danger-fg">{tile.title}</h3>
                          <p className="max-w-[46ch] type-body text-ink">{tile.description}</p>
                        </div>
                        <span className="type-caption font-bold text-danger-fg">
                          Open Emergency sheet
                        </span>
                      </button>
                    );
                  }

                  if (tile.to) {
                    return (
                      <Link
                        key={tile.id}
                        to={tile.to}
                        className={`${baseCardClass} bg-card no-underline hover:bg-subtle`}
                      >
                        <div className="space-y-1.5">
                          <h3 className="type-heading text-ink">{tile.title}</h3>
                          <p className="max-w-[46ch] type-body text-muted">{tile.description}</p>
                        </div>
                        {badge}
                      </Link>
                    );
                  }

                  return (
                    <div
                      key={tile.id}
                      className={`${baseCardClass} bg-subtle/60`}
                    >
                      <div className="space-y-1.5">
                        <h3 className="type-heading text-ink">{tile.title}</h3>
                        <p className="max-w-[46ch] type-body text-muted">{tile.description}</p>
                      </div>
                      {badge}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
