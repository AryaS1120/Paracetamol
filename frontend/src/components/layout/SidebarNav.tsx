import { Link, NavLink } from 'react-router-dom';
import { PRIMARY_NAV_ITEMS } from './navItems';
import { useAppSettings } from '../../context/AppSettingsContext';

export function SidebarNav() {
  const { isGuestDemo } = useAppSettings();

  return (
    <aside
      aria-label="Main navigation"
      className="hidden print:hidden md:flex md:w-64 md:shrink-0 md:flex-col md:border-r md:border-border-subtle md:bg-card"
    >
      <div className="flex h-full flex-col p-5">
        <Link
          to="/"
          className="inline-flex min-h-[48px] items-center gap-2.5 rounded-2xl px-2 font-display text-2xl font-semibold text-ink no-underline"
        >
          <span
            className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-base font-bold text-on-primary"
            aria-hidden="true"
          >
            P
          </span>
          <span>Paracetamol</span>
        </Link>

        {isGuestDemo && (
          <div className="mt-3 rounded-2xl border border-caution-fg/20 bg-caution-bg px-3.5 py-2 text-xs font-bold text-caution-fg">
            Demo data active
          </div>
        )}

        <nav aria-label="Primary sections" className="mt-6 flex flex-1 flex-col gap-1.5">
          {PRIMARY_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              className={({ isActive }) =>
                [
                  'inline-flex min-h-[52px] items-center gap-3 rounded-2xl px-4 text-base font-bold no-underline transition-colors',
                  isActive
                    ? 'bg-primary text-on-primary'
                    : 'text-ink hover:bg-subtle',
                ].join(' ')
              }
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <p className="mt-6 border-t border-border-subtle pt-4 text-xs text-muted">
          Supports healthcare professionals. Never replaces your doctor or pharmacist.
        </p>
      </div>
    </aside>
  );
}
