import { Outlet } from 'react-router-dom';
import { SidebarNav } from './SidebarNav';
import { BottomTabBar } from './BottomTabBar';
import { UtilityBar } from './UtilityBar';
import { UtilitySheets } from './UtilitySheets';
import { useAppSettings } from '../../context/AppSettingsContext';

export function AppShell() {
  const { isGuestDemo, announcement } = useAppSettings();

  return (
    <div className="flex min-h-dvh bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 focus:font-bold focus:text-on-primary"
      >
        Skip to main content
      </a>

      <SidebarNav />

      <div className="flex min-w-0 flex-1 flex-col">
        <UtilityBar />

        {isGuestDemo && (
          <div className="border-b border-caution-fg/20 bg-caution-bg px-4 py-2 text-xs font-bold text-caution-fg md:hidden">
            Demo data — sample family loaded for preview
          </div>
        )}

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-4xl flex-1 px-4 pb-28 pt-5 sm:px-6 md:pb-12 md:pt-8"
        >
          <Outlet />
        </main>
      </div>

      <BottomTabBar />
      <UtilitySheets />

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}
