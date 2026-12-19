# Manual Row Level Security (RLS) Test Plan — Phase 5A-2 & 003 Security Fixes

Run these SQL files in order in the Supabase SQL Editor:
1. `supabase/migrations/001_phase5a_schema_and_rls.sql`
2. `supabase/migrations/002_phase5a2_families_doctors_admin_rls.sql`
3. `docs/003_security_fixes.sql`
4. `supabase/migrations/004_phase5b2b_doctor_location_and_search.sql`
5. `docs/005_privacy_fixes.sql`

Then follow every check below by hand.

## 1. Family member without sharing sees nothing
1. Sign up **Patient A** (`patient-a@example.com`, role: **Patient**). Add **Crocin** on `/app/medicines` and mark a dose taken on `/app/today`.
2. On `/app/family`, create a family (`Deshmukh Family`) and generate a **48-hour invite code**.
3. Sign out. Sign up **Caregiver B** (`caregiver-b@example.com`, role: **Caregiver**).
4. On `/app/family`, accept the invite code. Because **Patient A** has not yet turned on sharing for **Caregiver B**, check **Shared with you by family**:
   - Expected: **Caregiver B** sees `"Patient A has not shared medicines, doses, or records with you"` and **0 rows** from `medicines`, `dose_logs`, and `patient_profiles` (even if queried directly via the Supabase JS client).
5. Sign in as **Patient A** → `/app/family` → toggle **Medicines** ON for **Caregiver B** (keep **Dose logs**, **Health profile**, and **Records** OFF).
6. Sign back in as **Caregiver B** → verify **Caregiver B** now sees **Crocin**, still sees **0 dose logs** and **0 health profile rows**, and loses access immediately if **Patient A** clicks **Withdraw all sharing** or **Caregiver B** clicks **Leave**.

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

## 4. Pending request hides patient data until doctor accepts (003 §1)
1. As **Patient A** on `/app/doctors`, click **Share & send request** on approved **Doctor D** → check **Medicines** only (leave **Dose logs** unchecked), add note `"Reviewing fever medicine"`, choose **24 hours**, and send.
2. Sign in as **Doctor D** on `/doctor` **before** clicking **Accept**:
   - Expected UI: **Doctor D** sees **Patient A's name** and note (`"Reviewing fever medicine"`), with **Accept** and **Decline** buttons only — **no** `"View shared data"` button and no shared health details.
   - Expected DB/RLS: querying `patient_profiles`, `medicines`, or `dose_logs` for **Patient A** returns `[]` (0 rows).
   - Expected DB/RLS: inserting into `doctor_view_logs` for this pending request is rejected by RLS (`doctor_view_logs_insert_doctor_active_share`).
3. Click **Accept**, then click **View shared data**:
   - Expected: **Doctor D** now sees **Crocin** (read-only), sees `"None shared"` for **Dose logs**, and a row is inserted in `doctor_view_logs`.

## 5. Withdrawn (or expired) sharing blocks the doctor immediately (003 §1)
1. Sign in as **Patient A** → on `/app/doctors`, click **Withdraw sharing** on the accepted request from Check 4.
2. Sign back in as **Doctor D** → click **Refresh**:
   - Expected: the request shows `withdrawn`, **View shared data** is gone, any previously open summary closes, and querying `medicines` / `patient_profiles` / `dose_logs` for **Patient A** immediately returns `[]` (0 rows).
   - Expected: inserting into `doctor_view_logs` for that withdrawn request fails RLS.

## 6. Sharing request update guards: status-only, role-restricted, closed stays closed (003 §2)
1. Create a fresh pending request from **Patient A** to **Doctor D**.
2. As **Patient A** (via REST/console):
   - Try updating `note`, `expires_at`, `share_medicines`, `share_profile`, or `share_dose_logs` → rejected (`Only the status of a sharing request can change.`).
   - Try updating `status` to `'accepted'` or `'declined'` → rejected (`Patients can only withdraw a request.`).
3. As **Doctor D** (via REST/console):
   - Try updating `note`, `expires_at`, or any `share_*` flag → rejected (`Only the status of a sharing request can change.`).
   - Try updating `status` to `'withdrawn'` → rejected (`Doctors can only accept or decline a request.`).
   - Decline the request (`status = 'declined'`) → succeeds.
4. Once `declined` (or `withdrawn`):
   - Try updating `status` back to `'pending'` or `'accepted'` as either **Patient A** or **Doctor D** → rejected (`This request is closed.`).
5. On a request whose `expires_at` is in the past (you can backdate `expires_at` in SQL Editor to test):
   - As **Doctor D**, try updating `status` to `'accepted'` or `'declined'` → rejected (`This request has expired.`).

## 7. New sharing requests: max 31 days & patient/caregiver accounts only (003 §3)
1. As **Patient A** (via REST/console):
   - Try inserting a `doctor_share_requests` row with `expires_at` set **60 days** in the future → rejected by RLS (`expires_at <= now() + interval '31 days'`).
   - Try inserting a request with `status = 'accepted'` → rejected by RLS (`status = 'pending'`).
   - Try inserting a request for a `pending` doctor → rejected by RLS.
2. As **Doctor D** (or an **Admin**):
   - Try inserting a row into `doctor_share_requests` with `patient_user_id = auth.uid()` → rejected by RLS (`p.role in ('patient', 'caregiver')`).

