import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Calendar,
  Download,
  MapPin,
  RefreshCw,
  Search,
  Video,
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { ApprovedDoctorsCityMap } from '../components/doctors/ApprovedDoctorsCityMap';
import {
  isSessionExpiredError,
  toPlainServiceError,
  withTimeout,
} from '../lib/plainErrors';
import {
  buildAppointmentIcs,
  buildAppointmentsListIcs,
  countUpcomingPatientAppointments,
  DAY_OF_WEEK_LABELS,
  formatBookingError,
  formatClockLabel,
  formatDistanceBand,
  formatIstDateTime,
  formatIstTimeOnly,
  GENDER_LABELS,
  generateBookableSlots,
  getIstDateKey,
  getUpcomingAppointmentDates,
  MAX_BOOKING_HORIZON_DAYS,
  MAX_UPCOMING_APPOINTMENTS,
  parseTimeToMinutes,
  VISIT_TYPE_LABELS,
  type AppointmentExportItem,
  type AppointmentStatus,
  type BookedSlotRange,
  type DoctorGender,
  type VisitType,
  type WeeklyAvailabilityRule,
} from '../lib/appointmentsExport';
import { triggerFileDownload } from '../lib/reportsExport';

function getBrowserNotificationPermission(): NotificationPermission | 'unsupported' {
  if (typeof Notification === 'undefined') return 'unsupported';
  return Notification.permission;
}

interface DirectoryDoctor {
  doctor_user_id: string | null;
  name: string;
  speciality: string;
  city: string;
  languages: string[];
  consultation_mode: 'in_person' | 'online' | 'both';
  gender: DoctorGender;
  distance_km: number | null;
  is_demo: boolean;
  online_available: boolean;
  same_day_available: boolean;
  slot_length_minutes: number;
}

interface PatientShareRequest {
  id: string;
  doctor_user_id: string;
  note: string;
  share_profile: boolean;
  share_medicines: boolean;
  share_dose_logs: boolean;
  status: 'pending' | 'accepted' | 'declined' | 'withdrawn';
  expires_at: string;
  created_at: string;
}

