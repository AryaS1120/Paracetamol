import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Globe, HelpCircle, LogOut, Search, User } from 'lucide-react';
import {
  DOCTOR_HOME_NAV_ITEM,
  DOCTOR_NAV_GROUPS,
  HOME_NAV_ITEM,
  NAV_GROUPS,
} from '../components/layout/navItems';
import { useAppSettings } from '../context/AppSettingsContext';
import { useAuth } from '../context/AuthContext';
import { useDemoFamily } from '../context/DemoFamilyContext';

export function AllPage() {
  const navigate = useNavigate();
  const { openLanguage, openHelp } = useAppSettings();
  const { user, role, isDoctorDemo, signOut } = useAuth();
  const { isSignedInMode } = useDemoFamily();
  const [query, setQuery] = useState('');

  const isDoctor = role === 'doctor';
  const homeNavItem = isDoctor ? DOCTOR_HOME_NAV_ITEM : HOME_NAV_ITEM;
  const groups = isDoctor ? DOCTOR_NAV_GROUPS : NAV_GROUPS;
  const profileTo = isDoctor ? '/doctor/profile' : '/app/profile';
  const showSignOut = (isSignedInMode && Boolean(user)) || (isDoctor && (Boolean(user) || isDoctorDemo));

  const trimmed = query.trim().toLowerCase();

  const filteredGroups = useMemo(() => {
    if (!trimmed) return groups;
    return groups
      .map((group) => ({
        ...group,
        items: group.items.filter(
          (item) =>
            item.label.toLowerCase().includes(trimmed) ||
            item.homeTitle.toLowerCase().includes(trimmed) ||
            item.description.toLowerCase().includes(trimmed) ||
            group.title.toLowerCase().includes(trimmed),
        ),
      }))
      .filter((group) => group.items.length > 0);
  }, [trimmed, groups]);

  const HomeIcon = homeNavItem.icon;

  return (
    <div className="space-y-6 pb-8">
      <header className="glass-card space-y-3 p-4 sm:p-6">
        <div className="flex items-center justify-between gap-2">
          <h1 className="type-display text-ink">All features</h1>
          <Link
            to={homeNavItem.to}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border-subtle bg-card px-3.5 type-caption font-bold text-ink no-underline hover:bg-subtle"
          >
            <HomeIcon className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
            <span>Home</span>
          </Link>
        </div>

        <div className="relative">
          <label htmlFor="all-features-search" className="sr-only">
            Search all features
          </label>
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted"
            aria-hidden="true"
          />
          <input
            id="all-features-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Find a feature"
            className="min-h-[48px] w-full rounded-[16px] border border-border-subtle bg-card pl-10 pr-4 type-body text-ink placeholder:text-muted"
          />
        </div>
      </header>

      {filteredGroups.length === 0 ? (
        <div className="glass-card p-4 text-center">
          <p className="type-body text-muted">No matching features found.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredGroups.map((group) => (
            <section key={group.id} aria-labelledby={`all-group-${group.id}`} className="space-y-3">
              <h2
                id={`all-group-${group.id}`}
                className="px-1 text-[0.8125rem] font-bold uppercase tracking-[0.06em] text-muted"
              >
                {group.title}
              </h2>

              <ul className="grid grid-cols-2 gap-3">
                {group.items.map(({ to, label, icon: Icon }) => (
                  <li key={to} className="min-w-0">
                    <Link
                      to={to}
                      className="glass-card flex min-h-[88px] w-full flex-col items-start justify-between gap-2 p-4 text-left no-underline transition-colors hover:bg-subtle/60"
                    >
                      <Icon className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
                      <span className="max-w-full text-[15px] font-bold leading-snug text-ink">
                        {label}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}

      {/* Account & settings footer section */}
      <section aria-labelledby="all-account-heading" className="space-y-3 border-t border-border-subtle pt-5">
        <h2
          id="all-account-heading"
          className="px-1 text-[0.8125rem] font-bold uppercase tracking-[0.06em] text-muted"
        >
          Account and settings
        </h2>

        <div className="grid grid-cols-2 gap-3">
          <Link
            to={profileTo}
            className="glass-card flex min-h-[56px] items-center gap-2.5 px-4 py-3 text-[15px] font-bold text-ink no-underline hover:bg-subtle/60"
          >
            <User className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <span>Profile</span>
          </Link>

          <button
            type="button"
            onClick={openLanguage}
            className="glass-card flex min-h-[56px] items-center gap-2.5 px-4 py-3 text-left text-[15px] font-bold text-ink hover:bg-subtle/60"
          >
            <Globe className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <span>Language</span>
          </button>

          <button
            type="button"
            onClick={openHelp}
            className="glass-card flex min-h-[56px] items-center gap-2.5 px-4 py-3 text-left text-[15px] font-bold text-ink hover:bg-subtle/60"
          >
            <HelpCircle className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
            <span>Help</span>
          </button>

          {showSignOut && (
            <button
              type="button"
              onClick={() => {
                void signOut().then(() => navigate('/', { replace: true }));
              }}
              className="glass-card flex min-h-[56px] items-center gap-2.5 px-4 py-3 text-left text-[15px] font-bold text-danger-fg hover:bg-danger-bg/40"
            >
              <LogOut className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{isDoctorDemo ? 'Exit demo' : 'Sign out'}</span>
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
