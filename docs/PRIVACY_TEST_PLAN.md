# Privacy & Data Control Test Plan (Migration 008)

Run `supabase/migrations/008_privacy_and_data_control.sql` in the Supabase SQL Editor (after `001` through `007`), then follow these checks by hand using two test accounts (**User A** and **User B**).

## 1. First sign-in consent (no pre-ticked boxes, timestamp stored)
1. Sign up or sign in as **User A** (`user-a@example.com`, role: **Patient**).
2. Expected: before `/app/today` opens, the **How Paracetamol uses your data** consent screen appears explaining what is stored, who can see it, and that prescription scans and front-page chat go to an AI service.
3. Verify **both** checkboxes start **unchecked** and **I agree and continue** is disabled until both are ticked.
4. Tick both boxes and click **I agree and continue** → `/app/today` opens.
5. Open `/app/privacy` → verify your consent version (`v1`) and exact timestamp are shown.
6. Verify RLS isolation: while signed in as **User A**, `supabase.from('user_consents').select('*')` returns only **User A**'s row (0 rows from **User B**), and inserting/updating a row with **User B**'s `user_id` is rejected by RLS.

## 2. User A cannot export User B's data
1. Sign in as **User B**, accept consent, add medicine **Crocin** on `/app/medicines`, and mark a dose taken on `/app/today`.
2. Sign out and sign in as **User A**. Add medicine **Ibuprofen** on `/app/medicines`.
3. On `/app/privacy`, click **Export my data (JSON)** and inspect the downloaded `paracetamol-my-data-*.json` file:
   - Expected: contains **Ibuprofen** and **User A**'s `user_id`; contains **zero** rows belonging to **User B** (no **Crocin**, no **User B** dose logs, no **User B** profile).
4. In the browser console while signed in as **User A**, try passing **User B**'s UUID:
   ```js
   await supabase.rpc('export_my_data', { user_id: '<USER_B_UUID>' });
   ```
   - Expected: **fails** (function takes no parameters and always filters strictly by `auth.uid()`).
5. Sign out (`anon`) and call `supabase.rpc('export_my_data')` → **fails** with permission denied.

## 3. Patient-visible doctor access log
1. As **User A**, share **Medicines** with an approved real doctor (**Doctor D**) via `/app/doctors`.
2. Sign in as **Doctor D**, accept consent, accept the request on `/doctor`, and click **View shared data**.
3. Sign back in as **User A** → open `/app/privacy` → check **Who viewed my shared data**:
   - Expected: shows **Doctor D**'s name, speciality, city, and exact timestamp, along with the note that the Paracetamol app writes these entries. Never shows `registration_number`, `clinic_address`, or coordinates.
4. Sign in as **User B** → open `/app/privacy` → **User B** sees `"No doctor has viewed your shared data yet."` (0 of **User A**'s view logs).

## 4. User A cannot delete User B's data (and confirmation requires `DELETE`)
1. Sign in as **User A** → open `/app/privacy` → scroll to **Delete my data**.
2. Verify the button stays disabled when typing `delete` (lowercase) or anything other than `DELETE`, and calling `supabase.rpc('delete_my_data', { p_confirmation: 'wrong' })` fails (`Type DELETE in uppercase to confirm deleting your data.`).
3. Try passing **User B**'s UUID via console (`supabase.rpc('delete_my_data', { user_id: '<USER_B_UUID>', p_confirmation: 'DELETE' })`) → **fails** (no `user_id` parameter exists).
4. Type **`DELETE`** and click **Delete all my data**:
   - Expected: all of **User A**'s rows are removed from `profiles`, `patient_profiles`, `medicines`, `dose_logs`, `child_profiles`, `families`, `family_members`, `family_invites`, `doctor_share_requests`, `doctor_view_logs`, and `user_consents`, and **User A** is signed out.
   - Expected on screen: clearly states that deleting the email/password login account itself from Supabase Auth requires a server-side secret key.
5. Sign in as **User B** → verify **User B**'s profile, **Crocin**, dose logs, and consent record are **100% untouched**, and the 6 demo doctors remain intact.
6. Sign out (`anon`) and call `supabase.rpc('delete_my_data', { p_confirmation: 'DELETE' })` → **fails** with permission denied.
