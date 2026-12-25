import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowRight, MessageCircle, ShieldCheck, X } from 'lucide-react';
import { HealthChatbotSection } from '../landing/HealthChatbotSection';
import { useAppSettings } from '../../context/AppSettingsContext';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'textarea:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

/**
 * Global floating "Ask a question" button + focus-trapped side drawer (desktop) /
 * bottom sheet (phone), mounted on every page (landing, /app/*, /auth, /doctor/*, /admin/*).
 *
 * Privacy invariant: this widget intentionally never imports or accesses user medicines,
 * dose logs, health profile, or records. The chatbot receives only what the person types.
 */
export function GlobalChatbotWidget() {
  const { pathname } = useLocation();
  const { emergencyOpen, helpOpen, languageOpen, demoChooserOpen } = useAppSettings();
  const [open, setOpen] = useState(false);

  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);

  const hasMobileBottomTabBar = pathname.startsWith('/app') || pathname.startsWith('/doctor');

  // Close drawer if user opens Emergency, Help, Language, or Demo chooser sheet
  useEffect(() => {
    if (open && (emergencyOpen || helpOpen || languageOpen || demoChooserOpen)) {
      setOpen(false);
    }
  }, [open, emergencyOpen, helpOpen, languageOpen, demoChooserOpen]);

  // Focus management, Escape close, body scroll lock, and full Tab focus trap
  useEffect(() => {
    if (!open) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusTimer = window.setTimeout(() => {
      const chatInput = document.getElementById('drawer-health-chat-input');
      if (chatInput instanceof HTMLElement) {
        chatInput.focus();
      } else {
        closeButtonRef.current?.focus();
      }
    }, 30);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setOpen(false);
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusables = Array.from(
          dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR),
        ).filter((el) => el.offsetParent !== null);

        if (focusables.length === 0) {
          event.preventDefault();
          return;
        }

        const first = focusables[0];
        const last = focusables[focusables.length - 1];
        const active = document.activeElement as HTMLElement | null;

        if (event.shiftKey) {
          if (!active || active === first || !dialogRef.current.contains(active)) {
            event.preventDefault();
            last.focus();
          }
        } else if (!active || active === last || !dialogRef.current.contains(active)) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      triggerRef.current?.focus();
    };
  }, [open]);

  // Positioned bottom-right on every page; on phone it is a round 48px icon button
  // 16px above the bottom tab bar on /app/* or above the bottom safe area on landing.
  // Hidden while any menu, sheet or dialog is open (emergencyOpen, helpOpen, languageOpen, or menuOpen in UtilityBar).
  const isAnyMenuOpen =
    emergencyOpen ||
    helpOpen ||
    languageOpen ||
    demoChooserOpen ||
    document.getElementById('mobile-header-menu-sheet') !== null;

  const buttonPositionClass = hasMobileBottomTabBar
    ? 'fixed bottom-[calc(80px+env(safe-area-inset-bottom))] right-4 z-40 md:bottom-5 md:right-5'
    : 'fixed bottom-[calc(16px+env(safe-area-inset-bottom))] right-4 z-40 md:bottom-5 md:right-5';

  if (isAnyMenuOpen && !open) {
    return null;
  }

  return (
    <>
      {!open && (
        <button
          ref={triggerRef}
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Ask a question"
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls="global-chatbot-drawer"
          className={`${buttonPositionClass} inline-flex h-12 w-12 items-center justify-center rounded-full border border-white/25 bg-deep-teal text-white shadow-[0_10px_28px_rgba(11,79,92,0.28)] transition-colors hover:bg-primary md:h-auto md:w-auto md:min-h-[54px] md:gap-2.5 md:py-2 md:pl-5 md:pr-2.5 md:type-caption md:font-bold print:hidden`}
        >
          <MessageCircle className="h-5 w-5 shrink-0 md:h-4 md:w-4" aria-hidden="true" />
          <span className="sr-only md:not-sr-only">Ask a question</span>
          <span
            className="hidden h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/15 text-white md:flex"
            aria-hidden="true"
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </span>
        </button>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-end bg-ink/45 p-0 md:items-stretch print:hidden"
          role="presentation"
          onClick={(event) => {
            if (event.target === event.currentTarget) {
              setOpen(false);
            }
          }}
        >
          <div
            id="global-chatbot-drawer"
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="chatbot-drawer-title"
            aria-describedby="chatbot-drawer-privacy"
            className="flex max-h-[90dvh] w-full flex-col overflow-hidden rounded-t-[28px] border border-border-subtle bg-card shadow-[0_20px_60px_rgba(11,79,92,0.28)] md:h-dvh md:max-h-dvh md:max-w-[540px] md:rounded-l-[28px] md:rounded-tr-none"
          >
            {/* Drawer header */}
            <div className="flex items-start justify-between gap-3 border-b border-border-subtle bg-subtle px-5 py-4">
              <div className="space-y-1">
                <h2 id="chatbot-drawer-title" className="type-heading text-ink">
                  Health assistant
                </h2>
                <p
                  id="chatbot-drawer-privacy"
                  className="flex items-start gap-1.5 text-[13px] leading-snug text-muted"
                >
                  <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-accent-text" aria-hidden="true" />
                  <span>
                    This assistant sees only what you type here, never your medicines, doses, or
                    profile.
                  </span>
                </p>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close health assistant"
                className="inline-flex min-h-[48px] shrink-0 items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-canvas"
              >
                <X className="h-5 w-5" aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>

            {/* Scrollable chatbot body reusing the exact existing HealthChatbotSection */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              <HealthChatbotSection variant="drawer" />
            </div>
          </div>
        </div>
      )}
    </>
  );
}
