import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import { SidebarNav } from './SidebarNav';
import { BottomTabBar } from './BottomTabBar';
import { UtilityBar } from './UtilityBar';
import { UtilitySheets } from './UtilitySheets';
import { CommandSearchOverlay } from './CommandSearchOverlay';
import { GuestSampleBanner } from './GuestSampleBanner';
import { OfflineBanner } from './OfflineBanner';
import { SessionStatusBanner } from './SessionStatusBanner';
import { PageListenBar } from './PageListenBar';
import { SiteFooter } from './SiteFooter';
import { useAppSettings } from '../../context/AppSettingsContext';

export function AppShell() {
  const { announcement } = useAppSettings();
  const [searchOpen, setSearchOpen] = useState(false);

  // Open local search overlay with Ctrl+K / Cmd+K or "/" (when not typing in a field)
  useEffect(() => {
    const handleGlobalKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      const isEditable =
        target?.tagName === 'INPUT' ||
        target?.tagName === 'TEXTAREA' ||
        target?.tagName === 'SELECT' ||
        Boolean(target?.isContentEditable);

      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }

      if (event.key === '/' && !isEditable && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault();
        setSearchOpen(true);
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, []);

  return (
    <div className="app-depth-shell flex min-h-dvh text-ink">
      {/* Fixed mid-tone blurred colour blobs behind app content */}
      <div className="app-depth-blobs print:hidden" aria-hidden="true">
        <div className="app-depth-blob-teal" />
        <div className="app-depth-blob-seagreen" />
        <div className="app-depth-blob-blue" />
      </div>

      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 focus:font-bold focus:text-on-primary"
      >
        Skip to main content
      </a>

      <div className="relative z-10 md:flex">
        <SidebarNav />
      </div>

      <div className="relative z-10 flex min-w-0 flex-1 flex-col">
        <div className="print:hidden">
          <UtilityBar variant="app" onOpenSearch={() => setSearchOpen(true)} />
          <GuestSampleBanner />
          <OfflineBanner />
          <SessionStatusBanner />
        </div>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-[1144px] flex-1 px-4 pb-10 pt-5 sm:px-6 md:pb-12 md:pt-8 print:max-w-none print:p-0"
        >
          <PageListenBar />
          <Outlet />
        </main>

        <SiteFooter hasMobileTabBar />
      </div>

      <div className="relative z-20 print:hidden">
        <BottomTabBar />
        <UtilitySheets />
        <CommandSearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      </div>

      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}
