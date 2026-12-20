import { useEffect, useState, type ChangeEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  Check,
  FileImage,
  HelpCircle,
  ShieldAlert,
  Trash2,
  Upload,
} from 'lucide-react';
import { useDemoFamily } from '../context/DemoFamilyContext';
import {
  SCAN_ALLOWED_MIME_TYPES,
  SCAN_FAILURE_MESSAGE,
  SCAN_MAX_FILE_BYTES,
  checkMedicinesSafety,
  scanPrescriptionFile,
  type ReasonSeverity,
  type SafetyCheckResponse,
  type SafetyStatus,
  type ScannedMedicineItem,
} from '../lib/safetyApi';

type FieldKey = 'medicine_name' | 'strength' | 'timing' | 'food_instruction';

interface EditableField {
  value: string;
  confidence: number;
  lowConfidence: boolean;
  confirmed: boolean;
}

interface ReviewItem {
  id: string;
  fields: Record<FieldKey, EditableField>;
}

const FIELD_META: { key: FieldKey; label: string; placeholder: string; required?: boolean }[] = [
  {
    key: 'medicine_name',
    label: 'Medicine name',
    placeholder: 'e.g. Crocin, Ibuprofen, Amoxicillin',
    required: true,
  },
  {
    key: 'strength',
    label: 'Strength',
    placeholder: 'e.g. 650 mg, 500 mg (leave blank if none)',
  },
  {
    key: 'timing',
    label: 'Timing',
    placeholder: 'e.g. Morning and night, 1-0-1',
  },
  {
    key: 'food_instruction',
    label: 'Food instruction',
    placeholder: 'e.g. After food, Before breakfast',
  },
];

function buildReviewItems(items: ScannedMedicineItem[]): ReviewItem[] {
  return items.map((item, idx) => ({
    id: `scan-${Date.now()}-${idx}`,
    fields: {
      medicine_name: {
        value: item.medicine_name.value,
        confidence: item.medicine_name.confidence,
        lowConfidence: item.medicine_name.low_confidence,
        confirmed: false,
      },
      strength: {
        value: item.strength.value,
        confidence: item.strength.confidence,
        lowConfidence: item.strength.low_confidence,
        confirmed: false,
      },
      timing: {
        value: item.timing.value,
        confidence: item.timing.confidence,
        lowConfidence: item.timing.low_confidence,
        confirmed: false,
      },
      food_instruction: {
        value: item.food_instruction.value,
        confidence: item.food_instruction.confidence,
        lowConfidence: item.food_instruction.low_confidence,
        confirmed: false,
      },
    },
  }));
}

function safetyPalette(status: SafetyStatus | ReasonSeverity) {
  if (status === 'red') {
    return {
      card: 'border-danger-fg/35 bg-danger-bg text-danger-fg',
      badge: 'border-danger-fg/30 bg-card text-danger-fg',
      label: 'Red · Do not take together',
      Icon: ShieldAlert,
    };
  }
  if (status === 'yellow') {
    return {
      card: 'border-caution-fg/35 bg-caution-bg text-caution-fg',
      badge: 'border-caution-fg/30 bg-card text-caution-fg',
      label: 'Yellow · Check carefully',
      Icon: AlertTriangle,
    };
  }
  if (status === 'green') {
    return {
      card: 'border-safe-fg/35 bg-safe-bg text-safe-fg',
      badge: 'border-safe-fg/30 bg-card text-safe-fg',
      label: 'Green · Checked list clear',
      Icon: Check,
    };
  }
  return {
    card: 'border-unknown-fg/30 bg-unknown-bg text-unknown-fg',
    badge: 'border-unknown-fg/25 bg-card text-unknown-fg',
    label: 'Grey · Could not verify',
    Icon: HelpCircle,
  };
}

