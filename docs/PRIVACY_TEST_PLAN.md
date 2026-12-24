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

## 5. Phase 8 tables & family sharing flags (`014_phase8_extras.sql`)
Run `supabase/migrations/014_phase8_extras.sql` after `001`–`013`, then verify with **User A** and **User B**:
1. **Insurance last-4-only & strict owner isolation (`insurance_policies`, `insurance_claims`):**
   - As **User A**, attempt to insert `policy_number_last4 = '12345678'` → **rejected** by `CHECK (policy_number_last4 ~ '^[A-Za-z0-9]{1,4}$')`.
   - Insert valid `policy_number_last4 = '4821'` and a claim.
   - Sign in as **User B** (even if linked in a family with all sharing flags ON) → querying `insurance_policies` or `insurance_claims` returns **0** rows from **User A**; inserting a claim referencing **User A**'s `policy_id` is **rejected** by trigger & RLS.
2. **Vitals sharing flag (`vitals_logs`, `family_members.share_vitals`):**
   - As **User A**, add a reading in `vitals_logs` (`member_type = 'self'`).
   - With `share_vitals = false` (default), **User B** reads **0** of **User A**'s vitals.
   - After **User A** sets `share_vitals = true`, **User B** can read **User A**'s `member_type = 'self'` vitals read-only (cannot insert/update/delete, and cannot read **User A**'s `member_type = 'child'` vitals).
   - After **User A** turns `share_vitals = false` or clicks **Withdraw all sharing**, **User B** immediately reads **0** rows.
3. **Alerts sharing flag (`family_alerts`, low-stock `medicine_inventory`, `family_members.share_alerts`):**
   - As **User A**, add a `family_alerts` row and a `medicine_inventory` row at/below `refill_threshold` plus one above `refill_threshold`.
   - With `share_alerts = false` (default), **User B** reads **0** rows from `family_alerts` and `medicine_inventory`.
   - With `share_alerts = true`, **User B** can read **User A**'s `family_alerts` and ONLY the low-stock `medicine_inventory` row (never items above threshold, and never write).
4. **Child routine stickers (`child_routine_stickers`):**
   - Strictly parent-only (`auth.uid() = parent_user_id`); **User B** reads **0** of **User A**'s child stickers and cannot attach a sticker to **User A**'s `child_profile_id`.
5. **Export & Delete coverage:**
   - **User A** calls `export_my_data()` → JSON includes `vitals_logs`, `medicine_inventory`, `insurance_policies`, `insurance_claims`, `family_alerts`, and `child_routine_stickers` for **User A** only (zero rows from **User B**).
   - **User A** calls `delete_my_data('DELETE')` → removes all **User A** rows across all 6 Phase 8 tables and all prior tables while leaving **User B**'s rows untouched and keeping **User A**'s login profile blank (`profile_kept_blank: true`).
6. **Anonymous (`anon`) access blocked:**
   - While signed out, querying any of the 6 new tables returns permission denied (zero grants to `anon`).