interface PatientAppointmentRow {
  id: string;
  doctor_user_id: string;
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

const MODE_LABELS: Record<DirectoryDoctor['consultation_mode'], string> = {
  in_person: 'In-person',
  online: 'Online',
  both: 'In-person and online',
};

const DURATION_OPTIONS = [
  { label: '24 hours', hours: 24 },
  { label: '7 days', hours: 24 * 7 },
  { label: '30 days', hours: 24 * 30 },
];

export function DoctorsPage() {
  const { user, handleSessionExpired } = useAuth();
  const [doctors, setDoctors] = useState<DirectoryDoctor[]>([]);
  const [requests, setRequests] = useState<PatientShareRequest[]>([]);
  const [appointments, setAppointments] = useState<PatientAppointmentRow[]>([]);
  const [doctorLookup, setDoctorLookup] = useState<
    Record<string, { name: string; speciality: string; city: string }>
  >({});
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [usingFallbackSearch, setUsingFallbackSearch] = useState(false);

  // Filters: speciality, city, language, gender, online available, same-day available
  const [nameQuery, setNameQuery] = useState('');
  const [specialityQuery, setSpecialityQuery] = useState('');
  const [cityQuery, setCityQuery] = useState('');
  const [languageQuery, setLanguageQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState<'any' | 'female' | 'male' | 'non_binary'>('any');
  const [onlineOnly, setOnlineOnly] = useState(false);
  const [sameDayOnly, setSameDayOnly] = useState(false);

  // Optional in-memory coordinates for coarse distance bands ONLY (never stored)
  const [userCoords, setUserCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [showLocationExplain, setShowLocationExplain] = useState(false);

  // Share request form state
  const [selectedDoctorForShare, setSelectedDoctorForShare] = useState<DirectoryDoctor | null>(null);
  const [shareProfile, setShareProfile] = useState(true);
  const [shareMedicines, setShareMedicines] = useState(true);
  const [shareDoses, setShareDoses] = useState(false);
  const [durationHours, setDurationHours] = useState(24 * 7);
  const [requestNote, setRequestNote] = useState('');

  // Booking panel state
  const [bookingDoctor, setBookingDoctor] = useState<DirectoryDoctor | null>(null);
  const [bookingVisitType, setBookingVisitType] = useState<VisitType>('clinic');
  const [bookingDateKey, setBookingDateKey] = useState(() => getIstDateKey());
  const [bookingRules, setBookingRules] = useState<WeeklyAvailabilityRule[]>([]);
  const [bookingBookedSlots, setBookingBookedSlots] = useState<BookedSlotRange[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [selectedSlotStartIso, setSelectedSlotStartIso] = useState('');
  const [bookingNote, setBookingNote] = useState('');
  const [bookingSubmitting, setBookingSubmitting] = useState(false);

  // Appointment reminders (browser notification permission)
  const [notifPermission, setNotifPermission] = useState(() =>
    getBrowserNotificationPermission(),
  );
  const [showReminderExplain, setShowReminderExplain] = useState(false);
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);

  const upcomingDates = useMemo(() => getUpcomingAppointmentDates(MAX_BOOKING_HORIZON_DAYS), []);
  const minBookingDateKey = upcomingDates[0]?.dateKey ?? getIstDateKey();
  const maxBookingDateKey =
    upcomingDates[upcomingDates.length - 1]?.dateKey ?? minBookingDateKey;

  const loadDirectory = useCallback(async () => {
    if (!supabase) {
      setDoctors([]);
      setRequests([]);
      setAppointments([]);
      setErrorMsg(
        'Doctor directory could not connect because Supabase environment variables are missing in frontend/.env.local.',
      );
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);

    try {
      // 010 security fix: NEVER call search_bookable_doctors while signed out (revoked from anon).
      // Signed-out visitors use search_approved_doctors only (which exposes no doctor_user_id).
      let usedSignedInSearch = false;
      if (user) {
        const { data: bookableRows, error: bookableErr } = await withTimeout(
          supabase.rpc('search_bookable_doctors', {
            p_speciality: specialityQuery.trim() || null,
            p_city: cityQuery.trim() || null,
            p_language: languageQuery.trim() || null,
            p_gender: genderFilter === 'any' ? null : genderFilter,
            p_online_only: onlineOnly,
            p_same_day_only: sameDayOnly,
            p_lat: userCoords?.lat ?? null,
            p_lng: userCoords?.lng ?? null,
            p_limit: 25,
          }),
          12000,
        );

        if (bookableErr && isSessionExpiredError(bookableErr)) {
          void handleSessionExpired();
          setErrorMsg(toPlainServiceError(bookableErr, 'database'));
          return;
        }

        if (!bookableErr && Array.isArray(bookableRows)) {
          usedSignedInSearch = true;
          setUsingFallbackSearch(false);
          setDoctors(
            bookableRows.map((row: Record<string, unknown>) => ({
              doctor_user_id: typeof row.doctor_user_id === 'string' ? row.doctor_user_id : null,
              name: String(row.name || ''),
              speciality: String(row.speciality || ''),
              city: String(row.city || ''),
              languages: Array.isArray(row.languages) ? (row.languages as string[]) : [],
              consultation_mode:
                (row.consultation_mode as DirectoryDoctor['consultation_mode']) || 'both',
              gender: (row.gender as DoctorGender) || 'not_specified',
              distance_km: typeof row.distance_km === 'number' ? row.distance_km : null,
              is_demo: Boolean(row.is_demo),
              online_available: Boolean(row.online_available),
              same_day_available: Boolean(row.same_day_available),
              slot_length_minutes: Number(row.slot_length_minutes || 30),
            })),
          );
        }
      }

      if (!usedSignedInSearch) {
        setUsingFallbackSearch(Boolean(user));
        const { data: fallbackRows, error: fallbackErr } = await withTimeout(
          supabase.rpc('search_approved_doctors', {
            p_speciality: specialityQuery.trim() || null,
            p_city: cityQuery.trim() || null,
            p_language: languageQuery.trim() || null,
            p_lat: userCoords?.lat ?? null,
            p_lng: userCoords?.lng ?? null,
            p_limit: 20,
          }),
          12000,
        );

        if (fallbackErr) {
          const status = (fallbackErr as { status?: number }).status ?? 'unknown';
          console.warn('doctor_search_rpc_failed', { status });
          setErrorMsg(toPlainServiceError(fallbackErr, 'database'));
          setDoctors([]);
        } else {
          const mapped: DirectoryDoctor[] = (fallbackRows ?? []).map(
            (row: Record<string, unknown>) => {
              const mode = (row.consultation_mode as DirectoryDoctor['consultation_mode']) || 'both';
              return {
                doctor_user_id: null,
                name: String(row.name || ''),
                speciality: String(row.speciality || ''),
                city: String(row.city || ''),
                languages: Array.isArray(row.languages) ? (row.languages as string[]) : [],
                consultation_mode: mode,
                gender: 'not_specified',
                distance_km: typeof row.distance_km === 'number' ? row.distance_km : null,
                is_demo: Boolean(row.is_demo),
                online_available: mode === 'online' || mode === 'both',
                same_day_available: false,
                slot_length_minutes: 30,
              };
            },
          );
          setDoctors(
            mapped.filter(
              (d) => (!onlineOnly || d.online_available) && (!sameDayOnly || d.same_day_available),
            ),
          );
        }
      }

      if (user) {
        const [{ data: reqRows, error: reqErr }, { data: apptRows, error: apptErr }] =
          await withTimeout(
            Promise.all([
              supabase
                .from('doctor_share_requests')
                .select('*')
                .eq('patient_user_id', user.id)
                .order('created_at', { ascending: false }),
              supabase
                .from('appointments')
                .select('*')
                .eq('patient_user_id', user.id)
                .order('slot_start', { ascending: true }),
            ]),
            12000,
          );

        if (isSessionExpiredError(reqErr) || isSessionExpiredError(apptErr)) {
          void handleSessionExpired();
          setErrorMsg(toPlainServiceError(reqErr || apptErr, 'database'));
          return;
        }
        if (reqErr || apptErr) {
          setErrorMsg(toPlainServiceError(reqErr || apptErr, 'database'));
        }

        const loadedReqs = (reqRows ?? []) as PatientShareRequest[];
        const loadedAppts = (apptRows ?? []) as PatientAppointmentRow[];
        setRequests(loadedReqs);
        setAppointments(loadedAppts);

        const doctorIds = Array.from(
          new Set([
            ...loadedReqs.map((r) => r.doctor_user_id),
            ...loadedAppts.map((a) => a.doctor_user_id),
          ]),
        );

        if (doctorIds.length > 0) {
          // Explicit public columns ONLY — never select('*') or private columns
          const { data: docInfoRows } = await withTimeout(
            supabase
              .from('doctor_profiles')
              .select('user_id, full_name, speciality, city, languages, consultation_mode, status')
              .in('user_id', doctorIds),
            10000,
          );
          const lookup: Record<string, { name: string; speciality: string; city: string }> = {};
          for (const row of docInfoRows ?? []) {
            lookup[String(row.user_id)] = {
              name: String(row.full_name || 'Doctor'),
              speciality: String(row.speciality || ''),
              city: String(row.city || ''),
            };
          }
          setDoctorLookup(lookup);
        } else {
          setDoctorLookup({});
        }
      } else {
        setRequests([]);
        setAppointments([]);
        setDoctorLookup({});
      }
    } catch (err) {
      setErrorMsg(toPlainServiceError(err, 'database'));
    } finally {
      setLoading(false);
    }
  }, [
    user,
    handleSessionExpired,
    specialityQuery,
    cityQuery,
    languageQuery,
    genderFilter,
    onlineOnly,
    sameDayOnly,
    userCoords,
  ]);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  // Load weekly availability + privacy-safe booked slot ranges for the full 60-day horizon
  const loadDoctorSlots = useCallback(async (doc: DirectoryDoctor) => {
    if (!supabase || !doc.doctor_user_id || doc.is_demo) {
      setBookingRules([]);
      setBookingBookedSlots([]);
      return;
    }
    setLoadingSlots(true);
    try {
      const fromIso = new Date().toISOString();
      const toIso = new Date(
        Date.now() + (MAX_BOOKING_HORIZON_DAYS + 1) * 24 * 60 * 60 * 1000,
      ).toISOString();

      const [{ data: availRows, error: availErr }, { data: bookedRows, error: bookedErr }] =
        await withTimeout(
          Promise.all([
            supabase
              .from('doctor_availability')
              .select('day_of_week, start_time, end_time, slot_length_minutes, is_active')
              .eq('doctor_user_id', doc.doctor_user_id)
              .eq('is_active', true)
              .order('day_of_week', { ascending: true })
              .order('start_time', { ascending: true }),
            supabase.rpc('get_doctor_booked_slots', {
              p_doctor_user_id: doc.doctor_user_id,
              p_from: fromIso,
              p_to: toIso,
            }),
          ]),
          12000,
        );

      if (isSessionExpiredError(availErr) || isSessionExpiredError(bookedErr)) {
        void handleSessionExpired();
        setErrorMsg(toPlainServiceError(availErr || bookedErr, 'database'));
        return;
      }
      if (availErr || bookedErr) {
        setErrorMsg(toPlainServiceError(availErr || bookedErr, 'booking'));
      }

      setBookingRules((availRows ?? []) as WeeklyAvailabilityRule[]);
      setBookingBookedSlots((bookedRows ?? []) as BookedSlotRange[]);
    } catch (err) {
      setErrorMsg(toPlainServiceError(err, 'booking'));
    } finally {
      setLoadingSlots(false);
    }
  }, [handleSessionExpired]);

  const handleOpenBooking = (doc: DirectoryDoctor) => {
    if (doc.is_demo) return;
    setSelectedDoctorForShare(null);
    setBookingDoctor(doc);
    setSelectedSlotStartIso('');
    setBookingNote('');
    setBookingVisitType(doc.consultation_mode === 'online' ? 'online' : 'clinic');
    void loadDoctorSlots(doc);
  };

  const availableSlots = useMemo(() => {
    if (!bookingDoctor) return [];
    return generateBookableSlots({
      dateKey: bookingDateKey,
      rules: bookingRules,
      bookedSlots: bookingBookedSlots,
      isDemo: bookingDoctor.is_demo,
    });
  }, [bookingDoctor, bookingDateKey, bookingRules, bookingBookedSlots]);

  const handleBookSlot = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || !user || !bookingDoctor || !bookingDoctor.doctor_user_id) return;
    if (bookingDoctor.is_demo) {
      setErrorMsg('Demo doctors cannot receive bookings.');
      return;
    }
    const chosenSlot = availableSlots.find((s) => s.startIso === selectedSlotStartIso);
    if (!chosenSlot) {
      setErrorMsg('Please select an available time slot first.');
      return;
    }

    setErrorMsg(null);
    setStatusMsg(null);
    setBookingSubmitting(true);

    try {
      const { error } = await withTimeout(
        supabase.rpc('book_appointment', {
          p_doctor_user_id: bookingDoctor.doctor_user_id,
          p_visit_type: bookingVisitType,
          p_slot_start: chosenSlot.startIso,
          p_slot_end: chosenSlot.endIso,
          p_patient_note: bookingNote.trim(),
        }),
        15000,
      );

      if (error) {
        if (isSessionExpiredError(error)) {
          void handleSessionExpired();
          setErrorMsg(toPlainServiceError(error, 'booking'));
          return;
        }
        setErrorMsg(formatBookingError(error.message));
        await loadDoctorSlots(bookingDoctor);
        return;
      }

      setStatusMsg(
        `Appointment requested with ${bookingDoctor.name} (${VISIT_TYPE_LABELS[bookingVisitType]}).`,
      );
      setBookingDoctor(null);
      setSelectedSlotStartIso('');
      setBookingNote('');
      await loadDirectory();
    } catch (err) {
      setErrorMsg(toPlainServiceError(err, 'booking'));
    } finally {
      setBookingSubmitting(false);
    }
  };

  const handleAcceptSuggestedTime = async (apptId: string) => {
    if (!supabase) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const { error } = await withTimeout(
        supabase.rpc('accept_suggested_appointment_time', {
          p_appointment_id: apptId,
        }),
        12000,
      );
      if (error) {
        if (isSessionExpiredError(error)) {
          void handleSessionExpired();
        }
        setErrorMsg(formatBookingError(error.message));
        return;
      }
      setStatusMsg('New appointment time confirmed.');
      await loadDirectory();
    } catch (err) {
      setErrorMsg(toPlainServiceError(err, 'booking'));
    }
  };

