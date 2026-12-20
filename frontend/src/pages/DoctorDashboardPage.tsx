import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Eye, RefreshCw, X } from 'lucide-react';
import { UtilityBar } from '../components/layout/UtilityBar';
import { UtilitySheets } from '../components/layout/UtilitySheets';
import { SessionStatusBanner } from '../components/layout/SessionStatusBanner';
import { SiteFooter } from '../components/layout/SiteFooter';
import { DoctorAppointmentsSection } from '../components/doctors/DoctorAppointmentsSection';
import { useAuth } from '../context/AuthContext';
import { useAppSettings } from '../context/AppSettingsContext';
import { supabase } from '../lib/supabase';
import {
  isSessionExpiredError,
  toPlainServiceError,
  withTimeout,
} from '../lib/plainErrors';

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
}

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

  const [docProfile, setDocProfile] = useState<DoctorProfileRow | null>(null);
  const [requests, setRequests] = useState<IncomingRequest[]>([]);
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
      const [{ data: dpRows, error: dpErr }, { data: reqRows, error: reqErr }] =
        await withTimeout(
          Promise.all([
            supabase.rpc('get_my_doctor_profile'),
            supabase
              .from('doctor_share_requests')
              .select('*')
              .eq('doctor_user_id', user.id)
              .order('created_at', { ascending: false }),
          ]),
          12000,
        );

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
                .limit(20)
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

        {/* Weekly availability & incoming appointments */}
        {user && docProfile && <DoctorAppointmentsSection doctorUserId={user.id} />}

        {/* Incoming patient requests */}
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
                          {m.schedule_note ? ` — ${m.schedule_note}` : ''}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="type-caption text-muted">None shared or none listed.</p>
                  )}
                </div>

                <div className="rounded-[20px] border border-border-subtle bg-card p-5 space-y-2">
                  <h3 className="type-caption font-bold text-primary">Recent dose logs</h3>
                  {activeSnapshot.doseLogs.length > 0 ? (
                    <ul className="space-y-1.5 type-caption text-ink">
                      {activeSnapshot.doseLogs.map((l) => (
                        <li key={l.id}>
                          <strong>{l.medicine_name}</strong> · {l.status} ({l.date_key}{' '}
                          {l.display_time})
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="type-caption text-muted">None shared or none logged.</p>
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
