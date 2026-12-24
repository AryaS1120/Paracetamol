import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Eye, RefreshCw, X } from 'lucide-react';
import { UtilityBar } from '../components/layout/UtilityBar';
import { UtilitySheets } from '../components/layout/UtilitySheets';
import { SessionStatusBanner } from '../components/layout/SessionStatusBanner';
import { PageListenBar } from '../components/layout/PageListenBar';
import { SiteFooter } from '../components/layout/SiteFooter';
import { DoctorAppointmentsSection } from '../components/doctors/DoctorAppointmentsSection';
import {
  DoctorProfileEditor,
  DoctorTimeOffSection,
  type DoctorTimeOffRow,
} from '../components/doctors/DoctorTimeOffAndProfile';
import { useAuth } from '../context/AuthContext';
import { useAppSettings } from '../context/AppSettingsContext';
import { usePageSpeechData } from '../context/PageSpeechContext';
import { supabase } from '../lib/supabase';
import {
  getIstDateKey,
  getUpcomingAppointmentDates,
  isDateInTimeOff,
  formatIstTimeOnly,
  VISIT_TYPE_LABELS,
  type VisitType,
} from '../lib/appointmentsExport';
import {
  computeStatusBreakdown,
  computeStreaks,
  toLocalDateKey,
} from '../lib/historyStats';
import {
  isSessionExpiredError,
  toPlainServiceError,
  withTimeout,
} from '../lib/plainErrors';
import { formatMedicineLineText } from '../lib/formatMedicineText';

interface DoctorProfileRow {
  user_id: string;
  full_name: string;
  speciality: string;
  registration_number: string;
  city: string;
  clinic_address?: string;
  languages: string[];
  consultation_mode: 'in_person' | 'online' | 'both';
  status: 'pending' | 'approved' | 'rejected';
  bio?: string;
  accepting_new_bookings?: boolean;
}

interface DoctorTodayAppointment {
  id: string;
  visit_type: VisitType;
  slot_start: string;
  slot_end: string;
  status: string;
}

type DoctorSectionTab =
  | 'requests'
  | 'today'
  | 'calendar'
  | 'availability'
  | 'timeoff'
  | 'profile';

interface IncomingRequest {
  id: string;
  patient_user_id: string;
  patientName: string;
  note: string;
  share_profile: boolean;
  share_medicines: boolean;
  share_dose_logs: boolean;
  status: 'pending' | 'accepted' | 'declined' | 'withdrawn';
  expires_at: string;
}

interface SharedPatientSnapshot {
  requestId: string;
  patientName: string;
  shareDoseLogs: boolean;
  profile: {
    blood_group: string;
    weight_kg: string;
    allergies: string[];
    conditions: string[];
    kidney_notes: string;
    liver_notes: string;
  } | null;
  medicines: { id: string; name: string; schedule_note: string; resolved_ingredient: string | null }[];
  doseLogs: { id: string; medicine_name: string; date_key: string; status: string; display_time: string }[];
  blockedMessage?: string;
}

