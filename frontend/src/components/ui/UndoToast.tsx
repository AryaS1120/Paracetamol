import { useEffect, useRef, useState } from 'react';
import { RotateCcw } from 'lucide-react';

interface UndoToastProps {
  message: string;
  undoLabel: string;
  onUndo: () => void;
  onDismiss?: () => void;
  durationMs?: number;
  showProgress?: boolean;
  /** Tailwind positioning classes; defaults to bottom-20 on mobile (above tab bar) and bottom-6 on desktop. */
  positionClass?: string;
}

export function UndoToast({
  message,
  undoLabel,
  onUndo,
  onDismiss,
  durationMs = 8000,
  showProgress = false,
  positionClass = 'inset-x-4 bottom-20 mx-auto max-w-xl md:bottom-6',
}: UndoToastProps) {
  const [paused, setPaused] = useState(false);
  const remainingRef = useRef(durationMs);
  const startedAtRef = useRef<number | null>(null);
  const onDismissRef = useRef(onDismiss);
  onDismissRef.current = onDismiss;

  // Reset countdown whenever message or duration changes
  useEffect(() => {
    remainingRef.current = durationMs;
  }, [message, durationMs]);

  useEffect(() => {
    if (!onDismissRef.current || durationMs <= 0) return;
    if (paused) return;

    startedAtRef.current = Date.now();
    const timer = window.setTimeout(() => {
      onDismissRef.current?.();
    }, Math.max(0, remainingRef.current));

    return () => {
      window.clearTimeout(timer);
      if (startedAtRef.current !== null) {
        const elapsed = Date.now() - startedAtRef.current;
        remainingRef.current = Math.max(0, remainingRef.current - elapsed);
        startedAtRef.current = null;
      }
    };
  }, [paused, message, durationMs]);

  return (
    <div
      role="status"
      aria-live="polite"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setPaused(false);
        }
      }}
      data-toast-paused={paused ? 'true' : 'false'}
      className={`undo-toast-enter fixed z-40 overflow-hidden rounded-[22px] border border-ink/20 bg-ink text-on-primary shadow-[0_14px_36px_rgba(14,42,47,0.28)] ${positionClass}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
        <span className="type-caption font-bold">{message}</span>
        <button
          type="button"
          onClick={onUndo}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full bg-card px-4 type-caption font-bold text-ink transition-colors duration-200 hover:bg-subtle"
        >
          <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{undoLabel}</span>
        </button>
      </div>

      {showProgress && durationMs > 0 && (
        <div
          aria-hidden="true"
          className="h-[3px] w-full bg-white/15"
        >
          <div
            key={`${message}-${durationMs}`}
            style={{ animationDuration: `${durationMs}ms` }}
            className="undo-toast-progress h-full w-full origin-left bg-accent-on-dark"
          />
        </div>
      )}
    </div>
  );
}