  const handleCancelAppointment = async (apptId: string) => {
    if (!supabase) return;
    setErrorMsg(null);
    setStatusMsg(null);
    try {
      const { error } = await withTimeout(
        supabase.rpc('cancel_my_appointment', {
          p_appointment_id: apptId,
        }),
        12000,
      );
      if (error) {
        if (isSessionExpiredError(error)) {
          void handleSessionExpired();
        }
        setErrorMsg(formatBookingError(error.message));
        return;
      }
      setStatusMsg('Appointment cancelled.');
      await loadDirectory();
    } catch (err) {
      setErrorMsg(toPlainServiceError(err, 'booking'));
    }
  };

  const handleUseMyLocation = () => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      setErrorMsg('Browser location is not available on this device. Choose a city instead.');
      return;
    }
    setErrorMsg(null);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setUserCoords({
          lat: Number(pos.coords.latitude.toFixed(3)),
          lng: Number(pos.coords.longitude.toFixed(3)),
        });
        setShowLocationExplain(false);
        setStatusMsg(
          'Showing coarse distance bands only. Your location is kept in memory and not stored.',
        );
      },
      () => {
        setErrorMsg('Location permission was not granted. You can filter by city instead.');
      },
      { maximumAge: 60_000, timeout: 8000 },
    );
  };

  const handleEnableAppointmentReminders = async () => {
    if (typeof Notification === 'undefined') {
      setReminderNotice(
        'Browser notifications are not supported here. Download the .ics calendar file for phone reminders.',
      );
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    setShowReminderExplain(false);
    if (perm === 'granted') {
      setReminderNotice('Appointment reminders enabled while the app is open.');
    } else {
      setReminderNotice(
        'Notifications were not enabled. You can still export any appointment as an .ics file.',
      );
    }
  };

  const handleTestAppointmentReminder = () => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
      setReminderNotice('Enable browser notifications first to send a test reminder.');
      return;
    }
    new Notification('Paracetamol appointment reminder', {
      body: 'Test reminder: check your upcoming visit details and Jitsi link in Paracetamol.',
      tag: 'paracetamol-appt-test',
    });
    setReminderNotice('Sent a test appointment notification.');
  };

  const toExportItem = (appt: PatientAppointmentRow): AppointmentExportItem => {
    const info = doctorLookup[appt.doctor_user_id];
    return {
      id: appt.id,
      doctorName: info?.name || 'Doctor',
      doctorSpeciality: info?.speciality,
      doctorCity: info?.city,
      visitType: appt.visit_type,
      status: appt.status,
      slotStart: appt.slot_start,
      slotEnd: appt.slot_end,
      patientNote: appt.patient_note,
      doctorNote: appt.doctor_note,
      jitsiMeetingUrl: appt.jitsi_meeting_url,
    };
  };

  const handleExportSingleIcs = (appt: PatientAppointmentRow) => {
    const ics = buildAppointmentIcs(toExportItem(appt));
    triggerFileDownload(
      `paracetamol-appointment-${appt.id.slice(0, 8)}.ics`,
      ics,
      'text/calendar;charset=utf-8',
    );
  };

  const handleExportAllUpcomingIcs = () => {
    const upcoming = appointments.filter(
      (a) =>
        (a.status === 'pending' || a.status === 'accepted' || a.status === 'reschedule_suggested') &&
        new Date(a.slot_end).getTime() > Date.now(),
    );
    if (upcoming.length === 0) return;
    const ics = buildAppointmentsListIcs(upcoming.map(toExportItem));
    triggerFileDownload('paracetamol-appointments.ics', ics, 'text/calendar;charset=utf-8');
  };

  const filteredDoctors = useMemo(() => {
    const n = nameQuery.trim().toLowerCase();
    if (!n) return doctors;
    return doctors.filter((doc) => doc.name.toLowerCase().includes(n));
  }, [doctors, nameQuery]);

  const handleSendRequest = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || !user || !selectedDoctorForShare) return;
    if (selectedDoctorForShare.is_demo) {
      setErrorMsg('Demo doctor, cannot receive requests.');
      return;
    }
    if (!shareProfile && !shareMedicines && !shareDoses) {
      setErrorMsg('Select at least one category to share with this doctor.');
      return;
    }

    setErrorMsg(null);
    setStatusMsg(null);

    try {
      let targetDoctorId = selectedDoctorForShare.doctor_user_id;
      if (!targetDoctorId) {
        const { data: targetDoc, error: resolveErr } = await withTimeout(
          supabase
            .from('doctor_profiles')
            .select('user_id, full_name, speciality, city, languages, consultation_mode, status')
            .eq('full_name', selectedDoctorForShare.name)
            .eq('city', selectedDoctorForShare.city)
            .eq('status', 'approved')
            .maybeSingle(),
          12000,
        );

        if (resolveErr && isSessionExpiredError(resolveErr)) {
          void handleSessionExpired();
          setErrorMsg(toPlainServiceError(resolveErr, 'database'));
          return;
        }
        if (resolveErr || !targetDoc?.user_id) {
          setErrorMsg(
            resolveErr
              ? toPlainServiceError(resolveErr, 'database')
              : 'Could not match this approved doctor for sharing.',
          );
          return;
        }
        targetDoctorId = String(targetDoc.user_id);
      }

      const expiresAt = new Date(Date.now() + durationHours * 60 * 60 * 1000).toISOString();

      const { error } = await withTimeout(
        supabase.from('doctor_share_requests').insert({
          patient_user_id: user.id,
          doctor_user_id: targetDoctorId,
          note: requestNote.trim(),
          share_profile: shareProfile,
          share_medicines: shareMedicines,
          share_dose_logs: shareDoses,
          status: 'pending',
          expires_at: expiresAt,
        }),
        12000,
      );

      if (error) {
        if (isSessionExpiredError(error)) {
          void handleSessionExpired();
        }
        setErrorMsg(toPlainServiceError(error, 'database'));
        return;
      }

      setStatusMsg(
        `Shared request sent to ${selectedDoctorForShare.name}. You can withdraw it anytime.`,
      );
      setSelectedDoctorForShare(null);
      setRequestNote('');
      await loadDirectory();
    } catch (err) {
      setErrorMsg(toPlainServiceError(err, 'database'));
    }
  };

  const handleWithdrawRequest = async (req: PatientShareRequest) => {
    if (!supabase || !user) return;
    if (req.status === 'withdrawn' || req.status === 'declined') {
      setErrorMsg('This request is already closed.');
      return;
    }
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const { error } = await withTimeout(
        supabase
          .from('doctor_share_requests')
          .update({ status: 'withdrawn' })
          .eq('id', req.id)
          .eq('patient_user_id', user.id),
        12000,
      );

      if (error) {
        if (isSessionExpiredError(error)) {
          void handleSessionExpired();
        }
        setErrorMsg(toPlainServiceError(error, 'database'));
        return;
      }

      setStatusMsg('Sharing withdrawn. The doctor can no longer view your data.');
      await loadDirectory();
    } catch (err) {
      setErrorMsg(toPlainServiceError(err, 'database'));
    }
  };

  const upcomingCount = countUpcomingPatientAppointments(appointments);
  const reachedBookingLimit = upcomingCount >= MAX_UPCOMING_APPOINTMENTS;

  const activeDaySummary = useMemo(() => {
    const grouped = new Map<number, WeeklyAvailabilityRule[]>();
    for (const r of bookingRules) {
      if (!r.is_active) continue;
      const list = grouped.get(r.day_of_week) ?? [];
      list.push(r);
      grouped.set(r.day_of_week, list);
    }

    return Array.from(grouped.entries())
      .sort(([a], [b]) => a - b)
      .map(([dow, wins]) => {
        const sorted = [...wins].sort(
          (a, b) => parseTimeToMinutes(a.start_time) - parseTimeToMinutes(b.start_time),
        );
        const ranges = sorted
          .map(
            (r) =>
              `${formatClockLabel(parseTimeToMinutes(r.start_time))}–${formatClockLabel(
                parseTimeToMinutes(r.end_time),
              )}`,
          )
          .join(', ');
        return `${DAY_OF_WEEK_LABELS[dow].slice(0, 3)} ${ranges} (${sorted[0].slot_length_minutes}m)`;
      });
  }, [bookingRules]);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-display text-ink">Doctors and appointments</h1>
          <p className="mt-2 max-w-[60ch] type-body text-muted">
            Find admin-approved doctors by city, speciality, language, gender, online visits, or
            same-day slots. Book clinic, Jitsi online, or follow-up visits with real approved
            doctors.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void loadDirectory()}
          disabled={loading}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-subtle"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
          <span>Refresh</span>
        </button>
      </div>

      {!user && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-[24px] border border-caution-fg/25 bg-caution-bg p-5">
          <p className="max-w-[54ch] type-caption font-bold text-caution-fg">
            Browse approved doctors and the city map below. Sign in with a patient or caregiver
            account to book appointments or share selected health data.
          </p>
          <Link
            to="/auth"
            className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary px-5 type-caption font-bold text-on-primary no-underline hover:bg-primary-hover"
          >
            Sign in
          </Link>
        </div>
      )}

      {usingFallbackSearch && (
        <div
          role="note"
          className="rounded-[20px] border border-caution-fg/25 bg-caution-bg p-4 type-caption font-bold text-caution-fg"
        >
          Run migration <code>009_appointments.sql</code> in Supabase to activate gender/same-day
          search filters and live appointment booking.
        </div>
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
          className="rounded-[20px] border border-safe-fg/30 bg-safe-bg p-4 type-caption font-bold text-safe-fg"
        >
          {statusMsg}
        </div>
      )}

      {/* Filters: speciality, city, language, gender, online available, same-day available */}
      <section
        aria-label="Filter approved doctors"
        className="rounded-[28px] border border-border-subtle bg-card p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 type-caption font-bold text-ink">
            <Search className="h-4 w-4 text-primary" aria-hidden="true" />
            <span>Filter approved doctors</span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {userCoords ? (
              <button
                type="button"
                onClick={() => setUserCoords(null)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-ink"
              >
                <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Clear distance bands</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowLocationExplain((prev) => !prev)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-ink hover:bg-subtle"
              >
                <MapPin className="h-4 w-4 text-primary" aria-hidden="true" />
                <span>Show distance bands</span>
              </button>
            )}
          </div>
        </div>

        {showLocationExplain && !userCoords && (
          <div className="rounded-[20px] border border-border-subtle bg-subtle p-4 space-y-3">
            <p className="max-w-[60ch] type-caption text-ink">
              If you allow location once, Paracetamol shows coarse distance bands such as
              &ldquo;Within 5 km&rdquo;. Your location is never saved and exact clinic locations are
              never shown.
            </p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleUseMyLocation}
                className="inline-flex min-h-[44px] items-center rounded-full bg-primary px-4 type-caption font-bold text-on-primary"
              >
                Allow location once
              </button>
              <button
                type="button"
                onClick={() => setShowLocationExplain(false)}
                className="inline-flex min-h-[44px] items-center rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink"
              >
                Use city filter instead
              </button>
            </div>
          </div>
        )}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="search"
            value={nameQuery}
            onChange={(e) => setNameQuery(e.target.value)}
            placeholder="Doctor name"
            aria-label="Search by doctor name"
            className="min-h-[48px] rounded-[16px] border border-border-subtle bg-canvas px-4 type-caption text-ink"
          />
          <input
            type="search"
            value={specialityQuery}
            onChange={(e) => setSpecialityQuery(e.target.value)}
            placeholder="Speciality"
            aria-label="Filter by speciality"
            className="min-h-[48px] rounded-[16px] border border-border-subtle bg-canvas px-4 type-caption text-ink"
          />
          <input
            type="search"
            value={cityQuery}
            onChange={(e) => setCityQuery(e.target.value)}
            placeholder="City (e.g. Pune)"
            aria-label="Filter by city"
            className="min-h-[48px] rounded-[16px] border border-border-subtle bg-canvas px-4 type-caption text-ink"
          />
          <input
            type="search"
            value={languageQuery}
            onChange={(e) => setLanguageQuery(e.target.value)}
            placeholder="Language (e.g. Marathi)"
            aria-label="Filter by language"
            className="min-h-[48px] rounded-[16px] border border-border-subtle bg-canvas px-4 type-caption text-ink"
          />
          <select
            value={genderFilter}
            onChange={(e) =>
              setGenderFilter(e.target.value as 'any' | 'female' | 'male' | 'non_binary')
            }
            aria-label="Filter by doctor gender"
            className="min-h-[48px] rounded-[16px] border border-border-subtle bg-canvas px-4 type-caption text-ink"
          >
            <option value="any">Any gender</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="non_binary">Non-binary</option>
          </select>
        </div>

        <div className="flex flex-wrap gap-5 pt-1">
          <label className="flex min-h-[44px] items-center gap-2 type-caption font-bold text-ink">
            <input
              type="checkbox"
              checked={onlineOnly}
              onChange={(e) => setOnlineOnly(e.target.checked)}
              className="h-4 w-4 accent-[#A84B2B]"
            />
            <span>Online available</span>
          </label>
          <label className="flex min-h-[44px] items-center gap-2 type-caption font-bold text-ink">
            <input
              type="checkbox"
              checked={sameDayOnly}
              onChange={(e) => setSameDayOnly(e.target.checked)}
              className="h-4 w-4 accent-[#A84B2B]"
            />
            <span>Same-day available</span>
          </label>
        </div>
      </section>

      {/* City-level Leaflet map (city hubs + distance bands only, never exact locations) */}
      <ApprovedDoctorsCityMap
        doctors={filteredDoctors}
        selectedCity={cityQuery}
        onSelectCity={(nextCity) => setCityQuery(nextCity)}
      />

      {/* Slot booking panel for an approved real doctor */}
      {bookingDoctor && user && !bookingDoctor.is_demo && (
        <section
          aria-labelledby="book-slot-heading"
          className="rounded-[28px] border-2 border-primary bg-subtle p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="type-caption font-bold text-primary">Book an appointment</p>
              <h2 id="book-slot-heading" className="type-heading text-ink">
                {bookingDoctor.name} · {bookingDoctor.speciality}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setBookingDoctor(null)}
              className="inline-flex min-h-[44px] items-center rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleBookSlot} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="visit-type-select" className="block type-caption font-bold text-ink">
                  Visit type
                </label>
                <select
                  id="visit-type-select"
                  value={bookingVisitType}
                  onChange={(e) => setBookingVisitType(e.target.value as VisitType)}
                  className="mt-1.5 min-h-[48px] w-full rounded-[16px] border border-border-subtle bg-card px-4 type-body text-ink"
                >
                  {bookingDoctor.consultation_mode !== 'online' && (
                    <option value="clinic">Clinic visit</option>
                  )}
                  {bookingDoctor.consultation_mode !== 'in_person' && (
                    <option value="online">Online video (Jitsi link)</option>
                  )}
                  <option value="follow_up">Follow-up visit</option>
                </select>
              </div>

              <div>
                <label htmlFor="booking-date-select" className="block type-caption font-bold text-ink">
                  Date (India time, up to {MAX_BOOKING_HORIZON_DAYS} days ahead)
                </label>
                <input
                  id="booking-date-select"
                  type="date"
                  min={minBookingDateKey}
                  max={maxBookingDateKey}
                  value={bookingDateKey}
                  onChange={(e) => {
                    setBookingDateKey(e.target.value);
                    setSelectedSlotStartIso('');
                  }}
                  className="mt-1.5 min-h-[48px] w-full rounded-[16px] border border-border-subtle bg-card px-4 type-body text-ink"
                />
              </div>
            </div>

            {activeDaySummary.length > 0 && (
              <p className="type-caption text-muted">
                Weekly hours (India time): {activeDaySummary.join(' · ')}
              </p>
            )}

            {reachedBookingLimit && (
              <div
                role="alert"
                className="rounded-[16px] border border-caution-fg/30 bg-caution-bg p-4 type-caption font-bold text-caution-fg"
              >
                You already have {MAX_UPCOMING_APPOINTMENTS} upcoming appointments. Cancel one below
                before booking another.
              </div>
            )}

            <div className="space-y-2">
              <p className="type-caption font-bold text-ink">
                Open time slots in India time ({bookingRules[0]?.slot_length_minutes || bookingDoctor.slot_length_minutes} min)
              </p>
              {loadingSlots ? (
                <p className="type-caption text-muted">Loading open slots...</p>
              ) : availableSlots.length === 0 ? (
                <p className="rounded-[16px] border border-border-subtle bg-card p-4 type-caption text-muted">
                  No open slots on this date within the doctor&apos;s weekly hours (India time). Try
                  another open day within the next {MAX_BOOKING_HORIZON_DAYS} days.
                </p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {availableSlots.map((slot) => {
                    const selected = selectedSlotStartIso === slot.startIso;
                    return (
                      <button
                        key={slot.startIso}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSelectedSlotStartIso(slot.startIso)}
                        className={[
                          'min-h-[48px] rounded-full border px-4 type-caption font-bold transition-colors',
                          selected
                            ? 'border-primary bg-primary text-on-primary'
                            : 'border-border-subtle bg-card text-ink hover:bg-canvas',
                        ].join(' ')}
                      >
                        {slot.label}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="booking-note-input" className="block type-caption font-bold text-ink">
                Short note for doctor (optional)
              </label>
              <input
                id="booking-note-input"
                type="text"
                maxLength={500}
                value={bookingNote}
                onChange={(e) => setBookingNote(e.target.value)}
                placeholder="Blood pressure follow-up and medicine review"
                className="mt-1.5 min-h-[48px] w-full rounded-[16px] border border-border-subtle bg-card px-4 type-body text-ink"
              />
            </div>

            <button
              type="submit"
              disabled={bookingSubmitting || !selectedSlotStartIso || reachedBookingLimit}
              className="inline-flex min-h-[56px] items-center justify-center rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover disabled:opacity-50"
            >
              {bookingSubmitting ? 'Requesting slot...' : 'Request appointment slot'}
            </button>
          </form>
        </section>
      )}

      {/* Send sharing request form */}
      {selectedDoctorForShare && user && !selectedDoctorForShare.is_demo && (
        <section
          aria-labelledby="share-doctor-heading"
          className="rounded-[28px] border-2 border-primary bg-subtle p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="type-caption font-bold text-primary">Time-limited read-only share</p>
              <h2 id="share-doctor-heading" className="type-heading text-ink">
                Share with {selectedDoctorForShare.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedDoctorForShare(null)}
              className="inline-flex min-h-[44px] items-center rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleSendRequest} className="space-y-4">
            <fieldset className="space-y-2">
              <legend className="type-caption font-bold text-ink">
                What should this doctor see?
              </legend>
              <label className="flex min-h-[44px] items-center gap-2.5 type-caption text-ink">
                <input
                  type="checkbox"
                  checked={shareProfile}
                  onChange={(e) => setShareProfile(e.target.checked)}
                  className="h-4 w-4 accent-[#A84B2B]"
                />
                <span>Health profile, allergies, conditions, kidney and liver notes</span>
              </label>
              <label className="flex min-h-[44px] items-center gap-2.5 type-caption text-ink">
                <input
                  type="checkbox"
                  checked={shareMedicines}
                  onChange={(e) => setShareMedicines(e.target.checked)}
                  className="h-4 w-4 accent-[#A84B2B]"
                />
                <span>Current medicines list</span>
              </label>
              <label className="flex min-h-[44px] items-center gap-2.5 type-caption text-ink">
                <input
                  type="checkbox"
                  checked={shareDoses}
                  onChange={(e) => setShareDoses(e.target.checked)}
                  className="h-4 w-4 accent-[#A84B2B]"
                />
                <span>Recent dose logs</span>
              </label>
            </fieldset>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="share-duration" className="block type-caption font-bold text-ink">
                  Access expires after
                </label>
                <select
                  id="share-duration"
                  value={durationHours}
                  onChange={(e) => setDurationHours(Number(e.target.value))}
                  className="mt-1.5 min-h-[48px] w-full rounded-[16px] border border-border-subtle bg-card px-4 type-body text-ink"
                >
                  {DURATION_OPTIONS.map((opt) => (
                    <option key={opt.hours} value={opt.hours}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="share-note" className="block type-caption font-bold text-ink">
                  Note for doctor (optional)
                </label>
                <input
                  id="share-note"
                  type="text"
                  value={requestNote}
                  onChange={(e) => setRequestNote(e.target.value)}
                  placeholder="Reviewing blood pressure medicines"
                  className="mt-1.5 min-h-[48px] w-full rounded-[16px] border border-border-subtle bg-card px-4 type-body text-ink"
                />
              </div>
            </div>

            <button
              type="submit"
              className="inline-flex min-h-[56px] items-center justify-center rounded-full bg-primary px-6 type-body font-bold text-on-primary hover:bg-primary-hover"
            >
              Send request and share selected data
            </button>
          </form>
        </section>
      )}

      {/* Approved doctors list */}
      <section aria-labelledby="doctors-list-heading" className="space-y-4">
        <h2 id="doctors-list-heading" className="type-heading text-ink">
          Directory ({filteredDoctors.length})
        </h2>

        {filteredDoctors.length === 0 ? (
          <div className="rounded-[28px] border border-border-subtle bg-card p-6">
            <p className="type-body text-muted">
              No approved doctors match these filters. Try widening the city, gender, or same-day
              filter. Pending doctors stay hidden until an admin approves them.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {filteredDoctors.map((doc, idx) => {
              const distBand = formatDistanceBand(doc.distance_km);
              return (
                <li
                  key={`${doc.doctor_user_id || doc.name}-${doc.city}-${idx}`}
                  className="flex flex-wrap items-start justify-between gap-4 rounded-[28px] border border-border-subtle bg-card p-6"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="type-heading text-ink">{doc.name}</h3>
                      <span className="rounded-full bg-safe-bg px-3 py-0.5 type-caption font-bold text-safe-fg">
                        Approved
                      </span>
                      {doc.is_demo && (
                        <span className="rounded-full border border-border-subtle bg-canvas px-3 py-0.5 text-[13px] font-bold text-muted">
                          Demo data
                        </span>
                      )}
                      {doc.same_day_available && !doc.is_demo && (
                        <span className="rounded-full bg-subtle px-3 py-0.5 text-[13px] font-bold text-primary">
                          Same-day slots
                        </span>
                      )}
                      {distBand && (
                        <span className="rounded-full border border-border-subtle bg-canvas px-3 py-0.5 text-[13px] font-bold text-ink">
                          {distBand}
                        </span>
                      )}
                    </div>
                    <p className="type-body text-ink">
                      {doc.speciality} · {doc.city}
                      {doc.gender !== 'not_specified' ? ` · ${GENDER_LABELS[doc.gender]}` : ''}
                    </p>
                    <p className="type-caption text-muted">
                      Languages: {doc.languages.join(', ')} · Mode:{' '}
                      {MODE_LABELS[doc.consultation_mode] || doc.consultation_mode}
                    </p>
                  </div>

                  {doc.is_demo ? (
                    <span className="inline-flex min-h-[44px] items-center rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-muted">
                      Demo doctor, cannot receive requests
                    </span>
                  ) : (
                    user && (
                      <div className="flex flex-wrap gap-2">
                        {doc.doctor_user_id && (
                          <button
                            type="button"
                            onClick={() => handleOpenBooking(doc)}
                            className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-primary px-5 type-caption font-bold text-on-primary hover:bg-primary-hover"
                          >
                            Book appointment
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => {
                            setBookingDoctor(null);
                            setSelectedDoctorForShare(doc);
                          }}
                          className="inline-flex min-h-[52px] items-center justify-center rounded-full border border-border-subtle bg-canvas px-5 type-caption font-bold text-ink hover:bg-subtle"
                        >
                          Share records
                        </button>
                      </div>
                    )
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* My Appointments (strictly isolated to the signed-in patient via RLS) + Reminders + .ics export */}
      {user && (
        <section id="appointments" aria-labelledby="my-appointments-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <Calendar className="h-5 w-5 text-primary" aria-hidden="true" />
                <h2 id="my-appointments-heading" className="type-heading text-ink">
                  My appointments ({appointments.length})
                </h2>
              </div>
              <p className="mt-1 max-w-[60ch] type-caption text-muted">
                Only you and the booked doctor can see your appointments. Download any visit as an
                .ics calendar file with 24-hour and 30-minute reminders.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {notifPermission === 'granted' ? (
                <button
                  type="button"
                  onClick={handleTestAppointmentReminder}
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-subtle"
                >
                  <Bell className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Test reminder</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowReminderExplain((prev) => !prev)}
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-subtle"
                >
                  <Bell className="h-4 w-4 text-primary" aria-hidden="true" />
                  <span>Appointment reminders</span>
                </button>
              )}

              {upcomingCount > 0 && (
                <button
                  type="button"
                  onClick={handleExportAllUpcomingIcs}
                  className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-primary px-4 type-caption font-bold text-on-primary hover:bg-primary-hover"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span>Export all (.ics)</span>
                </button>
              )}
            </div>
          </div>

          {showReminderExplain && notifPermission !== 'granted' && (
            <div className="rounded-[24px] border border-border-subtle bg-subtle p-5 space-y-3">
              <p className="max-w-[60ch] type-caption text-ink">
                Paracetamol can show browser notifications for upcoming visits while the app is
                open. For reliable alarms when the browser is closed or on iPhone, download the .ics
                calendar file instead.
              </p>
              <button
                type="button"
                onClick={() => void handleEnableAppointmentReminders()}
                className="inline-flex min-h-[48px] items-center rounded-full bg-primary px-5 type-caption font-bold text-on-primary"
              >
                Enable browser reminders
              </button>
            </div>
          )}

          {reminderNotice && (
            <div
              role="status"
              className="rounded-[20px] border border-border-subtle bg-subtle px-4 py-3 type-caption font-bold text-ink"
            >
              {reminderNotice}
            </div>
          )}

          {appointments.length === 0 ? (
            <div className="rounded-[28px] border border-border-subtle bg-card p-6">
              <p className="type-body text-muted">
                You have no appointments booked yet. Choose an approved real doctor above to request
                a clinic, online (Jitsi), or follow-up slot.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {appointments.map((appt) => {
                const docInfo = doctorLookup[appt.doctor_user_id];
                const isOpen =
                  appt.status === 'pending' ||
                  appt.status === 'accepted' ||
                  appt.status === 'reschedule_suggested';
                const statusBadge =
                  appt.status === 'accepted'
                    ? 'bg-safe-bg text-safe-fg'
                    : appt.status === 'declined' || appt.status === 'cancelled'
                      ? 'bg-unknown-bg text-unknown-fg'
                      : 'bg-caution-bg text-caution-fg';

                return (
                  <li
                    key={appt.id}
                    className="space-y-3 rounded-[28px] border border-border-subtle bg-card p-6"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="type-heading text-ink">{docInfo?.name || 'Doctor'}</h3>
                          <span
                            className={`rounded-full px-3 py-0.5 type-caption font-bold capitalize ${statusBadge}`}
                          >
                            {appt.status.replace('_', ' ')}
                          </span>
                          <span className="rounded-full bg-subtle px-3 py-0.5 type-caption font-bold text-ink">
                            {VISIT_TYPE_LABELS[appt.visit_type]}
                          </span>
                        </div>
                        <p className="type-body text-ink">
                          {formatIstDateTime(appt.slot_start)} – {formatIstTimeOnly(appt.slot_end)}
                        </p>
                        {appt.doctor_note && (
                          <p
                            className={
                              appt.status === 'cancelled'
                                ? 'type-caption font-bold text-danger-fg'
                                : 'type-caption text-muted'
                            }
                          >
                            {appt.status === 'cancelled'
                              ? `Cancellation reason: ${appt.doctor_note}`
                              : `Doctor note: ${appt.doctor_note}`}
                          </p>
                        )}
                        {appt.status === 'reschedule_suggested' && appt.suggested_start && (
                          <p className="type-caption font-bold text-primary">
                            Doctor suggested a new time: {formatIstDateTime(appt.suggested_start)}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-2">
                        {appt.visit_type === 'online' &&
                          appt.jitsi_meeting_url &&
                          isOpen && (
                            <a
                              href={appt.jitsi_meeting_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-primary px-4 type-caption font-bold text-on-primary no-underline hover:bg-primary-hover"
                            >
                              <Video className="h-4 w-4" aria-hidden="true" />
                              <span>Join Jitsi call</span>
                            </a>
                          )}

                        {appt.status === 'reschedule_suggested' && (
                          <button
                            type="button"
                            onClick={() => void handleAcceptSuggestedTime(appt.id)}
                            className="inline-flex min-h-[48px] items-center rounded-full bg-primary px-4 type-caption font-bold text-on-primary"
                          >
                            Accept suggested time
                          </button>
                        )}

                        {isOpen && (
                          <button
                            type="button"
                            onClick={() => handleExportSingleIcs(appt)}
                            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-ink hover:bg-subtle"
                          >
                            <Download className="h-4 w-4 text-primary" aria-hidden="true" />
                            <span>Add to calendar (.ics)</span>
                          </button>
                        )}

                        {isOpen && (
                          <button
                            type="button"
                            onClick={() => void handleCancelAppointment(appt.id)}
                            className="inline-flex min-h-[48px] items-center rounded-full border border-danger-fg/30 bg-danger-bg px-4 type-caption font-bold text-danger-fg"
                          >
                            Cancel
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}

      {/* Patient's sent sharing requests */}
      {user && (
        <section aria-labelledby="my-requests-heading" className="space-y-4">
          <div>
            <h2 id="my-requests-heading" className="type-heading text-ink">
              My doctor sharing requests ({requests.length})
            </h2>
            <p className="mt-1 type-caption text-muted">
              A doctor only sees your selected data after accepting. You can withdraw an open
              request at any time; closed requests cannot be reopened.
            </p>
          </div>

          {requests.length === 0 ? (
            <div className="rounded-[28px] border border-border-subtle bg-card p-6">
              <p className="type-body text-muted">
                You have not shared your data with any doctor.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {requests.map((req) => {
                const isOpenStatus = req.status === 'pending' || req.status === 'accepted';
                const expired = new Date(req.expires_at).getTime() <= Date.now();
                const canWithdraw = isOpenStatus && !expired;
                const displayStatus = isOpenStatus && expired ? 'expired' : req.status;
                const sharedList = [
                  req.share_profile && 'Profile',
                  req.share_medicines && 'Medicines',
                  req.share_dose_logs && 'Dose logs',
                ].filter(Boolean);

                return (
                  <li
                    key={req.id}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] border border-border-subtle bg-card p-5"
                  >
                    <div className="space-y-1">
                      <p className="type-body font-bold text-ink">
                        {doctorLookup[req.doctor_user_id]?.name || 'Doctor'} ·{' '}
                        <span className="capitalize">{displayStatus}</span>
                      </p>
                      <p className="type-caption text-muted">
                        Shared: {sharedList.join(', ') || 'None'} · Expires{' '}
                        {new Date(req.expires_at).toLocaleString()}
                      </p>
                      {req.note && <p className="type-caption text-muted">Note: {req.note}</p>}
                    </div>

                    {canWithdraw && (
                      <button
                        type="button"
                        onClick={() => void handleWithdrawRequest(req)}
                        className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-danger-fg/30 bg-danger-bg px-4 type-caption font-bold text-danger-fg hover:opacity-90"
                      >
                        Withdraw sharing
                      </button>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