export function PrescriptionScanPage() {
  const { activeProfile, addMedicineToActiveProfile } = useDemoFamily();

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [reviewItems, setReviewItems] = useState<ReviewItem[]>([]);

  const [isSavingAndChecking, setIsSavingAndChecking] = useState(false);
  const [savedNames, setSavedNames] = useState<string[]>([]);
  const [safetyResult, setSafetyResult] = useState<SafetyCheckResponse | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    setScanError(null);
    setReviewItems([]);
    setSafetyResult(null);
    setSavedNames([]);

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
      setPreviewUrl(null);
    }

    if (!file) {
      setSelectedFile(null);
      return;
    }

    if (!SCAN_ALLOWED_MIME_TYPES.includes(file.type as (typeof SCAN_ALLOWED_MIME_TYPES)[number])) {
      setSelectedFile(null);
      setScanError('Only JPG and PNG images are supported.');
      return;
    }

    if (file.size > SCAN_MAX_FILE_BYTES) {
      setSelectedFile(null);
      setScanError('Image is too large. Please upload a JPG or PNG file under 5 MB.');
      return;
    }

    setSelectedFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleScanUpload = async () => {
    if (!selectedFile) return;
    setIsScanning(true);
    setScanError(null);
    setReviewItems([]);
    setSafetyResult(null);
    setSavedNames([]);

    const res = await scanPrescriptionFile(selectedFile);
    setIsScanning(false);

    if (!res.ok || res.items.length === 0) {
      setScanError(res.error || SCAN_FAILURE_MESSAGE);
      return;
    }

    setReviewItems(buildReviewItems(res.items));
  };

  const updateFieldValue = (itemId: string, key: FieldKey, nextValue: string) => {
    setReviewItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        return {
          ...item,
          fields: {
            ...item.fields,
            [key]: {
              ...item.fields[key],
              value: nextValue,
              // User still explicitly confirms the final text
              confirmed: false,
            },
          },
        };
      }),
    );
  };

  const toggleFieldConfirmed = (itemId: string, key: FieldKey, nextConfirmed: boolean) => {
    setReviewItems((prev) =>
      prev.map((item) => {
        if (item.id !== itemId) return item;
        return {
          ...item,
          fields: {
            ...item.fields,
            [key]: {
              ...item.fields[key],
              confirmed: nextConfirmed,
            },
          },
        };
      }),
    );
  };

  const removeReviewItem = (itemId: string) => {
    setReviewItems((prev) => prev.filter((item) => item.id !== itemId));
  };

  const handleDiscardAll = () => {
    setReviewItems([]);
    setScanError(null);
  };

  const totalFields = reviewItems.length * FIELD_META.length;
  const unconfirmedCount = reviewItems.reduce(
    (sum, item) =>
      sum + FIELD_META.filter((f) => !item.fields[f.key].confirmed).length,
    0,
  );
  const missingNameCount = reviewItems.filter(
    (item) => !item.fields.medicine_name.value.trim(),
  ).length;
  const canConfirmAndSave =
    reviewItems.length > 0 && unconfirmedCount === 0 && missingNameCount === 0 && !isSavingAndChecking;

  const handleConfirmSaveAndCheck = async () => {
    if (!canConfirmAndSave) return;
    setIsSavingAndChecking(true);
    setScanError(null);

    // Strictly use ONLY explicitly confirmed rows and their confirmed medicine names.
    const fullyConfirmedRows = reviewItems.filter((item) =>
      FIELD_META.every((meta) => item.fields[meta.key].confirmed),
    );
    if (fullyConfirmedRows.length !== reviewItems.length) {
      setIsSavingAndChecking(false);
      return;
    }

    const confirmedEntries = fullyConfirmedRows.map((item) => {
      const confirmedName = item.fields.medicine_name.value.trim();
      const parts = [
        item.fields.strength.value.trim(),
        item.fields.timing.value.trim(),
        item.fields.food_instruction.value.trim(),
      ].filter(Boolean);
      return {
        name: confirmedName,
        scheduleNote: parts.length > 0 ? parts.join(' · ') : 'Added from confirmed scan',
      };
    });

    // Run deterministic POST /check with existing profile medicines + confirmed names ONLY
    const existingNames = activeProfile.medicines.map((m) => m.name);
    const allMedicineNames = [...existingNames, ...confirmedEntries.map((e) => e.name)];
    const checkResponse = await checkMedicinesSafety(
      allMedicineNames,
      activeProfile.allergies,
      undefined,
      {
        age: activeProfile.age > 0 ? activeProfile.age : null,
        kidney_notes: activeProfile.kidneyNotes,
        liver_notes: activeProfile.liverNotes,
        conditions: activeProfile.conditions,
      },
    );

    const resolvedMap = new Map<string, string | null>();
    for (const resolved of checkResponse.resolved_medicines) {
      resolvedMap.set(resolved.input_name.trim().toLowerCase(), resolved.ingredient);
    }

    // Save confirmed medicines ONLY after explicit confirmation
    for (const entry of confirmedEntries) {
      addMedicineToActiveProfile({
        name: entry.name,
        scheduleNote: entry.scheduleNote,
        resolvedIngredient: resolvedMap.get(entry.name.toLowerCase()) ?? null,
      });
    }

    setSavedNames(confirmedEntries.map((e) => e.name));
    setSafetyResult(checkResponse);
    setReviewItems([]);
    setIsSavingAndChecking(false);
  };

  const overall = safetyResult ? safetyPalette(safetyResult.status) : null;

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-display text-ink">Scan a prescription</h1>
          <p className="mt-2 max-w-[60ch] type-body text-muted">
            Upload a prescription photo for {activeProfile.fullName}. Every extracted field must be
            checked and confirmed by you before anything is saved.
          </p>
        </div>

        <Link
          to="/app/medicines"
          className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-ink no-underline hover:bg-subtle"
        >
          Type a medicine instead
        </Link>
      </div>

      {activeProfile.isChildManaged ? (
        <section className="rounded-[28px] border border-caution-fg/25 bg-caution-bg p-6">
          <h2 className="type-heading text-caution-fg">Parent only</h2>
          <p className="mt-1.5 max-w-[60ch] type-body text-ink">
            A child cannot scan or add medicines on this profile. Switch to a parent profile to
            manage medicines.
          </p>
        </section>
      ) : (
        <>
          {/* Step 1: Upload */}
          <section
            aria-labelledby="upload-rx-heading"
            className="rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8 space-y-5"
          >
            <div>
              <p className="type-caption font-bold text-primary">Step 1 of 3 · Upload</p>
              <h2 id="upload-rx-heading" className="mt-1 type-heading text-ink">
                Choose a prescription photo
              </h2>
              <p className="mt-1 max-w-[62ch] type-caption text-muted">
                JPG or PNG only, up to 5 MB. Text in the image is read as data only. Fixed safety
                rules decide warnings after you confirm.
              </p>
            </div>

            <div
              role="note"
              className="rounded-[20px] border border-caution-fg/25 bg-caution-bg p-4 type-caption font-bold text-caution-fg"
            >
              Development reminder: upload only made-up sample prescription images. Do not upload
              real patient prescriptions.
            </div>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="rx-file-input"
                  className="inline-flex min-h-[52px] cursor-pointer items-center gap-2 rounded-full border border-border-subtle bg-canvas px-5 type-body font-bold text-ink hover:bg-subtle"
                >
                  <FileImage className="h-5 w-5 text-primary" aria-hidden="true" />
                  <span>{selectedFile ? 'Choose another image' : 'Choose JPG or PNG file'}</span>
                </label>
                <input
                  id="rx-file-input"
                  type="file"
                  accept="image/jpeg,image/png,.jpg,.jpeg,.png"
                  onChange={handleFileChange}
                  className="sr-only"
                />
              </div>

              {selectedFile && (
                <div className="flex flex-wrap items-center gap-4 rounded-[20px] border border-border-subtle bg-canvas p-4">
                  {previewUrl && (
                    <img
                      src={previewUrl}
                      alt="Selected sample prescription preview"
                      className="h-24 w-24 rounded-[14px] border border-border-subtle object-cover"
                    />
                  )}
                  <div className="space-y-1">
                    <p className="type-body font-bold text-ink">{selectedFile.name}</p>
                    <p className="type-caption text-muted">
                      {(selectedFile.size / 1024).toFixed(0)} KB · {selectedFile.type}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => void handleScanUpload()}
                  disabled={!selectedFile || isScanning}
                  className="inline-flex min-h-[56px] items-center gap-2 rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover disabled:opacity-50"
                >
                  <Upload className="h-5 w-5" aria-hidden="true" />
                  <span>{isScanning ? 'Reading prescription...' : 'Read prescription'}</span>
                </button>
              </div>
            </div>

            {scanError && (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-4 rounded-[20px] border border-unknown-fg/30 bg-unknown-bg p-5 text-unknown-fg"
              >
                <div className="flex items-start gap-2.5">
                  <HelpCircle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
                  <div className="space-y-1">
                    <p className="type-body font-bold">{scanError}</p>
                    <p className="type-caption text-ink">
                      Paracetamol never guesses unclear medicine names. Nothing was saved.
                    </p>
                  </div>
                </div>
                <Link
                  to="/app/medicines"
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary px-5 type-caption font-bold text-on-primary no-underline hover:bg-primary-hover"
                >
                  Type the medicine
                </Link>
              </div>
            )}
          </section>

          {/* Step 2: Confirm every extracted field */}
          {reviewItems.length > 0 && (
            <section
              aria-labelledby="confirm-scan-heading"
              className="rounded-[28px] border-2 border-primary/40 bg-subtle p-6 sm:p-8 space-y-6"
            >
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div>
                  <p className="type-caption font-bold text-primary">
                    Step 2 of 3 · Confirm every field
                  </p>
                  <h2 id="confirm-scan-heading" className="mt-1 type-heading text-ink">
                    Check and confirm before saving
                  </h2>
                  <p className="mt-1 max-w-[62ch] type-caption text-muted">
                    Nothing is saved yet. Edit any mistake, pay extra attention to highlighted
                    low-confidence fields, and tick every box to confirm.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={handleDiscardAll}
                  className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-canvas"
                >
                  Discard scan
                </button>
              </div>

              <div className="space-y-5">
                {reviewItems.map((item, idx) => {
                  const hasLowConfidence = FIELD_META.some(
                    (meta) => item.fields[meta.key].lowConfidence,
                  );
                  const allFieldsConfirmed = FIELD_META.every(
                    (meta) => item.fields[meta.key].confirmed,
                  );

                  return (
                  <article
                    key={item.id}
                    className={[
                      'rounded-[24px] border p-5 sm:p-6 space-y-4',
                      hasLowConfidence && !allFieldsConfirmed
                        ? 'border-caution-fg/55 bg-caution-bg/35'
                        : allFieldsConfirmed
                          ? 'border-safe-fg/40 bg-card'
                          : 'border-border-subtle bg-card',
                    ].join(' ')}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="type-heading text-ink">Medicine {idx + 1}</h3>
                        {allFieldsConfirmed ? (
                          <span className="rounded-full border border-safe-fg/35 bg-safe-bg px-3 py-0.5 text-[13px] font-bold text-safe-fg">
                            Confirmed
                          </span>
                        ) : hasLowConfidence ? (
                          <span className="rounded-full border border-caution-fg/40 bg-caution-bg px-3 py-0.5 text-[13px] font-bold text-caution-fg">
                            Low confidence · check carefully
                          </span>
                        ) : (
                          <span className="rounded-full border border-border-subtle bg-subtle px-3 py-0.5 text-[13px] font-bold text-ink">
                            Review required
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeReviewItem(item.id)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-3.5 type-caption font-bold text-muted hover:text-ink"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        <span>Remove row</span>
                      </button>
                    </div>

                    <div className="grid gap-4 sm:grid-cols-2">
                      {FIELD_META.map((meta) => {
                        const field = item.fields[meta.key];
                        const pct = Math.round(field.confidence * 100);
                        const isHighlighted = field.lowConfidence && !field.confirmed;

                        return (
                          <div
                            key={meta.key}
                            className={[
                              'rounded-[20px] border p-4 space-y-2.5',
                              isHighlighted
                                ? 'border-caution-fg/50 bg-caution-bg'
                                : field.confirmed
                                  ? 'border-safe-fg/35 bg-safe-bg/40'
                                  : 'border-border-subtle bg-canvas',
                            ].join(' ')}
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <label
                                htmlFor={`${item.id}-${meta.key}`}
                                className="type-caption font-bold text-ink"
                              >
                                {meta.label}
                                {meta.required ? ' *' : ''}
                              </label>
                              <span
                                className={[
                                  'rounded-full px-2.5 py-0.5 text-[13px] font-bold',
                                  field.lowConfidence
                                    ? 'bg-card text-caution-fg border border-caution-fg/35'
                                    : 'bg-card text-muted border border-border-subtle',
                                ].join(' ')}
                              >
                                {field.lowConfidence
                                  ? `Low confidence · ${pct}%`
                                  : `Confidence · ${pct}%`}
                              </span>
                            </div>

                            {field.lowConfidence && (
                              <p className="text-[14px] font-bold text-caution-fg">
                                Check this field carefully against the prescription strip.
                              </p>
                            )}

                            <input
                              id={`${item.id}-${meta.key}`}
                              type="text"
                              value={field.value}
                              onChange={(e) => updateFieldValue(item.id, meta.key, e.target.value)}
                              placeholder={meta.placeholder}
                              className="min-h-[48px] w-full rounded-[14px] border border-border-subtle bg-card px-3.5 type-body text-ink"
                            />

                            <label className="flex min-h-[44px] cursor-pointer items-center gap-2.5 type-caption font-bold text-ink">
                              <input
                                type="checkbox"
                                checked={field.confirmed}
                                onChange={(e) =>
                                  toggleFieldConfirmed(item.id, meta.key, e.target.checked)
                                }
                                className="h-5 w-5 accent-[#A84B2B]"
                              />
                              <span>I checked and confirm this field</span>
                            </label>
                          </div>
                        );
                      })}
                    </div>
                  </article>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border-subtle pt-4">
                <p className="type-caption font-bold text-ink">
                  {missingNameCount > 0
                    ? 'Enter a medicine name for every row before saving.'
                    : unconfirmedCount > 0
                      ? `Confirm ${unconfirmedCount} of ${totalFields} remaining field(s) before saving.`
                      : `All ${totalFields} fields confirmed. Ready to save and run safety check.`}
                </p>

                <button
                  type="button"
                  onClick={() => void handleConfirmSaveAndCheck()}
                  disabled={!canConfirmAndSave}
                  className="inline-flex min-h-[56px] items-center justify-center rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover disabled:opacity-50"
                >
                  {isSavingAndChecking
                    ? 'Saving and checking safety...'
                    : 'Confirm, save, and check safety'}
                </button>
              </div>
            </section>
          )}

          {/* Step 3: Deterministic POST /check result */}
          {safetyResult && overall && (
            <section aria-labelledby="scan-safety-heading" className="space-y-5">
              <div className={`rounded-[28px] border p-6 sm:p-8 space-y-3 ${overall.card}`}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 type-caption font-bold ${overall.badge}`}
                  >
                    <overall.Icon className="h-4 w-4" aria-hidden="true" />
                    <span>{overall.label}</span>
                  </span>
                  <span className="type-caption font-bold text-ink">
                    Saved: {savedNames.join(', ')}
                  </span>
                </div>

                <h2 id="scan-safety-heading" className="type-heading text-ink">
                  {safetyResult.message}
                </h2>
                <p className="type-caption text-ink">
                  Checked using fixed safety rules against {activeProfile.shortName}&apos;s saved
                  medicines and allergies.
                </p>
              </div>

              {safetyResult.reasons.length > 0 && (
                <ul className="space-y-4">
                  {safetyResult.reasons.map((reason, idx) => {
                    const p = safetyPalette(reason.severity);
                    return (
                      <li
                        key={`${reason.type}-${idx}`}
                        className={`rounded-[28px] border p-6 space-y-3 ${p.card}`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="type-heading text-ink">{reason.title}</h3>
                          <div className="flex flex-wrap gap-2">
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-0.5 type-caption font-bold ${p.badge}`}
                            >
                              <p.Icon className="h-4 w-4" aria-hidden="true" />
                              <span>{p.label}</span>
                            </span>
                            {!reason.verified && (
                              <span className="rounded-full border border-border-subtle bg-card px-3 py-0.5 type-caption font-bold text-muted">
                                Not yet verified
                              </span>
                            )}
                          </div>
                        </div>

                        <dl className="space-y-2 type-body text-ink">
                          <div>
                            <dt className="type-caption font-bold text-muted">What</dt>
                            <dd>{reason.what}</dd>
                          </div>
                          <div>
                            <dt className="type-caption font-bold text-muted">Why</dt>
                            <dd>{reason.why}</dd>
                          </div>
                          <div>
                            <dt className="type-caption font-bold text-muted">What to do</dt>
                            <dd>{reason.what_to_do}</dd>
                          </div>
                        </dl>

                        {reason.source_link && (
                          <p className="type-caption text-muted">
                            Source:{' '}
                            <a
                              href={reason.source_link}
                              target="_blank"
                              rel="noreferrer"
                              className="underline text-ink"
                            >
                              {reason.source_link}
                            </a>
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}

              <div className="flex flex-wrap gap-3">
                <Link
                  to="/app/safety"
                  className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-primary px-6 type-body font-bold text-on-primary no-underline hover:bg-primary-hover"
                >
                  Open full Safety screen
                </Link>
                <Link
                  to="/app/medicines"
                  className="inline-flex min-h-[52px] items-center justify-center rounded-full border border-border-subtle bg-card px-6 type-body font-bold text-ink no-underline hover:bg-subtle"
                >
                  View my medicines
                </Link>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
