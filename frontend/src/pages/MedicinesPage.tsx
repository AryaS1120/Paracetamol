import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Check, HelpCircle, Trash2 } from 'lucide-react';
import { useDemoFamily } from '../context/DemoFamilyContext';
import { AboutMedicineCard } from '../components/medicines/AboutMedicineCard';
import {
  lookupMedicineIngredient,
  type MedicineLookupPreview,
} from '../lib/safetyApi';

export function MedicinesPage() {
  const {
    activeProfile,
    addMedicineToActiveProfile,
    removeMedicineFromActiveProfile,
  } = useDemoFamily();

  const [typedName, setTypedName] = useState('');
  const [scheduleNote, setScheduleNote] = useState('');
  const [isLookingUp, setIsLookingUp] = useState(false);
  const [pendingConfirm, setPendingConfirm] = useState<MedicineLookupPreview | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);

  const handlePrepareConfirm = async (event: FormEvent) => {
    event.preventDefault();
    const cleaned = typedName.trim();
    if (!cleaned) return;

    setSavedNotice(null);
    setIsLookingUp(true);
    const preview = await lookupMedicineIngredient(cleaned);
    setPendingConfirm(preview);
    setIsLookingUp(false);
  };

  const handleConfirmSave = () => {
    if (!pendingConfirm) return;
    addMedicineToActiveProfile({
      name: pendingConfirm.inputName,
      scheduleNote: scheduleNote.trim() || 'Added by typing',
      resolvedIngredient: pendingConfirm.ingredient,
    });
    setSavedNotice(
      pendingConfirm.ingredient
        ? `Saved ${pendingConfirm.inputName} (ingredient: ${pendingConfirm.ingredient}).`
        : `Saved ${pendingConfirm.inputName}. Because it was not matched in our checked list, Safety will mark it grey.`,
    );
    setTypedName('');
    setScheduleNote('');
    setPendingConfirm(null);
  };

  const handleEditTyped = () => {
    setPendingConfirm(null);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-display text-ink">My medicines</h1>
          <p className="mt-2 max-w-[60ch] type-body text-muted">
            Medicines currently listed for {activeProfile.fullName} ({activeProfile.shortName}).
          </p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {!activeProfile.isChildManaged && (
            <Link
              to="/app/scan"
              className="inline-flex min-h-[56px] items-center justify-center rounded-full border border-border-subtle bg-card px-6 type-body font-bold text-ink no-underline hover:bg-subtle"
            >
              Scan a prescription
            </Link>
          )}
          <Link
            to="/app/safety"
            className="inline-flex min-h-[56px] items-center justify-center rounded-full bg-primary px-6 type-body font-bold text-on-primary no-underline hover:bg-primary-hover"
          >
            Check Safety warnings
          </Link>
        </div>
      </div>

      {/* Add medicine by typing with confirm step */}
      {activeProfile.isChildManaged ? (
        <section className="rounded-[28px] border border-caution-fg/25 bg-caution-bg p-6">
          <h2 className="type-heading text-caution-fg">Parent only</h2>
          <p className="mt-1.5 max-w-[60ch] type-body text-ink">
            A child cannot add or edit medicines on this profile. Switch to a parent profile to
            manage medicines.
          </p>
        </section>
      ) : (
        <section
          aria-labelledby="add-medicine-heading"
          className="rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8 space-y-5"
        >
          <div>
            <h2 id="add-medicine-heading" className="type-heading text-ink">
              Add a medicine by typing
            </h2>
            <p className="mt-1 max-w-[60ch] type-caption text-muted">
              Type a brand or ingredient name (for example Crocin, Ibuprofen, Amoxicillin, or
              Zorblax). You will confirm the resolved ingredient before saving.
            </p>
          </div>

          {!pendingConfirm ? (
            <form onSubmit={handlePrepareConfirm} className="space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="med-name-input" className="block type-caption font-bold text-ink">
                    Medicine name
                  </label>
                  <input
                    id="med-name-input"
                    type="text"
                    required
                    value={typedName}
                    onChange={(e) => setTypedName(e.target.value)}
                    placeholder="Crocin, Ibuprofen, Amoxicillin"
                    className="mt-1.5 min-h-[52px] w-full rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
                  />
                </div>

                <div>
                  <label htmlFor="med-note-input" className="block type-caption font-bold text-ink">
                    When to take (optional)
                  </label>
                  <input
                    id="med-note-input"
                    type="text"
                    value={scheduleNote}
                    onChange={(e) => setScheduleNote(e.target.value)}
                    placeholder="After dinner"
                    className="mt-1.5 min-h-[52px] w-full rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isLookingUp || !typedName.trim()}
                className="inline-flex min-h-[56px] items-center justify-center rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover disabled:opacity-50"
              >
                {isLookingUp ? 'Checking medicine name...' : 'Review before saving'}
              </button>
            </form>
          ) : (
            <div
              role="region"
              aria-labelledby="confirm-medicine-heading"
              className="space-y-5 rounded-[24px] border border-border-subtle bg-subtle p-5 sm:p-6"
            >
              <div>
                <p className="type-caption font-bold text-primary">Step 2 of 2 · Confirm</p>
                <h3 id="confirm-medicine-heading" className="mt-1 type-heading text-ink">
                  Confirm {pendingConfirm.inputName}
                </h3>
                {scheduleNote.trim() && (
                  <p className="mt-1 type-caption text-muted">Note: {scheduleNote.trim()}</p>
                )}
              </div>

              {!pendingConfirm.backendReachable ? (
                <div className="flex items-start gap-2.5 rounded-[20px] border border-unknown-fg/25 bg-unknown-bg p-4 text-unknown-fg">
                  <HelpCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="type-body font-bold">We could not check this right now</p>
                    <p className="type-caption text-ink">
                      The safety server could not be reached to look up the ingredient. You can
                      still save it, and Safety will show grey until checked.
                    </p>
                  </div>
                </div>
              ) : pendingConfirm.known && pendingConfirm.ingredient ? (
                <div className="flex items-start gap-2.5 rounded-[20px] border border-safe-fg/25 bg-safe-bg p-4 text-safe-fg">
                  <Check className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="type-body font-bold">
                      Resolved ingredient: {pendingConfirm.ingredient}
                    </p>
                    <p className="type-caption text-ink">
                      Matched in our checked medicine list. Safety warnings will run once saved.
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-2.5 rounded-[20px] border border-unknown-fg/25 bg-unknown-bg p-4 text-unknown-fg">
                  <HelpCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="type-body font-bold">Ingredient not found in our checked list</p>
                    <p className="type-caption text-ink">
                      Check the spelling on the medicine strip. If you save it as typed, Safety
                      will show grey rather than assuming it is safe.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={handleConfirmSave}
                  className="inline-flex min-h-[56px] items-center justify-center rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover"
                >
                  Confirm and save medicine
                </button>
                <button
                  type="button"
                  onClick={handleEditTyped}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-body font-bold text-ink hover:bg-canvas"
                >
                  Edit name
                </button>
              </div>
            </div>
          )}

          {savedNotice && (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-border-subtle bg-canvas p-4"
            >
              <p className="max-w-[54ch] type-caption font-bold text-ink">{savedNotice}</p>
              <Link
                to="/app/safety"
                className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-primary bg-card px-4 type-caption font-bold text-primary no-underline hover:bg-subtle"
              >
                Open Safety warnings
              </Link>
            </div>
          )}
        </section>
      )}

      {/* Current medicines list */}
      <section aria-labelledby="current-meds-heading" className="space-y-4">
        <h2 id="current-meds-heading" className="type-heading text-ink">
          Saved medicines ({activeProfile.medicines.length})
        </h2>

        {activeProfile.medicines.length === 0 ? (
          <div className="rounded-[28px] border border-border-subtle bg-card p-6">
            <p className="type-body text-muted">
              No medicines saved for {activeProfile.shortName} yet.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {activeProfile.medicines.map((med) => (
              <li
                key={med.id}
                className="space-y-4 rounded-[28px] border border-border-subtle bg-card p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="type-heading text-ink">{med.name}</h3>
                    <p className="type-caption text-muted">{med.scheduleNote}</p>
                    <p className="type-caption font-bold text-ink">
                      {med.resolvedIngredient ? (
                        <span>Active ingredient: {med.resolvedIngredient}</span>
                      ) : (
                        <span className="text-unknown-fg">
                          Ingredient: Not in our checked list (grey)
                        </span>
                      )}
                    </p>
                  </div>

                  {!activeProfile.isChildManaged && (
                    <button
                      type="button"
                      onClick={() => removeMedicineFromActiveProfile(med.id)}
                      className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-muted hover:bg-subtle hover:text-ink"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                <AboutMedicineCard
                  medicineName={med.name}
                  ingredient={med.resolvedIngredient}
                />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
