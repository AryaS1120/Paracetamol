import { Outlet } from 'react-router-dom';
import { SidebarNav } from './SidebarNav';
import { BottomTabBar } from './BottomTabBar';
import { UtilityBar } from './UtilityBar';
import { UtilitySheets } from './UtilitySheets';
import { ProfileSwitcherBar } from './ProfileSwitcherBar';
import { OfflineBanner } from './OfflineBanner';
import { SessionStatusBanner } from './SessionStatusBanner';
import { SiteFooter } from './SiteFooter';
import { useAppSettings } from '../../context/AppSettingsContext';

export function AppShell() {
  const { announcement } = useAppSettings();

  return (
    <div className="flex min-h-dvh bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 focus:font-bold focus:text-on-primary"
      >
        Skip to main content
      </a>

      <div className="print:hidden">
        <SidebarNav />
      </div>

      <div className="flex min-w-0 flex-1 flex-col">
        <div className="print:hidden">
          <UtilityBar />
          <ProfileSwitcherBar />
          <OfflineBanner />
          <SessionStatusBanner />
        </div>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-4xl flex-1 px-4 pb-10 pt-5 sm:px-6 md:pb-12 md:pt-8 print:max-w-none print:p-0"
        >
          <Outlet />
        </main>

        <SiteFooter hasMobileTabBar />
      </div>

      <div className="print:hidden">
        <BottomTabBar />
        <UtilitySheets />
      </div>

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}
