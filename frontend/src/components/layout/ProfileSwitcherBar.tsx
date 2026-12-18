import { Link, useNavigate } from 'react-router-dom';
import { useDemoFamily } from '../../context/DemoFamilyContext';
import { useAuth } from '../../context/AuthContext';

export function ProfileSwitcherBar() {
  const navigate = useNavigate();
  const { isSignedInMode, profiles, activeProfile, setActiveProfileId } = useDemoFamily();
  const { user, role, signOut } = useAuth();

  if (isSignedInMode && user) {
    return (
      <section
        aria-label="Signed-in account"
        className="print:hidden px-3 pt-3 sm:px-6"
      >
        <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2 rounded-[28px] border border-border-subtle bg-subtle px-4 py-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="type-caption font-bold text-ink">{activeProfile.fullName}</span>
            <span className="rounded-full bg-card border border-border-subtle px-3 py-0.5 type-caption font-bold capitalize text-primary">
              {role || 'patient'}
            </span>
            <span className="type-caption text-muted">{user.email}</span>
          </div>

          <button
            type="button"
            onClick={() => {
              void signOut().then(() => navigate('/', { replace: true }));
            }}
            className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-canvas"
          >
            Sign out
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Switch family profile"
      className="print:hidden px-3 pt-3 sm:px-6"
    >
      <div className="mx-auto flex w-full max-w-4xl flex-wrap items-center justify-between gap-2 rounded-[28px] border border-border-subtle bg-subtle px-4 py-2.5">
        <span className="type-caption font-bold text-muted">Viewing for</span>

        <div
          className="flex flex-1 flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Family members"
        >
          {profiles.map((profile) => {
            const isActive = profile.id === activeProfile.id;
            return (
              <button
                key={profile.id}
                type="button"
                onClick={() => setActiveProfileId(profile.id)}
                aria-pressed={isActive}
                className={[
                  'inline-flex min-h-[48px] items-center gap-1.5 rounded-full border px-4 type-caption font-bold transition-colors',
                  isActive
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-border-subtle bg-card text-ink hover:bg-canvas',
                ].join(' ')}
              >
                <span>{profile.shortName}</span>
                <span className={isActive ? 'text-on-primary/90 font-normal' : 'text-muted font-normal'}>
                  {profile.age}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full border border-caution-fg/25 bg-caution-bg px-3 py-1 type-caption font-bold text-caution-fg">
            Demo data
          </span>
          <Link
            to="/auth"
            className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink no-underline hover:bg-canvas"
          >
            Sign in
          </Link>
        </div>
      </div>
    </section>
  );
}
