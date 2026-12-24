import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { Activity, Plus, RefreshCw, Trash2 } from 'lucide-react';
import { useDemoFamily } from '../context/DemoFamilyContext';
import { useAuth } from '../context/AuthContext';
import { useAppSettings } from '../context/AppSettingsContext';
import { supabase } from '../lib/supabase';
import {
  isSessionExpiredError,
  toPlainServiceError,
  withTimeout,
} from '../lib/plainErrors';
import {
  formatVitalSummaryParts,
  loadDemoVitals,
  saveDemoVitals,
  SUGAR_CONTEXT_LABELS,
  validateVitalInput,
  type SugarContext,
  type VitalReading,
} from '../lib/vitalsStore';
import { VitalsTrendChart, type TrendPoint } from '../components/vitals/VitalsTrendChart';
import { PersonChooser } from '../components/layout/PersonChooser';
import { PageHeaderBand, type HeaderSummaryItem } from '../components/layout/PageHeaderBand';

interface ChildOption {
  id: string;
  fullName: string;
  age: number;
}

function nowLocalInputValue(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

function shortDateLabel(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
}

export function VitalsPage() {
  const { isSignedInMode, activeProfile } = useDemoFamily();
  const { user, handleSessionExpired } = useAuth();
  const { announce } = useAppSettings();

  const [demoVitals, setDemoVitals] = useState<VitalReading[]>(() => loadDemoVitals());
  const [signedInVitals, setSignedInVitals] = useState<VitalReading[]>([]);
  const [childOptions, setChildOptions] = useState<ChildOption[]>([]);
  const [selectedSignedInMember, setSelectedSignedInMember] = useState<string>('self');

  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  // Form fields
  const [bpSystolic, setBpSystolic] = useState('');
  const [bpDiastolic, setBpDiastolic] = useState('');
  const [bloodSugarMgDl, setBloodSugarMgDl] = useState('');
  const [sugarContext, setSugarContext] = useState<SugarContext>('');
  const [weightKg, setWeightKg] = useState('');
  const [temperatureC, setTemperatureC] = useState('');
  const [recordedAt, setRecordedAt] = useState(() => nowLocalInputValue());
  const [notes, setNotes] = useState('');

  const loadSignedInVitals = useCallback(async () => {
    if (!isSignedInMode || !supabase || !user) return;
    setLoading(true);
    setErrorMsg(null);

    try {
      const [{ data: vitalsRows, error: vitErr }, { data: childRows, error: childErr }] =
        await withTimeout(
          Promise.all([
            supabase
              .from('vitals_logs')
              .select(
                'id, member_type, child_profile_id, recorded_at, bp_systolic, bp_diastolic, blood_sugar_mg_dl, sugar_context, weight_kg, temperature_c, notes',
              )
              .eq('patient_user_id', user.id)
              .order('recorded_at', { ascending: false })
              .limit(200),
            supabase
              .from('child_profiles')
              .select('id, full_name, age')
              .eq('parent_user_id', user.id)
              .order('created_at', { ascending: true }),
          ]),
          12000,
        );

      const firstErr = vitErr || childErr;
      if (firstErr) {
        if (isSessionExpiredError(firstErr)) void handleSessionExpired();
        setErrorMsg(toPlainServiceError(firstErr, 'database'));
        return;
      }

      const mappedChildren: ChildOption[] = (childRows ?? []).map((c) => ({
        id: String(c.id),
        fullName: String(c.full_name),
        age: Number(c.age),
      }));
      setChildOptions(mappedChildren);

      const mappedVitals: VitalReading[] = (vitalsRows ?? []).map((r) => ({
        id: String(r.id),
        memberKey: r.member_type === 'child' && r.child_profile_id ? String(r.child_profile_id) : 'self',
        recordedAt: String(r.recorded_at),
        bpSystolic: r.bp_systolic !== null ? Number(r.bp_systolic) : null,
        bpDiastolic: r.bp_diastolic !== null ? Number(r.bp_diastolic) : null,
        bloodSugarMgDl: r.blood_sugar_mg_dl !== null ? Number(r.blood_sugar_mg_dl) : null,
        sugarContext: (r.sugar_context as SugarContext) || '',
        weightKg: r.weight_kg !== null ? Number(r.weight_kg) : null,
        temperatureC: r.temperature_c !== null ? Number(r.temperature_c) : null,
        notes: String(r.notes || ''),
      }));
      setSignedInVitals(mappedVitals);
    } catch (err) {
      setErrorMsg(toPlainServiceError(err, 'database'));
    } finally {
      setLoading(false);
    }
  }, [isSignedInMode, user, handleSessionExpired]);

  useEffect(() => {
    void loadSignedInVitals();
  }, [loadSignedInVitals]);

  const activeMemberKey = isSignedInMode ? selectedSignedInMember : activeProfile.id;
  const activeMemberName = useMemo(() => {
    if (!isSignedInMode) return `${activeProfile.fullName} (${activeProfile.shortName})`;
    if (selectedSignedInMember === 'self') return activeProfile.fullName;
    const child = childOptions.find((c) => c.id === selectedSignedInMember);
    return child ? `${child.fullName} (Age ${child.age})` : activeProfile.fullName;
  }, [isSignedInMode, activeProfile, selectedSignedInMember, childOptions]);

  const memberReadingsDesc = useMemo(() => {
    const source = isSignedInMode ? signedInVitals : demoVitals;
    return source
      .filter((r) => r.memberKey === activeMemberKey)
      .sort((a, b) => new Date(b.recordedAt).getTime() - new Date(a.recordedAt).getTime());
  }, [isSignedInMode, signedInVitals, demoVitals, activeMemberKey]);

  const chronological = useMemo(
    () => [...memberReadingsDesc].reverse(),
    [memberReadingsDesc],
  );

  const bpPoints = useMemo<TrendPoint[]>(
    () =>
      chronological
        .filter((r) => r.bpSystolic !== null && r.bpDiastolic !== null)
        .map((r) => ({
          id: r.id,
          dateLabel: shortDateLabel(r.recordedAt),
          value: r.bpSystolic as number,
          secondaryValue: r.bpDiastolic as number,
        })),
    [chronological],
  );

  const sugarPoints = useMemo<TrendPoint[]>(
    () =>
      chronological
        .filter((r) => r.bloodSugarMgDl !== null)
        .map((r) => ({
          id: r.id,
          dateLabel: shortDateLabel(r.recordedAt),
          value: r.bloodSugarMgDl as number,
        })),
    [chronological],
  );

  const weightPoints = useMemo<TrendPoint[]>(
    () =>
      chronological
        .filter((r) => r.weightKg !== null)
        .map((r) => ({
          id: r.id,
          dateLabel: shortDateLabel(r.recordedAt),
          value: r.weightKg as number,
        })),
    [chronological],
  );

  const tempPoints = useMemo<TrendPoint[]>(
    () =>
      chronological
        .filter((r) => r.temperatureC !== null)
        .map((r) => ({
          id: r.id,
          dateLabel: shortDateLabel(r.recordedAt),
          value: r.temperatureC as number,
        })),
    [chronological],
  );

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    const validated = validateVitalInput({
      bpSystolic,
      bpDiastolic,
      bloodSugarMgDl,
      sugarContext,
      weightKg,
      temperatureC,
      recordedAt,
      notes,
    });

    if (!validated.ok) {
      setErrorMsg(validated.error);
      return;
    }

    const payload = validated.value;

    if (isSignedInMode && supabase && user) {
      setSaving(true);
      try {
        const isChild = selectedSignedInMember !== 'self';
        const { error } = await withTimeout(
          supabase.from('vitals_logs').insert({
            patient_user_id: user.id,
            member_type: isChild ? 'child' : 'self',
            child_profile_id: isChild ? selectedSignedInMember : null,
            recorded_at: payload.recordedAt,
            bp_systolic: payload.bpSystolic,
            bp_diastolic: payload.bpDiastolic,
            blood_sugar_mg_dl: payload.bloodSugarMgDl,
            sugar_context: payload.sugarContext,
            weight_kg: payload.weightKg,
            temperature_c: payload.temperatureC,
            notes: payload.notes,
          }),
          12000,
        );

        if (error) {
          if (isSessionExpiredError(error)) void handleSessionExpired();
          setErrorMsg(toPlainServiceError(error, 'database'));
          return;
        }

        await loadSignedInVitals();
      } catch (err) {
        setErrorMsg(toPlainServiceError(err, 'database'));
        return;
      } finally {
        setSaving(false);
      }
    } else {
      const next: VitalReading = {
        id: `vital-${Date.now()}`,
        memberKey: activeMemberKey,
        ...payload,
      };
      const updated = [next, ...demoVitals];
      setDemoVitals(updated);
      saveDemoVitals(updated);
    }

    setBpSystolic('');
    setBpDiastolic('');
    setBloodSugarMgDl('');
    setSugarContext('');
    setWeightKg('');
    setTemperatureC('');
    setRecordedAt(nowLocalInputValue());
    setNotes('');
    setStatusMsg('Reading saved to your log.');
    announce('Vital reading saved.');
  };

  const handleDelete = async (readingId: string) => {
    setErrorMsg(null);
    setStatusMsg(null);

    if (isSignedInMode && supabase && user) {
      try {
        const { error } = await withTimeout(
          supabase
            .from('vitals_logs')
            .delete()
            .eq('id', readingId)
            .eq('patient_user_id', user.id),
          12000,
        );
        if (error) {
          if (isSessionExpiredError(error)) void handleSessionExpired();
          setErrorMsg(toPlainServiceError(error, 'database'));
          return;
        }
        setSignedInVitals((prev) => prev.filter((r) => r.id !== readingId));
      } catch (err) {
        setErrorMsg(toPlainServiceError(err, 'database'));
        return;
      }
    } else {
      const updated = demoVitals.filter((r) => r.id !== readingId);
      setDemoVitals(updated);
      saveDemoVitals(updated);
    }

    setStatusMsg('Reading removed from your log.');
    announce('Vital reading removed.');
  };

  const latestReading = memberReadingsDesc[0] ?? null;
  const latestSummaryParts = latestReading ? formatVitalSummaryParts(latestReading) : [];
  const headerSummary: HeaderSummaryItem[] = [
    {
      label: `${memberReadingsDesc.length} ${memberReadingsDesc.length === 1 ? 'reading' : 'readings'} logged`,
    },
    ...(latestSummaryParts[0] ? [{ label: `Latest: ${latestSummaryParts[0]}` }] : []),
    { label: 'Personal log only' },
  ];

  return (
    <div className="space-y-8">
      <PageHeaderBand summaryItems={headerSummary}>
        <div className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="type-display text-ink">Vitals tracker</h1>
              <p className="mt-1.5 max-w-[54ch] type-body text-muted">
                Record readings and view trends over time.
              </p>
            </div>

            {isSignedInMode && (
              <button
                type="button"
                onClick={() => void loadSignedInVitals()}
                disabled={loading}
                className="inline-flex min-h-[48px] items-center gap-2 rounded-[12px] bg-subtle px-4 type-caption font-bold text-ink hover:bg-card"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>Refresh</span>
              </button>
            )}
          </div>

          <PersonChooser />
        </div>
      </PageHeaderBand>

      <div className="two-col-layout">
        <div className="min-w-0 space-y-6">

      {/* Strict no-interpretation disclosure */}
      <section
        aria-label="Log notice"
        className="flex items-start gap-3 rounded-[24px] border border-border-subtle bg-subtle p-5"
      >
        <Activity className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
        <p className="max-w-[66ch] type-caption text-ink">
          <strong>Personal log only — no automatic interpretation.</strong> Paracetamol stores your
          numbers and plots trends over time so you can share them with your doctor. It never
          labels a reading or suggests medicine changes.
        </p>
      </section>

      {/* Signed-in family member selector (Self + parent-managed child profiles) */}
      {isSignedInMode && childOptions.length > 0 && (
        <section
          aria-label="Choose family member for vitals"
          className="rounded-[24px] border border-border-subtle bg-card p-5 space-y-3"
        >
          <p className="type-caption font-bold text-ink">Log and view vitals for</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedSignedInMember('self')}
              aria-pressed={selectedSignedInMember === 'self'}
              className={[
                'min-h-[48px] rounded-full border px-4 type-caption font-bold',
                selectedSignedInMember === 'self'
                  ? 'border-primary bg-primary text-on-primary'
                  : 'border-border-subtle bg-canvas text-ink hover:bg-subtle',
              ].join(' ')}
            >
              {activeProfile.fullName} (Self)
            </button>
            {childOptions.map((child) => (
              <button
                key={child.id}
                type="button"
                onClick={() => setSelectedSignedInMember(child.id)}
                aria-pressed={selectedSignedInMember === child.id}
                className={[
                  'min-h-[48px] rounded-full border px-4 type-caption font-bold',
                  selectedSignedInMember === child.id
                    ? 'border-primary bg-primary text-on-primary'
                    : 'border-border-subtle bg-canvas text-ink hover:bg-subtle',
                ].join(' ')}
              >
                {child.fullName} ({child.age})
              </button>
            ))}
          </div>
        </section>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-[20px] border border-danger-fg/30 bg-danger-bg p-4 type-caption font-bold text-danger-fg"
        >
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-[20px] border border-safe-fg/30 bg-safe-bg p-4 type-caption font-bold text-safe-fg"
        >
          {statusMsg}
        </div>
      )}

      {/* Add reading form */}
      <section
        aria-labelledby="add-vital-heading"
        className="rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8 space-y-5"
      >
        <div>
          <h2 id="add-vital-heading" className="type-heading text-ink">
            Record a measurement
          </h2>
          <p className="mt-1 type-caption text-muted">
            Fill in any one or more fields below. Leave unused fields blank.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="vital-bp-sys" className="block type-caption font-bold text-ink">
                BP systolic (mmHg)
              </label>
              <input
                id="vital-bp-sys"
                type="number"
                inputMode="numeric"
                min={40}
                max={300}
                step={1}
                value={bpSystolic}
                onChange={(e) => setBpSystolic(e.target.value)}
                placeholder="126"
                className="mt-1.5 min-h-[52px] w-full rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
              />
            </div>

            <div>
              <label htmlFor="vital-bp-dia" className="block type-caption font-bold text-ink">
                BP diastolic (mmHg)
              </label>
              <input
                id="vital-bp-dia"
                type="number"
                inputMode="numeric"
                min={20}
                max={200}
                step={1}
                value={bpDiastolic}
                onChange={(e) => setBpDiastolic(e.target.value)}
                placeholder="80"
                className="mt-1.5 min-h-[52px] w-full rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
              />
            </div>

            <div>
              <label htmlFor="vital-sugar" className="block type-caption font-bold text-ink">
                Blood sugar (mg/dL)
              </label>
              <input
                id="vital-sugar"
                type="number"
                inputMode="decimal"
                min={10}
                max={1200}
                step="0.1"
                value={bloodSugarMgDl}
                onChange={(e) => setBloodSugarMgDl(e.target.value)}
                placeholder="118"
                className="mt-1.5 min-h-[52px] w-full rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
              />
            </div>

            <div>
              <label htmlFor="vital-sugar-ctx" className="block type-caption font-bold text-ink">
                Blood sugar timing (optional)
              </label>
              <select
                id="vital-sugar-ctx"
                value={sugarContext}
                onChange={(e) => setSugarContext(e.target.value as SugarContext)}
                className="mt-1.5 min-h-[52px] w-full rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
              >
                {Object.entries(SUGAR_CONTEXT_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="vital-weight" className="block type-caption font-bold text-ink">
                Weight (kg)
              </label>
              <input
                id="vital-weight"
                type="number"
                inputMode="decimal"
                min={1}
                max={400}
                step="0.1"
                value={weightKg}
                onChange={(e) => setWeightKg(e.target.value)}
                placeholder="58.2"
                className="mt-1.5 min-h-[52px] w-full rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
              />
            </div>

            <div>
              <label htmlFor="vital-temp" className="block type-caption font-bold text-ink">
                Temperature (°C)
              </label>
              <input
                id="vital-temp"
                type="number"
                inputMode="decimal"
                min={30}
                max={45}
                step="0.1"
                value={temperatureC}
                onChange={(e) => setTemperatureC(e.target.value)}
                placeholder="36.7"
                className="mt-1.5 min-h-[52px] w-full rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
              />
            </div>

            <div>
              <label htmlFor="vital-time" className="block type-caption font-bold text-ink">
                Date and time
              </label>
              <input
                id="vital-time"
                type="datetime-local"
                value={recordedAt}
                onChange={(e) => setRecordedAt(e.target.value)}
                className="mt-1.5 min-h-[52px] w-full rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
              />
            </div>

            <div>
              <label htmlFor="vital-notes" className="block type-caption font-bold text-ink">
                Notes (optional)
              </label>
              <input
                id="vital-notes"
                type="text"
                maxLength={500}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Before breakfast, seated 5 minutes"
                className="mt-1.5 min-h-[52px] w-full rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[56px] items-center gap-2 rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover disabled:opacity-50"
          >
            <Plus className="h-5 w-5" aria-hidden="true" />
            <span>{saving ? 'Saving reading...' : 'Save reading'}</span>
          </button>
        </form>
      </section>

      {/* Trend charts */}
      <section aria-labelledby="vitals-trends-heading" className="space-y-4">
        <div>
          <h2 id="vitals-trends-heading" className="type-heading text-ink">
            Trend charts
          </h2>
          <p className="mt-1 type-caption text-muted">
            Plots show your recorded measurements in date order without automatic categories.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <VitalsTrendChart
            title="Blood pressure"
            unit="mmHg"
            primaryLabel="Systolic"
            secondaryLabel="Diastolic"
            points={bpPoints}
          />
          <VitalsTrendChart
            title="Blood sugar"
            unit="mg/dL"
            primaryLabel="Blood sugar"
            points={sugarPoints}
          />
          <VitalsTrendChart
            title="Weight"
            unit="kg"
            primaryLabel="Weight"
            points={weightPoints}
          />
          <VitalsTrendChart
            title="Temperature"
            unit="°C"
            primaryLabel="Temperature"
            points={tempPoints}
          />
        </div>
      </section>

      {/* Reading history */}
      <section aria-labelledby="vitals-history-heading" className="space-y-4">
        <h2 id="vitals-history-heading" className="type-heading text-ink">
          Saved readings ({memberReadingsDesc.length})
        </h2>

        {memberReadingsDesc.length === 0 ? (
          <div className="space-y-3 rounded-[24px] bg-card p-6">
            <h3 className="type-heading text-ink">No readings logged yet</h3>
            <p className="type-body text-muted">
              Add your first reading above to start tracking trends for {activeMemberName}.
            </p>
            <a
              href="#vitals-bp-sys"
              className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary px-5 type-caption font-bold text-on-primary no-underline hover:bg-primary-hover"
            >
              Log first reading
            </a>
          </div>
        ) : (
          <ul className="space-y-3">
            {memberReadingsDesc.map((reading) => {
              const parts = formatVitalSummaryParts(reading);
              return (
                <li
                  key={reading.id}
                  className="flex flex-wrap items-start justify-between gap-4 rounded-[24px] border border-border-subtle bg-card p-5"
                >
                  <div className="space-y-1.5">
                    <p className="type-caption font-bold text-primary">
                      {new Date(reading.recordedAt).toLocaleString()}
                    </p>
                    <p className="type-body font-bold text-ink">{parts.join(' · ')}</p>
                    {reading.notes && (
                      <p className="max-w-[60ch] type-caption text-muted">Note: {reading.notes}</p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => void handleDelete(reading.id)}
                    className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-muted hover:bg-subtle hover:text-ink"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                    <span>Remove</span>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
        </div>

        {/* Right-hand context rail (320px at >=1100px): neutral vitals summary */}
        <aside aria-label="Vitals summary" className="space-y-4">
          <section className="space-y-3 rounded-[24px] bg-card p-5">
            <h2 className="type-caption font-bold text-ink">Summary · {activeMemberName}</h2>
            <dl className="space-y-2 type-caption">
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">Saved readings</dt>
                <dd className="font-bold text-ink">{memberReadingsDesc.length}</dd>
              </div>
              <div className="flex items-center justify-between gap-2">
                <dt className="text-muted">Latest date</dt>
                <dd className="font-bold text-ink">
                  {latestReading ? shortDateLabel(latestReading.recordedAt) : 'None yet'}
                </dd>
              </div>
              {latestSummaryParts.length > 0 && (
                <div>
                  <dt className="text-muted">Latest entry</dt>
                  <dd className="mt-1 font-bold text-ink">{latestSummaryParts.join(' · ')}</dd>
                </div>
              )}
            </dl>
            <Link
              to="/app/reports"
              className="inline-flex min-h-[48px] w-full items-center justify-center rounded-[12px] bg-subtle px-4 type-caption font-bold text-ink no-underline hover:bg-canvas"
            >
              Open Reports and PDF
            </Link>
          </section>
        </aside>
      </div>
    </div>
  );
}
