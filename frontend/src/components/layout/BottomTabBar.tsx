import { NavLink } from 'react-router-dom';
import { PRIMARY_NAV_ITEMS } from './navItems';

export function BottomTabBar() {
  return (
    <nav
      aria-label="Primary sections"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-card md:hidden print:hidden"
    >
      <ul className="mx-auto grid max-w-xl grid-cols-5 px-1.5 py-1.5">
        {PRIMARY_NAV_ITEMS.map(({ to, label, icon: Icon }) => (
          <li key={to}>
            <NavLink
              to={to}
              className={({ isActive }) =>
                [
                  'flex min-h-[56px] flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 text-center type-caption font-bold leading-tight no-underline transition-colors',
                  isActive
                    ? 'bg-primary text-on-primary'
                    : 'text-ink hover:bg-subtle',
                ].join(' ')
              }
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="max-w-full truncate">{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  );
}
