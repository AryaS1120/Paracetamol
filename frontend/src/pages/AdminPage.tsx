import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, RefreshCw, X } from 'lucide-react';
import { UtilityBar } from '../components/layout/UtilityBar';
import { UtilitySheets } from '../components/layout/UtilitySheets';
import { SessionStatusBanner } from '../components/layout/SessionStatusBanner';
import { PageListenBar } from '../components/layout/PageListenBar';
import { SiteFooter } from '../components/layout/SiteFooter';
import { useAuth } from '../context/AuthContext';
import { useAppSettings } from '../context/AppSettingsContext';
import { usePageSpeechData } from '../context/PageSpeechContext';
import { supabase } from '../lib/supabase';
import {
  isSessionExpiredError,
  toPlainServiceError,
  withTimeout,
} from '../lib/plainErrors';

interface DoctorReviewRow {
  user_id: string;
  full_name: string;
  speciality: string;
  registration_number: string;
  city: string;
  languages: string[];
  consultation_mode: 'in_person' | 'online' | 'both';
  status: 'pending' | 'approved' | 'rejected';
  created_at: string;
}

export function AdminPage() {
  const navigate = useNavigate();
  const { user, profile, signOut, handleSessionExpired } = useAuth();
  const { announcement } = useAppSettings();
  const { updatePageSpeechData } = usePageSpeechData();

  const [doctors, setDoctors] = useState<DoctorReviewRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDoctors = useCallback(async () => {
    if (!supabase) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);

    try {
      const { data, error } = await withTimeout(
        supabase.rpc('admin_list_doctors'),
        12000,
      );

      if (error) {
        if (isSessionExpiredError(error)) {
          void handleSessionExpired();
        }
        setErrorMsg(toPlainServiceError(error, 'database'));
      } else {
        setDoctors((data ?? []) as DoctorReviewRow[]);
      }
    } catch (err) {
      setErrorMsg(toPlainServiceError(err, 'database'));
    } finally {
      setLoading(false);
    }
  }, [handleSessionExpired]);

  useEffect(() => {
    void loadDoctors();
  }, [loadDoctors]);

  const handleDecision = async (doctorUserId: string, decision: 'approved' | 'rejected') => {
    if (!supabase || !user) return;
    setErrorMsg(null);
    setStatusMsg(null);

    try {
      const { error } = await withTimeout(
        supabase
          .from('doctor_profiles')
          .update({
            status: decision,
            reviewed_by: user.id,
            reviewed_at: new Date().toISOString(),
          })
          .eq('user_id', doctorUserId)
          .select('user_id,status'),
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
        decision === 'approved'
          ? 'Doctor approved and visible to patients.'
          : 'Doctor rejected and hidden from patients.',
      );
      await loadDoctors();
    } catch (err) {
      setErrorMsg(toPlainServiceError(err, 'database'));
    }
  };

  const pendingDoctors = doctors.filter((d) => d.status === 'pending');
  const reviewedDoctors = doctors.filter((d) => d.status !== 'pending');

  useEffect(() => {
    updatePageSpeechData({ adminPendingCount: pendingDoctors.length });
  }, [pendingDoctors.length, updatePageSpeechData]);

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
          <div>
            <span className="inline-flex rounded-full bg-danger-bg px-3.5 py-1 type-caption font-bold text-danger-fg">
              Admin verification
            </span>
            <h1 className="mt-2 type-display text-ink">Doctor approvals</h1>
            <p className="mt-1 type-caption text-muted">
              Signed in as Admin ({profile?.full_name || user?.email}). Unapproved doctors never
              appear in the patient directory.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void loadDoctors()}
              disabled={loading}
              className="inline-flex min-h-[48px] items-center gap-2 rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-subtle"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => void signOut().then(() => navigate('/', { replace: true }))}
              className="inline-flex min-h-[48px] items-center justify-center rounded-full border border-border-subtle bg-card px-5 type-caption font-bold text-ink hover:bg-subtle"
            >
              Sign out
            </button>
          </div>
        </div>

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

        {/* Pending queue */}
        <section aria-labelledby="pending-docs-heading" className="space-y-4">
          <h2 id="pending-docs-heading" className="type-heading text-ink">
            Pending doctors ({pendingDoctors.length})
          </h2>

          {pendingDoctors.length === 0 ? (
            <div className="rounded-[28px] border border-border-subtle bg-card p-6">
              <p className="type-body text-muted">No pending doctor registrations right now.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {pendingDoctors.map((doc) => (
                <li
                  key={doc.user_id}
                  className="flex flex-wrap items-start justify-between gap-4 rounded-[28px] border border-border-subtle bg-card p-6"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="type-heading text-ink">{doc.full_name}</h3>
                      <span className="rounded-full bg-caution-bg px-3 py-0.5 type-caption font-bold text-caution-fg">
                        Pending
                      </span>
                    </div>
                    <p className="type-body text-ink">
                      {doc.speciality || 'No speciality'} · {doc.city || 'No city'}
                    </p>
                    <p className="type-caption text-muted">
                      Reg no: <strong>{doc.registration_number || 'Missing'}</strong> · Languages:{' '}
                      {doc.languages.join(', ')} · Mode: {doc.consultation_mode}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleDecision(doc.user_id, 'approved')}
                      className="inline-flex min-h-[52px] items-center gap-1.5 rounded-full bg-primary px-5 type-caption font-bold text-on-primary hover:bg-primary-hover"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                      <span>Approve</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDecision(doc.user_id, 'rejected')}
                      className="inline-flex min-h-[52px] items-center gap-1.5 rounded-full border border-danger-fg/30 bg-danger-bg px-5 type-caption font-bold text-danger-fg hover:opacity-90"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                      <span>Reject</span>
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Reviewed doctors */}
        <section aria-labelledby="reviewed-docs-heading" className="space-y-4">
          <h2 id="reviewed-docs-heading" className="type-heading text-ink">
            Reviewed doctors ({reviewedDoctors.length})
          </h2>

          {reviewedDoctors.length === 0 ? (
            <div className="rounded-[28px] border border-border-subtle bg-subtle p-6">
              <p className="type-caption text-muted">No doctors have been approved or rejected yet.</p>
            </div>
          ) : (
            <ul className="space-y-3">
              {reviewedDoctors.map((doc) => (
                <li
                  key={doc.user_id}
                  className="flex flex-wrap items-center justify-between gap-4 rounded-[28px] border border-border-subtle bg-subtle p-5"
                >
                  <div>
                    <p className="type-body font-bold text-ink">
                      {doc.full_name} ·{' '}
                      <span
                        className={
                          doc.status === 'approved' ? 'text-safe-fg capitalize' : 'text-danger-fg capitalize'
                        }
                      >
                        {doc.status}
                      </span>
                    </p>
                    <p className="type-caption text-muted">
                      {doc.speciality} · {doc.city} · Reg: {doc.registration_number}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      void handleDecision(
                        doc.user_id,
                        doc.status === 'approved' ? 'rejected' : 'approved',
                      )
                    }
                    className="inline-flex min-h-[44px] items-center rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink hover:bg-canvas"
                  >
                    {doc.status === 'approved' ? 'Revoke approval' : 'Approve instead'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>

      <SiteFooter />
      <UtilitySheets />
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>
    </div>
  );
}
