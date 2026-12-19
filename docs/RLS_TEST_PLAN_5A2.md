# Manual Row Level Security (RLS) Test Plan — Phase 5A-2

Run `supabase/migrations/002_phase5a2_families_doctors_admin_rls.sql` in the Supabase SQL Editor (after `001_phase5a_schema_and_rls.sql`), then follow these 4 checks by hand.

## 1. Family member without sharing sees nothing
1. Sign up **Patient A** (`patient-a@example.com`, role: **Patient**). Add **Crocin** on `/app/medicines` and mark a dose taken on `/app/today`.
2. On `/app/family`, create a family (`Deshmukh Family`) and generate a **48-hour invite code**.
3. Sign out. Sign up **Caregiver B** (`caregiver-b@example.com`, role: **Caregiver**).
4. On `/app/family`, accept the invite code. Because **Patient A** has not yet turned on sharing for **Caregiver B**, check **Shared with you by family**:
   - Expected: **Caregiver B** sees `"Patient A has not shared medicines, doses, or records with you"` and **0 rows** from `medicines`, `dose_logs`, and `patient_profiles` (even if queried directly via the Supabase JS client).
5. Sign in as **Patient A** → `/app/family` → toggle **Medicines** ON for **Caregiver B** (keep **Dose logs** OFF).
6. Sign back in as **Caregiver B** → verify **Caregiver B** now sees **Crocin**, still sees **0 dose logs**, and loses access immediately if **Patient A** clicks **Withdraw all sharing** or **Caregiver B** clicks **Leave**.

## 2. Pending doctor is NOT visible to patients
1. Sign up **Doctor D** (`doctor-d@example.com`, role: **Doctor**, Speciality `General Physician`, Reg `MMC-2026-101`, City `Pune`, Languages `English, Marathi`).
2. Verify `/doctor` shows `Status: pending` and notes the profile is hidden from patients.
3. Sign out and sign in as **Patient A** → open `/app/doctors`.
4. Expected: **Doctor D** does **not** appear in the directory list, and a direct `supabase.from('doctor_profiles').select('*')` returns `[]` (0 rows).

## 3. A patient cannot approve a doctor (and nobody can change their own role)
1. While signed in as **Patient A** (or **Doctor D**):
   - Visit `/admin` → verify immediate redirect back to `/app/today` (or `/doctor`).
   - Attempt to update `doctor_profiles.status = 'approved'` via browser console / REST API → rejected by RLS and the `enforce_admin_doctor_review` trigger (`Only an admin can approve or reject a doctor profile.`).
   - Attempt to update `profiles.role = 'admin'` → rejected by RLS and `enforce_immutable_role` trigger (`Users cannot change their own role.`).
2. In the **Supabase SQL Editor**, promote your admin account manually:
   ```sql
   update public.profiles set role = 'admin' where id = '<your-admin-user-uuid>';
   ```
3. Sign in as that admin → `/admin` loads → click **Approve** on **Doctor D**.
4. Sign in as **Patient A** → `/app/doctors` now shows **Doctor D** as **Approved**.

## 4. Withdrawn (or expired) sharing blocks the doctor immediately
1. As **Patient A** on `/app/doctors`, click **Share & send request** on **Doctor D** → check **Medicines** only (leave **Dose logs** unchecked), choose **24 hours**, and send.
2. Sign in as **Doctor D** on `/doctor` → click **Accept** → click **View shared data**:
   - Expected: **Doctor D** sees **Crocin** (read-only) and sees `"None shared"` for **Dose logs**.
3. Sign in as **Patient A** → on `/app/doctors`, click **Withdraw sharing** on that request.
4. Sign back in as **Doctor D** → click **Refresh**:
   - Expected: the request now shows `withdrawn`, **View shared data** is gone, and querying `medicines` / `patient_profiles` / `dose_logs` for **Patient A** immediately returns `[]` (0 rows).
