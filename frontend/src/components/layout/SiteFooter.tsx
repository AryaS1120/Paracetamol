import { Link } from 'react-router-dom';

interface SiteFooterProps {
  hasMobileTabBar?: boolean;
}

export function SiteFooter({ hasMobileTabBar = false }: SiteFooterProps) {
  return (
    <footer
      className={[
        'border-t border-border-subtle bg-canvas px-4 pt-6 sm:px-6 print:hidden',
        hasMobileTabBar ? 'pb-24 md:pb-8' : 'pb-8',
      ].join(' ')}
    >
      <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-3">
        <p className="max-w-[60ch] type-caption text-muted">
          Information only. Not medical advice. Always check with your doctor or pharmacist.
        </p>
        <nav aria-label="Footer links" className="flex flex-wrap items-center gap-4">
          <Link
            to="/app/testing#limitations"
            className="inline-flex min-h-[48px] items-center rounded-full px-2 type-caption font-bold text-primary underline underline-offset-4 hover:text-primary-hover"
          >
            Limitations
          </Link>
          <Link
            to="/app/card"
            className="inline-flex min-h-[48px] items-center rounded-full px-2 type-caption font-bold text-ink underline underline-offset-4 hover:text-primary"
          >
            Emergency health card
          </Link>
        </nav>
      </div>
    </footer>
  );
}
