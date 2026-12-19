import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Calendar, Check, Clock, Video, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import {
  DAY_OF_WEEK_LABELS,
  SLOT_LENGTH_OPTIONS,
  VISIT_TYPE_LABELS,
  type AppointmentStatus,
  type VisitType,
  type WeeklyAvailabilityRule,
} from '../../lib/appointmentsExport';

interface DoctorAppointmentRow {
  id: string;
  patient_user_id: string;
  patientName: string;
  visit_type: VisitType;
  slot_start: string;
  slot_end: string;
  status: AppointmentStatus;
  patient_note: string;
  doctor_note: string;
  suggested_start: string | null;
  suggested_end: string | null;
  jitsi_meeting_url: string | null;
}

interface DayDraft {
  day_of_week: number;
  is_active: boolean;
  start_time: string;
  end_time: string;
}

function buildDefaultSchedule(): DayDraft[] {
  return DAY_OF_WEEK_LABELS.map((_, dow) => ({
    day_of_week: dow,
    is_active: dow >= 1 && dow <= 6, // Mon-Sat by default
    start_time: '10:00',
    end_time: '17:00',
  }));
}

function trimSeconds(timeStr: string): string {
  const parts = String(timeStr || '10:00').split(':');
  return `${parts[0] || '10'}:${parts[1] || '00'}`;
}

