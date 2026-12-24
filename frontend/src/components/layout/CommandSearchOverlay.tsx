import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Pill, Search, User, X } from 'lucide-react';
import { HOME_NAV_ITEM, NAV_GROUPS } from './navItems';
import { useDemoFamily } from '../../context/DemoFamilyContext';

interface CommandSearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

interface SearchResultItem {
  id: string;
  category: 'Navigation' | 'My medicines';
  title: string;
  subtitle: string;
  to: string;
  isMedicine?: boolean;
}

export function CommandSearchOverlay({ open, onClose }: CommandSearchOverlayProps) {
  const navigate = useNavigate();
  const { activeProfile } = useDemoFamily();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);

  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Build local-only searchable items: navigation items + active person's own medicine names
  const allItems = useMemo<SearchResultItem[]>(() => {
    const navItems: SearchResultItem[] = [
      {
        id: 'nav-home',
        category: 'Navigation',
        title: HOME_NAV_ITEM.label,
        subtitle: HOME_NAV_ITEM.description,
        to: HOME_NAV_ITEM.to,
      },
      {
        id: 'nav-profile',
        category: 'Navigation',
        title: 'My health profile',
        subtitle: 'Blood group, allergies, conditions, and emergency contact.',
        to: '/app/profile',
      },
    ];

    for (const group of NAV_GROUPS) {
      for (const item of group.items) {
        navItems.push({
          id: `nav-${item.to}`,
          category: 'Navigation',
          title: item.label,
          subtitle: `${group.title} · ${item.description}`,
          to: item.to,
        });
      }
    }

    const medItems: SearchResultItem[] = activeProfile.medicines.map((med) => ({
      id: `med-${med.id}`,
      category: 'My medicines',
      title: med.name,
      subtitle: med.resolvedIngredient
        ? `Active ingredient: ${med.resolvedIngredient}`
        : 'Saved medicine',
      to: '/app/medicines',
      isMedicine: true,
    }));

    return [...medItems, ...navItems];
  }, [activeProfile.medicines]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems.slice(0, 10);
    return allItems.filter((item) => {
      const text = `${item.title} ${item.subtitle} ${item.category}`.toLowerCase();
      return text.includes(q);
    });
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, open]);

  useEffect(() => {
    if (!open) return;

    previousFocusRef.current = document.activeElement as HTMLElement | null;
    setQuery('');
    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 10);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key === 'Tab' && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), input:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.removeEventListener('keydown', handleKeyDown);
      previousFocusRef.current?.focus?.();
    };
  }, [open, onClose]);

  if (!open) return null;

  const handleSelect = (item: SearchResultItem) => {
    onClose();
    navigate(item.to);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-ink/45 px-4 pt-16 sm:pt-24 print:hidden"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="command-search-title"
        className="w-full max-w-xl overflow-hidden rounded-[28px] border border-border-subtle bg-card shadow-[0_20px_50px_rgba(11,79,92,0.22)]"
      >
        <div className="flex items-center justify-between gap-2 border-b border-border-subtle px-5 py-3.5">
          <h2 id="command-search-title" className="type-caption font-bold text-ink">
            Search screens and your medicines
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-3.5 type-caption font-bold text-ink hover:bg-subtle"
          >
            <X className="h-4 w-4" aria-hidden="true" />
            <span>Close</span>
          </button>
        </div>

        <div className="border-b border-border-subtle p-4">
          <label htmlFor="command-search-input" className="sr-only">
            Search navigation items and your medicines
          </label>
          <div className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-4 h-5 w-5 text-muted"
              aria-hidden="true"
            />
            <input
              ref={inputRef}
              id="command-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  setActiveIndex((prev) => (results.length ? (prev + 1) % results.length : 0));
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  setActiveIndex((prev) =>
                    results.length ? (prev - 1 + results.length) % results.length : 0,
                  );
                } else if (e.key === 'Enter' && results[activeIndex]) {
                  e.preventDefault();
                  handleSelect(results[activeIndex]);
                }
              }}
              placeholder="Type a screen or medicine name"
              className="min-h-[52px] w-full rounded-[16px] border border-border-subtle bg-canvas pl-12 pr-4 type-body text-ink placeholder:text-muted"
            />
          </div>
          <p className="mt-2 type-caption text-muted">
            Searches locally across navigation and {activeProfile.shortName}&apos;s saved medicines
            only. Press Escape to close.
          </p>
        </div>

        <div className="max-h-[55vh] overflow-y-auto p-3">
          {results.length === 0 ? (
            <p className="px-3 py-6 text-center type-body text-muted">
              No matching screens or saved medicines.
            </p>
          ) : (
            <ul role="listbox" aria-label="Search results" className="space-y-1">
              {results.map((item, idx) => {
                const selected = idx === activeIndex;
                return (
                  <li key={item.id} role="option" aria-selected={selected}>
                    <button
                      type="button"
                      onClick={() => handleSelect(item)}
                      onMouseEnter={() => setActiveIndex(idx)}
                      className={[
                        'flex min-h-[56px] w-full items-center justify-between gap-3 rounded-[16px] px-4 py-2.5 text-left transition-colors',
                        selected ? 'bg-subtle text-ink' : 'bg-card text-ink hover:bg-subtle/70',
                      ].join(' ')}
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[12px] bg-subtle text-primary"
                          aria-hidden="true"
                        >
                          {item.isMedicine ? (
                            <Pill className="h-4 w-4" />
                          ) : item.to === '/app/profile' ? (
                            <User className="h-4 w-4" />
                          ) : (
                            <Search className="h-4 w-4" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate type-body font-bold text-ink">{item.title}</p>
                          <p className="truncate text-[13px] text-muted">{item.subtitle}</p>
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 text-[12px] font-bold text-accent-text">
                        <span>{item.category}</span>
                        <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
