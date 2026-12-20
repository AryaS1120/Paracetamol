import { Component, type ErrorInfo, type ReactNode } from 'react';

interface AppErrorBoundaryState {
  hasError: boolean;
}

/**
 * Top-level React error boundary ensuring the user never sees a blank screen
 * or a raw JavaScript stack trace if an unexpected error occurs.
 */
export class AppErrorBoundary extends Component<
  { children: ReactNode },
  AppErrorBoundaryState
> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo) {
    // Intentionally do not log user payloads or health state to console
  }

  render() {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <div className="flex min-h-dvh items-center justify-center bg-canvas px-4 py-12 text-ink">
        <main className="w-full max-w-lg space-y-5 rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8">
          <p className="type-caption font-bold text-primary">Paracetamol</p>
          <h1 className="type-heading text-ink">Something went wrong on this screen</h1>
          <p className="type-body text-muted">
            Your saved medicines and records are safe. Reload the page to continue, or open your
            Emergency health card directly.
          </p>
          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover"
            >
              Reload page
            </button>
            <a
              href="/app/card"
              className="inline-flex min-h-[52px] items-center justify-center rounded-full border border-border-subtle bg-canvas px-5 type-body font-bold text-ink no-underline hover:bg-subtle"
            >
              Emergency health card
            </a>
          </div>
        </main>
      </div>
    );
  }
}