## 8. Approved doctor cannot change identity fields without admin review (003 §4)
1. Sign in as approved **Doctor D**.
2. Via REST/console, try updating `full_name`, `speciality`, or `registration_number` on own `doctor_profiles` row:
   - Expected: rejected by `lock_doctor_identity` trigger (`These details can only change after a new admin review.`).
3. Try updating `city` or `consultation_mode` on own `doctor_profiles` row:
   - Expected: succeeds.
4. Sign in as **Admin** and update any field on **Doctor D**'s `doctor_profiles` row → succeeds.

## 9. Doctor directory is blocked for anonymous visitors (003 §5)
1. Sign out completely (anonymous session using only the publishable key).
2. Visit `/app/doctors` → verify the UI prompts to sign in and does not list any doctors.
3. Run `supabase.from('doctor_profiles').select('*')` while signed out → expected: `[]` (0 rows) even though approved **Doctor D** exists.
4. Sign in as **Patient A** → **Doctor D** appears on `/app/doctors`.

## 10. Family links cannot be directly inserted or re-pointed (003 §6)
1. Sign in as **Patient A**.
2. Confirm creating a new family on `/app/family` (`families.insert`) still succeeds.
3. Via REST/console, try inserting directly into `family_members`:
   ```js
   await supabase.from('family_members').insert({
     family_id: '<family-id>',
     patient_user_id: '<patient-a-id>',
     caregiver_user_id: '<caregiver-b-id>',
   });
   ```
   - Expected: rejected by RLS (no direct insert policy exists; links are only created via `accept_family_invite`).
4. Via REST/console, try updating `family_id`, `patient_user_id`, or `caregiver_user_id` on an existing `family_members` row:
   - Expected: rejected by `lock_family_links` trigger (`A family link cannot be re-pointed.`).
5. Toggle `share_medicines`, `share_dose_logs`, `share_profile`, or `share_records` on `/app/family` → succeeds.

## 11. Server-generated 12-character invite codes & authenticated-only RPC (003 §7)
1. Sign in as **Patient A** on `/app/family` → click **Create 48-hour code**:
   - Expected: the network request payload for `POST /rest/v1/family_invites` contains **no** `code` field, and the UI displays a random **12-character** uppercase hex code returned by Postgres.
2. Sign out completely (`anon` session). Call `supabase.rpc('accept_family_invite', { invite_code: '<that-code>' })`:
   - Expected: rejected with a permission-denied error (`revoke execute ... from public, anon`).
3. Sign in as **Caregiver B** → enter the 12-character code on `/app/family`, choose separate options for **Medicines list**, **Daily dose logs**, **Share health profile**, and **Share records**, and click **Accept invite and join**:
   - Expected (after applying the `accept_family_invite` SQL update for separate `p_share_profile` / `p_share_records`): joins cleanly and stores each flag independently.

---

## 12. Patient calling `doctor_profiles` with `select('*')` is blocked (005 §1)
1. Sign in as **Patient A**.
2. In the browser console (or REST client with Patient A's JWT), run:
   ```js
   await supabase.from('doctor_profiles').select('*');
   ```
   - Expected: **fails** with HTTP `403` / `permission denied for table doctor_profiles` because `registration_number`, `clinic_address`, `latitude`, and `longitude` are revoked from `SELECT`.
3. Next, select **only** the granted columns:
   ```js
   await supabase
     .from('doctor_profiles')
     .select('user_id, full_name, speciality, city, languages, consultation_mode, status');
   ```
   - Expected: succeeds and returns only approved doctors with **no** `registration_number`, `clinic_address`, `latitude`, or `longitude`.
4. Confirm `/app/doctors` loads approved doctors cleanly without errors and does not display any registration number.

## 13. Non-admin calling `admin_list_doctors()` fails (005 §2 & §3)
1. While signed in as **Patient A** (or **Doctor D**), run:
   ```js
   await supabase.rpc('admin_list_doctors');
   ```
   - Expected: **fails** with error `Admins only.`
2. While signed out (`anon`), call `supabase.rpc('admin_list_doctors')` and `supabase.rpc('get_my_doctor_profile')`:
   - Expected: both **fail** with permission denied (`revoke execute ... from public, anon`).
3. Sign in as **Doctor D** and verify `/doctor` loads the doctor's full own profile via `supabase.rpc('get_my_doctor_profile')` (including own registration number and status).
4. Sign in as **Admin** and verify `/admin` lists all doctors via `supabase.rpc('admin_list_doctors')` and clicking **Approve** / **Reject** succeeds (using `.update(...).select('user_id,status')`).

## 14. `search_approved_doctors()` returns no registration number, coordinates, or address — and uses coarse distance bands (005 §4)
1. While signed out (`anon`) AND while signed in as **Patient A**, run:
   ```js
   await supabase.rpc('search_approved_doctors', {
     p_speciality: null,
     p_city: 'Pune',
     p_language: null,
     p_lat: 18.5204,
     p_lng: 73.8567,
     p_limit: 5,
   });
   ```
2. Inspect every returned object's keys:
   - Expected keys: **only** `name`, `speciality`, `city`, `languages`, `consultation_mode`, `distance_km`.
   - Expected absent: **no** `registration_number`, **no** `latitude`, **no** `longitude`, **no** `clinic_address`, **no** `user_id`, and **no** pending/rejected doctors.
   - Expected `distance_km`: one of the coarse bands (`2`, `5`, `10`, `25`, `50`, `100`) or `null` if > 100 km — never an exact decimal distance.
3. On the Landing page chatbot, confirm each doctor card displays `"within X km"` (e.g. `within 5 km`), never an exact distance.
