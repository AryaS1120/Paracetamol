import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { CalendarOff, Plus, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../context/AuthContext';
import {
  isSessionExpiredError,
  toPlainServiceError,
  withTimeout,
} from '../../lib/plainErrors';
import { formatShortDateKey } from '../../lib/appointmentsExport';

export interface DoctorTimeOffRow {
  id: string;
  start_date: string;
  end_date: string;
  note: string;
}

export interface EditableDoctorProfile {
  speciality: string;
  city: string;
  languages: string[];
  consultation_mode: 'in_person' | 'online' | 'both';
  bio?: string;
  accepting_new_bookings?: boolean;
  registration_number: string;
  clinic_address?: string;
}

interface DoctorTimeOffSectionProps {
  doctorUserId: string;
  demoMode?: boolean;
  externalRows?: DoctorTimeOffRow[];
  onTimeOffChange?: (rows: DoctorTimeOffRow[]) => void;
}

export function DoctorTimeOffSection({
  doctorUserId,
  demoMode = false,
  externalRows,
  onTimeOffChange,
}: DoctorTimeOffSectionProps) {
  const { handleSessionExpired } = useAuth();
  const [rows, setRows] = useState<DoctorTimeOffRow[]>(() => externalRows ?? []);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (demoMode && externalRows) {
      setRows(externalRows);
    }
  }, [demoMode, externalRows]);

  const loadTimeOff = useCallback(async () => {
    if (demoMode || !supabase) return;
    try {
      const { data, error } = await withTimeout(
        supabase
          .from('doctor_time_off')
          .select('id, start_date, end_date, note')
          .eq('doctor_user_id', doctorUserId)
          .order('start_date', { ascending: true }),
        12000,
      );

      if (error) {
        if (isSessionExpiredError(error)) void handleSessionExpired();
        setErrorMsg(toPlainServiceError(error, 'database'));
        return;
      }

      const loaded = (data ?? []) as DoctorTimeOffRow[];
      setRows(loaded);
      onTimeOffChange?.(loaded);
    } catch (err) {
      setErrorMsg(toPlainServiceError(err, 'database'));
    }
  }, [demoMode, doctorUserId, handleSessionExpired, onTimeOffChange]);

  useEffect(() => {
    void loadTimeOff();
  }, [loadTimeOff]);

  const handleAddTimeOff = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    if (!startDate || !endDate) {
      setErrorMsg('Choose both a start date and an end date.');
      return;
    }
    if (endDate < startDate) {
      setErrorMsg('End date must be on or after the start date.');
      return;
    }

    if (demoMode) {
      const nextRow: DoctorTimeOffRow = {
        id: `demo-timeoff-${Date.now()}`,
        start_date: startDate,
        end_date: endDate,
        note: note.trim().slice(0, 200),
      };
      const nextRows = [...rows, nextRow].sort((a, b) => a.start_date.localeCompare(b.start_date));
      setRows(nextRows);
      onTimeOffChange?.(nextRows);
      setStartDate('');
      setEndDate('');
      setNote('');
      setStatusMsg('Time off saved in memory (demo mode).');
      return;
    }

    if (!supabase) return;

    setSaving(true);
    try {
      const { error } = await withTimeout(
        supabase.from('doctor_time_off').insert({
          doctor_user_id: doctorUserId,
          start_date: startDate,
          end_date: endDate,
          note: note.trim().slice(0, 200),
        }),
        12000,
      );
      if (error) {
        if (isSessionExpiredError(error)) void handleSessionExpired();
        setErrorMsg(toPlainServiceError(error, 'database'));
        return;
      }

      setStartDate('');
      setEndDate('');
      setNote('');
      setStatusMsg('Time off saved. Patients cannot book on those dates.');
      await loadTimeOff();
    } catch (err) {
      setErrorMsg(toPlainServiceError(err, 'database'));
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTimeOff = async (id: string) => {
    setErrorMsg(null);
    setStatusMsg(null);
    if (demoMode) {
      const nextRows = rows.filter((r) => r.id !== id);
      setRows(nextRows);
      onTimeOffChange?.(nextRows);
      setStatusMsg('Time off removed.');
      return;
    }
    if (!supabase) return;
    try {
      const { error } = await withTimeout(
        supabase
          .from('doctor_time_off')
          .delete()
          .eq('id', id)
          .eq('doctor_user_id', doctorUserId),
        12000,
      );
      if (error) {
        if (isSessionExpiredError(error)) void handleSessionExpired();
        setErrorMsg(toPlainServiceError(error, 'database'));
        return;
      }
      setStatusMsg('Time off removed.');
      await loadTimeOff();
    } catch (err) {
      setErrorMsg(toPlainServiceError(err, 'database'));
    }
  };

  return (
    <section
      aria-labelledby="doctor-time-off-heading"
      className="rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8 space-y-5"
    >
      <div className="space-y-1.5">
        <div className="flex items-center gap-2">
          <CalendarOff className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 id="doctor-time-off-heading" className="type-heading text-ink">
            Time off
          </h2>
        </div>
        <p className="max-w-[60ch] type-caption text-muted">
          Block dates when you are away. Patients see only that you are on leave on those dates,
          never your note.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-[18px] border border-danger-fg/30 bg-danger-bg p-4 type-caption font-bold text-danger-fg"
        >
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div
          role="status"
          className="rounded-[18px] border border-safe-fg/30 bg-safe-bg p-4 type-caption font-bold text-safe-fg"
        >
          {statusMsg}
        </div>
      )}

      <form onSubmit={handleAddTimeOff} className="space-y-4 rounded-[20px] bg-subtle p-4 sm:p-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="timeoff-start" className="block type-caption font-bold text-ink">
              Start date
            </label>
            <input
              id="timeoff-start"
              type="date"
              required
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="mt-1 min-h-[48px] w-full rounded-[14px] border border-border-subtle bg-card px-3.5 type-body text-ink"
            />
          </div>
          <div>
            <label htmlFor="timeoff-end" className="block type-caption font-bold text-ink">
              End date
            </label>
            <input
              id="timeoff-end"
              type="date"
              required
              min={startDate || undefined}
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="mt-1 min-h-[48px] w-full rounded-[14px] border border-border-subtle bg-card px-3.5 type-body text-ink"
            />
          </div>
        </div>

        <div>
          <label htmlFor="timeoff-note" className="block type-caption font-bold text-ink">
            Private note (optional, never shown to patients)
          </label>
          <input
            id="timeoff-note"
            type="text"
            maxLength={200}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Conference or personal leave"
            className="mt-1 min-h-[48px] w-full rounded-[14px] border border-border-subtle bg-card px-3.5 type-body text-ink"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-primary px-5 type-caption font-bold text-on-primary hover:bg-primary-hover disabled:opacity-50"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{saving ? 'Saving...' : 'Add time off'}</span>
        </button>
      </form>

      {rows.length === 0 ? (
        <p className="type-body text-muted">No time-off dates scheduled.</p>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((row) => (
            <li
              key={row.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-border-subtle bg-canvas px-4 py-3"
            >
              <div className="space-y-0.5">
                <p className="type-body font-bold text-ink">
                  {formatShortDateKey(row.start_date)} – {formatShortDateKey(row.end_date)}
                </p>
                {row.note && (
                  <p className="type-caption text-muted">Private note: {row.note}</p>
                )}
              </div>
              <button
                type="button"
                onClick={() => void handleDeleteTimeOff(row.id)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-danger-fg/30 bg-danger-bg px-4 type-caption font-bold text-danger-fg"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
                <span>Remove</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

interface DoctorProfileEditorProps {
  profile: EditableDoctorProfile;
  demoMode?: boolean;
  onDemoSave?: (updates: Partial<EditableDoctorProfile>) => void;
  onSaved: () => Promise<void>;
}

export function DoctorProfileEditor({
  profile,
  demoMode = false,
  onDemoSave,
  onSaved,
}: DoctorProfileEditorProps) {
  const { handleSessionExpired } = useAuth();
  const [bio, setBio] = useState(profile.bio ?? '');
  const [speciality, setSpeciality] = useState(profile.speciality);
  const [city, setCity] = useState(profile.city);
  const [languagesText, setLanguagesText] = useState(profile.languages.join(', '));
  const [mode, setMode] = useState<'in_person' | 'online' | 'both'>(profile.consultation_mode);
  const [acceptingNewBookings, setAcceptingNewBookings] = useState(
    profile.accepting_new_bookings ?? true,
  );
  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setBio(profile.bio ?? '');
    setSpeciality(profile.speciality);
    setCity(profile.city);
    setLanguagesText(profile.languages.join(', '));
    setMode(profile.consultation_mode);
    setAcceptingNewBookings(profile.accepting_new_bookings ?? true);
  }, [profile]);

  const handleSave = async (event: FormEvent) => {
    event.preventDefault();
    setErrorMsg(null);
    setStatusMsg(null);

    const trimmedBio = bio.trim();
    if (trimmedBio.length > 300) {
      setErrorMsg('Bio must be 300 characters or fewer.');
      return;
    }
    if (!speciality.trim()) {
      setErrorMsg('Enter your speciality.');
      return;
    }
    if (!city.trim()) {
      setErrorMsg('Enter your city.');
      return;
    }
    const parsedLangs = languagesText
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parsedLangs.length === 0) {
      setErrorMsg('Add at least one language you speak.');
      return;
    }

    if (demoMode) {
      onDemoSave?.({
        bio: trimmedBio,
        speciality: speciality.trim(),
        city: city.trim(),
        languages: parsedLangs,
        consultation_mode: mode,
        accepting_new_bookings: acceptingNewBookings,
      });
      setStatusMsg('Profile updated in memory (demo mode).');
      return;
    }

    if (!supabase) return;

    setSaving(true);
    try {
      const { error } = await withTimeout(
        supabase.rpc('update_my_doctor_profile', {
          p_bio: trimmedBio,
          p_languages: parsedLangs,
          p_speciality: speciality.trim(),
          p_consultation_mode: mode,
          p_city: city.trim(),
          p_accepting_new_bookings: acceptingNewBookings,
        }),
        12000,
      );

      if (error) {
        if (isSessionExpiredError(error)) void handleSessionExpired();
        setErrorMsg(toPlainServiceError(error, 'database'));
        return;
      }

      setStatusMsg('Profile updated.');
      await onSaved();
    } catch (err) {
      setErrorMsg(toPlainServiceError(err, 'database'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-labelledby="doctor-profile-editor-heading"
      className="rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8 space-y-5"
    >
      <div className="space-y-1.5">
        <h2 id="doctor-profile-editor-heading" className="type-heading text-ink">
          Profile and booking status
        </h2>
        <p className="max-w-[60ch] type-caption text-muted">
          Your registration number and clinic address stay private and are never shown to patients.
        </p>
      </div>

      {errorMsg && (
        <div
          role="alert"
          className="rounded-[18px] border border-danger-fg/30 bg-danger-bg p-4 type-caption font-bold text-danger-fg"
        >
          {errorMsg}
        </div>
      )}

      {statusMsg && (
        <div
          role="status"
          className="rounded-[18px] border border-safe-fg/30 bg-safe-bg p-4 type-caption font-bold text-safe-fg"
        >
          {statusMsg}
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[20px] border border-border-subtle bg-subtle p-4">
          <div className="space-y-0.5">
            <p className="type-body font-bold text-ink">Accepting new bookings</p>
            <p className="type-caption text-muted">
              Turn this off to pause new patient booking requests.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={acceptingNewBookings}
            onClick={() => setAcceptingNewBookings((prev) => !prev)}
            className={[
              'inline-flex min-h-[48px] min-w-[92px] items-center justify-center rounded-full px-4 type-caption font-bold transition-colors',
              acceptingNewBookings
                ? 'bg-primary text-on-primary'
                : 'border border-border-subtle bg-card text-ink',
            ].join(' ')}
          >
            {acceptingNewBookings ? 'On' : 'Off'}
          </button>
        </div>

        <div>
          <label htmlFor="doc-edit-bio" className="block type-caption font-bold text-ink">
            Bio ({bio.length}/300)
          </label>
          <textarea
            id="doc-edit-bio"
            rows={3}
            maxLength={300}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Share a short plain-language summary of your practice."
            className="mt-1 w-full rounded-[16px] border border-border-subtle bg-canvas px-4 py-3 type-body text-ink"
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="doc-edit-spec" className="block type-caption font-bold text-ink">
              Speciality
            </label>
            <input
              id="doc-edit-spec"
              type="text"
              required
              value={speciality}
              onChange={(e) => setSpeciality(e.target.value)}
              className="mt-1 min-h-[48px] w-full rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
            />
          </div>

          <div>
            <label htmlFor="doc-edit-city" className="block type-caption font-bold text-ink">
              City
            </label>
            <input
              id="doc-edit-city"
              type="text"
              required
              value={city}
              onChange={(e) => setCity(e.target.value)}
              className="mt-1 min-h-[48px] w-full rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
            />
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="doc-edit-langs" className="block type-caption font-bold text-ink">
              Languages spoken
            </label>
            <input
              id="doc-edit-langs"
              type="text"
              required
              value={languagesText}
              onChange={(e) => setLanguagesText(e.target.value)}
              placeholder="English, Marathi, Hindi"
              className="mt-1 min-h-[48px] w-full rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
            />
          </div>

          <div>
            <label htmlFor="doc-edit-mode" className="block type-caption font-bold text-ink">
              Visit types
            </label>
            <select
              id="doc-edit-mode"
              value={mode}
              onChange={(e) => setMode(e.target.value as 'in_person' | 'online' | 'both')}
              className="mt-1 min-h-[48px] w-full rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
            >
              <option value="in_person">Clinic visits only</option>
              <option value="online">Online video (Jitsi) only</option>
              <option value="both">Clinic and online video</option>
            </select>
          </div>
        </div>

        <p className="rounded-[16px] border border-border-subtle bg-canvas px-4 py-3 type-caption text-muted">
          Private fields (visible only to you and admins): Registration{' '}
          {profile.registration_number}
          {profile.clinic_address ? ` · ${profile.clinic_address}` : ''}
        </p>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save profile'}
        </button>
      </form>
    </section>
  );
}
