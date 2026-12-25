import { NavLink } from 'react-router-dom';
import { DOCTOR_MOBILE_BOTTOM_TABS, MOBILE_BOTTOM_TABS } from './navItems';
import { useAuth } from '../../context/AuthContext';

export function BottomTabBar() {
  const { role } = useAuth();
  const tabs = role === 'doctor' ? DOCTOR_MOBILE_BOTTOM_TABS : MOBILE_BOTTOM_TABS;

  return (
    <nav
      aria-label="Primary sections"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-border-subtle bg-card pb-[env(safe-area-inset-bottom)] md:hidden print:hidden"
    >
      <ul className="mx-auto grid w-full max-w-xl grid-cols-5 gap-1 px-2 py-1.5">
        {tabs.map(({ to, label, icon: Icon, end }) => (
          <li key={to} className="min-w-0">
            <NavLink
              to={to}
              end={end}
              className={({ isActive }) =>
                [
                  'flex min-h-[48px] w-full flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 text-center text-[11px] font-bold leading-tight no-underline transition-colors',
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