export function DoctorDashboardPage() {
  const navigate = useNavigate();
  const { profile, user, signOut, handleSessionExpired } = useAuth();
  const { announcement } = useAppSettings();
  const { updatePageSpeechData } = usePageSpeechData();

  const [docProfile, setDocProfile] = useState<DoctorProfileRow | null>(null);
  const [requests, setRequests] = useState<IncomingRequest[]>([]);
  const [doctorAppts, setDoctorAppts] = useState<DoctorTodayAppointment[]>([]);
  const [timeOffRows, setTimeOffRows] = useState<DoctorTimeOffRow[]>([]);
  const [activeTab, setActiveTab] = useState<DoctorSectionTab>('requests');
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeSnapshot, setActiveSnapshot] = useState<SharedPatientSnapshot | null>(null);

  const loadDoctorWorkspace = useCallback(async () => {
    if (!supabase || !user) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);

    try {
      const [
        { data: dpRows, error: dpErr },
        { data: reqRows, error: reqErr },
        { data: apptRows },
      ] = await withTimeout(
        Promise.all([
          supabase.rpc('get_my_doctor_profile'),
          supabase
            .from('doctor_share_requests')
            .select('*')
            .eq('doctor_user_id', user.id)
            .order('created_at', { ascending: false }),
          supabase
            .from('appointments')
            .select('id, visit_type, slot_start, slot_end, status')
            .eq('doctor_user_id', user.id)
            .order('slot_start', { ascending: true }),
        ]),
        12000,
      );
      setDoctorAppts((apptRows ?? []) as DoctorTodayAppointment[]);

      if (isSessionExpiredError(dpErr) || isSessionExpiredError(reqErr)) {
        void handleSessionExpired();
        setErrorMsg(toPlainServiceError(dpErr || reqErr, 'database'));
        return;
      }
      if (dpErr || reqErr) {
        setErrorMsg(toPlainServiceError(dpErr || reqErr, 'database'));
      }
      const ownDoctorRow = Array.isArray(dpRows)
        ? ((dpRows[0] as DoctorProfileRow | undefined) ?? null)
        : ((dpRows as DoctorProfileRow | null) ?? null);
      setDocProfile(ownDoctorRow);

      const rawReqs = (reqRows ?? []) as Omit<IncomingRequest, 'patientName'>[];
      const patientIds = Array.from(new Set(rawReqs.map((r) => r.patient_user_id)));
      const nameMap = new Map<string, string>();
      if (patientIds.length > 0) {
        const { data: profs } = await withTimeout(
          supabase.from('profiles').select('id, full_name').in('id', patientIds),
          10000,
        );
        for (const p of profs ?? []) {
          nameMap.set(String(p.id), String(p.full_name || 'Patient'));
        }
      }

      const mappedRequests: IncomingRequest[] = rawReqs.map((r) => ({
        ...r,
        patientName: nameMap.get(r.patient_user_id) || 'Patient (access ended)',
      }));
      setRequests(mappedRequests);

      // Immediately close any open summary if the underlying request is no longer accepted or has expired
      setActiveSnapshot((prev) => {
        if (!prev) return null;
        const matching = mappedRequests.find((r) => r.id === prev.requestId);
        if (
          !matching ||
          matching.status !== 'accepted' ||
          new Date(matching.expires_at).getTime() <= Date.now()
        ) {
          return null;
        }
        return prev;
      });
    } catch (err) {
      setErrorMsg(toPlainServiceError(err, 'database'));
    } finally {
      setLoading(false);
    }
  }, [user, handleSessionExpired]);

  useEffect(() => {
    void loadDoctorWorkspace();
  }, [loadDoctorWorkspace]);

  useEffect(() => {
    updatePageSpeechData({
      doctorWorkspaceStatus: docProfile?.status ?? null,
      doctorIncomingCount: requests.length,
    });
  }, [docProfile?.status, requests.length, updatePageSpeechData]);

  const handleRespond = async (req: IncomingRequest, nextStatus: 'accepted' | 'declined') => {
    if (!supabase || !user) return;
    if (req.status !== 'pending' || new Date(req.expires_at).getTime() <= Date.now()) {
      setErrorMsg('Only active pending requests can be accepted or declined.');
      return;
    }
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const { error } = await withTimeout(
        supabase
          .from('doctor_share_requests')
          .update({ status: nextStatus })
          .eq('id', req.id)
          .eq('doctor_user_id', user.id),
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
        nextStatus === 'accepted'
          ? 'Request accepted. You can now view the shared data.'
          : 'Request declined.',
      );
      if (nextStatus === 'declined' && activeSnapshot?.requestId === req.id) {
        setActiveSnapshot(null);
      }
      await loadDoctorWorkspace();
    } catch (err) {
      setErrorMsg(toPlainServiceError(err, 'database'));
    }
  };

  const handleViewSharedData = async (req: IncomingRequest) => {
    if (!supabase || !user) return;
    setErrorMsg(null);

    const isExpired = new Date(req.expires_at).getTime() <= Date.now();
    if (req.status === 'pending') {
      setErrorMsg('Accept this request before viewing shared patient data.');
      return;
    }
    if (req.status !== 'accepted' || isExpired) {
      setActiveSnapshot({
        requestId: req.id,
        patientName: req.patientName,
        shareDoseLogs: false,
        profile: null,
        medicines: [],
        doseLogs: [],
        blockedMessage: 'Access has expired or been withdrawn by the patient.',
      });
      return;
    }

    try {
      // Log view in audit table (enforced by RLS)
      void supabase.from('doctor_view_logs').insert({
        request_id: req.id,
        doctor_user_id: user.id,
        patient_user_id: req.patient_user_id,
      });

      const [profRes, medRes, logRes] = await withTimeout(
        Promise.all([
          req.share_profile
            ? supabase
                .from('patient_profiles')
                .select('blood_group, weight_kg, allergies, conditions, kidney_notes, liver_notes')
                .eq('user_id', req.patient_user_id)
                .maybeSingle()
            : Promise.resolve({ data: null, error: null }),
          req.share_medicines
            ? supabase
                .from('medicines')
                .select('id, name, schedule_note, resolved_ingredient')
                .eq('patient_user_id', req.patient_user_id)
                .order('created_at', { ascending: true })
            : Promise.resolve({ data: [], error: null }),
          req.share_dose_logs
            ? supabase
                .from('dose_logs')
                .select('id, medicine_name, date_key, status, display_time')
                .eq('patient_user_id', req.patient_user_id)
                .order('date_key', { ascending: false })
                .limit(120)
            : Promise.resolve({ data: [], error: null }),
        ]),
        12000,
      );

      const anyErr = profRes.error || medRes.error || logRes.error;
      if (anyErr && isSessionExpiredError(anyErr)) {
        void handleSessionExpired();
        setErrorMsg(toPlainServiceError(anyErr, 'database'));
        return;
      }

      setActiveSnapshot({
        requestId: req.id,
        patientName: req.patientName,
        shareDoseLogs: req.share_dose_logs,
        profile: (profRes.data as SharedPatientSnapshot['profile']) ?? null,
        medicines: (medRes.data ?? []) as SharedPatientSnapshot['medicines'],
        doseLogs: (logRes.data ?? []) as SharedPatientSnapshot['doseLogs'],
      });
    } catch (err) {
      setErrorMsg(toPlainServiceError(err, 'database'));
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  const approvalBadge =
    docProfile?.status === 'approved'
      ? 'bg-safe-bg text-safe-fg'
      : docProfile?.status === 'rejected'
        ? 'bg-danger-bg text-danger-fg'
        : 'bg-caution-bg text-caution-fg';

  return (
    <div className="min-h-dvh bg-canvas text-ink">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-full focus:bg-primary focus:px-5 focus:py-3 type-caption font-bold text-on-primary"
      >
        Skip to main content
      </a>

      <UtilityBar showBrand />

      <main
        id="main-content"
        tabIndex={-1}
        className="mx-auto max-w-5xl px-4 py-10 sm:px-6 space-y-8"
      >
        <PageListenBar compact />
        <SessionStatusBanner />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex rounded-full bg-subtle px-3.5 py-1 type-caption font-bold text-primary">
                Doctor workspace
              </span>
              <span
                className={`inline-flex rounded-full px-3.5 py-1 type-caption font-bold capitalize ${approvalBadge}`}
              >
                Status: {docProfile?.status || (loading ? 'loading' : 'no profile')}
              </span>
            </div>
            <h1 className="type-display text-ink">
              {docProfile?.full_name || profile?.full_name || user?.email || 'Doctor account'}
            </h1>
            {docProfile && (
              <p className="type-caption text-muted">
                {docProfile.speciality} · {docProfile.city} · Reg: {docProfile.registration_number}{' '}
                · Languages: {docProfile.languages.join(', ')}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void loadDoctorWorkspace()}
              disabled={loading}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-subtle"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-ink hover:bg-subtle"
            >
              Sign out
            </button>
          </div>
        </div>

        {!loading && !docProfile ? (
          <div
            role="note"
            className="rounded-[24px] border border-border-subtle bg-card p-6 type-body text-muted"
          >
            Your doctor profile is empty or was deleted. You are not listed in the patient
            directory, and appointment booking is off until a doctor profile is set up again.
          </div>
        ) : (
          docProfile?.status !== 'approved' && (
            <div
              role="note"
              className="rounded-[24px] border border-caution-fg/30 bg-caution-bg p-5 type-caption font-bold text-caution-fg"
            >
              {docProfile?.status === 'rejected'
                ? 'Your registration was not approved. You are not visible in the patient directory.'
                : 'Your profile is pending admin verification. Patients cannot see you in the directory until an admin approves your registration.'}
            </div>
          )
        )}

        {errorMsg && (
          <div role="alert" className="rounded-[20px] border border-danger-fg/30 bg-danger-bg p-4 type-caption font-bold text-danger-fg">
            {errorMsg}
          </div>
        )}

        {statusMsg && (
          <div role="status" className="rounded-[20px] border border-safe-fg/30 bg-safe-bg p-4 type-caption font-bold text-safe-fg">
            {statusMsg}
          </div>
        )}

        {/* 6 Doctor workspace section tabs: Requests, Today, Week calendar, Availability, Time off, Profile */}
        {docProfile && (
          <nav
            aria-label="Doctor dashboard sections"
            className="flex flex-wrap gap-2"
          >
            {(
              [
                { id: 'requests', label: 'Requests' },
                { id: 'today', label: 'Today' },
                { id: 'calendar', label: 'Week calendar' },
                { id: 'availability', label: 'Availability' },
                { id: 'timeoff', label: 'Time off' },
                { id: 'profile', label: 'Profile' },
              ] as const
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setActiveTab(item.id)}
                  className={[
                    'inline-flex min-h-[48px] items-center rounded-full border px-5 type-caption font-bold transition-colors',
                    active
                      ? 'border-primary bg-primary text-on-primary'
                      : 'border-border-subtle bg-card text-ink hover:bg-subtle',
                  ].join(' ')}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}

        {/* Today schedule */}
        {docProfile && activeTab === 'today' && (() => {
          const todayKey = getIstDateKey();
          const todaysAppts = doctorAppts.filter(
            (a) =>
              getIstDateKey(new Date(a.slot_start).getTime()) === todayKey &&
              a.status !== 'cancelled' &&
              a.status !== 'declined',
          );
          const onLeaveToday = isDateInTimeOff(todayKey, timeOffRows);
          return (
            <section aria-labelledby="doc-today-heading" className="rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8 space-y-4">
              <h2 id="doc-today-heading" className="type-heading text-ink">
                Today ({todaysAppts.length})
              </h2>
              {onLeaveToday && (
                <p className="rounded-[16px] bg-caution-bg px-4 py-3 type-caption font-bold text-caution-fg">
                  You are marked on leave today.
                </p>
              )}
              {todaysAppts.length === 0 ? (
                <p className="type-body text-muted">No visits scheduled for today.</p>
              ) : (
                <ul className="space-y-2.5">
                  {todaysAppts.map((a) => (
                    <li
                      key={a.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-[18px] border border-border-subtle bg-canvas px-4 py-3"
                    >
                      <p className="type-body font-bold text-ink">
                        {formatIstTimeOnly(a.slot_start)} – {formatIstTimeOnly(a.slot_end)}
                      </p>
                      <p className="type-caption text-muted">
                        {VISIT_TYPE_LABELS[a.visit_type]} · {a.status.replace('_', ' ')}
                      </p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })()}

        {/* 7-day Week calendar */}
        {docProfile && activeTab === 'calendar' && (() => {
          const days = getUpcomingAppointmentDates(7);
          return (
            <section aria-labelledby="doc-week-heading" className="rounded-[28px] border border-border-subtle bg-card p-6 sm:p-8 space-y-4">
              <h2 id="doc-week-heading" className="type-heading text-ink">
                Week calendar
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {days.map((d) => {
                  const onLeave = isDateInTimeOff(d.dateKey, timeOffRows);
                  const count = doctorAppts.filter(
                    (a) =>
                      getIstDateKey(new Date(a.slot_start).getTime()) === d.dateKey &&
                      a.status !== 'cancelled' &&
                      a.status !== 'declined',
                  ).length;
                  return (
                    <div
                      key={d.dateKey}
                      className={[
                        'rounded-[18px] border p-4 space-y-1',
                        onLeave
                          ? 'border-caution-fg/30 bg-caution-bg'
                          : 'border-border-subtle bg-canvas',
                      ].join(' ')}
                    >
                      <p className="type-caption font-bold text-ink">{d.label}</p>
                      <p className="type-caption text-muted">
                        {onLeave
                          ? 'On leave'
                          : count === 0
                            ? 'No visits'
                            : `${count} ${count === 1 ? 'visit' : 'visits'}`}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          );
        })()}

        {/* Time off */}
        {user && docProfile && activeTab === 'timeoff' && (
          <DoctorTimeOffSection
            doctorUserId={user.id}
            onTimeOffChange={setTimeOffRows}
          />
        )}

        {/* Profile editor */}
        {docProfile && activeTab === 'profile' && (
          <DoctorProfileEditor
            profile={docProfile}
            onSaved={loadDoctorWorkspace}
          />
        )}

        {/* Weekly availability & incoming appointments */}
        {user && docProfile && (activeTab === 'availability' || activeTab === 'requests') && (
          <DoctorAppointmentsSection doctorUserId={user.id} />
        )}

        {/* Incoming patient requests */}
        {activeTab === 'requests' && (
        <section aria-labelledby="incoming-heading" className="space-y-4">
          <h2 id="incoming-heading" className="type-heading text-ink">
            Incoming patient requests ({requests.length})
          </h2>

          {requests.length === 0 ? (
            <div className="rounded-[28px] border border-border-subtle bg-card p-6">
              <p className="type-body text-muted">
                No patients have shared data with you yet. Row Level Security ensures you can only
                see patients who send you an active, unexpired request.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {requests.map((req) => {
                const isOpenStatus = req.status === 'pending' || req.status === 'accepted';
                const isExpired = new Date(req.expires_at).getTime() <= Date.now();
                const isPendingActive = req.status === 'pending' && !isExpired;
                const isAcceptedActive = req.status === 'accepted' && !isExpired;
                const displayStatus = isOpenStatus && isExpired ? 'expired' : req.status;
                const sharedTags = [
                  req.share_profile && 'Profile',
                  req.share_medicines && 'Medicines',
                  req.share_dose_logs && 'Dose logs',
                ].filter(Boolean);

                return (
                  <li
                    key={req.id}
                    className="flex flex-wrap items-start justify-between gap-4 rounded-[28px] border border-border-subtle bg-card p-6"
                  >
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="type-heading text-ink">{req.patientName}</h3>
                        <span
                          className={[
                            'rounded-full px-3 py-0.5 type-caption font-bold capitalize',
                            isAcceptedActive
                              ? 'bg-safe-bg text-safe-fg'
                              : req.status === 'withdrawn' || req.status === 'declined' || isExpired
                                ? 'bg-unknown-bg text-unknown-fg'
                                : 'bg-caution-bg text-caution-fg',
                          ].join(' ')}
                        >
                          {displayStatus}
                        </span>
                      </div>

                      {isPendingActive ? (
                        <p className="type-caption text-muted">
                          Accept this request to view the patient&apos;s shared data.
                        </p>
                      ) : isAcceptedActive ? (
                        <p className="type-caption text-muted">
                          Shared (read-only): {sharedTags.join(', ') || 'None'} · Expires{' '}
                          {new Date(req.expires_at).toLocaleString()}
                        </p>
                      ) : (
                        <p className="type-caption text-muted">
                          Access ended ({displayStatus}).
                        </p>
                      )}

                      {req.note && <p className="type-body text-ink">Note: {req.note}</p>}
                    </div>

                    <div className="flex flex-wrap gap-2">
                      {isAcceptedActive && (
                        <button
                          type="button"
                          onClick={() => void handleViewSharedData(req)}
                          className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-ink hover:bg-subtle"
                        >
                          <Eye className="h-4 w-4 text-primary" aria-hidden="true" />
                          <span>View shared data</span>
                        </button>
                      )}

                      {isPendingActive && (
                        <>
                          <button
                            type="button"
                            onClick={() => void handleRespond(req, 'accepted')}
                            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full bg-primary px-4 type-caption font-bold text-on-primary hover:bg-primary-hover"
                          >
                            <Check className="h-4 w-4" aria-hidden="true" />
                            <span>Accept</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleRespond(req, 'declined')}
                            className="inline-flex min-h-[48px] items-center gap-1.5 rounded-full border border-danger-fg/30 bg-danger-bg px-4 type-caption font-bold text-danger-fg hover:opacity-90"
                          >
                            <X className="h-4 w-4" aria-hidden="true" />
                            <span>Decline</span>
                          </button>
                        </>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
        )}

        {/* Read-only shared patient viewer */}
        {activeSnapshot && (
          <section
            aria-labelledby="shared-viewer-heading"
            className="rounded-[28px] border-2 border-primary/40 bg-subtle p-6 sm:p-8 space-y-5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="type-caption font-bold text-primary">Read-only patient summary</p>
                <h2 id="shared-viewer-heading" className="type-heading text-ink">
                  {activeSnapshot.patientName}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setActiveSnapshot(null)}
                className="inline-flex min-h-[44px] items-center rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink"
              >
                Close summary
              </button>
            </div>

            {activeSnapshot.blockedMessage ? (
              <p className="rounded-[16px] bg-unknown-bg p-4 type-body font-bold text-unknown-fg">
                {activeSnapshot.blockedMessage}
              </p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-3">
                <div className="rounded-[20px] border border-border-subtle bg-card p-5 space-y-2">
                  <h3 className="type-caption font-bold text-primary">Health profile</h3>
                  {activeSnapshot.profile ? (
                    <dl className="space-y-1.5 type-caption text-ink">
                      <div>
                        <dt className="font-bold text-muted">Blood group / Weight</dt>
                        <dd>
                          {activeSnapshot.profile.blood_group || '—'} ·{' '}
                          {activeSnapshot.profile.weight_kg || '—'}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-bold text-danger-fg">Allergies</dt>
                        <dd>
                          {activeSnapshot.profile.allergies.length > 0
                            ? activeSnapshot.profile.allergies.join(', ')
                            : 'None recorded'}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-bold text-muted">Conditions</dt>
                        <dd>
                          {activeSnapshot.profile.conditions.length > 0
                            ? activeSnapshot.profile.conditions.join(', ')
                            : 'None recorded'}
                        </dd>
                      </div>
                      <div>
                        <dt className="font-bold text-muted">Kidney / Liver</dt>
                        <dd>
                          {activeSnapshot.profile.kidney_notes || '—'} /{' '}
                          {activeSnapshot.profile.liver_notes || '—'}
                        </dd>
                      </div>
                    </dl>
                  ) : (
                    <p className="type-caption text-muted">Not shared by patient.</p>
                  )}
                </div>

                <div className="rounded-[20px] border border-border-subtle bg-card p-5 space-y-2">
                  <h3 className="type-caption font-bold text-primary">Medicines</h3>
                  {activeSnapshot.medicines.length > 0 ? (
                    <ul className="space-y-1.5 type-caption text-ink">
                      {activeSnapshot.medicines.map((m) => (
                        <li key={m.id}>
                          <strong>{m.name}</strong>
                          {m.resolved_ingredient ? ` (${m.resolved_ingredient})` : ''}
                          {m.schedule_note ? ` — ${formatMedicineLineText(m.schedule_note)}` : ''}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="type-caption text-muted">None shared or none listed.</p>
                  )}
                </div>

                <div className="rounded-[20px] border border-border-subtle bg-card p-5 space-y-3">
                  <h3 className="type-caption font-bold text-primary">
                    Dose history &amp; recent logs
                  </h3>
                  {!activeSnapshot.shareDoseLogs ? (
                    <p className="type-caption text-muted">Not shared by patient.</p>
                  ) : activeSnapshot.doseLogs.length > 0 ? (
                    (() => {
                      const historyInputs = activeSnapshot.doseLogs
                        .filter((l) =>
                          l.status === 'taken' ||
                          l.status === 'skipped' ||
                          l.status === 'snoozed' ||
                          l.status === 'missed',
                        )
                        .map((l) => ({
                          doseId: l.id,
                          profileId: activeSnapshot.requestId,
                          medicineName: l.medicine_name,
                          dateKey: l.date_key,
                          status: l.status as 'taken' | 'skipped' | 'snoozed' | 'missed',
                          displayTime: l.display_time,
                        }));
                      const stats = computeStatusBreakdown(historyInputs);
                      const streakStats = computeStreaks(historyInputs, toLocalDateKey(new Date()));

                      return (
                        <div className="space-y-3">
                          <div className="rounded-[14px] bg-subtle p-3 type-caption space-y-1">
                            <p className="font-bold text-ink">
                              On time: {stats.onTimePercent}% ({stats.taken} of {stats.total})
                            </p>
                            <p className="text-muted">
                              Current streak: {streakStats.currentStreak}{' '}
                              {streakStats.currentStreak === 1 ? 'day' : 'days'} · Best streak:{' '}
                              {streakStats.bestStreak}{' '}
                              {streakStats.bestStreak === 1 ? 'day' : 'days'}
                            </p>
                          </div>
                          <ul className="space-y-1.5 type-caption text-ink">
                            {activeSnapshot.doseLogs.slice(0, 12).map((l) => (
                              <li key={l.id}>
                                <strong>{l.medicine_name}</strong> · {l.status} ({l.date_key}{' '}
                                {l.display_time})
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })()
                  ) : (
                    <p className="type-caption text-muted">No dose logs recorded yet.</p>
                  )}
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      <SiteFooter />
      <UtilitySheets />
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}
