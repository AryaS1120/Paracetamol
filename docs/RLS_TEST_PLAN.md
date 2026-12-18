# Manual Row Level Security (RLS) Test Plan — Phase 5A-1

Follow these steps by hand after running `supabase/migrations/001_phase5a_schema_and_rls.sql` in the Supabase SQL Editor and placing `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in `frontend/.env.local`.

## 1. Confirm Guest Demo still works without sign-in
1. Open an incognito window at `http://localhost:5173/`.
2. Click **Try the demo** → verify `/app/today` opens with Aaji, Rohan, and Aarav and the **Demo data** pill.
3. Visit `http://localhost:5173/doctor` as a guest → verify you are redirected to `/auth`.

## 2. Create two Patient accounts (User A and User B)
1. Go to `/auth` → **Create account** → sign up **User A** (`patient-a@example.com`, role: **Patient**).
2. On `/app/medicines`, add **Crocin** and save it. On `/app/today`, mark a dose as **I took it**.
3. Sign out.
4. Sign up **User B** (`patient-b@example.com`, role: **Patient**).
5. On `/app/medicines`, verify **User B** sees **0 medicines** (User A's Crocin does not appear).
6. Open Browser DevTools Console while signed in as **User B** and check that querying `medicines` or `dose_logs` with User A's `patient_user_id` returns `[]` (0 rows).

## 3. Confirm a user cannot change their own role
1. While signed in as **User B**, attempt to update `profiles.role` to `'doctor'` (or `'admin'`) via the Supabase JS client or REST API.
2. Expected result: rejected by both the RLS `WITH CHECK` policy and the `enforce_immutable_role` trigger (`Users cannot change their own role.`).

## 4. Confirm Doctor route guard and zero patient-data access
1. Sign out and create a **Doctor** account (`doctor@example.com`, role: **Doctor**).
2. Verify sign-in redirects straight to `/doctor`.
3. Manually type `/app/today` or `/app/medicines` in the address bar → verify you are redirected back to `/doctor`.
4. Query `patient_profiles`, `medicines`, and `dose_logs` while signed in as the Doctor → verify all three return `[]` (0 rows).

## 5. Confirm Caregiver only reads explicitly shared rows
1. Create a **Caregiver** account (`caregiver@example.com`, role: **Caregiver**).
2. Query `medicines` and `dose_logs` for **User A** → verify `[]` (0 rows) before sharing.
3. In the Supabase Table Editor (or SQL Editor), insert a `families` row owned by **User A** and a `family_members` row linking **User A** and **Caregiver** with `share_medicines = true`, `share_dose_logs = false`.
4. Query again as **Caregiver**:
   - `medicines` returns User A's Crocin (read-only; `INSERT`/`UPDATE`/`DELETE` is rejected).
   - `dose_logs` still returns `[]` because `share_dose_logs = false`.
