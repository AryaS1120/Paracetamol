import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw, Search } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

interface PublicDirectoryDoctor {
  name: string;
  speciality: string;
  city: string;
  languages: string[];
  consultation_mode: 'in_person' | 'online' | 'both';
  distance_km: number | null;
  is_demo?: boolean;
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

const MODE_LABELS: Record<PublicDirectoryDoctor['consultation_mode'], string> = {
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
  const { user } = useAuth();
  const [doctors, setDoctors] = useState<PublicDirectoryDoctor[]>([]);
  const [requests, setRequests] = useState<PatientShareRequest[]>([]);
  const [requestDoctorNames, setRequestDoctorNames] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Search filters
  const [nameQuery, setNameQuery] = useState('');
  const [specialityQuery, setSpecialityQuery] = useState('');
  const [cityQuery, setCityQuery] = useState('');
  const [languageQuery, setLanguageQuery] = useState('');

  // Share request form state
  const [selectedDoctor, setSelectedDoctor] = useState<PublicDirectoryDoctor | null>(null);
  const [shareProfile, setShareProfile] = useState(true);
  const [shareMedicines, setShareMedicines] = useState(true);
  const [shareDoses, setShareDoses] = useState(false);
  const [durationHours, setDurationHours] = useState(24 * 7);
  const [requestNote, setRequestNote] = useState('');

  const loadDirectory = useCallback(async () => {
    if (!supabase) {
      setDoctors([]);
      setRequests([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);

    // Directory and search ALWAYS use the 004 public search RPC — never a direct doctor_profiles table read
    const { data: docRows, error: docErr } = await supabase.rpc('search_approved_doctors', {
      p_speciality: specialityQuery.trim() || null,
      p_city: cityQuery.trim() || null,
      p_language: languageQuery.trim() || null,
      p_lat: null,
      p_lng: null,
      p_limit: 20,
    });

    if (docErr) {
      setErrorMsg(docErr.message);
      setDoctors([]);
    } else {
      setDoctors((docRows ?? []) as PublicDirectoryDoctor[]);
    }

    if (user) {
      const { data: reqRows } = await supabase
        .from('doctor_share_requests')
        .select('*')
        .eq('patient_user_id', user.id)
        .order('created_at', { ascending: false });
      const loadedReqs = (reqRows ?? []) as PatientShareRequest[];
      setRequests(loadedReqs);

      const doctorIds = Array.from(new Set(loadedReqs.map((r) => r.doctor_user_id)));
      if (doctorIds.length > 0) {
        const { data: docNames } = await supabase
          .from('doctor_profiles')
          .select('user_id, full_name, speciality, city, languages, consultation_mode, status')
          .in('user_id', doctorIds);
        const nameLookup: Record<string, string> = {};
        for (const row of docNames ?? []) {
          nameLookup[String(row.user_id)] = String(row.full_name || 'Doctor');
        }
        setRequestDoctorNames(nameLookup);
      } else {
        setRequestDoctorNames({});
      }
    } else {
      setRequests([]);
      setRequestDoctorNames({});
    }

    setLoading(false);
  }, [user, specialityQuery, cityQuery, languageQuery]);

  useEffect(() => {
    void loadDirectory();
  }, [loadDirectory]);

  const filteredDoctors = useMemo(() => {
    const n = nameQuery.trim().toLowerCase();
    if (!n) return doctors;
    return doctors.filter((doc) => doc.name.toLowerCase().includes(n));
  }, [doctors, nameQuery]);

  const handleSendRequest = async (event: FormEvent) => {
    event.preventDefault();
    if (!supabase || !user || !selectedDoctor) return;
    if (!shareProfile && !shareMedicines && !shareDoses) {
      setErrorMsg('Select at least one category to share with this doctor.');
      return;
    }

    setErrorMsg(null);
    setStatusMsg(null);

    // Resolve doctor user_id using explicit public columns only (no select('*'), no private columns)
    const { data: targetDoc, error: resolveErr } = await supabase
      .from('doctor_profiles')
      .select('user_id, full_name, speciality, city, languages, consultation_mode, status')
      .eq('full_name', selectedDoctor.name)
      .eq('city', selectedDoctor.city)
      .eq('status', 'approved')
      .maybeSingle();

    if (resolveErr || !targetDoc?.user_id) {
      setErrorMsg(resolveErr?.message || 'Could not match this approved doctor for sharing.');
      return;
    }

    const expiresAt = new Date(Date.now() + durationHours * 60 * 60 * 1000).toISOString();

    const { error } = await supabase.from('doctor_share_requests').insert({
      patient_user_id: user.id,
      doctor_user_id: targetDoc.user_id,
      note: requestNote.trim(),
      share_profile: shareProfile,
      share_medicines: shareMedicines,
      share_dose_logs: shareDoses,
      status: 'pending',
      expires_at: expiresAt,
    });

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setStatusMsg(`Shared request sent to ${selectedDoctor.name}. You can withdraw it anytime.`);
    setSelectedDoctor(null);
    setRequestNote('');
    await loadDirectory();
  };

  const handleWithdrawRequest = async (req: PatientShareRequest) => {
    if (!supabase || !user) return;
    if (req.status === 'withdrawn' || req.status === 'declined') {
      setErrorMsg('This request is already closed.');
      return;
    }
    setErrorMsg(null);
    setStatusMsg(null);

    const { error } = await supabase
      .from('doctor_share_requests')
      .update({ status: 'withdrawn' })
      .eq('id', req.id)
      .eq('patient_user_id', user.id);

    if (error) {
      setErrorMsg(error.message);
      return;
    }

    setStatusMsg('Sharing withdrawn. The doctor can no longer view your data.');
    await loadDirectory();
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="type-display text-ink">Approved doctors</h1>
          <p className="mt-2 max-w-[60ch] type-body text-muted">
            Only admin-approved doctors appear here. Search by name, speciality, city, or language,
            and choose exactly what to share and for how long.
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
            Browse approved doctors below. Sign in with a patient or caregiver account to send
            time-limited sharing requests.
          </p>
          <Link
            to="/auth"
            className="inline-flex min-h-[48px] items-center justify-center rounded-full bg-primary px-5 type-caption font-bold text-on-primary no-underline hover:bg-primary-hover"
          >
            Sign in
          </Link>
        </div>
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

      {/* Filters */}
      <section aria-label="Search approved doctors" className="rounded-[28px] border border-border-subtle bg-card p-5 space-y-4">
        <div className="flex items-center gap-2 type-caption font-bold text-ink">
          <Search className="h-4 w-4 text-primary" aria-hidden="true" />
          <span>Filter directory</span>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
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
            placeholder="Speciality (e.g. Cardiologist)"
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
        </div>
      </section>

      {/* Send sharing request form */}
      {selectedDoctor && user && (
        <section
          aria-labelledby="share-doctor-heading"
          className="rounded-[28px] border-2 border-primary bg-subtle p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="type-caption font-bold text-primary">Time-limited read-only share</p>
              <h2 id="share-doctor-heading" className="type-heading text-ink">
                Share with {selectedDoctor.name}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setSelectedDoctor(null)}
              className="inline-flex min-h-[44px] items-center rounded-full border border-border-subtle bg-card px-4 type-caption font-bold text-ink"
            >
              Cancel
            </button>
          </div>

          <form onSubmit={handleSendRequest} className="space-y-4">
            <fieldset className="space-y-2">
              <legend className="type-caption font-bold text-ink">What should this doctor see?</legend>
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
              No approved doctors match your search yet. Pending doctors stay hidden until an admin
              approves them.
            </p>
          </div>
        ) : (
          <ul className="space-y-3">
            {filteredDoctors.map((doc, idx) => (
              <li
                key={`${doc.name}-${doc.city}-${idx}`}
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
                  </div>
                  <p className="type-body text-ink">
                    {doc.speciality} · {doc.city}
                  </p>
                  <p className="type-caption text-muted">
                    Languages: {doc.languages.join(', ')} · Mode:{' '}
                    {MODE_LABELS[doc.consultation_mode] || doc.consultation_mode}
                  </p>
                </div>

                {user &&
                  (doc.is_demo ? (
                    <span className="inline-flex min-h-[44px] items-center rounded-full border border-border-subtle bg-canvas px-4 type-caption font-bold text-muted">
                      Demo listing only
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedDoctor(doc)}
                      className="inline-flex min-h-[52px] items-center justify-center rounded-full bg-primary px-5 type-caption font-bold text-on-primary hover:bg-primary-hover"
                    >
                      Share &amp; send request
                    </button>
                  ))}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Patient's sent requests */}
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
              <p className="type-body text-muted">You have not shared your data with any doctor.</p>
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
                        {requestDoctorNames[req.doctor_user_id] || 'Doctor'} ·{' '}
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
