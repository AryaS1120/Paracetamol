import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { ArrowUpRight, PanelLeftClose, PanelLeftOpen } from 'lucide-react';
import {
  DOCTOR_HOME_NAV_ITEM,
  DOCTOR_NAV_GROUPS,
  HOME_NAV_ITEM,
  NAV_GROUPS,
} from './navItems';
import { BrandLogo } from '../brand/BrandLogo';
import { useAuth } from '../../context/AuthContext';

const SIDEBAR_COLLAPSED_KEY = 'paracetamol.sidebarCollapsed';

function readInitialCollapsed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const saved = localStorage.getItem(SIDEBAR_COLLAPSED_KEY);
    if (saved === 'true') return true;
    if (saved === 'false') return false;
  } catch {
    // Ignore storage errors
  }
  // Tablet (md..lg) defaults to compact icon-only rail; desktop (lg+) defaults to expanded
  return window.innerWidth >= 768 && window.innerWidth < 1024;
}

export function SidebarNav() {
  const { role } = useAuth();
  const isDoctor = role === 'doctor';
  const homeItem = isDoctor ? DOCTOR_HOME_NAV_ITEM : HOME_NAV_ITEM;
  const navGroups = isDoctor ? DOCTOR_NAV_GROUPS : NAV_GROUPS;
  const HomeIcon = homeItem.icon;
  const [collapsed, setCollapsed] = useState<boolean>(readInitialCollapsed);

  useEffect(() => {
    try {
      localStorage.setItem(SIDEBAR_COLLAPSED_KEY, String(collapsed));
    } catch {
      // Ignore storage errors
    }
  }, [collapsed]);

  const toggleCollapsed = () => setCollapsed((prev) => !prev);

  return (
    <aside
      aria-label="Main navigation"
      className={[
        'hidden print:hidden md:sticky md:top-0 md:flex md:h-screen md:shrink-0 md:flex-col md:overflow-y-auto md:border-r md:border-border-subtle md:bg-card transition-[width] duration-200',
        collapsed ? 'md:w-[88px]' : 'md:w-64',
      ].join(' ')}
    >
      <div className="flex min-h-full flex-col px-3 py-5">
        <div
          className={[
            'flex items-center gap-2',
            collapsed ? 'flex-col justify-center' : 'justify-between px-1',
          ].join(' ')}
        >
          <Link
            to={homeItem.to}
            aria-label="Paracetamol Home"
            className="inline-flex min-h-[48px] items-center justify-center rounded-[12px] px-1 no-underline"
          >
            <BrandLogo showWordmark={!collapsed} />
          </Link>

          <button
            type="button"
            onClick={toggleCollapsed}
            aria-expanded={!collapsed}
            aria-label={collapsed ? 'Expand sidebar navigation' : 'Collapse sidebar navigation'}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-[12px] border border-border-subtle bg-canvas px-2.5 text-[12px] font-bold text-ink hover:bg-subtle"
          >
            {collapsed ? (
              <>
                <PanelLeftOpen className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Open</span>
              </>
            ) : (
              <>
                <PanelLeftClose className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Hide</span>
              </>
            )}
          </button>
        </div>

        <nav aria-label="All screens" className="mt-5 flex-1 space-y-5">
          <div>
            <div className="group relative">
              <NavLink
                to={homeItem.to}
                end
                aria-label={homeItem.label}
                title={collapsed ? homeItem.label : undefined}
                className={({ isActive }) =>
                  [
                    'flex min-h-[48px] items-center rounded-[12px] py-2 text-[1rem] font-bold leading-snug no-underline transition-colors',
                    collapsed ? 'justify-center px-2' : 'gap-3 px-3.5',
                    isActive
                      ? 'bg-primary text-on-primary'
                      : 'text-ink hover:bg-subtle',
                  ].join(' ')
                }
              >
                <HomeIcon className="h-5 w-5 shrink-0" aria-hidden="true" />
                {!collapsed && <span>{homeItem.label}</span>}
              </NavLink>
              {collapsed && (
                <span
                  role="tooltip"
                  className="pointer-events-none fixed left-[94px] z-40 -mt-10 whitespace-nowrap rounded-[10px] border border-border-subtle bg-ink px-3 py-1.5 text-[13px] font-bold text-on-primary opacity-0 shadow-md transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
                >
                  {homeItem.label}
                </span>
              )}
            </div>
          </div>

          {navGroups.map((group) => (
            <div key={group.id} className="space-y-1">
              {!collapsed ? (
                <p className="px-3.5 text-[0.8125rem] font-bold uppercase tracking-[0.04em] text-muted">
                  {group.title}
                </p>
              ) : (
                <div className="mx-auto my-2 h-px w-8 bg-border-subtle" aria-hidden="true" />
              )}
              <ul className="space-y-0.5">
                {group.items.map(({ to, label, icon: Icon, end }) => (
                  <li key={to} className="group relative">
                    <NavLink
                      to={to}
                      end={end}
                      aria-label={label}
                      title={collapsed ? label : undefined}
                      className={({ isActive }) =>
                        [
                          'flex min-h-[48px] items-center rounded-[12px] py-2 text-[1rem] font-bold leading-snug no-underline transition-colors',
                          collapsed ? 'justify-center px-2' : 'gap-3 px-3.5',
                          isActive
                            ? 'bg-primary text-on-primary'
                            : 'text-ink hover:bg-subtle',
                        ].join(' ')
                      }
                    >
                      <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                      {!collapsed && <span>{label}</span>}
                    </NavLink>
                    {collapsed && (
                      <span
                        role="tooltip"
                        className="pointer-events-none fixed left-[94px] z-40 -mt-10 whitespace-nowrap rounded-[10px] border border-border-subtle bg-ink px-3 py-1.5 text-[13px] font-bold text-on-primary opacity-0 shadow-md transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
                      >
                        {label}
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </nav>

        <div className="mt-5 border-t border-border-subtle pt-4">
          <div className="group relative">
            <Link
              to="/"
              aria-label="Landing page"
              title={collapsed ? 'Landing page' : undefined}
              className={[
                'flex min-h-[48px] items-center rounded-[12px] py-2 text-[1rem] font-bold leading-snug text-ink no-underline transition-colors hover:bg-subtle',
                collapsed ? 'justify-center px-2' : 'gap-3 px-3.5',
              ].join(' ')}
            >
              <ArrowUpRight className="h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
              {!collapsed && <span>Landing page</span>}
            </Link>
            {collapsed && (
              <span
                role="tooltip"
                className="pointer-events-none fixed left-[94px] z-40 -mt-10 whitespace-nowrap rounded-[10px] border border-border-subtle bg-ink px-3 py-1.5 text-[13px] font-bold text-on-primary opacity-0 shadow-md transition-opacity group-hover:opacity-100 group-focus-within:opacity-100"
              >
                Landing page
              </span>
            )}
          </div>

          {!collapsed && (
            <p className="mt-3 px-1 type-caption text-muted">
              Supports doctors and pharmacists. Never replaces professional medical advice.
            </p>
          )}
        </div>
      </div>
    </aside>
  );
}
