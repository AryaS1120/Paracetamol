import { UserRound } from 'lucide-react';
import { useDemoFamily } from '../../context/DemoFamilyContext';

export function ProfileSwitcherBar() {
  const { profiles, activeProfile, setActiveProfileId } = useDemoFamily();

  return (
    <section
      aria-label="Switch family profile"
      className="print:hidden border-b border-border-subtle bg-subtle/60"
    >
      <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6">
        <div className="flex items-center gap-2 text-xs font-bold text-muted">
          <UserRound className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span>Profile:</span>
        </div>

        <div className="flex flex-1 flex-wrap items-center gap-1.5" role="group" aria-label="Family members">
          {profiles.map((profile) => {
            const isActive = profile.id === activeProfile.id;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => setActiveProfileId(profile.id)}
                aria-pressed={isActive}
                className={[
                  'inline-flex min-h-[48px] items-center gap-1.5 rounded-full border px-3.5 text-sm font-bold transition-colors',
                  isActive
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-border-subtle bg-card text-ink hover:bg-subtle',
                ].join(' ')}
              >
                <span>{profile.shortName}</span>
                <span className={isActive ? 'text-on-primary/90 text-xs font-normal' : 'text-muted text-xs font-normal'}>
                  ({profile.age})
                </span>
              </button>
            );
          })}
        </div>

        <span className="inline-flex items-center rounded-full border border-caution-fg/25 bg-caution-bg px-2.5 py-1 text-xs font-bold text-caution-fg">
          Demo data
        </span>
      </div>
    </section>
  );
}
