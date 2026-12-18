import { useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  CreditCard,
  Droplets,
  HeartPulse,
  Pencil,
  Phone,
  Scale,
  ShieldAlert,
  UserRound,
} from 'lucide-react';
import { useDemoFamily } from '../context/DemoFamilyContext';

export function HealthProfilePage() {
  const { activeProfile, updateActiveProfile } = useDemoFamily();
  const [isEditing, setIsEditing] = useState(false);

  const [bloodGroup, setBloodGroup] = useState(activeProfile.bloodGroup);
  const [weightKg, setWeightKg] = useState(activeProfile.weightKg);
  const [allergiesText, setAllergiesText] = useState(activeProfile.allergies.join(', '));
  const [conditionsText, setConditionsText] = useState(activeProfile.conditions.join(', '));
  const [kidneyNotes, setKidneyNotes] = useState(activeProfile.kidneyNotes);
  const [liverNotes, setLiverNotes] = useState(activeProfile.liverNotes);
  const [contactName, setContactName] = useState(activeProfile.emergencyContactName);
  const [contactRelation, setContactRelation] = useState(activeProfile.emergencyContactRelation);
  const [contactPhone, setContactPhone] = useState(activeProfile.emergencyContactPhone);

  useEffect(() => {
    setIsEditing(false);
    setBloodGroup(activeProfile.bloodGroup);
    setWeightKg(activeProfile.weightKg);
    setAllergiesText(activeProfile.allergies.join(', '));
    setConditionsText(activeProfile.conditions.join(', '));
    setKidneyNotes(activeProfile.kidneyNotes);
    setLiverNotes(activeProfile.liverNotes);
    setContactName(activeProfile.emergencyContactName);
    setContactRelation(activeProfile.emergencyContactRelation);
    setContactPhone(activeProfile.emergencyContactPhone);
  }, [activeProfile]);

  const handleSave = (event: FormEvent) => {
    event.preventDefault();
    const parseList = (raw: string) =>
      raw
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);

    updateActiveProfile({
      bloodGroup: bloodGroup.trim() || 'Not recorded',
      weightKg: weightKg.trim() || 'Not recorded',
      allergies: parseList(allergiesText),
      conditions: parseList(conditionsText),
      kidneyNotes: kidneyNotes.trim() || 'No known kidney condition',
      liverNotes: liverNotes.trim() || 'No known liver condition',
      emergencyContactName: contactName.trim() || activeProfile.emergencyContactName,
      emergencyContactRelation: contactRelation.trim() || activeProfile.emergencyContactRelation,
      emergencyContactPhone: contactPhone.trim() || activeProfile.emergencyContactPhone,
    });
    setIsEditing(false);
  };

  return (
    <section aria-labelledby="profile-heading" className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-caution-fg/25 bg-caution-bg px-3 py-1 text-xs font-bold text-caution-fg">
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Demo data</span>
          </div>
          <h1 id="profile-heading" className="mt-2 font-display text-3xl font-semibold text-ink sm:text-4xl">
            My health profile
          </h1>
          <p className="mt-1 text-base text-muted">
            {activeProfile.fullName} ({activeProfile.shortName}) · Age {activeProfile.age} ·{' '}
            {activeProfile.roleLabel}
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {!isEditing && (
            <button
              type="button"
              onClick={() => setIsEditing(true)}
              className="inline-flex min-h-[56px] items-center gap-2 rounded-full bg-primary px-6 text-base font-bold text-on-primary hover:bg-primary-hover"
            >
              <Pencil className="h-5 w-5" aria-hidden="true" />
              <span>Edit</span>
            </button>
          )}
          <Link
            to="/card"
            className="inline-flex min-h-[56px] items-center gap-2 rounded-full border border-border-subtle bg-card px-5 text-base font-bold text-ink no-underline hover:bg-subtle"
          >
            <CreditCard className="h-5 w-5 text-primary" aria-hidden="true" />
            <span>Emergency health card</span>
          </Link>
        </div>
      </div>

      {activeProfile.isChildManaged && (
        <div className="rounded-2xl border border-caution-fg/25 bg-caution-bg p-4 text-sm font-bold text-caution-fg">
          Parent-managed profile: a parent or guardian controls health details and medicines for {activeProfile.shortName}.
        </div>
      )}

      {isEditing ? (
        <form
          onSubmit={handleSave}
          className="rounded-[24px] border border-border-subtle bg-card p-6 shadow-card space-y-5"
        >
          <h2 className="font-display text-2xl font-semibold text-ink">
            Edit profile details (Demo data)
          </h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="field-blood" className="block text-sm font-bold text-ink">
                Blood group
              </label>
              <input
                id="field-blood"
                type="text"
                value={bloodGroup}
                onChange={(e) => setBloodGroup(e.target.value)}
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-border-subtle bg-canvas px-4 text-base text-ink"
              />
            </div>

            <div>
              <label htmlFor="field-weight" className="block text-sm font-bold text-ink">
                Weight
              </label>
              <input
                id="field-weight"
                type="text"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-border-subtle bg-canvas px-4 text-base text-ink"
              />
            </div>
          </div>

          <div>
            <label htmlFor="field-allergies" className="block text-sm font-bold text-ink">
              Allergies (comma separated)
            </label>
            <input
              id="field-allergies"
              type="text"
              value={allergiesText}
              onChange={(e) => setAllergiesText(e.target.value)}
              placeholder="e.g. Penicillin (rash)"
              className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-border-subtle bg-canvas px-4 text-base text-ink"
            />
          </div>

          <div>
            <label htmlFor="field-conditions" className="block text-sm font-bold text-ink">
              Health conditions (comma separated)
            </label>
            <input
              id="field-conditions"
              type="text"
              value={conditionsText}
              onChange={(e) => setConditionsText(e.target.value)}
              className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-border-subtle bg-canvas px-4 text-base text-ink"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="field-kidney" className="block text-sm font-bold text-ink">
                Kidney notes
              </label>
              <textarea
                id="field-kidney"
                rows={2}
                value={kidneyNotes}
                onChange={(e) => setKidneyNotes(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-canvas p-3.5 text-base text-ink"
              />
            </div>

            <div>
              <label htmlFor="field-liver" className="block text-sm font-bold text-ink">
                Liver notes
              </label>
              <textarea
                id="field-liver"
                rows={2}
                value={liverNotes}
                onChange={(e) => setLiverNotes(e.target.value)}
                className="mt-1.5 w-full rounded-2xl border border-border-subtle bg-canvas p-3.5 text-base text-ink"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="field-contact-name" className="block text-sm font-bold text-ink">
                Emergency contact name
              </label>
              <input
                id="field-contact-name"
                type="text"
                value={contactName}
                onChange={(e) => setContactName(e.target.value)}
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-border-subtle bg-canvas px-4 text-base text-ink"
              />
            </div>
            <div>
              <label htmlFor="field-contact-rel" className="block text-sm font-bold text-ink">
                Relationship
              </label>
              <input
                id="field-contact-rel"
                type="text"
                value={contactRelation}
                onChange={(e) => setContactRelation(e.target.value)}
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-border-subtle bg-canvas px-4 text-base text-ink"
              />
            </div>
            <div>
              <label htmlFor="field-contact-phone" className="block text-sm font-bold text-ink">
                Phone number
              </label>
              <input
                id="field-contact-phone"
                type="text"
                value={contactPhone}
                onChange={(e) => setContactPhone(e.target.value)}
                className="mt-1.5 min-h-[48px] w-full rounded-2xl border border-border-subtle bg-canvas px-4 text-base text-ink"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="submit"
              className="inline-flex min-h-[56px] items-center justify-center rounded-full bg-primary px-6 text-base font-bold text-on-primary hover:bg-primary-hover"
            >
              Save changes
            </button>
            <button
              type="button"
              onClick={() => setIsEditing(false)}
              className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-canvas px-6 text-base font-bold text-ink hover:bg-subtle"
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-[24px] border border-border-subtle bg-card p-5 shadow-card">
            <div className="flex items-center gap-2 text-sm font-bold text-muted">
              <UserRound className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Basics</span>
            </div>
            <dl className="mt-3 grid grid-cols-2 gap-4">
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-bold text-muted">
                  <Droplets className="h-4 w-4 text-danger-fg" aria-hidden="true" />
                  <span>Blood group</span>
                </dt>
                <dd className="mt-1 font-display text-2xl font-semibold text-ink">
                  {activeProfile.bloodGroup}
                </dd>
              </div>
              <div>
                <dt className="flex items-center gap-1.5 text-xs font-bold text-muted">
                  <Scale className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Weight</span>
                </dt>
                <dd className="mt-1 font-display text-2xl font-semibold text-ink">
                  {activeProfile.weightKg}
                </dd>
              </div>
            </dl>
          </div>

          <div className="rounded-[24px] border border-border-subtle bg-card p-5 shadow-card">
            <div className="flex items-center gap-2 text-sm font-bold text-danger-fg">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>Allergies</span>
            </div>
            <div className="mt-3">
              {activeProfile.allergies.length > 0 ? (
                <ul className="space-y-2">
                  {activeProfile.allergies.map((allergy) => (
                    <li
                      key={allergy}
                      className="rounded-2xl border border-danger-fg/20 bg-danger-bg px-3.5 py-2.5 text-sm font-bold text-danger-fg"
                    >
                      {allergy}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="rounded-2xl bg-unknown-bg px-3.5 py-2.5 text-sm font-bold text-unknown-fg">
                  No known allergies recorded
                </p>
              )}
            </div>
          </div>

          <div className="rounded-[24px] border border-border-subtle bg-card p-5 shadow-card">
            <div className="flex items-center gap-2 text-sm font-bold text-muted">
              <HeartPulse className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Health conditions</span>
            </div>
            <ul className="mt-3 flex flex-wrap gap-2">
              {activeProfile.conditions.length > 0 ? (
                activeProfile.conditions.map((condition) => (
                  <li
                    key={condition}
                    className="rounded-full border border-border-subtle bg-canvas px-3.5 py-1.5 text-sm font-bold text-ink"
                  >
                    {condition}
                  </li>
                ))
              ) : (
                <li className="text-sm text-muted">None recorded</li>
              )}
            </ul>
          </div>

          <div className="rounded-[24px] border border-border-subtle bg-card p-5 shadow-card space-y-3">
            <div className="flex items-center gap-2 text-sm font-bold text-muted">
              <Activity className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Kidney &amp; liver notes</span>
            </div>
            <dl className="space-y-2.5 text-sm">
              <div>
                <dt className="font-bold text-ink">Kidney</dt>
                <dd className="text-muted">{activeProfile.kidneyNotes}</dd>
              </div>
              <div>
                <dt className="font-bold text-ink">Liver</dt>
                <dd className="text-muted">{activeProfile.liverNotes}</dd>
              </div>
            </dl>
          </div>

          <div className="rounded-[24px] border border-border-subtle bg-card p-5 shadow-card sm:col-span-2">
            <div className="flex items-center gap-2 text-sm font-bold text-muted">
              <Phone className="h-4 w-4 text-primary" aria-hidden="true" />
              <span>Emergency contact</span>
            </div>
            <p className="mt-2 text-base font-bold text-ink">
              {activeProfile.emergencyContactName} ({activeProfile.emergencyContactRelation})
            </p>
            <p className="text-sm text-muted">{activeProfile.emergencyContactPhone}</p>
          </div>
        </div>
      )}
    </section>
  );
}