function toDatetimeLocalValue(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

export function DoctorAppointmentsSection({ doctorUserId }: { doctorUserId: string }) {
  const [slotLength, setSlotLength] = useState<number>(30);
  const [schedule, setSchedule] = useState<DayDraft[]>(buildDefaultSchedule);
  const [appointments, setAppointments] = useState<DoctorAppointmentRow[]>([]);
  const [savingSchedule, setSavingSchedule] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Suggest another time modal/inline state
  const [suggestingId, setSuggestingId] = useState<string | null>(null);
  const [suggestStartLocal, setSuggestStartLocal] = useState('');
  const [suggestNote, setSuggestNote] = useState('');

  const loadData = useCallback(async () => {
    if (!supabase) return;

    const [{ data: availRows }, { data: apptRows }] = await Promise.all([
      supabase
        .from('doctor_availability')
        .select('day_of_week, start_time, end_time, slot_length_minutes, is_active')
        .eq('doctor_user_id', doctorUserId)
        .order('day_of_week', { ascending: true }),
      supabase
        .from('appointments')
        .select('*')
        .eq('doctor_user_id', doctorUserId)
        .order('slot_start', { ascending: true }),
    ]);

    const rules = (availRows ?? []) as WeeklyAvailabilityRule[];
    if (rules.length > 0) {
      setSlotLength(rules[0].slot_length_minutes || 30);
      const map = new Map(rules.map((r) => [r.day_of_week, r]));
      setSchedule(
        DAY_OF_WEEK_LABELS.map((_, dow) => {
          const existing = map.get(dow);
          if (existing) {
            return {
              day_of_week: dow,
              is_active: existing.is_active,
              start_time: trimSeconds(existing.start_time),
              end_time: trimSeconds(existing.end_time),
            };
          }
          return {
            day_of_week: dow,
            is_active: false,
            start_time: '10:00',
            end_time: '17:00',
          };
        }),
      );
    }

    const rawAppts = (apptRows ?? []) as Omit<DoctorAppointmentRow, 'patientName'>[];
    const patientIds = Array.from(new Set(rawAppts.map((a) => a.patient_user_id)));
    const nameMap = new Map<string, string>();
    if (patientIds.length > 0) {
      const { data: profs } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('id', patientIds);
      for (const p of profs ?? []) {
        nameMap.set(String(p.id), String(p.full_name || 'Patient'));
      }
    }

    setAppointments(
      rawAppts.map((a) => ({
        ...a,
        patientName: nameMap.get(a.patient_user_id) || 'Patient',
      })),
    );
  }, [doctorUserId]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveAvailability = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase) return;
    setErrorMsg(null);
    setStatusMsg(null);

    for (const day of schedule) {
      if (day.is_active && day.end_time <= day.start_time) {
        setErrorMsg(
          `On ${DAY_OF_WEEK_LABELS[day.day_of_week]}, end time must be after start time.`,
        );
        return;
      }
    }

    setSavingSchedule(true);
    const rows = schedule.map((day) => ({
      doctor_user_id: doctorUserId,
      day_of_week: day.day_of_week,
      start_time: `${day.start_time}:00`,
      end_time: `${day.end_time}:00`,
      slot_length_minutes: slotLength,
      is_active: day.is_active,
    }));

    const { error } = await supabase
      .from('doctor_availability')
      .upsert(rows, { onConflict: 'doctor_user_id,day_of_week' });

    setSavingSchedule(false);
    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setStatusMsg('Weekly availability and slot length saved.');
    await loadData();
  };

  const handleAppointmentAction = async (
    apptId: string,
    action: 'accept' | 'decline',
  ) => {
    if (!supabase) return;
    setErrorMsg(null);
    setStatusMsg(null);

    const { error } = await supabase.rpc('respond_to_appointment', {
      p_appointment_id: apptId,
      p_action: action,
      p_doctor_note: '',
      p_suggested_start: null,
      p_suggested_end: null,
    });

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setStatusMsg(action === 'accept' ? 'Appointment accepted.' : 'Appointment declined.');
    await loadData();
  };

  const handleOpenSuggest = (appt: DoctorAppointmentRow) => {
    setSuggestingId(appt.id);
    setSuggestStartLocal(toDatetimeLocalValue(appt.slot_start));
    setSuggestNote(appt.doctor_note || '');
  };

  const handleSubmitSuggest = async (event: FormEvent, appt: DoctorAppointmentRow) => {
    event.preventDefault();
    if (!supabase || !suggestStartLocal) return;
    setErrorMsg(null);
    setStatusMsg(null);

    const startDt = new Date(suggestStartLocal);
    if (Number.isNaN(startDt.getTime())) {
      setErrorMsg('Please choose a valid suggested date and time.');
      return;
    }

    const durationMs = Math.max(
      15 * 60 * 1000,
      new Date(appt.slot_end).getTime() - new Date(appt.slot_start).getTime(),
    );
    const endDt = new Date(startDt.getTime() + durationMs);

    const { error } = await supabase.rpc('respond_to_appointment', {
      p_appointment_id: appt.id,
      p_action: 'suggest_time',
      p_doctor_note: suggestNote.trim(),
      p_suggested_start: startDt.toISOString(),
      p_suggested_end: endDt.toISOString(),
    });

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setSuggestingId(null);
    setSuggestNote('');
    setStatusMsg('Suggested a new appointment time to the patient.');
    await loadData();
  };

  return (
    <div className="space-y-8">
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
          className="rounded-[20px] border border-safe-fg/30 bg-safe-bg p-4 type-caption font-bold text-safe-fg"
        >
          {statusMsg}
        </div>
      )}

      {/* Weekly availability editor */}
      <section
        aria-labelledby="weekly-availability-heading"
        className="rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8 space-y-5"
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="weekly-availability-heading" className="type-heading text-ink">
              Weekly availability and slot length
            </h2>
            <p className="mt-1 max-w-[60ch] type-caption text-muted">
              Patients book open slots directly from these hours. Double-booking is blocked at the
              database level.
            </p>
          </div>

          <div>
            <label htmlFor="slot-length-select" className="block type-caption font-bold text-ink">
              Slot length
            </label>
            <select
              id="slot-length-select"
              value={slotLength}
              onChange={(e) => setSlotLength(Number(e.target.value))}
              className="mt-1 min-h-[48px] rounded-[16px] border border-border-subtle bg-canvas px-4 type-body text-ink"
            >
              {SLOT_LENGTH_OPTIONS.map((mins) => (
                <option key={mins} value={mins}>
                  {mins} minutes
                </option>
              ))}
            </select>
          </div>
        </div>

        <form onSubmit={handleSaveAvailability} className="space-y-3">
          <div className="divide-y divide-border-subtle rounded-[20px] border border-border-subtle bg-canvas p-4">
            {schedule.map((day) => (
              <div
                key={day.day_of_week}
                className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
              >
                <label className="flex min-w-[140px] min-h-[44px] items-center gap-2.5 type-body font-bold text-ink">
                  <input
                    type="checkbox"
                    checked={day.is_active}
                    onChange={(e) =>
                      setSchedule((prev) =>
                        prev.map((item) =>
                          item.day_of_week === day.day_of_week
                            ? { ...item, is_active: e.target.checked }
                            : item,
                        ),
                      )
                    }
                    className="h-4 w-4 accent-[#A84B2B]"
                  />
                  <span>{DAY_OF_WEEK_LABELS[day.day_of_week]}</span>
                </label>

                {day.is_active ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="time"
                      aria-label={`${DAY_OF_WEEK_LABELS[day.day_of_week]} start time`}
                      value={day.start_time}
                      onChange={(e) =>
                        setSchedule((prev) =>
                          prev.map((item) =>
                            item.day_of_week === day.day_of_week
                              ? { ...item, start_time: e.target.value }
                              : item,
                          ),
                        )
                      }
                      className="min-h-[44px] rounded-[12px] border border-border-subtle bg-card px-3 type-caption text-ink"
                    />
                    <span className="type-caption text-muted">to</span>
                    <input
                      type="time"
                      aria-label={`${DAY_OF_WEEK_LABELS[day.day_of_week]} end time`}
                      value={day.end_time}
                      onChange={(e) =>
                        setSchedule((prev) =>
                          prev.map((item) =>
                            item.day_of_week === day.day_of_week
                              ? { ...item, end_time: e.target.value }
                              : item,
                          ),
                        )
                      }
                      className="min-h-[44px] rounded-[12px] border border-border-subtle bg-card px-3 type-caption text-ink"
                    />
                  </div>
                ) : (
                  <span className="type-caption text-muted">Day off</span>
                )}
              </div>
            ))}
          </div>

          <button
            type="submit"
            disabled={savingSchedule}
            className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover disabled:opacity-50"
          >
            {savingSchedule ? 'Saving...' : 'Save weekly availability'}
          </button>
        </form>
      </section>

      {/* Incoming appointments list */}
      <section aria-labelledby="doctor-appointments-heading" className="space-y-4">
        <div className="flex items-center gap-2">
          <Calendar className="h-5 w-5 text-primary" aria-hidden="true" />
          <h2 id="doctor-appointments-heading" className="type-heading text-ink">
            Appointments ({appointments.length})
          </h2>
        </div>

        {appointments.length === 0 ? (
          <div className="rounded-[28px] border border-border-subtle bg-card p-6">
            <p className="type-body text-muted">
              No appointment bookings yet. Once approved and your weekly hours are saved, patients
              can request clinic, online, or follow-up slots.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {appointments.map((appt) => {
              const canRespond =
                appt.status === 'pending' || appt.status === 'reschedule_suggested';
              const badgeTone =
                appt.status === 'accepted'
                  ? 'bg-safe-bg text-safe-fg'
                  : appt.status === 'declined' || appt.status === 'cancelled'
                    ? 'bg-unknown-bg text-unknown-fg'
                    : 'bg-caution-bg text-caution-fg';

              return (
                <li
                  key={appt.id}
                  className="space-y-4 rounded-[28px] border border-border-subtle bg-card p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="type-heading text-ink">{appt.patientName}</h3>
                        <span
                          className={`rounded-full px-3 py-0.5 type-caption font-bold capitalize ${badgeTone}`}
                        >
                          {appt.status.replace('_', ' ')}
                        </span>
                        <span className="rounded-full bg-subtle px-3 py-0.5 type-caption font-bold text-ink">
                          {VISIT_TYPE_LABELS[appt.visit_type]}
                        </span>
                      </div>

                      <p className="type-body text-ink">
                        {new Date(appt.slot_start).toLocaleString()} –{' '}
                        {new Date(appt.slot_end).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>

                      {appt.patient_note && (
                        <p className="type-caption text-muted">Patient note: {appt.patient_note}</p>
                      )}

                      {appt.suggested_start && appt.suggested_end && (
                        <p className="type-caption font-bold text-primary">
                          Suggested new time: {new Date(appt.suggested_start).toLocaleString()}
                        </p>
                      )}

                      {appt.visit_type === 'online' &&
                        appt.jitsi_meeting_url &&
                        appt.status !== 'declined' &&
                        appt.status !== 'cancelled' && (
                          <a
                            href={appt.jitsi_meeting_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-primary/30 bg-subtle px-4 type-caption font-bold text-primary no-underline hover:bg-canvas"
                          >
                            <Video className="h-4 w-4" aria-hidden="true" />
                            <span>Open Jitsi video link</span>
                          </a>
                        )}
                    </div>

                    {canRespond && (
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => void handleAppointmentAction(appt.id, 'accept')}
                          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-primary px-4 type-caption font-bold text-on-primary hover:bg-primary-hover"
                        >
                          <Check className="h-4 w-4" aria-hidden="true" />
                          <span>Accept</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOpenSuggest(appt)}
                          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-ink hover:bg-subtle"
                        >
                          <Clock className="h-4 w-4 text-primary" aria-hidden="true" />
                          <span>Suggest time</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleAppointmentAction(appt.id, 'decline')}
                          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-danger-fg/30 bg-danger-bg px-4 type-caption font-bold text-danger-fg"
                        >
                          <X className="h-4 w-4" aria-hidden="true" />
                          <span>Decline</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {suggestingId === appt.id && (
                    <form
                      onSubmit={(e) => void handleSubmitSuggest(e, appt)}
                      className="space-y-3 rounded-[20px] border border-border-subtle bg-subtle p-4"
                    >
                      <p className="type-caption font-bold text-ink">
                        Suggest another time for {appt.patientName}
                      </p>
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div>
                          <label
                            htmlFor={`suggest-dt-${appt.id}`}
                            className="block type-caption font-bold text-ink"
                          >
                            New date and start time
                          </label>
                          <input
                            id={`suggest-dt-${appt.id}`}
                            type="datetime-local"
                            required
                            value={suggestStartLocal}
                            onChange={(e) => setSuggestStartLocal(e.target.value)}
                            className="mt-1 min-h-[48px] w-full rounded-[12px] border border-border-subtle bg-card px-3 type-caption text-ink"
                          />
                        </div>
                        <div>
                          <label
                            htmlFor={`suggest-note-${appt.id}`}
                            className="block type-caption font-bold text-ink"
                          >
                            Short note (optional)
                          </label>
                          <input
                            id={`suggest-note-${appt.id}`}
                            type="text"
                            value={suggestNote}
                            onChange={(e) => setSuggestNote(e.target.value)}
                            placeholder="Morning clinic is full; 4 PM is open."
                            className="mt-1 min-h-[48px] w-full rounded-[12px] border border-border-subtle bg-card px-3 type-caption text-ink"
                          />
                        </div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="submit"
                          className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary px-5 type-caption font-bold text-on-primary"
                        >
                          Send suggested time
                        </button>
                        <button
                          type="button"
                          onClick={() => setSuggestingId(null)}
                          className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink"
                        >
                          Cancel
                        </button>
                      </div>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
