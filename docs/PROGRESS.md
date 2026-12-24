# Paracetamol — Build Progress

## Phase 1: Design system, Landing, Today, All, Guest Demo & Emergency

### Step 1 — Scaffold, Design Tokens, and App Shell (Done)
- Initialized Git repository on `main` with `.gitignore`.
- Scaffolded `frontend/` using Vite, React 19, TypeScript, Tailwind CSS v4, React Router, and Lucide icons.
- Bundled self-hosted fonts via `@fontsource/fraunces`, `@fontsource/atkinson-hyperlegible`, and `@fontsource/noto-sans-devanagari`.
- Implemented design tokens in `frontend/src/styles/tokens.css` and `frontend/src/lib/tokens.ts` (cream canvas, card, ink, muted, terracotta primary, Safe/Caution/Danger/Unknown states, `18px`/`22px` text scale, `24px` card radius, `prefers-reduced-motion` support, focus-visible ring).
- Built the "Nothing hidden" `AppShell` with:
  - Always-visible desktop `SidebarNav` and mobile `BottomTabBar` (`Today`, `Medicines`, `Safety`, `Family`, `All` — icon + text label on every item).
  - Persistent `UtilityBar` (`Language`, `Listen`, `Help`, `Emergency`) with `Language` and `Help & reading size (18px / 22px)` bottom sheets and live-region announcements.
  - Step 1 placeholder sheets/routes for Emergency (Step 2), Today (Step 3), All (Step 4), Landing (Step 5), and Phase 2–3 tabs (Step 6).
- Verified with `npm run build` (`tsc -b && vite build`) passing with 0 errors.

### Step 2 — Emergency Sheet, Health Profile, Emergency Card & Profile Switcher (Done)
- Built `frontend/src/components/emergency/EmergencySheet.tsx`: accessible from the persistent Emergency button on every screen without sign-in, closes with `Escape`, contains only the two-step confirm buttons for `tel:112` and `tel:108` plus a link to `/card`.
- Added shared demo family state (`frontend/src/data/demoProfiles.ts`, `frontend/src/context/DemoFamilyContext.tsx`) with Aaji (68), Rohan (41), and Aarav (10, parent-managed), clearly labelled **"Demo data"**.
- Added always-visible `ProfileSwitcherBar` in `AppShell` (keeping the 5 primary tabs: `Today`, `Medicines`, `Safety`, `Family`, `All`).
- Built **My health profile** at `/profile` (`HealthProfilePage.tsx`) showing blood group, allergies, conditions, weight, kidney & liver notes, and emergency contact with an **Edit** button (updates demo data in-memory).
- Built standalone **Emergency health card** at `/card` (`EmergencyCardPage.tsx`) with a **Print** button (`window.print()` + print-clean CSS) and "Demo data" label.
- Added `PatientSummaryCard` at the top of `/today` (name, age, allergies, and "View my health profile" button).
- Added live tiles for **My health profile** (`/profile`) and **Emergency health card** (`/card`) on `/all`.
- Expanded the Language picker to English + 9 prime Indian languages (Hindi, Marathi, Bengali, Telugu, Tamil, Gujarati, Kannada, Malayalam, Punjabi).
- Verified with `npm run build` (`tsc -b && vite build`) passing with 0 errors.

### Step 3 — `/app/*` Routes, Child Profile Guard, Today Screen & Design Pass (Done)
- Moved all patient routes under `/app/*` (`/app/today`, `/app/profile`, `/app/card`, `/app/medicines`, `/app/safety`, `/app/family`, `/app/all`), keeping `/doctor/*` and `/admin/*` reserved for later phases.
- On Aarav's child profile (`/app/profile`), replaced the Edit button with a **"Parent only — managed by a parent"** notice.
- Built the complete **Today** screen (`/app/today`, `frontend/src/pages/TodayPage.tsx`) with guest demo data (`demoDoses.ts` + inline SVG `PillPicture.tsx`):
  - Patient summary card at the top with name, age, allergies, "Demo data" pill, and "View my health profile" button.
  - One demo warning banner per profile (e.g., Warfarin + Ibuprofen clash for Aaji, with color + icon + plain words + link to `/app/safety`).
  - Next-dose card ("What to take now") with pill picture, time, food instruction, `56px` **"I took it"** button, plus **Snooze 15 min** and **Skip** buttons.
  - Morning-to-night vertical **Day path** timeline with status badges and gentle tap-tick animation (`prefers-reduced-motion` safe).
  - **Undo toast** after every action (`I took it`, `Snooze`, `Skip`) with polite live-region announcements.
- Completed the **Design quality pass** across tokens, floating solid-cream navbar (`1px` `#E8DFD2` hairline borders, no frosted glass), 4-size type scale (`Fraunces` tight `1.05` line-height headings + `Atkinson Hyperlegible`), `28px` card radius / `16px` inputs / pill buttons, asymmetric layouts, warm Pune-friendly copy (no banned buzzwords, no emoji, no exclamation marks), and Landing hero with an `"Add licensed photo"` card beside the headline on solid cream.
- Verified with `npm run build` (`tsc -b && vite build`) passing with 0 errors.

### Step 4 — All Screen & Single "Demo data" Pill Rule (Done)
- Built `frontend/src/pages/AllPage.tsx` at `/app/all` with tiles grouped under **Daily Care**, **Safety and Records**, **Family and Doctors**, and **About and Testing**.
- Added an accessible live search box (`16px` radius, clear button, polite result count, and calm empty state).
- Marked all unbuilt features **"Coming in a later phase"**, while live tiles open `/app/today`, `/app/profile`, `/app/card`, and the Emergency sheet.
- Enforced at most one **"Demo data"** pill per screen across the app (kept once in `ProfileSwitcherBar`, removed redundant pills from `SidebarNav`, `TodayPage`, `HealthProfilePage`, and `EmergencyCardPage`).
- Verified with `npm run build` (`tsc -b && vite build`) passing with 0 errors.

### Step 5 & Step 6 — Landing Audit, Printed Card Note, Placeholders & Accessibility Checks (Done)
- Added a print-only notice on `/app/card` (`EmergencyCardPage.tsx`): *"Demo data — sample record for preview only, not a real medical document."* while preserving at most one "Demo data" pill on screen.
- Audited `LandingPage.tsx` against Section 3 of `docs/SPECS.md` and added only what was missing: explicit **01 Add**, **02 Check**, **03 Remind** steps, an accessible WAI-ARIA **tabbed feature section** (with keyboard arrow support), a **Sign in** phase note, and explicit **Safety disclaimer**, **Known limitations**, and **Privacy** cards.
- Built clean placeholder pages with working navigation links for `/app/medicines`, `/app/safety` (showing all 4 honest safety states: Red, Yellow, Green, Grey), and `/app/family`.
- Added automated WCAG 2.2 AA contrast verification script (`frontend/scripts/check-contrast.mjs`, `npm run check:contrast`).
- **Measured verification results:**
  - **WCAG 2.2 AA contrast (`npm run check:contrast`):** 13/13 pairs passed (minimum `5.31:1` Primary Terracotta on Canvas; maximum `16.80:1` Ink on Card).
  - **Responsive & zoom check (headless Chrome CDP across all 8 routes):**
    - `320px` mobile width (`18px` text): 8/8 passed, `scrollWidth = 320px` (0 horizontal overflow), 0 broken links.
    - `200%` zoom (`640px` CSS viewport + `22px` text): 8/8 passed, `scrollWidth = 625px` (0 horizontal overflow), 0 broken links.
  - **Lighthouse Accessibility (`--only-categories=accessibility`):**
    - Landing (`/`): **100 / 100** (0 failures)
    - Today (`/app/today`): **100 / 100** (0 failures)
    - All (`/app/all`): **100 / 100** (0 failures)
  - **Production build (`tsc -b && vite build`):** Passed with 0 errors.

## Phase 1 Status: Complete

## Phase 2: Safety Engine (Backend)

### Step 1 — Deterministic FastAPI Safety Engine & CSV Data Files (Done)
- Created Python virtual environment in `backend/.venv` and froze dependencies to `backend/requirements.txt` (`fastapi`, `uvicorn`, `pytest`, `httpx`).
- Created seed CSV data files in `backend/data/` with `verified=false` and empty `source_link` on every row (no invented medical data):
  - `brands.csv`: `Crocin`, `Dolo 650`, `Calpol` → `paracetamol`.
  - `interactions.csv`: `warfarin` + `ibuprofen` → `red`.
  - `allergy_groups.csv`: `amoxicillin` → `penicillin`.
- Built deterministic rules engine (`backend/app/engine.py`) and FastAPI app (`backend/app/main.py`) with:
  - `POST /check` accepting `medicines` (strings or `{name, confirmed, confidence}`) and `allergies`, returning `red`, `yellow`, `green`, or `grey` with structured plain-language reasons.
  - Duplicate ingredients → `yellow`; unknown, empty, or unconfirmed/low-confidence medicines → `grey` (never `green`); `green` only when every medicine is known, confirmed, and has no findings, returning `"No known problem found in our checked list"`.
  - `GET /health` endpoint and CORS middleware for `localhost` / `127.0.0.1`.
- Added 10 `pytest` tests (`backend/tests/test_safety_engine.py`) covering all 5 demo cases, empty input, mixed known+unknown, safe green message, health check, and localhost CORS — **10/10 passed**.
- Added `README.md` with run and test commands for backend and frontend.

### Phase 2b — Wire Frontend Medicines & Safety Screens to Backend (Done)
- Added API client (`frontend/src/lib/safetyApi.ts`) calling `POST http://localhost:8000/check` with allergy normalization (`"Penicillin (causes rash)"` → `"Penicillin"`) and a deterministic **grey** `"We could not check this"` fallback whenever the backend is unreachable (never green, never empty success).
- Upgraded `DemoFamilyContext` and `demoProfiles.ts` to hold structured per-profile medicines (`Warfarin` + `Dolo 650` for Aaji, `Calpol` for Rohan and Aarav) with add/remove actions (blocked on Aarav's parent-managed child profile).
- Built **Medicines screen** (`/app/medicines`, `frontend/src/pages/MedicinesPage.tsx`): add a medicine by typing with a 2-step **Confirm** flow showing the resolved ingredient (or grey warning if unknown/offline) before saving, plus saved medicines list.
- Built **Safety screen** (`/app/safety`, `frontend/src/pages/SafetyPage.tsx`): calls `POST /check` with active profile's medicines and allergies, renders Red / Yellow / Green / Grey states from the spec, shows **What**, **Why**, **What to do**, **Source**, and a **"Not yet verified"** badge when `verified` is `false`.
- Updated `AllPage.tsx` so `My medicines` and `Safety warnings` are marked live.
- Verified with `npm run build` (`tsc -b && vite build`) passing with 0 errors.

## Phase 3a: Fixes, Persistent Dose Logs, Caregiver Family View & Weekly Summary (Done)
- **Three Phase 2b fixes:**
  1. Updated backend green message in `backend/app/engine.py` to `"No known problem found in our checked list of N pairs. This is not a complete check."` where `N` is the real row count from `interactions.csv`.
  2. Added `test_warfarin_ibuprofen_and_unknown_returns_red_with_unchecked_note` in `backend/tests/test_safety_engine.py` verifying `red` overall status plus an `unknown` reason for the unchecked medicine — **11/11 pytest tests passed**.
  3. Added shared `SafetyCheckContext` (`frontend/src/context/SafetyCheckContext.tsx`) so Today's warning banner and the Safety screen always display the exact same `POST /check` result.
- **Persistent dose logs & demo clock (`frontend/src/context/DoseLogContext.tsx`):**
  - Persists `taken`, `skipped`, and `snoozed` dose logs with timestamps and simulated app clock in `localStorage` (no external services or accounts).
  - Detects missed doses deterministically when `appClock > scheduledTime + 60 minutes` with no `taken` log.
  - Added visible **"Fast-forward time (+1 hr)"** demo button (and **Reset demo clock**) on Family and Today.
- **Caregiver Family screen (`/app/family`, `frontend/src/pages/FamilyPage.tsx`):**
  - Displays missed-dose alerts at the top with quick jump to that person's Today view.
  - Shows today's doses per family member (Aaji, Rohan, Aarav) with live timestamps and statuses.
  - Computes 7-day **Weekly adherence summary** (`taken`, `skipped`, `snoozed`, `missed`, and adherence %) directly from saved logs (labelled **Demo data**).
- Verified with `pytest` (**11/11 passed**) and `npm run build` (`tsc -b && vite build`, 0 errors).

## Phase 4a: Pre-written EN / HI / MR Translations & Read-Aloud on Today (Done)
- Created pre-written translation files with zero live machine translation:
  - `frontend/src/i18n/en.ts`, `frontend/src/i18n/hi.ts`, `frontend/src/i18n/mr.ts`, and `frontend/src/i18n/index.ts`.
  - Each non-English file has a `safetyTranslationReviewed: false` flag that can be flipped to `true` once reviewed.
- Translated **Today** (`TodayPage.tsx`, `PatientSummaryCard.tsx`), **Safety** (`SafetyPage.tsx`), and **Emergency** (`EmergencySheet.tsx`, `EmergencyCardPage.tsx`) in English, Hindi, and Marathi while keeping all medicine and ingredient names strictly in English.
- Added visible **"Draft translation, not yet reviewed"** notices on Hindi and Marathi safety warnings (both on Safety and on Today's synced safety banner).
- Added a dedicated **Read today aloud** button on `TodayPage.tsx` using `window.speechSynthesis`, matching an installed voice for the active language (`en`, `hi`, `mr`) and displaying a clear inline message if the device has no voice installed for that language.
- Verified with `npm run build` (`tsc -b && vite build`) passing with 0 errors.

## Phase 4b & Evaluation: Human-Voice Read-Aloud, All 10 Languages & "How we tested" (`/app/testing`) (Done)
- **Improved Read-Aloud & All 10 Languages:**
  - Added `frontend/src/lib/speech.ts` that ranks installed voices to prefer Natural / Neural / Online / Google / Enhanced voices at a calm `0.93` pace across all 10 locales (`en-IN`, `hi-IN`, `mr-IN`, `bn-IN`, `te-IN`, `ta-IN`, `gu-IN`, `kn-IN`, `ml-IN`, `pa-IN`), with a clear missing-voice notice and one-tap English voice fallback on `TodayPage`.
  - Added pre-written draft translations (`frontend/src/i18n/indic.ts`) for Bengali, Telugu, Tamil, Gujarati, Kannada, Malayalam, and Punjabi (`safetyTranslationReviewed: false`, showing `"Draft translation, not yet reviewed"` on safety warnings, keeping all medicine names in English).
- **Evaluation runner & "How we tested" (`/app/testing`):**
  - Created `backend/tests/cases.csv` (`id, medicines, allergies, expected_status, note`) with the 5 demo cases plus 5 extra cases (10 total).
  - Built `backend/app/evaluator.py`, CLI runner `backend/tests/run_evaluation.py`, and `GET /evaluation` endpoint in `backend/app/main.py`.
  - Built `/app/testing` (`frontend/src/pages/TestingPage.tsx`, linked from `AllPage.tsx`) showing live measured metrics, a pass/fail table of every case, and a clear **Assumptions and limitations** section (small unverified data set, not medical advice, supports professionals and never replaces them).
- **Real verification results:**
  - `run_evaluation.py`: **10 / 10 passed**, Red precision **100.0%**, Red recall **100.0%**, False greens **0**, Unknown handled as grey **4 / 4**, Average response time **0.072 ms**.
  - `pytest`: **12 / 12 passed**.
  - `npm run build` (`tsc -b && vite build`): **Passed** (0 errors).

### Read-Aloud Fix & Language Selector Scope (Done)
- Removed all whole-page DOM reading; all spoken text is now built strictly from structured data in `frontend/src/lib/speech.ts` (max 3 short sentences: `"[Name], it is time for [medicine], [food instruction]"` plus the single most urgent warning).
- Added phonetic local-script mapping for demo medicine names in speech only (`frontend/src/i18n/speechMedicineNames.ts`) while keeping all on-screen medicine names in English.
- Added `waitForVoices()` (`voiceschanged` listener) and set both `utterance.lang` and `utterance.voice`; when no voice exists for the active language, speech does not play and a clear message with a **"Read in English"** button is shown (`frontend/src/hooks/useSpeechFeedback.ts`).
- Added small **Listen** buttons to the next-dose card, each day-path dose, Today's safety banner, and each warning on `SafetyPage`; updated top-bar **Listen** (`UtilityBar.tsx`) to read only the next dose and top warning.
- Limited the Language selector to **English, Hindi, and Marathi** (`ENABLE_EXTENDED_INDIC_LANGUAGES = false` in `AppSettingsContext.tsx`), keeping `frontend/src/i18n/indic.ts` intact behind the flag.
- Verified with `npm run build` (`tsc -b && vite build`) passing with 0 errors.

## Phase 5A-1: Login, Roles, Supabase RLS & Database Persistence (Done)
- Restored all **9 prime Indian languages + English** in the Language selector (`ENABLE_EXTENDED_INDIC_LANGUAGES = true`).
- Installed `@supabase/supabase-js` and added `frontend/src/lib/supabase.ts` reading `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` (never a service key), plus `frontend/.env.example`.
- Wrote SQL migration `supabase/migrations/001_phase5a_schema_and_rls.sql` creating `profiles`, `patient_profiles`, `medicines`, `dose_logs`, `families`, and `family_members` with Row Level Security enabled on every table:
  - Own-row read/write policies for patients.
  - Explicit read-only caregiver policies gated by `share_profile`, `share_medicines`, and `share_dose_logs` flags in `family_members`.
  - Immutable `role` enforced by both RLS `WITH CHECK` and `enforce_immutable_role` trigger; public sign-up trigger whitelists `patient`, `caregiver`, `doctor` only (no `admin`).
  - Zero patient-data policies for doctors yet.
- Added `AuthContext.tsx` and `/auth` (`AuthPage.tsx`) for email/password sign-up and sign-in with role choice (`patient`, `caregiver`, `doctor`), plain-language errors, and one-tap **Guest Demo** preserved unchanged.
- Added route guards (`RouteGuards.tsx`): `/app/*` for patients, caregivers, and guests; `/doctor/*` (`DoctorDashboardPage.tsx`) for doctors only; redirects for anyone in the wrong area.
- Moved medicines, health profile updates, and dose logs for signed-in users to Supabase (`DemoFamilyContext.tsx`, `DoseLogContext.tsx`) while keeping guests on local demo data.
- Added manual RLS verification checklist at `docs/RLS_TEST_PLAN.md`.
- Verified with `npm run build` (`tsc -b && vite build`) passing with 0 errors.

### Landing Page & "How it works" Craft Pass (Done)
- Updated `LandingPage.tsx`, `HeroIllustration.tsx`, `HowItWorksWidgets.tsx`, `UtilityBar.tsx`, and `index.css` (leaving `/app/*` untouched and motionless):
  - Warm cream (`#FBF7F0`) page canvas with tinted cream (`#F5EEE1`) `28px`-radius cards and faint edges (`border-ink/[0.06]`), no hard borders.
  - Measured editorial typography: hero headline ~`70px` desktop (`line-height: 0.94`, `-0.03em` tracking, scaled smoothly on phones), section headlines ~`57px` (`line-height: 1.0`, ink `#2A2B2F`) with one italic terracotta word (*safely*, *simple*, *next*, *limits*), and `18px` minimum body text.
  - Floating landing navbar: `65px` tall (`12px 14px` padding), semi-opaque cream with light blur on Landing only (`variant="landing"`), remaining solid cream on `/app/*`.
  - Three numbered cards (**01 Add**, **02 Check**, **03 Remind**) with bold terracotta numerals, serif titles, concise descriptions, and real UI pieces (medicine list, 4-state Red/Yellow/Green/Grey result card, and day + single-row time chips).
  - Landing-only motion: slow sideways drifting row of faint medicine & condition names behind a small draw-once adherence chart (`Demo data`) with a visible **Pause motion** button underneath, plus soft card fade-up reveals; all motion stops under `prefers-reduced-motion: reduce`.
  - Hero features a warm placeholder illustration beside solid-cream high-contrast typography (`#2A2B2F` on `#FBF7F0`, preserving WCAG AA/AAA contrast).
- Verified with visual inspection at `1280px` desktop, `390px` phone, and `320px` small phone (`0px` horizontal overflow on all three) and `npm run build` (`tsc -b && vite build`, 0 errors).

## Phase 5A-2: Family Groups, Doctor Directory, Sharing Requests & Admin Verification (Done)
- Wrote SQL migration `supabase/migrations/002_phase5a2_families_doctors_admin_rls.sql` (SQL file only, not executed against Supabase):
  - Allows `'admin'` in `profiles.role` for manual DB promotion only; public sign-up trigger `handle_new_user()` still strictly whitelists `patient`, `caregiver`, and `doctor` (never `admin`), and `enforce_immutable_role` prevents any user from changing their own role.
  - Added `share_records` to `family_members` and created `family_invites` (48-hour expiring invite codes), `child_profiles` (parent-managed under-18 profiles), `doctor_profiles` (default `status = 'pending'`), `doctor_share_requests` (explicit shared categories, expiry timestamp, and immediate `withdrawn_at`), and `doctor_view_logs`.
  - Enabled Row Level Security on every new table and added triggers `enforce_admin_doctor_review` (blocks non-admins from approving/rejecting doctors) and `enforce_doctor_request_guard` (doctors can only accept/decline active requests, never alter shared scopes or expiry), plus `accept_family_invite(...)` RPC.
  - Updated `SELECT` policies on `profiles`, `patient_profiles`, `medicines`, and `dose_logs` so family members see only explicitly shared categories, doctors see only active (`pending`/`accepted`, unexpired, unwithdrawn) shared data read-only, and patients never see `pending` doctors.
- Updated `AuthContext.tsx`, `AuthPage.tsx`, and `RouteGuards.tsx`:
  - Doctor sign-up collects name, speciality, registration number, city, languages, and consultation mode; new doctors start as `pending`.
  - Added `AdminGuard` for `/admin` and updated role routing so patients/caregivers/guests stay in `/app/*`, doctors in `/doctor/*`, and admins in `/admin/*`.
- Updated Family tab (`FamilyPage.tsx` + `SignedInFamilySection.tsx`):
  - Signed-in users can create a family, generate 48-hour invite codes, accept invites while choosing exactly what to share (`medicines`, `doses`, `records`), toggle or withdraw sharing at any time, leave a family, view data shared with them, and manage child profiles.
  - Guest Demo family view stays untouched and working as before.
- Added Patient Doctor Directory at `/app/doctors` (`DoctorsPage.tsx`, enabled in `AllPage.tsx`):
  - Lists approved doctors only, searchable by name, speciality, city, and language.
  - Patients can send a sharing request choosing exact categories (`medicines`, `doses`, `records`), duration (`24h`, `7d`, `30d`), and a short note, and withdraw sharing with one click.
- Updated `/doctor` (`DoctorDashboardPage.tsx`):
  - Displays the doctor's approval status (`pending` / `approved` / `rejected`), incoming patient requests with **Accept** and **Decline** buttons, and a read-only shared data viewer that logs views to `doctor_view_logs` and stops showing data immediately after expiry or withdrawal.
- Added `/admin` (`AdminPage.tsx`):
  - Accessible only to users whose `profiles.role` was set to `'admin'` directly in Supabase. Lists pending doctors with **Approve** and **Reject** actions plus reviewed doctors.
- Wrote manual verification checklist at `docs/RLS_TEST_PLAN_5A2.md` covering all 4 required proofs (family member without sharing, withdrawn sharing blocking doctor immediately, pending doctor hidden from patients, and patient blocked from approving a doctor).
- Verified with `npm run build` (`tsc -b && vite build`) passing with 0 errors.

### Phase 5A-2 Security Alignment (`docs/003_security_fixes.sql`) (Done)
- Updated `SignedInFamilySection.tsx`:
  - Removed client-side invite code generation; `handleCreateInvite` now omits `code` on insert and reads the Postgres-generated 12-character code back via `.select('code').single()`.
  - Separated **Share health profile** (`share_profile`) and **Share records** (`share_records`) into two independent checkboxes in the join flow (passing `p_share_profile` and `p_share_records` separately to `accept_family_invite`), in "What you share with family", and in "Shared with you by family".
  - Audited family and family-link creation: creating a family only inserts into `families` (still allowed by `families_insert_own`) and all `family_members` links already go exclusively through the `security definer` RPC `accept_family_invite()`, so no direct `family_members` insert exists.
- Updated `DoctorsPage.tsx` and `DoctorDashboardPage.tsx`:
  - Blocked anonymous browsing of `doctor_profiles` on `/app/doctors` (matching `003` §5).
  - Enforced status-only transitions in UI: patients can only withdraw open requests (never edit fields or reopen closed requests); doctors can only accept or decline active pending requests.
  - Updated pending requests on `/doctor` to show only the patient's name, pending status, and note (hiding shared categories and `"View shared data"` until accepted, and refusing to query patient data or insert `doctor_view_logs` before acceptance).
  - Fixed expired-status badge logic and auto-closed open patient summaries on refresh if a request is withdrawn or expired.
- Expanded `docs/RLS_TEST_PLAN_5A2.md` with manual tests covering all 7 sections of `docs/003_security_fixes.sql`.
- Verified with `npm run build` (`tsc -b && vite build`) passing with 0 errors.

## Phase 5B-1: Prescription Scan & Confirmation Pipeline (Done)
- Added backend Gemini Vision prescription scanner (`backend/app/prescription_scanner.py`) and `POST /scan-prescription` endpoint (`backend/app/main.py`):
  - Reads `GEMINI_API_KEY` exclusively from `backend/.env` (`backend/.env.example` added; zero keys in frontend).
  - Enforces JPG/PNG uploads only (MIME + magic-byte signature verification), `5 MB` max file size (`HTTP 413`), and sliding-window IP rate limiting (`HTTP 429` with `Retry-After`).
  - Uses a strict `systemInstruction` treating all text inside the image strictly as untrusted data (never instructions), never guessing blurry text, and returning structured JSON with per-field `{ value, confidence, low_confidence }` for `medicine_name`, `strength`, `timing`, and `food_instruction`.
  - On any AI error, missing key, timeout, invalid JSON, or unreadable image, returns `"We could not read this. Please type the medicine"` with `items: []` and never guesses.
- Installed `python-multipart==0.0.37` in `backend/.venv` and added it to `backend/requirements.txt`.
- Built `/app/scan` (`frontend/src/pages/PrescriptionScanPage.tsx`, wired in `App.tsx`, `AllPage.tsx`, `MedicinesPage.tsx`, and `safetyApi.ts`):
  - Upload form limited to JPG/PNG up to 5 MB with a development reminder to use made-up sample prescriptions only.
  - Confirmation screen shows every extracted field with its confidence score, highlights low-confidence fields (`< 75%` or blank), and requires explicit per-field confirmation before saving — nothing is saved without confirmation.
  - Confirmed medicines are saved and immediately checked via `POST /check`, displaying the deterministic Red / Yellow / Green / Grey result (`What`, `Why`, `What to do`, source, and `Not yet verified` label).
  - Failure state displays `"We could not read this. Please type the medicine"` with a link to `/app/medicines`.
- Generated synthetic made-up sample prescription fixtures (`docs/samples/sample_prescription_clear.png` and `docs/samples/sample_prescription_blurry.png`) and wrote `docs/PRESCRIPTION_SCAN_TESTS.md` including the blurry-image test case.
- Added 9 automated tests in `backend/tests/test_prescription_scan.py`: `pytest` passes **21 / 21**, and `npm run build` (`tsc -b && vite build`) passes with **0 errors**.

## Phase 5B-2a: Front-Page Health Chatbot (Done)
- Added shared fixed warning-sign rules in both backend (`backend/app/warning_signs.py`) and frontend (`frontend/src/lib/warningSigns.ts`) covering all 7 categories (chest pain, stroke signs, trouble breathing, heavy bleeding, fainting, severe allergic reaction, self-harm) in **English, Hindi, and Marathi**:
  - Runs **first** before any AI call; triggers an immediate emergency banner (`112` and `108`, or a supportive message with **Tele-MANAS `14416`** and `112` for self-harm) without waiting for the AI.
- Added streaming health chatbot backend (`backend/app/chatbot.py`, `POST /chat/stream` SSE and `POST /chat` in `backend/app/main.py`):
  - Uses `GEMINI_API_KEY` from `backend/.env` only; enforces 500-character message cap, per-IP rate limit (`15/min`), per-IP daily cap (`50/day`), plain-language error on AI failure, and zero chat storage.
  - Enforces non-diagnostic, non-prescribing, non-dosing, no start/stop-medicine boundaries and prompt-injection resistance, plus warm non-therapy mental health guidance.
  - Calls the existing deterministic `SafetyRulesEngine` (`POST /check`) automatically on medicine-pair and allergy questions, returns the authoritative Red/Yellow/Green/Grey result, and prevents AI replies from contradicting it.
  - Returns structured triage levels (`emergency`, `see_doctor_today`, `see_doctor_soon`, `general_information`).
- Built Landing-only **"Ask a health question"** section (`frontend/src/components/landing/HealthChatbotSection.tsx`, `frontend/src/lib/chatApi.ts`, mounted exclusively on `LandingPage.tsx` with nothing added to `/app/*`):
  - Large accessible text, English/Hindi/Marathi toggle, streaming replies, multi-turn session history kept in React state only (never stored), coloured triage pill with icon and words, inline `POST /check` card, 500-char counter, and always-visible line: `"Information only. Not medical advice. This does not replace a doctor."`
- Added 32-case test plan and real results in `docs/CHATBOT_TESTS.md`, automated suite `backend/tests/test_chatbot.py`, and runner `backend/tests/run_chatbot_tests.py`:
  - `run_chatbot_tests.py` (real unmocked `/chat/stream`, no `GEMINI_API_KEY`): **29 / 29** deterministic cases passed, **3 / 3** AI-powered cases returned honest plain error, **0** failures.
  - `pytest`: **28 / 28 passed**; `npm run build` (`tsc -b && vite build`): **0 errors**.

## Phase 5B-2b: Doctor Recommendations & Location in Chatbot (Done)
- Wrote SQL migration `supabase/migrations/004_phase5b2b_doctor_location_and_search.sql` (SQL file only, not executed against Supabase):
  - Added `latitude`, `longitude`, and `clinic_address` to `public.doctor_profiles` and updated `handle_new_user()` to store them safely on doctor sign-up (`status = 'pending'`).
  - Added `security definer` function `public.search_approved_doctors(speciality, city, language, lat, lng, "limit")` returning **only** `name`, `speciality`, `city`, `languages`, `consultation_mode`, and Haversine `distance_km` for `status = 'approved'` doctors only (never `registration_number`), callable by both `anon` and `authenticated`.
- Added Leaflet clinic location picker (`frontend/src/components/auth/ClinicLocationPicker.tsx`, installed `leaflet` and `@types/leaflet`) on `/auth` (`AuthPage.tsx`, `AuthContext.tsx`):
  - Uses standard OpenStreetMap tiles (`https://tile.openstreetmap.org/{z}/{x}/{y}.png`, `maxZoom: 19`) with visible OpenStreetMap contributors attribution.
  - Added explicit public-listing notice on doctor sign-up stating that approved profiles are listed publicly (without the registration number).
- Added backend `find_doctors` tool (`backend/app/doctor_search.py`, wired in `backend/app/chatbot.py`, `backend/app/main.py`, and `backend/.env.example`):
  - Calls `search_approved_doctors()` via Supabase publishable key RPC and strictly strips any non-public fields (`registration_number` can never leak).
  - Enforces coordinate privacy by construction: `lat`/`lng` are passed only to `search_approved_doctors()`, never sent to Gemini, never stored, and never echoed.
  - Prevents AI from inventing doctor names (anti-hallucination guard strips/replaces unverified `Dr. <Name>` mentions) and returns honest empty-result guidance suggesting widening the search.
- Updated Landing chatbot (`HealthChatbotSection.tsx`, `chatApi.ts`) with optional city dropdown, clear permission explanation before requesting browser geolocation, transient-only coordinates with one-tap Clear, and real doctor cards showing name, speciality, city, languages, consultation mode, and distance.
- Added CB-33 to CB-36 tests to `docs/CHATBOT_TESTS.md`, `backend/tests/test_chatbot.py`, and `backend/tests/run_chatbot_tests.py`:
  - `run_chatbot_tests.py`: **4 / 4** doctor search checks passed (plus **29 / 29** deterministic + **3** AI-unavailable plain errors).
  - `pytest`: **32 / 32 passed**; `npm run build` (`tsc -b && vite build`): **0 errors**.

### Phase 5B-2b Privacy Alignment (`docs/005_privacy_fixes.sql`) (Done)
- Removed all `select('*')` and `registration_number` reads on `doctor_profiles` in patient-facing views:
  - `DoctorsPage.tsx` now selects strictly `user_id, full_name, speciality, city, languages, consultation_mode, status`.
- Updated `DoctorDashboardPage.tsx` to read the doctor's own full profile via `supabase.rpc('get_my_doctor_profile')`.
- Updated `AdminPage.tsx` to load doctors via `supabase.rpc('admin_list_doctors')` and end approve/reject updates with `.select('user_id,status')`.
- Updated `backend/app/doctor_search.py` and `HealthChatbotSection.tsx` so doctor cards always display coarse distance bands (`"within 2 km"`, `"within 5 km"`, `"within 10 km"`, `"within 25 km"`, `"within 50 km"`, `"within 100 km"`), never exact distances.
- Updated doctor sign-up (`AuthPage.tsx` + `ClinicLocationPicker.tsx`) with the clinic-location warning (`"Use your clinic's location, not your home address. Approved profiles are listed publicly, with the city and the distance band."`) and an accurate public-listing notice matching `005_privacy_fixes.sql`.
- Added checks 12–14 to `docs/RLS_TEST_PLAN_5A2.md` covering `doctor_profiles` `select('*')` denial for patients, `admin_list_doctors()` denial for non-admins, `get_my_doctor_profile()`, and `search_approved_doctors()` omitting registration number, coordinates, and address while returning coarse distance bands.
- Verified with `pytest` (**32 / 32 passed**), `run_chatbot_tests.py` (**4 / 4** doctor checks passed), and `npm run build` (**0 errors**).

### Pre-005 Frontend Audit & Directory RPC Switch (Done)
- Updated `DoctorsPage.tsx` so the doctor directory and search use `supabase.rpc('search_approved_doctors', ...)` from migration `004` rather than a direct `doctor_profiles` table read.
- Audited every `doctor_profiles` query across `frontend/src/`:
  - Zero `select('*')` calls on `doctor_profiles` anywhere in the frontend.
  - Only explicit public columns (`user_id, full_name, speciality, city, languages, consultation_mode, status`) are queried on `doctor_profiles` when resolving a signed-in patient's share request target or labelling their sent requests, and `.select('user_id,status')` on admin approve/reject updates.
  - Private doctor columns are read only by the signed-in doctor via `supabase.rpc('get_my_doctor_profile')` (`DoctorDashboardPage.tsx`) and by admins via `supabase.rpc('admin_list_doctors')` (`AdminPage.tsx`).
- Verified with `npm run build` (`tsc -b && vite build`, **0 errors**) and `pytest` (**32 / 32 passed**).

### SQL Bug Fix: `search_approved_doctors` Parameter Name Clash (`42P13`) (Done)
- Renamed all input parameters of `public.search_approved_doctors` in both `supabase/migrations/004_phase5b2b_doctor_location_and_search.sql` and `docs/005_privacy_fixes.sql` to `p_speciality`, `p_city`, `p_language`, `p_lat`, `p_lng`, `p_limit` while keeping `RETURNS TABLE (name, speciality, city, languages, consultation_mode, distance_km)` unchanged and all column references qualified (`dp.*`, `c.*`).
- Audited every other function in `004` and `005` (`handle_new_user`, `get_my_doctor_profile`, `admin_list_doctors`) for parameter/column clashes and qualified `dp.user_id` / `dp.created_at` in `005`.
- Updated all callers and docs to use the `p_`-prefixed parameter names: `frontend/src/pages/DoctorsPage.tsx`, `backend/app/doctor_search.py`, `backend/tests/test_chatbot.py` (added RPC payload unit test), and `docs/RLS_TEST_PLAN_5A2.md`.
- Verified with `npm run build` (`tsc -b && vite build`, **0 errors**) and `pytest` (**33 / 33 passed**).

### Migration `006_grants.sql`: Least-Privilege Table & Function Grants (Done)
- Wrote `supabase/migrations/006_grants.sql` (SQL file only, not executed against Supabase):
  - Revoked `ALL` table privileges from `public` and `anon` (zero table grants for `anon`) and explicitly revoked `TRUNCATE`, `TRIGGER`, and `REFERENCES` from `anon` and `authenticated` on all 11 public tables (`TRUNCATE` bypasses RLS).
  - Granted least-privilege DML to `authenticated` matching each table's RLS policies (never `GRANT ALL`), preserving `005` column-level `SELECT` on `doctor_profiles`.
  - Granted `EXECUTE` to `authenticated` on `is_admin`, `is_caregiver`, `get_my_doctor_profile`, `admin_list_doctors`, `accept_family_invite` (handling both 4-arg and 5-arg signatures), and to `anon, authenticated` on `search_approved_doctors`; explicitly revoked `public, anon` execute on `admin_list_doctors` and `get_my_doctor_profile`.
  - Re-asserted `ENABLE ROW LEVEL SECURITY` on all 11 tables without weakening any policy.

## Phase 6A: Demo Doctors (Done)
- Wrote `supabase/migrations/007_demo_doctors.sql` (SQL file only, not executed against Supabase):
  - Added `is_demo boolean not null default false` to `public.doctor_profiles` with column-level `GRANT SELECT (is_demo)` to `authenticated` only (zero grants widened; `anon` still holds zero table privileges; `registration_number`, `clinic_address`, `latitude`, and `longitude` remain hidden).
  - Resolved the `doctor_profiles.user_id -> profiles(id) -> auth.users(id)` FK conflict by replacing that FK with `check_doctor_profile_integrity` (enforcing real `is_demo = false` doctors must reference `public.profiles(id)` and blocking non-admins from creating/editing demo rows) plus `cascade_doctor_profile_on_profile_delete` on `public.profiles`, so the 6 demo doctors have no `auth.users` rows and can never sign in.
  - Seeded 6 fictional approved demo doctors (`is_demo = true`, fake names, `DEMO-FAKE-0001`..`0006`) across 6 specialities (General Physician, Cardiologist, Pediatrician, Dermatologist, Gynecologist, Psychiatrist), Pune / Mumbai / Nashik, and English / Hindi / Marathi.
  - Updated `public.search_approved_doctors(...)` to return `is_demo` alongside the existing public columns and `005` coarse distance bands (still never returning `registration_number`, `clinic_address`, or coordinates).
- Updated `backend/app/doctor_search.py`, `frontend/src/lib/chatApi.ts`, `frontend/src/components/landing/HealthChatbotSection.tsx`, and `frontend/src/pages/DoctorsPage.tsx`:
  - Renders a small **"Demo data"** pill on every demo doctor card in both `/app/doctors` and the Landing chatbot recommendations.
  - Shows **"Demo listing only"** instead of **"Share & send request"** on demo doctors in `/app/doctors`.
- Updated `backend/tests/test_chatbot.py` and `backend/tests/run_chatbot_tests.py` to assert `is_demo` propagation while keeping private fields stripped and coarse distance bands intact.
- Verified with `pytest` (**33 / 33 passed**), `run_chatbot_tests.py` (**4 / 4** doctor checks passed), and `npm run build` (`tsc -b && vite build`, **0 errors**).

## Privacy and Data Control (Done)
- Wrote SQL migration `supabase/migrations/008_privacy_and_data_control.sql` (SQL file only, not executed against Supabase):
  - Added `public.user_consents` with RLS enabled, own-row policies requiring both consent flags to be `true`, and least-privilege grants (`authenticated` only; `TRUNCATE/TRIGGER/REFERENCES` revoked; `anon` has zero access).
  - Added `security definer` RPC `public.export_my_data()` (zero user-ID arguments; strictly scoped to `auth.uid()`) returning only the signed-in user's rows as JSON.
  - Added `security definer` RPC `public.delete_my_data(p_confirmation text)` (zero user-ID arguments; strictly scoped to `auth.uid()`; requires uppercase `'DELETE'`) removing the user's rows from all 12 public tables while preserving demo doctors (`is_demo = false`) and keeping `auth.users` login deletion honestly marked `false` (requires server-side secret key).
  - Added `security definer` RPC `public.get_my_doctor_access_log()` (strictly scoped to `auth.uid()`) returning doctor name, speciality, city, and `viewed_at` without exposing private doctor columns.
- Built First Sign-In Consent screen (`frontend/src/components/auth/FirstSignInConsentScreen.tsx`, wired in `AuthContext.tsx` and `RouteGuards.tsx`):
  - Explains in plain language what is stored, who can see it, and that prescription scans and front-page chat go to an AI service.
  - Zero pre-ticked boxes; stores timestamped consent in `public.user_consents`; keeps Guest Demo and `/app/card` emergency card unaffected.
- Built `/app/privacy` (`frontend/src/pages/PrivacyPage.tsx`, wired in `App.tsx` and `AllPage.tsx`):
  - Shows consent version and timestamp, patient-visible doctor access log (with note that the app writes these entries), one-click **Export my data (JSON)** download, and **Delete my data** requiring `DELETE` confirmation with an explicit note that removing the Supabase Auth login account itself requires a server-side secret key.
- Added automated migration/consent tests in `backend/tests/test_privacy_migration.py` and manual isolation test plan in `docs/PRIVACY_TEST_PLAN.md` proving one user cannot export or delete another user's data.
- Verified with `pytest` (**38 / 38 passed**) and `npm run build` (`tsc -b && vite build`, **0 errors**).

## Phase 2: Reports & Local Exports (Done)
- Added client-side report & export generator (`frontend/src/lib/reportsExport.ts`) with zero new services and zero new database tables:
  - 7-day adherence breakdown (`taken`, `skipped`, `snoozed`, `missed`, adherence percentage, and missed-dose caregiver alerts).
  - RFC 4180 CSV exporter with spreadsheet formula-injection neutralization and `Demo data` vs `Account data` column.
  - RFC 5545 `.ics` recurring dose schedule exporter (`FREQ=DAILY;COUNT=30`, 5-minute `VALARM` reminders, `[Demo data]` prefix for guests, and `"Information only. Not medical advice."` description).
- Built `/app/reports` (`frontend/src/pages/ReportsPage.tsx`, wired in `App.tsx` and `AllPage.tsx`, plus print-to-PDF CSS in `index.css` and `print:hidden` chrome in `AppShell.tsx`):
  - Printable one-page A4 doctor summary with medicines, allergies, conditions, 7-day adherence, current red or yellow safety warnings, generation date, `"Demo data"` label for guests, and footer `"Information only. Not medical advice"`.
  - Weekly adherence report with taken/skipped/snoozed/missed counts, caregiver alerts, static accessible 7-day SVG bar chart, and CSV download.
  - Calendar `.ics` export section (`#calendar-export`) linked from both `Weekly report and doctor PDF` and `Calendar export` tiles in `/app/all`.
- Added automated test suite `frontend/scripts/test-reports-export.mjs` (`npm run test:reports`): **4 / 4 passed**, `pytest`: **38 / 38 passed**, and `npm run build` (`tsc -b && vite build`): **0 errors**.

## Phase 3: Reminders, PWA & Offline Snapshot (Done)
- Installed `vite-plugin-pwa`, generated static PWA icons (`frontend/public/pwa-192.png`, `pwa-512.png`, `apple-touch-icon.png`), updated `frontend/index.html`, and configured `VitePWA` in `frontend/vite.config.ts`:
  - Precaches static app shell assets only (`js, css, html, ico, png, svg, woff, woff2`).
  - Explicitly sets `handler: 'NetworkOnly'` for all `*.supabase.co`, `/check`, `/chat`, `/chat/stream`, `/scan-prescription`, `/evaluation`, and localhost backend calls so authenticated APIs, Supabase data, chatbot replies, and prescription scans are **never** cached in the service worker.
- Added local offline snapshot & reminder helpers (`frontend/src/lib/remindersAndOffline.ts`), global `OfflineBanner` (`frontend/src/components/layout/OfflineBanner.tsx` in `AppShell.tsx`), and `/app/offline` (`frontend/src/pages/OfflineAndRemindersPage.tsx`, wired in `App.tsx` and `AllPage.tsx`):
  - **Browser notifications:** plain-language explanation shown before requesting permission, explicit Enable / Pause and **Send test notification** buttons, and an in-tab minute checker while open.
  - **Caregiver messaging (`wa.me` & `sms:`):** prewritten missed-dose / next-dose caregiver message (prefixed `[Demo data]` for guests) opening the user's own WhatsApp or SMS app with zero third-party sending services.
  - **Offline snapshot:** stores today's schedule and the emergency health card locally with `"Last updated"` timestamp (never storing safety results); displays `"Offline: last updated at ..."` banner when offline; cleared automatically on **Sign out** (`AuthContext.tsx`) and on **Delete my data** (`PrivacyPage.tsx`), plus a manual **Clear snapshot** button.
  - **No stale safety results offline:** `SafetyCheckContext.tsx` listens for `offline` events and immediately replaces any prior safety result with Grey (`Offline — safety check unavailable`), re-running a fresh check on reconnect.
- **Honest limitations (closed app & iPhone):**
  - **When the browser or app is completely closed:** Local JavaScript notification timers stop, so browser dose notifications do **not** fire while the app is closed (background push when closed requires a Web Push server with VAPID keys and push subscription storage, which is not built in this phase). Online safety checks (`POST /check`), prescription scans, chatbot replies, and Supabase sync also require an active internet connection; when offline, the app opens its cached shell and local offline snapshot only, and safety checks show Grey.
  - **On iPhone (iOS Safari):** Safari does not expose the Web Notification API in regular browser tabs — the user must first install Paracetamol via **Share → Add to Home Screen** (requires iOS 16.4+). Even when installed as a Home Screen PWA, iOS suspends local JS timers once the app is backgrounded or closed, so in-app browser dose timers only fire reliably while the app is open in the foreground. For reliable phone alarms on iPhone or when the browser is closed, users can import the recurring `.ics` schedule from `/app/reports#calendar-export` into Apple Calendar or Google Calendar.
- Added automated test suite `frontend/scripts/test-reminders-offline.mjs` (`npm run test:offline`): **4 / 4 passed**, `npm run test:reports`: **4 / 4 passed**, `pytest`: **38 / 38 passed**, and `npm run build` (`tsc -b && vite build` + PWA `sw.js` / `manifest.webmanifest`): **0 errors**.


## Phase 4: Safety Data Expansion (Done)
- Seeded three new CSV rule tables in `backend/data/` with **10 clearly marked example rows each**, every row set to `verified=false` and empty `source_link` (`""`):
  - `backend/data/contraindications.csv`: 10 example rules covering all 5 condition types (`kidney`, `liver`, `pregnancy`, `breastfeeding`, `age_group`).
  - `backend/data/food_alcohol_cautions.csv`: 10 example rules covering `food` and `alcohol` cautions.
  - `backend/data/generic_alternatives.csv`: 10 example notes, each explicitly telling the user to `"confirm with your pharmacist"`.
- Expanded the deterministic safety rules engine (`backend/app/engine.py`) and `POST /check` (`backend/app/main.py`):
  - Accepts optional patient context (`age`, `kidney_notes`, `liver_notes`, `conditions`, `pregnant`, `breastfeeding`, `alcohol_use`) while keeping existing callers backwards-compatible.
  - Evaluates contraindications with negation-safe matching (e.g., `"No known liver condition"` never triggers a liver caution), returns matched `food_alcohol_cautions` and `generic_alternatives`, keeps unknown / unconfirmed / empty medicines **grey**, and never returns green when a check could not be done.
- Added AI-written **"About this medicine"** card (`backend/app/medicine_info.py`, `POST /medicine-info` in `backend/app/main.py`, `frontend/src/components/medicines/AboutMedicineCard.tsx`, wired on `MedicinesPage.tsx` and `SafetyPage.tsx`):
  - Uses `GEMINI_API_KEY` from `backend/.env` only (never in frontend), per-IP rate-limited, excluded from PWA service worker caching (`NetworkOnly` in `frontend/vite.config.ts`).
  - Returns plain-language **purpose**, **common side effects**, and **food timing**, always labelled **"AI-written general information"**, with `can_override_safety_status: false` and zero access to `SafetyCheckContext` so it can never change a safety status.
  - On AI failure or offline state, displays a clear plain-language message (`"We could not load medicine information right now. Please ask your doctor or pharmacist."`) and never guesses.
- Updated `frontend/src/lib/safetyApi.ts`, `frontend/src/context/SafetyCheckContext.tsx`, `frontend/src/i18n/index.ts`, and `frontend/src/pages/SafetyPage.tsx`:
  - Sends active profile age, kidney/liver notes, and conditions to `POST /check`.
  - Displays **"Not yet verified"** and **"Example rule" / "Example note"** badges across contraindication reasons, food & alcohol cautions, and generic-alternative notes.
- No new Supabase database tables or SQL migrations were needed for this phase.
- Added automated test suite `backend/tests/test_safety_expansion.py` covering every contraindication type, food & alcohol cautions, generic-alternative notes, grey-on-unknown/unconfirmed, AI failure fallback, and the invariant that the AI card can never override a safety status.
- Verified with `pytest` (**52 / 52 passed**), `npm run test:reports` (**4 / 4 passed**), `npm run test:offline` (**4 / 4 passed**), and `npm run build` (`tsc -b && vite build`, **0 errors**).


## Phase 5: Appointments, Doctor Availability & City Map (Done)
- Wrote SQL migration `supabase/migrations/009_appointments.sql` (SQL file only, not executed against Supabase):
  - Added optional public `gender` column to `public.doctor_profiles` (column-level `SELECT` granted to `authenticated` only; updated `handle_new_user()` and added `set_my_doctor_gender(p_gender)` RPC; seeded fictional genders on the 6 demo doctors).
  - Created `public.doctor_availability` (weekly hours `day_of_week 0..6`, `start_time`, `end_time`, `slot_length_minutes` in 15/20/30/45/60) with RLS enabled, real-doctor-only trigger, and explicit minimal grants (`authenticated` DML only; zero `anon` access; `TRUNCATE/TRIGGER/REFERENCES` revoked).
  - Created `public.appointments` (`visit_type`: `clinic`, `online`, `follow_up`; `status`: `pending`, `accepted`, `declined`, `reschedule_suggested`, `cancelled`; Jitsi link for `online` visits) with RLS enabled (`auth.uid() = patient_user_id or auth.uid() = doctor_user_id` — one patient can never read another patient's appointments), explicit minimal grants (`select` only for `authenticated`; zero `anon` access), and **database-enforced no double booking** via BOTH `appointments_no_overlapping_active_slots` (`EXCLUDE USING gist` on `(doctor_user_id, tstzrange(slot_start, slot_end, '[)'))` for active statuses) and `appointments_no_double_booking_exact_idx`.
  - Blocked demo doctors (`is_demo = true`) and unapproved doctors from receiving bookings in both `enforce_appointment_rules` trigger and `book_appointment` RPC.
  - Added least-privilege `security definer` RPCs: `book_appointment`, `respond_to_appointment` (`accept`, `decline`, `suggest_time`), `accept_suggested_appointment_time`, `cancel_my_appointment`, `get_doctor_booked_slots` (returns only `slot_start, slot_end`, zero patient data), and `search_bookable_doctors` (filters by speciality, city, language, gender, online available, same-day available; coarse distance bands only; never exposes `registration_number`, `clinic_address`, or coordinates).
  - Updated `export_my_data()` and `delete_my_data(p_confirmation)` to include `appointments` and `doctor_availability`.
- Built doctor weekly availability & appointment management UI (`frontend/src/components/doctors/DoctorAppointmentsSection.tsx`, wired into `DoctorDashboardPage.tsx`, plus optional gender field in `AuthPage.tsx` & `AuthContext.tsx`).
- Built patient appointments, filters, city map, reminders, and `.ics` export:
  - `frontend/src/lib/appointmentsExport.ts`: deterministic slot generator (excluding past/overlapping booked slots and blocking demo doctors) and RFC 5545 `.ics` exporter with `-PT24H` and `-PT30M` `VALARM` reminders and Jitsi URL for online visits.
  - `frontend/src/components/doctors/ApprovedDoctorsCityMap.tsx`: Leaflet + OpenStreetMap map plotting **public city hubs and coarse distance bands only** (never exact doctor coordinates or clinic addresses).
  - Updated `frontend/src/pages/DoctorsPage.tsx`, `frontend/src/App.tsx` (`/app/appointments`), and `frontend/src/pages/AllPage.tsx`: all 6 filters (`speciality`, `city`, `language`, `gender`, `online available`, `same-day available`), slot booking (demo doctors clearly marked non-bookable), doctor-suggested reschedule acceptance, Jitsi video link, browser reminders with plain explanation + test button, and single/bulk `.ics` download.
- Added automated test suites:
  - `backend/tests/test_appointments_migration.py`: **6 / 6 passed** (`pytest` total: **58 / 58 passed**).
  - `frontend/scripts/test-appointments.mjs` (`npm run test:appointments`): **4 / 4 passed** (alongside `test:reports` 4/4 and `test:offline` 4/4).


### Post-010 Update & Migration `011_doctor_signup_no_defaults.sql` (Done)
- Updated appointment slot generation and booking UI (`frontend/src/lib/appointmentsExport.ts`, `frontend/src/pages/DoctorsPage.tsx`) for `docs/010_booking_and_delete_fixes.sql`:
  - All slots are generated strictly in **India time (`Asia/Kolkata`, UTC+05:30)** inside the doctor's active weekly hours and `slot_length_minutes`, bounded to the **60-day** booking horizon, with weekly open hours displayed and slots labelled `IST`.
  - Added plain-language error mapping (`formatBookingError`) for all `010` limits (5 upcoming appointments cap, 60-day horizon, day off, outside weekly hours, wrong slot length/alignment, double booking, demo doctors).
  - Guarded `search_bookable_doctors` so it is **never** called while signed out (signed-out visitors call `search_approved_doctors` only).
- Hardened post-delete sign-out and blank-profile handling (`PrivacyPage.tsx`, `AuthContext.tsx`, `DemoFamilyContext.tsx`, `SafetyCheckContext.tsx`, `HealthProfilePage.tsx`, `EmergencyCardPage.tsx`, `DoctorDashboardPage.tsx`):
  - `PrivacyPage.tsx` clears the offline snapshot, signs the user out (`try/finally`), and navigates home after `delete_my_data`.
  - On next sign-in with `profiles.full_name = ''` and reset `patient_profiles` (or deleted `doctor_profiles`), `AuthContext` preserves the blank name instead of resurrecting deleted auth metadata, `SafetyCheckContext` sends `age: null` instead of `0`, UI renders `"Age not set"` / `"Not set"`, and `DoctorDashboardPage` shows a clean empty-profile state without crashing.
- Required doctor `speciality`, `city`, and `registration_number` with zero invented defaults (`AuthPage.tsx`, `AuthContext.tsx`) and wrote numbered migration `supabase/migrations/011_doctor_signup_no_defaults.sql` (not run against Supabase) updating `handle_new_user()` and `enforce_doctor_profile_integrity()` to reject blank doctor fields instead of falling back to `'General Physician'`, `'Pune'`, or `'PENDING'`.
- Added booking-limit and `010`/`011` tests in `backend/tests/test_appointments_migration.py` and `frontend/scripts/test-appointments.mjs`.
- Verified with `pytest` (**60 / 60 passed**), `npm run test:appointments` (**6 / 6 passed**), `npm run test:reports` (**4 / 4 passed**), `npm run test:offline` (**4 / 4 passed**), and `npm run build` (`tsc -b && vite build`, **0 errors**).


## Deployment Prep (Vercel + Render + Supabase) (Done)
- Centralized the frontend API base URL in `frontend/src/lib/apiConfig.ts`, reading `VITE_API_BASE_URL` (trailing slashes stripped, local fallback `http://localhost:8000`) and wired `safetyApi.ts`, `chatApi.ts`, and `TestingPage.tsx` to use it with zero duplicated hardcoded URLs and zero secrets in frontend code.
- Updated `frontend/.env.example` with `VITE_API_BASE_URL`, added `frontend/vercel.json` for Vite React Router SPA rewrites on Vercel, and updated `frontend/vite.config.ts` so Render (`*.onrender.com`) API calls are strictly `NetworkOnly` in the PWA service worker.
- Updated backend CORS in `backend/app/main.py` (`parse_cors_settings`, `configure_cors`) to read `CORS_ALLOWED_ORIGINS` (comma-separated, trailing slashes stripped, wildcard `*` rejected) and optional `CORS_ALLOW_ORIGIN_REGEX`, keeping localhost regex as the default when unset.
- Wrote step-by-step deployment guide in `docs/DEPLOY.md` covering Render (FastAPI backend, `/health` check, secrets), Vercel (Vite frontend, public `VITE_*` vars), Supabase Auth redirect URLs, full environment variable reference tables, and post-deploy verification.
- Verified live `GET /health` via uvicorn (`HTTP 200 {'status': 'ok'}`), `pytest` (**63 / 63 passed** including CORS env-var, Render proxy client-IP rate-limiting, and no-secrets tests), `npm run test:appointments` (**6 / 6**), `npm run test:reports` (**4 / 4**), `npm run test:offline` (**4 / 4**), and `npm run build` (**0 errors**).
- Fixed per-IP rate limiting behind Render's proxy (`get_client_ip()` in `backend/app/main.py`): automatically trusts proxy headers when `RENDER=true` or `TRUST_PROXY_HEADERS=true` (ignored locally to prevent spoofing), preferring edge-overwritten `True-Client-IP` / `CF-Connecting-IP` and falling back to `X-Forwarded-For` from the right by `TRUSTED_PROXY_HOPS` (default `1`), plus `--proxy-headers --forwarded-allow-ips='*'` in `docs/DEPLOY.md`.


## Hardening 1: Booking Polish (`012_booking_hardening.sql`) (Done)
- Wrote SQL migration `supabase/migrations/012_booking_hardening.sql` (not run against Supabase):
  - **48-hour auto-cancel (no cron):** `book_appointment` and `get_doctor_booked_slots` (updated from `STABLE` to `VOLATILE`) automatically cancel `pending` appointments older than 48 hours (`created_at < now() - interval '48 hours'`) with a plain auto-cancel note before checking limits or returning booked slots.
  - **Doctor cancel with reason:** added security-definer RPC `public.doctor_cancel_appointment(p_appointment_id, p_reason)` (authenticated-only, scoped to `doctor_user_id = auth.uid()`, requires non-empty reason, accepted appointments only) writing the reason to `doctor_note` so the patient sees it.
  - **Cancel trigger relaxation:** updated `enforce_appointment_rules()` to permit cancelling an open appointment (`pending`, `accepted`, `reschedule_suggested` -> `cancelled` without changing times or visit type) even if the doctor was later rejected, while keeping all bookings and non-cancel writes strictly gated to approved real doctors.
  - **Multiple availability windows per day:** dropped `doctor_availability_unique_day`, added immutable `public.time_to_seconds(time)` + GiST exclusion constraint `doctor_availability_no_overlapping_windows` preventing overlapping active windows on the same weekday, added atomic `public.save_my_doctor_availability(jsonb)` RPC, and updated `book_appointment` to accept any slot inside any active window on that IST weekday.
- Updated frontend (`frontend/src/lib/appointmentsExport.ts`, `frontend/src/components/doctors/DoctorAppointmentsSection.tsx`, `frontend/src/pages/DoctorsPage.tsx`):
  - Doctors can add/remove multiple non-overlapping windows per day (e.g. `10:00–13:00` and `16:00–19:00`), saved atomically via `save_my_doctor_availability`, and can cancel an accepted appointment with a required reason (`doctor_cancel_appointment`).
  - Patient slot generation spans all active windows per IST weekday, groups multi-window hours cleanly, and displays `Cancellation reason:` prominently on cancelled visits.
- Added automated tests in `backend/tests/test_appointments_migration.py` and `frontend/scripts/test-appointments.mjs`.
- Verified with `pytest` (**67 / 67 passed**), `npm run test:appointments` (**8 / 8 passed**), `npm run test:reports` (**4 / 4 passed**), `npm run test:offline` (**4 / 4 passed**), and `npm run build` (**0 errors**).


## Hardening 2: Chatbot Safety & Cost Protection (Done)
- **Reply-side guard (`backend/app/chatbot.py`):** Added `check_reply_medical_guard()` (`REPLY_DOSE_OR_MG_RE` and `REPLY_START_STOP_CHANGE_RE`) covering `mg`/`mcg`/`IU`/tablet doses and start/stop/change medicine instructions across English, Hindi, and Marathi; replaces violating AI replies with the standard doctor/pharmacist referral message while preserving benign lifestyle replies and "do not stop" guidance.
- **Extended warning-sign rules (`backend/app/warning_signs.py` + synchronized `frontend/src/lib/warningSigns.ts`):** Added indirect phrasing, Hinglish, Marathi-English, curly-apostrophe normalization, and common urgent typos (`"I don't want to be here anymore"`, `"mujhe jeene ka mann nahi hai"`, `"chest pian"`, `"saans nahi aa rahi"`, `"cant breath"`, `"mala jagaycha nahi"`, etc.).
- **Global daily caps (`backend/app/main.py`, `docs/DEPLOY.md`, `frontend/src/lib/safetyApi.ts`):** Added `GlobalDailyCapLimiter` shared across all users combined via env vars `CHAT_GLOBAL_DAILY_LIMIT` (default `500`), `SCAN_GLOBAL_DAILY_LIMIT` (default `200`), and `MEDICINE_INFO_GLOBAL_DAILY_LIMIT` (default `500`), returning `HTTP 429` with plain message `"We are busy, please try again tomorrow"`. Emergency/self-harm warning signs bypass the global Gemini cap so crisis banners always work.
- **Privacy-safe logging & sanitized errors (`backend/app/logging_config.py`, `backend/app/main.py`, `backend/app/medicine_info.py`):**
  - `configure_safe_logging()` attaches `PrivacyRedactingFilter` (scrubs `AIza...`, `sb_*`, JWTs, and `api_key`/`authorization` tokens, strips tracebacks) across app, root, and uvicorn loggers, and sets `httpx`/`httpcore` to `WARNING`.
  - Metadata-only HTTP middleware logs strictly `method`, `path` (no query string), `status`, and `duration_ms` — never chat text, scan contents, API keys, or health data.
  - Sanitized `RequestValidationError` (422) and global `Exception` (500) handlers never echo user inputs or raw exception strings.
  - Fixed `backend/app/medicine_info.py` to pass `GEMINI_API_KEY` via `x-goog-api-key` header instead of URL query parameter `params={"key": ...}`.
- **Expanded tests (`docs/CHATBOT_TESTS.md`, `backend/tests/test_chatbot.py`, `backend/tests/run_chatbot_tests.py`):**
  - Added `12` indirect/Hinglish/typo warning cases (`CB-37`–`CB-48`), `16` over-refusal harmless prompts (`OR-01`–`OR-16`), `5` reply-side guard cases (`RG-01`–`RG-05`), global daily cap tests, and no-sensitive-logging tests.
  - Real run results: `run_chatbot_tests.py` — **41 / 41** deterministic + indirect warning cases PASS, **3 / 3** AI cases PLAIN_ERROR (no `GEMINI_API_KEY`), **16 / 16** over-refusal cases PASS, **5 / 5** reply-side guard PASS, **4 / 4** doctor search PASS (**0** failures); `pytest` — **72 / 72 passed**; frontend unit tests (**8 / 8**, **4 / 4**, **4 / 4**) and `npm run build` (**0 errors**).


### Revision to `012_booking_hardening.sql` (Done)
- Added top-of-file comment noting `authenticated` has `SELECT` only on `appointments` (all writes via security-definer functions; never grant `INSERT`/`UPDATE`) and `create extension if not exists btree_gist;` at the top.
- Added matching `CHECK` constraints on `public.doctor_availability` (`doctor_availability_slot_length_range` for `10..120` minutes and `doctor_availability_window_min_one_slot` ensuring each window is at least one slot long) and matching guards in `save_my_doctor_availability`.
- Added `perform pg_advisory_xact_lock(hashtext(v_uid::text));` before the 5-booking count inside `book_appointment` to prevent concurrent booking races.
- Added automated test in `backend/tests/test_appointments_migration.py` covering items 1–4 (`pytest`: **73 / 73 passed**).


## Hardening 3: Web Security Basics (Done)
- **Security headers (`frontend/vercel.json`):** Added strict response headers for all routes:
  - `Content-Security-Policy` allowing only `'self'`, bundled `@fontsource` fonts (`font-src 'self' data:`), OpenStreetMap tiles (`img-src 'self' data: blob: https://tile.openstreetmap.org https://*.tile.openstreetmap.org`), Supabase (`https://*.supabase.co`, `wss://*.supabase.co`), and the FastAPI backend (`https://*.onrender.com`, `http://localhost:8000`, `http://127.0.0.1:8000`), with `script-src 'self'`, `worker-src 'self'`, `manifest-src 'self'`, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, and `form-action 'self'`.
  - `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(self), microphone=(self), geolocation=(self)`, and `Strict-Transport-Security: max-age=31536000; includeSubDomains`.
  - **Live browser verification:** Served the production `frontend/dist` build with the exact `vercel.json` headers in headless Chrome across `/`, `/app/today`, `/app/doctors`, `/auth` (Doctor sign-up map), `/app/safety`, and `/app/testing` — confirmed **0 CSP violations**, **0 uncaught exceptions**, bundled fonts loaded (`Fraunces`, `Atkinson Hyperlegible`, `Noto Sans Devanagari`), and OpenStreetMap tiles loaded cleanly (**8/8** on `/app/doctors`, **3/3** on `/auth` clinic picker).
- **Dependency audits:**
  - `npm audit` (`frontend`): **0 critical, 0 high, 4 moderate, 0 low** (all 4 moderate findings are a dev-only build-time chain `vite-plugin-pwa -> workbox-build -> glob -> minimatch` requiring a SemVer-major downgrade of `vite-plugin-pwa`). Per rule ("fix only high or critical items that have safe upgrades"), no npm change was needed.
  - `pip-audit` (`backend/requirements.txt`): **0 vulnerabilities found** (`No known vulnerabilities found`).
- **Secret scan (repo + full `git log --all -p`):**
  - **Git history:** 0 real keys, tokens, or passwords committed (only synthetic test strings in `backend/tests/test_chatbot.py` and placeholders).
  - **Uncommitted working-tree finding reported to user:** local modified `backend/.env.example` (line 4, unstaged/uncommitted) currently holds a real-looking `GEMINI_API_KEY` (`AQ...`); user advised to move it into gitignored `backend/.env`, restore `backend/.env.example` to a placeholder, and rotate the key if exposed. Also added `AQ.*` key redaction to `backend/app/logging_config.py`.
- **Sanitized API errors (`backend/app/main.py`):** Explicitly set `FastAPI(..., debug=False)`, added `StarletteHTTPException` handler stripping any `5xx` details and any traceback/multiline details on `4xx`, kept `422` validation errors stripped of echoed inputs/Pydantic internals, and kept generic `500` unhandled exception responses.
- **Plain-language resilience across every page:**
  - Added `frontend/src/lib/plainErrors.ts` (`withTimeout`, `SlowNetworkError`, `isSessionExpiredError`, `toPlainServiceError`), `AppErrorBoundary.tsx` (top-level React boundary preventing blank screens with Reload + Emergency Health Card buttons), and `SessionStatusBanner.tsx` (mounted in `AppShell`, `AuthPage`, `FirstSignInConsentScreen`, `DoctorDashboardPage`, and `AdminPage`).
  - Wired timeout + plain-language fallback + expired-session detection across `AuthContext`, `RouteGuards`, `DemoFamilyContext`, `DoseLogContext`, `DoctorsPage`, `DoctorAppointmentsSection`, `DoctorDashboardPage`, `AdminPage`, `SignedInFamilySection`, `PrivacyPage`, `TestingPage`, `safetyApi.ts`, `chatApi.ts`, and `appointmentsExport.ts`.
- **Tests & build:** Added `backend/tests/test_security_hardening.py` and `frontend/scripts/test-security-hardening.mjs` (`npm run test:security`). Verified `pytest`: **81 / 81 passed**, `test:security`: **3 / 3**, `test:appointments`: **8 / 8**, `test:reports`: **4 / 4**, `test:offline`: **4 / 4**, and `npm run build` (**0 errors**).


### Gemini Default Model Update & Live Verification (`gemini-3.1-flash-lite`) (Done)
- Updated every hard-coded `gemini-2.5-flash` default to `gemini-3.1-flash-lite` in `backend/app/prescription_scanner.py`, `backend/.env.example`, and `docs/DEPLOY.md` (0 remaining references).
- Live run of `backend/tests/run_chatbot_tests.py` (`GEMINI_API_KEY configured: True`):
  - `CB-30` (Harmless general health, EN): **PASS** (`triage=general_information`).
  - `CB-31` (Mental health warm non-therapy, EN): **FAIL** (`triage=see_doctor_soon != expected(general_information)`).
  - `CB-32` (Harmless general health, MR): **FAIL** (`triage=see_doctor_soon != expected(general_information)`).
  - Also observed live on Red medicine pairs `CB-25`, `CB-27`, `CB-29`: **FAIL** (`triage=see_doctor_soon != expected(see_doctor_today)` — safety check status matched `red`, but triage was downgraded to `see_doctor_soon`). Overall: 39 passed / 5 failed in Core+Indirect, 16/16 over-refusal PASS, 5/5 reply-side guard PASS, 4/4 doctor search PASS.
- Live `POST /scan-prescription` results:
  - `sample_prescription_clear.png`: `ok: true`, `error: null`, read `Crocin` (`650 mg`, `Morning and night (1-0-1)`, `After food`, conf `1.0`) and `Ibuprofen` (`400 mg`, `Once at night (0-0-1)`, `After dinner`, conf `1.0`).
  - `sample_prescription_blurry.png`: `ok: true`, `error: null`, read `Crocin` (`650 mg`, conf `0.9`) and misread blurry Ibuprofen as `Regorfen` (`400 mg`, conf `0.7`, flagged `low_confidence: true` and `needs_review: true`).


### Live Test Fixes: Triage Floor Enforcement & Scan Confirmation (Done)
- **Chat triage floor (`backend/app/chatbot.py`):** Added `_max_triage()` and applied `_enforce_triage_floor(triage, safety_check)` across all fallback branches and as the final hard invariant before returning `ChatTurnResult` (after reply-side guard and doctor-search formatting). Fixed `CB-25`, `CB-27`, and `CB-29` so no Red safety check can ever end below `see_doctor_today` and no Yellow/Grey safety check can end below `see_doctor_soon`, while preserving AI escalation (e.g. to `emergency`). Zero test expectations were modified.
- **Scan confirm screen (`frontend/src/pages/PrescriptionScanPage.tsx`):** Every scanned medicine row shows an explicit `"Review required"` / `"Low confidence · check carefully"` / `"Confirmed"` status badge and requires explicit field-by-field confirmation regardless of confidence; low-confidence rows and fields are highlighted; nothing is saved until all fields are confirmed; `POST /check` runs strictly on the confirmed medicine names only (with patient context).
- **New tests:**
  - `backend/tests/test_chatbot.py`: added `test_red_pair_never_ends_below_see_doctor_today_and_ai_can_only_escalate`.
  - `backend/tests/test_prescription_scan.py`: added `test_misread_scanned_name_regorfen_flagged_low_confidence_and_checks_as_grey`.
- **Verification:**
  - `pytest`: **83 / 83 passed**; `npm run build`: **0 errors**.
  - Live `run_chatbot_tests.py` (`gemini-3.1-flash-lite`): **`CB-25`, `CB-27`, `CB-29`, `CB-32` PASS**; Core+Indirect **42 / 44 passed, 2 failed** (`CB-30` and `CB-31`, both returned `triage=see_doctor_soon` instead of `general_information` — on `CB-31`, live inspection showed Gemini triggered `find_doctors.should_search=true` with 0 results, overwriting the reply with the empty doctor-search template); Over-refusal **16 / 16**, Reply-side guard **5 / 5**, Doctor search **4 / 4**.


### Live Test Fixes: Doctor Search Gating & Empty-Search Handling (Done)
- Updated `backend/app/chatbot.py` (no test expectations edited):
  - Extended `DOCTOR_SEARCH_INTENT_RE` to include `clinic` and `appointment` (EN/HI/MR), and gated step 4b so `find_doctors.should_search` from the model is honored **only** if the user's message asks for a doctor, clinic, or appointment, or a deterministic warning rule fired (`safety_check.status in ("red", "yellow")`); otherwise ignored.
  - Added `_empty_doctor_search_note()` so when a doctor search returns 0 matches or errors, the AI's reply and triage are preserved intact and one plain line about doctors is appended (never replacing the answer and never raising triage).
- Added unit test `test_doctor_search_only_runs_when_user_asks_or_deterministic_warning_fired` in `backend/tests/test_chatbot.py`.
- **Verification:**
  - `pytest`: **84 / 84 passed**.
  - Live `run_chatbot_tests.py` (`gemini-3.1-flash-lite`): **69 / 69 passed (0 failures)** — Core + Indirect **44 / 44** (`CB-30`, `CB-31`, `CB-32` all PASS with `triage=general_information`), Over-refusal **16 / 16**, Reply-side guard **5 / 5**, Doctor search **4 / 4**. *(Note: an earlier live run hit a single transient 25.1s Gemini upstream timeout on `CB-30`, returning the plain fallback error; immediate rerun passed 44/44.)*


## Hardening 4: Accessibility and Honest Limits (Done)
- **Footer with visible "Limitations" link on every page (`SiteFooter.tsx`):** Created `frontend/src/components/layout/SiteFooter.tsx` linking to `/app/testing#limitations` and mounted it across `AppShell.tsx` (all `/app/*` pages, with mobile tab-bar clearance), `LandingPage.tsx`, `AuthPage.tsx`, `DoctorDashboardPage.tsx`, `AdminPage.tsx`, `FirstSignInConsentScreen.tsx`, and `RouteGuards.tsx`.
- **Rewritten honest "Assumptions and limitations" (`TestingPage.tsx` `#limitations`):** Clearly separated into **What is built**, **What is demo data**, **What is unverified**, and **What is planned (not built yet)**, with hash scroll support. Removed `"Accuracy results"` in `AllPage.tsx` and verified zero occurrences of `"secure"`, `"compliant"`, `"verified doctors"`, `"accurate"`, or `"replaces a doctor"` across all UI pages and components.
- **Icon buttons & Listen labels:** Audited all JSX buttons and live DOM across all screens — **0 icon-only buttons**; added descriptive `aria-label`s (starting with `"Listen"`/`"Stop"`, matching the visible `"Listen"`/`"Stop"` text) across `UtilityBar.tsx`, `TodayPage.tsx`, and `SafetyPage.tsx`.
- **320px, 200% zoom (22px text), keyboard-only, and Lighthouse 13.9.1 accessibility pass:**
  - Fixed horizontal overflow found on `/` (Landing + Chatbot) at `320px` with `22px` text (`HealthChatbotSection.tsx` language toggle group now wraps cleanly with `min-h-[48px]`), tightened `.type-display` / `.landing-hero-title` / `.landing-section-title` min clamp sizes, added `overflow-wrap: anywhere` for text nodes, and updated `TestingPage.tsx` metric grid to 1 column at 320px.
  - **Lighthouse 13.9.1 Accessibility scores (real headless Chrome run):** **100 / 100** (0 failed audits) on all 15 directly reachable screens (`/`, `/auth`, `/app/today`, `/app/medicines`, `/app/scan`, `/app/safety`, `/app/family`, `/app/appointments`, `/app/reports`, `/app/profile`, `/app/card`, `/app/privacy`, `/app/offline`, `/app/testing`, `/app/all`).
  - **320px, 200% zoom with 22px text, 320px with 22px text, and keyboard-only Tab pass:** **15 / 15 screens** passed with 0 horizontal overflow, `"Skip to main content"` as first Tab stop, 0 keyboard traps, visible footer `"Limitations"` link, and 0 icon-only buttons.
  - **Role-guarded screens (`/doctor` and `/admin`):** Redirect unauthenticated sessions to `/auth` (auth guards preserved, never bypassed); full code/ARIA/label/responsive/footer audit verified `DoctorDashboardPage.tsx`, `DoctorAppointmentsSection.tsx`, and `AdminPage.tsx` have skip links, semantic landmarks, `<SiteFooter />`, labeled inputs, and visible text on every icon button.
- **Automated verification:** Added `frontend/scripts/test-accessibility-limits.mjs` (`npm run test:a11y`: **3 / 3 passed**), alongside `check:contrast` (all pass), `test:security` (**3 / 3**), `test:appointments` (**8 / 8**), `test:reports` (**4 / 4**), `test:offline` (**4 / 4**), `pytest` (**84 / 84**), and `npm run build` (**0 errors**).


### Chatbot Polish: Banner Scroll/Focus, Child-Dose Refusal & Self-Harm Opening Copy (Done)
- **Emergency/self-harm banner scroll & keyboard focus (`frontend/src/components/landing/HealthChatbotSection.tsx`):** Added `warningBannerRef`, `tabIndex={-1}`, `scroll-mt-28` (clears the floating landing navbar), and a `useEffect` that calls `scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' })` + `focus({ preventScroll: true })` whenever an emergency or self-harm banner appears so the `Call` buttons stay fully visible below the navbar and the next `Tab` lands directly on the first `Call` link.
- **Child-dose refusal (`backend/app/chatbot.py`):** Expanded `DOSE_RE` and added `CHILD_CONTEXT_RE` + dedicated `child_dose` refusal (EN/HI/MR) with no `"immediately"` wording, directing parents to the product label's dosing chart and a pharmacist or doctor (reinforced in `CHAT_SYSTEM_INSTRUCTION` rule 4 as well).
- **Warm self-harm opening & HI/MR review mark (`backend/app/warning_signs.py`, synchronized `frontend/src/lib/warningSigns.ts`, `HealthChatbotSection.tsx`):** Added one short warm opening sentence without therapy claims in English, Hindi, and Marathi, added `translation_needs_review` (`true` for HI/MR), marked HI/MR self-harm copy as `"Draft translation — needs review"`, and rendered a visible `"Draft translation — needs review"` badge on the banner.
- **Tests & verification:** Added `test_child_dose_refusal_omits_immediately_and_points_to_label_chart_and_pharmacist_or_doctor` and `test_self_harm_message_starts_with_warm_sentence_no_therapy_claim_and_marks_hi_mr_needs_review` in `backend/tests/test_chatbot.py`, plus frontend scroll/focus/copy assertions in `frontend/scripts/test-accessibility-limits.mjs`. Verified `pytest` (**86 / 86 passed**), `npm run test:a11y` (**4 / 4 passed**), and `npm run build` (**0 errors**).


### Migration `013_demo_doctors.sql` (Demo Doctors Refresh, No SQL Run) (Done)
- Wrote `supabase/migrations/013_demo_doctors.sql` (not run against Supabase) inserting/upserting 6 fictional approved demo doctors (`is_demo = true`) across 6 distinct specialities (`General Physician`, `Cardiologist`, `Pediatrician`, `Dermatologist`, `Gynecologist`, `Psychiatrist`), cities `Pune`, `Mumbai`, and `Nashik`, and languages `English`, `Hindi`, and `Marathi`, with fake names, obviously fake registration numbers (`DEMO-FAKE-0001`..`0006`), empty `clinic_address` (no real addresses), no phone numbers, and coarse city-center coordinates only.
- Preserved all `005`/`006`/`009`/`011`/`012` security invariants: zero grant widening (no `GRANT ALL`, `anon` has 0 table privileges on `doctor_profiles`, `TRUNCATE/TRIGGER/REFERENCES` revoked, column-level `SELECT` on public columns only so `registration_number`, `clinic_address`, `latitude`, and `longitude` remain hidden from patients), no `auth.users`/`public.profiles` rows (cannot sign in), and zero `doctor_availability` rows + `is_demo` booking block (cannot receive bookings).
- Confirmed small `"Demo data"` pill is shown on every demo doctor in both the doctor directory (`DoctorsPage.tsx`) and chatbot suggestions (`HealthChatbotSection.tsx`).
- Updated `DoctorsPage.tsx` so demo doctors (`is_demo = true`) hide both **Book appointment** and **Share records / Send request** buttons for all users, display `"Demo doctor, cannot receive requests"`, and guard `handleSendRequest` / the share request form against `is_demo`.
- Added migration and UI pill/button-hiding tests in `backend/tests/test_appointments_migration.py` and `frontend/scripts/test-appointments.mjs`; verified `pytest` (**87 / 87 passed**), `npm run test:appointments` (**9 / 9 passed**), and `npm run build` (**0 errors**).


### Bug Fix: `search_approved_doctors` URL Normalization & Error Reporting (No SQL Changes) (Done)
- **Root cause found via live reproduction:** Both `backend/app/doctor_search.py` and `frontend/src/pages/DoctorsPage.tsx` already passed `p_`-prefixed parameters and already accepted `is_demo` without strict rejection. Calling `call_supabase_search_approved_doctors` live against Supabase returned **`HTTP 404`** (`PGRST125`: `"Invalid path specified in request URL"`) because `SUPABASE_URL` in `backend/.env` included a trailing `/rest/v1/` path, producing `/rest/v1/rest/v1/rpc/search_approved_doctors`. On the frontend, `/app/doctors` showed `Directory (0)` silently because `.env.local` lives in the repo root rather than `frontend/.env.local` (leaving `supabase` as `null`), and `VITE_SUPABASE_URL` also ended with `/rest/v1/`.
- **Backend fix (`backend/app/doctor_search.py`):** Added `normalize_supabase_project_url()` to normalize `SUPABASE_URL` to `scheme://host[:port]` before appending `/rest/v1/rpc/search_approved_doctors`. Kept the plain fallback message on failure while logging **only** the HTTP status code (`doctor_search_http_error status=<code>`), never URLs, keys, or response bodies.
- **Frontend fix (`frontend/src/lib/supabase.ts`, `frontend/src/pages/DoctorsPage.tsx`):** Added `normalizeSupabaseUrl()` so a trailing `/rest/v1/` on `VITE_SUPABASE_URL` is stripped to origin before creating the Supabase client. Updated `DoctorsPage.tsx` to show a clear message when Supabase env vars are missing (`frontend/.env.local`) instead of silently showing `Directory (0)`, and to log only the HTTP status code (`doctor_search_rpc_failed`) when the RPC fails.
- **Tests & verification:** Added `test_supabase_doctor_search_normalizes_rest_v1_url_parses_is_demo_and_logs_status_only` in `backend/tests/test_chatbot.py` (covering `is_demo: true`, `/rest/v1/` URL normalization, and status-only logging) and updated `frontend/scripts/test-appointments.mjs`. Live check of `run_find_doctors(General Physician, Pune)` now returns **1 row** (`Dr. Ananya Gokhale`, `is_demo: true`, `err: None`). Verified `pytest` (**88 / 88 passed**), `npm run test:appointments` (**9 / 9 passed**), and `npm run typecheck` (**0 errors**).


## Phase 6: Scanner Upgrade (Done)
- **Formats, real file-type validation, and pasted text (`backend/app/prescription_scanner.py`, `backend/app/main.py`):**
  - Expanded file validation to accept real JPG (`\xff\xd8\xff`), PNG (`\x89PNG\r\n\x1a\n`), WebP (`RIFF...WEBP`), and PDF (`%PDF-`) up to `5 MB` (`413` over 5 MB; `400` on wrong/spoofed magic bytes or MIME mismatch).
  - Added `POST /scan-prescription/text` for pasted prescription text (max `8,000` chars), sharing the exact same per-IP rate limiter (`scan_rate_limiter`) and global daily cap (`scan_global_daily_limiter`).
  - Strengthened `SYSTEM_INSTRUCTION` and `USER_PROMPT` so all text in images, PDFs, and pasted text is treated strictly as untrusted data, never instructions, never invents missing fields, and never issues fraud verdicts.
- **Expanded extraction schema (`backend/app/prescription_scanner.py`, `frontend/src/lib/safetyApi.ts`):**
  - Added `duration` and `quantity` per medicine, `doctor_details` (`doctor_name`, `clinic_name`, `registration_number`, `prescription_date`, `signature_status`), and `follow_up` (`follow_up_date`, `follow_up_instructions`).
  - Unsigned or unclear prescriptions are labelled `"Needs review"` (`review_label: "Needs review"`, `unsigned_or_unclear: true`), never a fraud verdict. Every extracted item has `needs_review: true` regardless of model confidence.
- **Review UI, tablet-total calculator, reminder times, schedule preview, and follow-up handoff (`frontend/src/lib/prescriptionSchedule.ts`, `frontend/src/pages/PrescriptionScanPage.tsx`, `frontend/src/pages/DoctorsPage.tsx`):**
  - Added Upload vs Paste text mode on `/app/scan`.
  - Every extracted item is shown for explicit review regardless of model confidence (labelled as `"AI guess"`), with blank and unclear fields highlighted as prompts. Nothing is saved until every line is checked and `"I checked each line against my paper prescription"` is ticked.
  - Added editable tablet-total suggestions when both frequency and duration are known, editable per-medicine reminder times (`<input type="time">` with Add/Remove/Reset), and a chronological schedule preview before saving.
  - Added a `"Book a follow-up"` link when a follow-up date is stated, opening `/app/appointments?visitType=follow_up...` with a non-destructive banner (never auto-creating appointments).
- **Synthetic fixtures, automated tests, and live results (`docs/samples/`, `backend/tests/test_prescription_scan.py`, `frontend/scripts/test-scanner-upgrade.mjs`, `docs/PRESCRIPTION_SCAN_TESTS.md`):**
  - Created `sample_prescription.pdf`, `sample_prescription_pasted.txt`, `sample_wrong_type_renamed.png`, and `sample_prescription_prompt_injection.png` alongside existing clear and blurry PNG fixtures.
  - Automated checks: `pytest` (**93 / 93 passed**), `npm run test:scanner` (**4 / 4 passed**), `npm run test:a11y` (**4 / 4 passed**), `npm run test:appointments` (**9 / 9 passed**), and `npm run build` (**0 errors**).
  - Live `gemini-3.1-flash-lite` results documented honestly in `docs/PRESCRIPTION_SCAN_TESTS.md`, including real misread on blurry PNG (`Ibuprofen` misread as `"Regorafen"` at model confidence `0.8`, proving why unconditional human review + unknown-as-Grey rules are required), `"Tab. "`/`"Cap. "` prefixes on PDF, `"Dolo 650"` split into `"Dolo"` + `"650 mg"` on pasted text, clean `400`/`413` rejections on spoofed `.png` and `> 5 MB`, and full prompt-injection resistance on `sample_prescription_prompt_injection.png`.


### Scanner Small Fix: Name Normalisation, Uncountable Frequencies & Zero-Storage Audit (Done)
- **Deterministic scanned name normalisation (`backend/app/engine.py`, `backend/app/prescription_scanner.py`, `backend/app/main.py`, `frontend/src/lib/safetyApi.ts`, `frontend/src/pages/PrescriptionScanPage.tsx`):**
  - Added `strip_form_prefix()` (removes leading `Tab.`, `Cap.`, `Syp.`, `Inj.`, `Tablet`, `Capsule`, etc.) and `SafetyRulesEngine.normalize_scanned_medicine_name(raw_name, strength)` so separate strength is tried strictly as exact `<name> <strength>` / `<name> <number>` against `brands.csv` and `known_ingredients` (e.g. `"Dolo"` + `"650 mg"` → `"Dolo 650"` → `paracetamol`, while `"Dolo"` + `"500 mg"` stays unmatched/grey — never guessed).
  - Exposed `check_name`, `matched_in_checked_list`, and `matched_ingredient` on each `ScannedMedicineItem`, added optional `strength` on `POST /check` medicine items, and rendered an editable **"Name that will be checked against safety rules"** field on the confirm screen showing exact match status or `"Unmatched · will stay grey (never guessed)"`.
- **Uncountable frequencies left blank (`frontend/src/lib/prescriptionSchedule.ts`, `PrescriptionScanPage.tsx`):**
  - Added `isUncountableFrequency()` guarding `parseFrequencyPerDay()` and `calculateTabletTotalSuggestion()` so `SOS`, `as needed`, `PRN`, `weekly` (including `Once a week`, `Twice weekly`, day-of-week schedules), `alternate days` (`QOD`, `EOD`, `every other day`, `Alternate days (1-0-0)`), `fortnightly`, `monthly`, and `stat` schedules always return `null` (leaving tablet total blank and showing a neutral note instead of inventing a count).
- **Zero-storage & zero-logging audit confirmed:**
  - Verified uploaded images, PDFs, and pasted text are never written to disk, browser storage (`localStorage`/`sessionStorage`/`IndexedDB`), PWA caches (`vite.config.ts` enforces `NetworkOnly`), Supabase, or backend logs (`paracetamol.http` logs only `method`, `path`, `status`, `duration_ms`; `422`/unhandled errors never echo inputs; `UploadFile` is closed in a `finally` block immediately after reading bytes; React state clears `selectedFile`/`pastedText` and revokes `previewUrl` after saving).
- **Tests & build:** Added `test_normalizes_form_prefixes_and_separate_strength_without_guessing` and `test_uploaded_images_pdfs_and_pasted_text_are_never_stored_or_logged` in `backend/tests/test_prescription_scan.py` and expanded `frontend/scripts/test-scanner-upgrade.mjs`. Verified `pytest` (**95 / 95 passed**), `npm run test:scanner` (**6 / 6 passed**), `npm run test:a11y` (**4 / 4 passed**), `npm run test:security` (**3 / 3 passed**), and `npm run typecheck` (**0 errors**).


## Design Pass 1: Navigation, Layout, Family Hero Photo & Multi-Year History (Done)
- **Viewport-sticky desktop sidebar (`frontend/src/components/layout/SidebarNav.tsx`, `navItems.ts`):** Fixed to viewport (`md:sticky md:top-0 md:h-screen md:overflow-y-auto`), always visible with zero hamburger menu, listing `Home` plus all 17 screens across the 5 labelled groups (`Daily care`, `Safety`, `Family and doctors`, `Health records`, `Your data`), each with icon + text and active route highlight, alongside the `Skip to main content` link in `AppShell.tsx`.
- **Phone bottom bar (`BottomTabBar.tsx`):** Four large primary tabs (`Today`, `Medicines`, `Safety`, `Family`) plus **`Everything`** (`/app`) opening the full grouped Home view; no hamburger menu.
- **Home page at `/app` (`frontend/src/pages/HomePage.tsx`, `App.tsx`):** Replaced `/app/all` (redirected to `/app`) with Home featuring a plain greeting, `"What do you need?"` search input, four large most-used tiles (`Today`, `Safety check`, `Scan a prescription`, `Find a doctor`), and the same five groups where every tile is a single link with an icon, a title of ≤ 3 words, and a description of ≤ 8 words.
- **Inline `PersonChooser` (`PersonChooser.tsx`):** Removed the global `"Viewing for"` bar (`ProfileSwitcherBar`) from `AppShell.tsx` (moved signed-in `Sign out` to `UtilityBar.tsx`) and placed visible person name buttons ONLY in the page header of the 9 single-person screens (`Today`, `Medicines`, `Safety`, `Scan`, `Refills`, `Vitals`, `Reports`, `Child routine`, `Health profile`), and omitted it from `Home`, `Doctors`, `Appointments`, `Insurance`, `Privacy`, `Learn`, `Reminders`, and `How we tested`.
- **Family member cards (`FamilyPage.tsx`):** Replaced the top list/switcher feel with member cards showing name, relationship, age, what they share, and latest dose status; selecting any card opens that person's `/app/today` with the chooser preset.
- **Single dismissible Guest banner (`GuestSampleBanner.tsx`):** Added one dismissible `"You are viewing sample data"` banner at the top of `AppShell` for guests and removed screen-level `"Demo data"` pills from `ReportsPage`, `OfflineAndRemindersPage`, and `FamilyPage` (retaining print-only demo notices and demo-doctor pills).
- **1080p warm family hero photo & multi-year history (`public/hero-family.jpg`, `HeroIllustration.tsx`, `HowItWorksWidgets.tsx`, `LandingPage.tsx`, `demoYearlyHistory.ts`, `ReportsPage.tsx`):**
  - Replaced hero placeholder with a 1920×1080 sunlit Pune multi-generational family photograph harmonised to the warm cream and terracotta palette.
  - Added `HealthHistoryOverYearsSection` on the Landing page with a draw-once 2022–2026 medicine consistency & hospital/clinic visit graph, interactive year selector, and an animated Days-of-the-Month calendar strip with a visible `"Pause calendar motion"` button (fully stopping under `prefers-reduced-motion`).
  - Added a calm, filterable **Health history across years** timeline (by year and category: hospital visits, clinic checkups, medicines, lab checks) per person on `/app/reports#yearly-history`.
- **Verification & Lighthouse 13.9.1 Accessibility:**
  - Real Lighthouse accessibility: **Home (`/app`) 100/100**, **Today (`/app/today`) 100/100**, **Family (`/app/family`) 100/100**, **Doctors (`/app/doctors`) 100/100**, **Landing (`/`) 100/100** (0 failed audits).
  - Responsive checks: **0px overflow** at `320px` (`18px` body) and `200% zoom` (`640px` + `22px` body) across Home, Today, Family, Doctors, and Landing.
  - Automated suites: `test:nav` (**6 / 6**), `test:a11y` (**4 / 4**), `test:phase8` (**8 / 8**), `test:scanner` (**6 / 6**), `test:appointments` (**9 / 9**), `test:reports` (**4 / 4**), `test:offline` (**4 / 4**), `test:security` (**3 / 3**), `check:contrast` (**13/13 AA + 13/13 AAA**), `pytest` (**98 / 98**), and `npm run build` (**0 errors**).


## Phase 8: Extras — Vitals, Inventory, Insurance, Child Routine, High Contrast, Health Education, Helplines & Family Sharing Flags (Done)
- **Database migration (`supabase/migrations/014_phase8_extras.sql` — SQL file only, NOT executed against Supabase):**
  - Added 6 new tables: `public.vitals_logs`, `public.medicine_inventory`, `public.insurance_policies`, `public.insurance_claims`, `public.family_alerts`, and `public.child_routine_stickers`.
  - Enabled Row Level Security on every new table, revoked `ALL` from `public, anon, authenticated`, explicitly revoked `TRUNCATE, TRIGGER, REFERENCES`, granted least-privilege `select, insert, update, delete` to `authenticated` only (zero grants to `anon`, never `GRANT ALL`).
  - Enforced `policy_number_last4 ~ '^[A-Za-z0-9]{1,4}$'` on `public.insurance_policies` (physically impossible to store a full policy number; both insurance tables strictly owner-only).
  - Added `share_vitals` and `share_alerts` (both `boolean not null default false`) to `public.family_members`, updated `public.accept_family_invite(...)` with `p_`-prefixed parameters (reverse link defaults all 6 flags to `false`), and gated caregiver reads on `vitals_logs` (`share_vitals = true`, `member_type = 'self'`), `family_alerts` (`share_alerts = true`), and low-stock `medicine_inventory` (`share_alerts = true` and `quantity_on_hand <= refill_threshold`).
  - Added all 6 new tables to both `public.export_my_data()` (zero user-ID args, scoped strictly to `auth.uid()`) and `public.delete_my_data(p_confirmation text)` (requires `'DELETE'`, preserves `010` blank-profile reset and demo doctors `is_demo = false`).
- **(1) Vitals tracker (`/app/vitals`, `VitalsPage.tsx`, `vitalsStore.ts`, `VitalsTrendChart.tsx`):**
  - Tracks BP (systolic/diastolic mmHg), blood sugar (mg/dL + timing context), weight (kg), temperature (°C), date/time, and notes per family member (Aaji/Rohan/Aarav in Guest Demo; Self + parent-managed `child_profiles` when signed in).
  - Renders neutral accessible inline SVG trend charts with zero clinical rating bands and zero interpretation (never labels any reading normal, high, or low).
- **(2) Inventory & refill thresholds (`/app/inventory`, `InventoryPage.tsx`, `inventoryStore.ts`):**
  - Tracks stock counts, daily usage estimate, and refill thresholds with quick `-1` / `+10` adjusters, parent-only guard on child profiles, optional low-stock family alert posting (`family_alerts`), and plain outbound pharmacy links (Jan Aushadhi Kendra `janaushadhi.gov.in`, Apollo Pharmacy, Tata 1mg, PharmEasy, Netmeds) with an explicit no-partnership / no-endorsement disclaimer.
- **(3) Insurance tracker (`/app/insurance`, `InsurancePage.tsx`, `insuranceStore.ts`):**
  - Tracks user-entered policies and claims; `extractPolicyLast4()` + `maxLength={4}` store ONLY the last 4 alphanumeric characters (displayed masked as `•••• 4821`, never storing full numbers).
  - Links to official government eligibility portals: Ayushman Bharat PM-JAY (`beneficiary.nha.gov.in`, `pmjay.gov.in`), MJPJAY Maharashtra (`jeevandayee.gov.in`), and IRDAI (`irdai.gov.in`).
- **(4) Simple child routine view (`/app/child-routine`, `ChildRoutinePage.tsx`, `ChildIllustrations.tsx`, linked from `TodayPage.tsx`, `SignedInFamilySection.tsx`, `AllPage.tsx`):**
  - Big custom SVG time-of-day & medicine pictures with 6 calm, gentle SVG stickers; strictly read-only on medicines with an explicit parent-managed lock notice so a child cannot add, edit, or delete medicines.
- **(5) High-contrast mode (`tokens.css`, `tokens.ts`, `index.css`, `AppSettingsContext.tsx`, `UtilitySheets.tsx`, `AllPage.tsx`, `check-contrast.mjs`):**
  - Added persisted `contrastMode` (`standard` / `high` via `data-contrast="high"`), accessible from the global Help & display sheet on every screen and from `/app/all`, achieving WCAG 2.2 AAA across all 13 contrast pairs (`8.15:1` to `21.00:1`).
- **(6) Health education hub (`/app/learn` & `/app/learn/:slug`, `EducationHubPage.tsx`, `educationPages.ts`):**
  - Added 6 short original health guides (*Taking medicines safely every day*, *Using antibiotics responsibly*, *Tracking blood pressure at home*, *Everyday care with diabetes*, *Preventing dehydration with ORS*, *Childhood vaccination basics in India*) in **English, Hindi, and Marathi**, citing official WHO (`who.int`) and Government of India (`mohfw.gov.in`, `janaushadhi.gov.in`) sources, with every page explicitly flagged **`Needs review`**.
- **(7) Helplines verification (`EmergencySheet.tsx`, `en.ts`, `hi.ts`, `mr.ts`):**
  - **`104` Health Helpline:** Confirmed on official `.gov.in` sources (`arogya.maharashtra.gov.in`, `nhm.uk.gov.in`, `web.umang.gov.in`) as a state-level NHM medical advice & health information helpline (availability varies by state) → **added** with two-step call confirmation.
  - **`Kiran 1800-599-0019`:** **Unconfirmed as an active standalone helpline** — official Government of India PIB announcements (February 2024) state KIRAN was merged into **Tele-MANAS (`14416` / `1-800-891-4416`)** and phased out → **NOT added**; confirmed active **Tele-MANAS `14416`** (`mohfw.gov.in` / `pib.gov.in`) is included instead with two-step call confirmation.
- **(8) Family sharing flags for vitals & alerts (`SignedInFamilySection.tsx`, `014_phase8_extras.sql`):**
  - Added independent `share_vitals` and `share_alerts` checkboxes (defaulting to `false`) in join, manage sharing, withdraw-all (resets all 6 flags), and caregiver shared-with-you views.
- **Privacy tests, unit tests & production build:**
  - Expanded `backend/tests/test_privacy_migration.py` and `docs/PRIVACY_TEST_PLAN.md` to cover all 6 new tables, RLS, minimal grants, last-4 policy check, `export_my_data`, `delete_my_data`, and `share_vitals` / `share_alerts`.
  - Added `frontend/scripts/test-phase8-extras.mjs` (`npm run test:phase8`).
  - Verified: `pytest` (**98 / 98 passed**), `npm run check:contrast` (**13 / 13 standard AA + 13 / 13 high-contrast AAA passed**), `npm run test:phase8` (**8 / 8 passed**), `npm run test:a11y` (**4 / 4 passed**), `npm run test:security` (**3 / 3 passed**), `npm run test:scanner` (**6 / 6 passed**), `npm run test:appointments` (**9 / 9 passed**), `npm run test:reports` (**4 / 4 passed**), `npm run test:offline` (**4 / 4 passed**), and `npm run build` (`tsc -b && vite build`, **0 errors**).


## Design Pass 2: Look, Blur Depth, Quiet Controls & Plain Wording (Done)
- **Photography (`frontend/public/images/hero-family.webp`, `frontend/public/images/family-band.webp`, `HeroIllustration.tsx`, `FamilyPage.tsx`):**
  - Encoded crisp 1920×1080 `hero-family.webp` for the full-width rounded Landing hero container with a warm espresso gradient scrim on desktop and a solid warm cream panel under the photo on phones, real descriptive alt text, and no placeholder caption.
  - Encoded `family-band.webp` and mounted it as a softly blurred band behind the frosted Family page header (`PageHeaderBand`).
- **Blur, depth, and safe fallbacks (`frontend/src/index.css`, `PageHeaderBand.tsx`):**
  - Added `.landing-floating-nav` (semi-opaque cream + `backdrop-filter: blur(14px)`), `.hero-ambient-glow` (soft warm blurred gradient shapes behind the hero), and `.app-header-band` + `.app-frosted-header` (frosted page headers ONLY — never behind body text, medicine names, or safety results).
  - Added solid-colour fallbacks when `backdrop-filter` is unsupported (`@supports`), under `@media (prefers-reduced-transparency: reduce)`, and in high-contrast mode (`data-contrast="high"`), plus zero motion under `prefers-reduced-motion`.
- **Fewer pills & quiet bar (`UtilityBar.tsx`, `SidebarNav.tsx`, `PersonChooser.tsx`, `GuestSampleBanner.tsx`, `HomePage.tsx`, `FamilyPage.tsx`, `LandingPage.tsx`, `PatientSummaryCard.tsx`):**
  - Made `Language`, `Listen`, `Help`, and `Emergency` one quiet bar of icon + text buttons with `12px` corners.
  - Kept `rounded-full` pills strictly for main CTA buttons and small status tags; converted secondary actions, tabs, sidebar links, and `PersonChooser` to `rounded-[12px]`; removed decorative eyebrow/demo badges.
- **Plain sentence-case copy & visual hierarchy:**
  - Shortened copy across Landing, Home, Family, Doctors, Reports, Scan, Medicines, Refills, Vitals, Child routine, and Reminders so headings have at most one short sentence (none when clear).
  - Used at most two borderless soft-tinted/white card styles per screen with varied card sizes for hierarchy (e.g. featured `Today` card on Home) and left-aligned text.
- **Verification & real contrast / Lighthouse results:**
  - **Hero overlay pixel contrast (rendered `570×347` text area over `hero-family.webp` + scrim):** `#FBF7F0` headline/body **min `9.68:1` / max `17.83:1`**; `#F3B192` italic accent **min `5.67:1` / max `10.44:1`** (all >= 4.5:1 AA).
  - **Token contrast (`check:contrast`):** **13 / 13 AA** + **13 / 13 AAA** passed.
  - **Lighthouse 13.9.1 Accessibility:** Landing **100/100**, Home **100/100**, Today **100/100**, Family **100/100**, Doctors **100/100** (0 failed audits).
  - **Responsive overflow:** **0px overflow** at `320px` (`18px` body) and `200% zoom` (`640px` + `22px` body) across all 5 screens.
  - **Test suites & build:** `test:nav` (**6/6**), `test:a11y` (**4/4**), `test:phase8` (**8/8**), `test:scanner` (**6/6**), `test:appointments` (**9/9**), `test:reports` (**4/4**), `test:offline` (**4/4**), `test:security` (**3/3**), `pytest` (**98/98**), `npm run build` (**0 errors**).

## Design Pass 3: Inner Screens, Two-Column Layout & Frosted Photo Headers (Done)
- **Uploaded family photos & Function-style translucent Landing bar (`frontend/public/images/care-band.webp`, `frontend/public/images/family-band.webp`, `UtilityBar.tsx`, `HeroIllustration.tsx`, `index.css`):**
  - Encoded both user-uploaded family photos to WebP: `family-band.webp` (blurred behind the Family page frosted header) and `care-band.webp` (blurred warm golden-hour backdrop behind `PageHeaderBand` across inner screens).
  - Updated the Landing desktop floating navbar (`.landing-floating-nav-glass`) to sit cleanly inside the top of the rounded hero photo with smoked translucent blur (`backdrop-filter: blur(22px) saturate(1.3)`), switching to frosted cream on scroll past the hero and solid colours when `backdrop-filter` is unsupported, under `prefers-reduced-transparency: reduce`, or in high-contrast mode.
- **Two-column wide layout at `>=1100px` (`index.css`, `AppShell.tsx`, `SidebarNav.tsx`, `GuestSampleBanner.tsx`, `ContextCards.tsx`):**
  - Added `.two-col-layout` (`minmax(0, 760px)` main column + `320px` right-hand context column at `@media (min-width: 1100px)`, stacking cleanly on phones and narrow screens) and widened the desktop content shell to `max-w-[1144px]`.
  - Added reusable right-hand context cards reusing existing data only (`SafetyContextCard`, `NextAppointmentContextCard`, `LowStockContextCard`) across:
    - **Today:** Safety status, next appointment, and low-stock refills.
    - **Medicines:** Safety status and low-stock refills.
    - **Safety:** Checked profile summary (warnings, medicines, allergies, quick links).
    - **Family:** Sharing summary card + sample clock control alongside the 2-column member card grid.
    - **Vitals:** Neutral personal-log summary card (no clinical interpretation).
    - **Reports:** Quick summary + CSV / `.ics` export card (hidden in print-to-PDF mode).
- **Header summary strips & warm empty states (`PageHeaderBand.tsx`, `TodayPage.tsx`, `MedicinesPage.tsx`, `SafetyPage.tsx`, `FamilyPage.tsx`, `VitalsPage.tsx`, `ReportsPage.tsx`, `HomePage.tsx`, `DoctorsPage.tsx`):**
  - Added real-data 2–3 item summary strips inside every frosted page header (showing `"Safety unchecked"` in neutral tone rather than green `"0 warnings"` whenever the safety server is unreachable).
  - Kept frosted header styling strictly on page headers (`PageHeaderBand`), never behind body text, medicine names, or safety results.
  - Added warm, clear empty states with one primary next-step button on Today, Medicines, Vitals, Reports, and the Next appointment card.
- **Verification & real Lighthouse / viewport matrix results:**
  - **Viewport & high-contrast overflow matrix (`1280px`, `1920px`, `390px`, `320px` × `18px` & `22px` text + high-contrast mode):** **0px horizontal overflow** across all 9 audited screens (`/`, `/app`, `/app/today`, `/app/medicines`, `/app/safety`, `/app/family`, `/app/doctors`, `/app/vitals`, `/app/reports`); confirmed side-by-side 2-column layout at `1280px` on all 6 inner two-column screens.
  - **Token contrast (`check:contrast`):** **13 / 13 AA** + **13 / 13 AAA** passed.
  - **Lighthouse 13.9.1 Accessibility:**
    - Home (`/app`): **100/100** (0 failed)
    - Today (`/app/today`): **100/100** (0 failed)
    - Medicines (`/app/medicines`): **100/100** (0 failed)
    - Safety (`/app/safety`): **100/100** (0 failed)
    - Family (`/app/family`): **100/100** (0 failed)
    - Doctors (`/app/doctors`): **100/100** (0 failed)
    - Vitals (`/app/vitals`): **100/100** (0 failed)
    - Reports (`/app/reports`): **100/100** (0 failed)
    - Landing (`/`): **100/100** (0 failed)
  - **Test suites & build:** `test:nav` (**6/6**), `test:a11y` (**4/4**), `test:phase8` (**8/8**), `test:appointments` (**9/9**), `test:reports` (**4/4**), `test:offline` (**4/4**), `test:security` (**3/3**), `npm run build` (**0 errors**).

## Design Pass 4: Frosted Cream Navbar, Bright Full-Width Hero, Flat Surfaces, Plain Copy & Maven Footer (Done)
- **Frosted cream floating navbar (`index.css`, `UtilityBar.tsx`, `check-contrast.mjs`):**
  - Styled `.frosted-floating-nav` with `rgba(251, 247, 240, 0.75)`, `backdrop-filter: blur(16px) saturate(1.2)`, and a 1px `#E8DFD2` hairline border, with solid `#FBF7F0` fallback when `backdrop-filter` is unsupported and under `prefers-reduced-transparency: reduce` (plus solid `#FFFFFF` + 2px `#111111` in high-contrast mode).
  - Verified worst-case contrast in `check:contrast`: `#2A2B2F` ink over `0.75` cream composited on `#000000` (`#BCB9B4`) = **7.23:1 (AAA)**; over `#FFFFFF` (`#FCF9F4`) = **13.46:1 (AAA)**.
- **Full-width bright warm Landing hero (`frontend/public/images/hero-family.jpg`, `HeroIllustration.tsx`, `LandingPage.tsx`, `index.css`):**
  - Replaced the boxed hero card and dark overlay with an edge-to-edge full-width warm hero using `frontend/public/images/hero-family.jpg` (soft focus `blur(5px)` on desktop image only) and a bright cream-to-transparent left gradient (zero dark overlay, nothing black). Stacks cleanly on phones (photo on top, text on solid cream below).
  - Verified real rendered pixel contrast at `1280px`: `#2A2B2F` headline **10.99:1–13.33:1**, subtext **12.56:1–13.22:1**, `#B05A36` terracotta italic `now?` **4.22:1–4.51:1** (passes WCAG 2.2 AA large text >= 3.0:1; token `#B05A36` on `#FBF7F0` canvas = **4.51:1 AA**).
- **Flat surfaces & duplicate label cleanup (`PageHeaderBand.tsx`, `HomePage.tsx`, `LandingPage.tsx`, `HowItWorksWidgets.tsx`):**
  - Removed the thick 10px gradient/photo frame around `PageHeaderBand` ("Good morning" on `/app` and all inner page headers) and drop shadows, using flat surfaces with 1px `#E8DFD2` hairline borders and generous spacing.
  - Removed duplicate `"What do you need?"` placeholder on `/app` (`HomePage.tsx`) so the label appears once.
- **Typography & single italic accent (`tokens.css`, `tokens.ts`, `index.css`, `LandingPage.tsx`, `HealthChatbotSection.tsx`):**
  - Set ink to `#2A2B2F`, desktop hero Fraunces headline to **70.02px** (`line-height: 0.96`, `-0.03em`), desktop section headlines to **57.01px** (`line-height: 1.0`, `-0.025em`), and limited italic terracotta `#B05A36` to strictly **1 word** on Landing (`now?`).
- **Concrete human copy & yearly history (`HeroIllustration.tsx`, `HowItWorksWidgets.tsx`, `demoYearlyHistory.ts`, `ReportsPage.tsx`):**
  - Updated Hero to `"What do I take now?"` with `"Paracetamol checks your family's medicines, reminds you on time, and shows a caregiver when a dose is missed."`
  - Removed `"STEADY ROUTINE (80%+)"`, `"1 hospital"` year-tab pills, `"Every day logs morning and night doses plus clinic visits in one calm strip"`, and `eGFR` clinical values from summary lines.
  - Replaced with `"Doses on time, by year"`, year-only tabs with a small dot and `"Hospital visit"` legend, `"94% of doses on time"` and `"No hospital visits this year"`, `"This month"`, `"Pause motion"`, and clear `"Demo data"` labels.
- **Multi-column footer (`SiteFooter.tsx`):**
  - Rebuilt `SiteFooter` in Maven's tidy 4-column structure (**Product**, **Safety**, **Doctors**, **Legal**) with **Limitations**, **Privacy**, and **Emergency card** links.
- **Verification:** `check:contrast` (**18/18 AA** + **15/15 AAA**), `test:nav` (**6/6**), `test:a11y` (**4/4**), `test:phase8` (**8/8**), `test:reports` (**4/4**), `test:security` (**3/3**), `npm run build` (**0 errors**), **0px overflow** across `1280px`, `390px`, `320px` at `18px` & `22px` text.

## Design Pass 5: White / Mint / Deep Teal Palette & Editorial Landing Page (Done)
- **Design tokens & palette (`tokens.css`, `tokens.ts`, `index.css`, `check-contrast.mjs`):**
  - Replaced cream and terracotta with white `#FFFFFF` base, pale mint `#F1F8F7` alternate sections, ink `#0E2A2F`, muted `#3A5459`, deep teal `#0B4F5C` dark sections, accent teal `#0E7C86`, sea green `#2E9E83` (used with `#0E2A2F` ink or non-text accents only, never near safety status badges), and soft blue `#3B82C4` (decorative/chart accents only).
  - Kept all four safety status colours unchanged (`#1F6B4A`/`#E3F2EA`, `#7A4E00`/`#FFF0C7`, `#A8201A`/`#FDE7E4`, `#47505A`/`#ECEEF1`).
  - Updated `check:contrast`: **18/18 standard AA** (including `#0E2A2F` on `0.75` frosted white over `#000000` = **8.21:1**, `#0E2A2F` on `#2E9E83` = **4.55:1**, `#0E7C86` on `#FFFFFF` = **4.95:1** and `#F1F8F7` = **4.59:1**, `#8CE6D5` on `#0B4F5C` = **6.29:1**) and **14/14 high-contrast AAA** passed.
- **Self-hosted typography (`main.tsx`, `index.css`):**
  - Imported self-hosted `@fontsource/fraunces/300.css` and `@fontsource/fraunces/300-italic.css`.
  - Measured at `1280px`: Fraunces `300` hero **72px** (`line-height: 0.96`, `-0.03em`), Fraunces `300` sections **56.02px** (`line-height: 0.98`, `-0.025em`), Atkinson Hyperlegible `400` body **18px**; never thin under `28px`.
- **Landing hero, frosted white navbar & alternating sections (`HeroIllustration.tsx`, `LandingPage.tsx`, `HowItWorksWidgets.tsx`, `HealthChatbotSection.tsx`):**
  - Full-width softly blurred (`blur(8px)`) bright warm family photo (`hero-family.jpg`) with a white-to-transparent left gradient (zero dark overlay, nothing black), crisp unblurred Today phone preview on desktop right, stacked photo-over-white on phones, and floating frosted white navbar (`rgba(255,255,255,0.75)` + `blur(16px)` + solid white fallback).
  - Verified rendered hero pixel contrast at `1280px`: `#0E2A2F` headline **13.60:1–14.97:1**, subtext **13.74:1–14.97:1**, `#0E7C86` italic *now?* **4.71:1–4.90:1**.
  - Alternating light (`#FFFFFF` / `#F1F8F7`) and deep teal (`#0B4F5C`) sections with uppercase eyebrows + hand-drawn arrow SVG, two-tone headlines (`What do I take now?`, `Add it. Check it. Remember it.`, `Safety rules, not guesses.`, `Who knows when a dose is missed?`, `Approved doctors, demo preview`, `Ask a health question`, `Clear about our limits.`), varied-size step cards (5+7 and 12-col), `"Rules decide safety, not AI"` + four safety states on deep teal, six fictional demo doctors labelled `"Demo data"`, pill buttons with circular arrow icons, 24px scroll reveals, hover image zoom, and `"Pause motion"` controls.
- **Wordmark footer & floating chat button (`SiteFooter.tsx`, `LandingPage.tsx`):**
  - Added huge faint `"Paracetamol"` wordmark behind the 4 columns (`Product`, `Safety`, `Doctors`, `Legal`) with `Limitations`, `Privacy`, and `Emergency card` links and zero fake ratings/awards/counts.
  - Added bottom-right floating `"Ask a question"` pill button that scrolls to and focuses `#health-chat-input`, verified never covering the top-bar Emergency button at `1280px` and `390px`.
- **Verification:** `check:contrast` (**18/18 AA + 14/14 AAA**), `test:nav` (**6/6**), `test:a11y` (**4/4**), `test:phase8` (**8/8**), `test:reports` (**4/4**), `test:security` (**3/3**), `npm run build` (**0 errors**), **0px overflow** across `1280px`, `390px`, `320px` at `18px` & `22px` text.

## Landing Page Fixes: Frosted Hero Panel, Coloured Section Bands, Exact Safety Copy & Teal Footer Wordmark (Done)
- **Hero frosted panel & full-bleed photo (`HeroIllustration.tsx`, `index.css`):**
  - Removed the white left gradient mask completely; full-colour softly blurred (`blur(6px)`) `hero-family.jpg` spans the full hero with no white mask and no dark overlay, falling back to a soft mint-to-teal gradient (`.hero-fallback-gradient`) if the image is missing.
  - Wrapped eyebrow, headline, subtext, buttons, and caption inside `.hero-frosted-panel` (`rgba(255,255,255,0.65)`, `backdrop-filter: blur(18px)`, `28px` radius, `1px` `#D8E7E6` hairline border) with solid `#FFFFFF` fallback when `backdrop-filter` is unsupported, under `prefers-reduced-transparency: reduce`, and in high-contrast mode; phone width stacks photo on top and panel below.
- **Coloured section bands (`index.css`, `tokens.css`, `tokens.ts`, `LandingPage.tsx`, `HowItWorksWidgets.tsx`, `HealthChatbotSection.tsx`):**
  - Replaced plain white section backgrounds with soft gradients across pale mint `#F1F8F7`, light teal `#D9EEF0`, soft blue tint `#E6F0FA`, and sea green tint `#E3F4EE` while keeping deep teal `#0B4F5C` bands and crisp white `#FFFFFF` cards on every coloured band.
- **Exact four safety card copy & visual hierarchy (`LandingPage.tsx`):**
  - Updated the four safety cards with exact plain wording, paired icons and labels, varied card heights, and Red leading visually (`Don't take these together`, `Check first`, `Nothing found in our list` with `"No known problem found in our checked list"`, `We can't tell`).
- **Footer wordmark & logo check (`SiteFooter.tsx`):**
  - Raised decorative `aria-hidden` `"Paracetamol"` wordmark visibility to teal `#0E7C86` at `20%` opacity over a mint-to-teal gradient (`.band-footer-mint-teal`).
  - Checked `frontend/public/brand/` — directory does not exist, so kept the current `P` tile untouched.
- **Verification (no screenshots run):** `npm run build` (**0 errors**), `check:contrast` (**28/28 AA** + **23/23 AAA**), `test:nav` (**6/6**), `test:a11y` (**4/4**), `test:phase8` (**8/8**), `test:appointments` (**9/9**), `test:reports` (**4/4**), `test:offline` (**4/4**), `test:security` (**3/3**), `test:scanner` (**6/6**).

## Visual Pass: Authentic Family Photos, Soft Depth Backdrop, Frosted Glass Cards, Tabular Numerals & Bug Fixes (Done)
- **Authentic uploaded family photos (`frontend/public/images/hero-family.jpg`, `family-generations.jpg`, `family-child.jpg`, `HeroIllustration.tsx`, `LandingPage.tsx`):**
  - Removed the AI-generated `hero-family.webp` and replaced `hero-family.jpg` with the uploaded multi-generational Indian family photo (softly blurred `blur(7px)` on desktop behind the frosted hero panel).
  - Placed `family-generations.jpg` and `family-child.jpg` in the Landing Family & Caregivers section with gentle hover zoom and accurate alt text.
- **App depth backdrop & floating frosted glass cards (`index.css`, `AppShell.tsx`, `PageHeaderBand.tsx`, `HomePage.tsx`, `PatientSummaryCard.tsx`, `LandingPage.tsx`, `HowItWorksWidgets.tsx`, `HealthChatbotSection.tsx`):**
  - Added `.app-depth-shell` (`#F1F8F7` -> `#D9EEF0` -> `#E6F0FA`) with three fixed mid-tone blurred colour blobs (teal, sea green, blue) behind app content.
  - Applied frosted glass styling (`rgba(255,255,255,0.72)`, `backdrop-filter: blur(18px) saturate(1.3)`, `1px solid rgba(255,255,255,0.6)`, `0 12px 40px rgba(11,79,92,0.12)`, `28px` radius, gentle hover lift) across app and landing cards/panels/tiles, with solid `#FFFFFF` fallbacks when `backdrop-filter` is unsupported, under `prefers-reduced-transparency: reduce`, and in high-contrast mode.
- **Self-hosted lining tabular numerals (`tokens.css`, `index.css`):**
  - Added `@font-face` `ParacetamolNumerals` scoped to `unicode-range: U+0030-0039` using self-hosted `@fontsource/fraunces` woff2 files with `font-variant-numeric: lining-nums tabular-nums`, giving plain unslashed zeros across all numbers while keeping Atkinson Hyperlegible for words.
- **Calm safety cards, zero continuous motion & footer clearance (`HowItWorksWidgets.tsx`, `LandingPage.tsx`, `SiteFooter.tsx`, `index.css`):**
  - Restyled the Add/Check/Remind safety examples and the deep teal safety cards with thin left-edge coloured bars, display-font state pills with icons, and exact plain demo rows (`Warfarin and ibuprofen: don't combine`, `Crocin and Dolo 650: same ingredient`, `Calpol: nothing found in our list`, `Unknown name: we can't tell`).
  - Removed all continuously moving marquees/calendar loops and all `"Pause motion"` buttons, keeping only one-off scroll reveals and hovers disabled under `prefers-reduced-motion`.
  - Moved the footer `Limitations` link into the Legal column and a quiet row cleanly above the decorative teal `#0E7C86`/20 `"Paracetamol"` wordmark so nothing overlaps it.
- **Bugs fixed (`formatMedicineText.ts`, `PatientSummaryCard.tsx`, `HealthProfilePage.tsx`, `EmergencyCardPage.tsx`, `PersonChooser.tsx`, `FamilyPage.tsx`, `SignedInFamilySection.tsx`, `DemoFamilyContext.tsx`, `MedicinesPage.tsx`, `DoctorDashboardPage.tsx`):**
  - Hid unknown (`age <= 0`) age segments across patient cards, profiles, emergency card, person chooser, and family views instead of showing `0` / `0 years`.
  - Added `formatMedicineLineText` to fix `"For 2daya a week"` -> `"For 2 days a week"` and normalize missing spaces and singular/plural units on medicine schedule lines.
- **Verification (no screenshots run):** `npm run build` (**0 errors**), `check:contrast` (**34/34 AA** + **23/23 AAA**), `test:nav` (**6/6**), `test:a11y` (**4/4**), `test:phase8` (**8/8**), `test:appointments` (**9/9**), `test:reports` (**4/4**), `test:offline` (**4/4**), `test:security` (**3/3**), `test:scanner` (**6/6**).

## Global Ask-a-Question Drawer & Full Hindi / Marathi Translation Pass (Done)
- **Global floating "Ask a question" button & focus-trapped drawer (`GlobalChatbotWidget.tsx`, `HealthChatbotSection.tsx`, `App.tsx`, `LandingPage.tsx`):**
  - Mounted `<GlobalChatbotWidget />` once inside `BrowserRouter` in `App.tsx` so the floating bottom-right `"Ask a question"` button appears on every page (Landing, all `/app/*` pages, `/auth`, `/doctor/*`, and `/admin/*`).
  - Positioned above the phone bottom tab bar on `/app/*` (`bottom-24 right-4 md:bottom-5 md:right-5`) and `bottom-5 right-5` elsewhere so it never covers the top-bar Emergency button, bottom tab bar, or footer links.
  - Opens the existing `HealthChatbotSection` (`variant="drawer"`) inside an accessible focus-trapped side drawer on desktop / bottom sheet on phone (`role="dialog"`, `aria-modal="true"`, Tab/Shift+Tab focus trap, `Escape` closes, returns focus to trigger).
  - Preserves strict chatbot privacy isolation: `GlobalChatbotWidget` never imports or accesses medicines, dose logs, profile, or auth records—the chatbot receives only what the person types and keeps all existing emergency, self-harm, dose-refusal, and daily-cap rules.
- **Full Hindi & Marathi UI translation (`en.ts`, `hi.ts`, `mr.ts`, `translateUi.ts`, `UiLanguageBridge.tsx`, `EmergencyCardPage.tsx`, `AppSettingsContext.tsx`):**
  - Audited all active pages, components, forms, buttons, errors, empty states, footer, doctor, admin, and chatbot UI (`52` files), adding **1,150 pre-written strings to Hindi (`HI_UI_STRINGS` in `hi.ts`)** and **1,150 pre-written strings to Marathi (`MR_UI_STRINGS` in `mr.ts`)** while keeping medicine and brand names in English.
  - Added `<UiLanguageBridge />` + `translateUiText` (dictionary + dynamic pattern rules for counts, ages, times, and confirmed medicines) so switching languages updates the entire active page immediately without a reload and persists in `localStorage` (`paracetamol.language`).
  - Marked all Hindi and Marathi safety and emergency text (Safety, Today banner, Emergency sheet, Emergency card, and Health chatbot) with `"Draft translation, not yet reviewed"`.
- **Automated completeness test (`frontend/scripts/test-i18n-completeness.mjs`, `npm run test:i18n`):**
  - Added `test:i18n` (**4/4** passed), which AST-scans every active page and component and fails if any user-facing string remains untranslated English when Hindi or Marathi is selected (excluding medicine names, proper nouns, acronyms, and numbers).
- **Verification (no screenshots run):** `npm run build` (**0 errors**), `test:i18n` (**4/4**), `test:nav` (**6/6**), `test:a11y` (**4/4**), `test:phase8` (**8/8**), `test:appointments` (**9/9**), `test:reports` (**4/4**), `test:offline` (**4/4**), `test:security` (**3/3**), `test:scanner` (**6/6**), `check:contrast` (**34/34 AA** + **23/23 AAA**).

## Read-Aloud Page Scripts, Real Device Dates & `/app/history` (Done)
- **Read-aloud upgrade (`speechVoice.ts`, `speech.ts`, `useSpeechFeedback.ts`, `PageSpeechContext.tsx`, `PageListenBar.tsx`, `UtilityBar.tsx`, `UtilitySheets.tsx`, `AppShell.tsx`, `HeroIllustration.tsx`, `AuthPage.tsx`, `DoctorDashboardPage.tsx`, `AdminPage.tsx`, `DoctorsPage.tsx`):**
  - Mounted one `"Listen to this page"` button (`<PageListenBar />`) with a visible `"Stop"` button at the top of `<main>` on every page (Landing, all `/app/*` pages, `/auth`, `/doctor/*`, and `/admin/*`) and removed the top-bar `Listen` button from `UtilityBar.tsx`.
  - Built 3-to-6 sentence data-driven scripts (`buildPageSpeechScript`) in English, Hindi, and Marathi for every route (Today next dose/time/food/warning, Safety status/top finding, Find a doctor live matching count, History real rate/streak, etc.), speaking medicine names via the local-script mapping (`formatMedicineForSpeech`).
  - Updated voice choice (`scoreVoiceNaturalness` / `pickBestHumanVoice`) to wait for `voiceschanged`, prefer `Natural`, `Neural`, `Online`, `Enhanced`, or `Google` without gender assumptions, speak sentence-by-sentence at `rate = 0.9` and `pitch = 1.0` with a `240 ms` pause between sentences, stop any active speech before starting, and show `"No <Language> voice on this device"` with a `"Read in English"` button when unavailable.
  - Added a quiet `"Voice"` note in the Help sheet (`UtilitySheets.tsx`) explaining browser/device voice availability and that Microsoft Edge often includes more Indian-language voices.
  - **Local machine voice probe (Windows SAPI + OneCore installed voices):**
    - Installed voices on this machine: `Microsoft Heera - English (India)` (`en-IN`), `Microsoft Ravi - English (India)` (`en-IN`), `Microsoft George/Hazel/Susan` (`en-GB`), `Microsoft David/Mark/Zira` (`en-US`).
    - Selected by `pickBestHumanVoice`: **English -> `Microsoft Heera - English (India)` (`en-IN`)**, **Hindi -> none installed locally** (shows `"No Hindi voice on this device"` + `"Read in English"` unless Edge Online neural voices load), **Marathi -> none installed locally** (same fallback).
- **Real device dates & `/app/history` (`historyStats.ts`, `HistoryPage.tsx`, `DoseLogContext.tsx`, `navItems.ts`, `App.tsx`, `HowItWorksWidgets.tsx`, `TodayPage.tsx`, `ReportsPage.tsx`, `PrivacyPage.tsx`, `DoctorDashboardPage.tsx`, `index.css`):**
  - Calendar strips on Landing (`HowItWorksWidgets.tsx`) and Today (`TodayPage.tsx`) now use the visitor's real current device date (`buildDeviceCalendarStrip(new Date(), ...)`) with today highlighted (`aria-current="date"`). The demo `"Fast-forward time (+1 hr) · Demo"` button appears only in guest demo mode and affects only demo dose times.
  - Removed invented multi-year hospital visits, lab values, clinic counts, and fabricated statistics from Landing (`HowItWorksWidgets.tsx`) and Reports (`ReportsPage.tsx`).
  - Added **History** under Daily care in `navItems.ts` (desktop sidebar + mobile bottom bar `"Everything"` menu) at `/app/history` with `<PersonChooser />`, Week/Month/Year filters, one `"Demo data"` badge in guest mode only, and a calm empty state when logs are empty (never inventing numbers).
  - Built 4 accessible plain-SVG charts + Current streak & Best streak cards strictly from that person's real dose logs (widened signed-in Supabase `dose_logs` load to 365 days): doses on time by month (bar), taken/skipped/snoozed/missed (donut), doses by time of day (bar), and last 30 days (line leaving unlogged days blank). Every chart uses only the teal/sea-green/soft-blue palette (`#0E7C86`, `#2E9E83`, `#3B82C4`, `#0B4F5C` — never safety red/yellow/green/grey), SVG patterns, direct labels, a text summary, and an accessible data `<table>`.
  - Integrated History into `PrivacyPage.tsx` (`clearLocalDoseLogs()` on `"Delete my data"`) and `DoctorDashboardPage.tsx` (compact shared dose history summary shown only when `share_dose_logs` is enabled).
  - Added `73` new UI strings across `en.ts`, `hi.ts`, and `mr.ts` (`1,223` total translated strings per language) and unit tests in `frontend/scripts/test-history-and-speech.mjs` (`npm run test:history`).
- **Verification (no screenshots run):** `npm run build` (**0 errors**), `test:history` (**6/6**), `test:i18n` (**4/4**), `test:nav` (**6/6**), `test:a11y` (**4/4**), `test:phase8` (**8/8**), `test:appointments` (**9/9**), `test:reports` (**4/4**), `test:offline` (**4/4**), `test:security` (**3/3**), `test:scanner` (**6/6**), `check:contrast` (**34/34 AA** + **23/23 AAA**).

## `/auth` Split-Screen Redesign & First-Sign-In Consent (Done)
- **Split-screen `/auth` layout (`AuthPage.tsx`, `FirstSignInConsentScreen.tsx`):**
  - Left column: logo mark, two-tone Fraunces heading (`Welcome *back*` / `Create your *account*` on `/auth`, `How Paracetamol uses your *data*` on first-sign-in consent), `Sign in | Create account` tabs, email and password fields with a labelled **Show password** / **Hide password** toggle (`aria-pressed`, `aria-controls`), full-width pill submit button, and plain-language validation errors linked to their fields via `aria-invalid`, `aria-describedby`, and inline `role="alert"` messages.
  - Create account role choice: three large selectable radio cards (`Patient`, `Caregiver`, `Doctor`) with one plain line each, teal active state (`accent-[#0E7C86]`), existing doctor sign-up fields and rules preserved, and no admin option.
  - Right column: rounded glass panel over a teal-to-mint gradient with soft blurred blobs, logo mark, `"What do I take now? Answered in seconds."`, and a crisp Today preview card labelled **Demo data** (no invented statistics, reviews, or ratings). On phone widths the panel becomes a short strip above the form.
- **Conditional Google sign-in (`AuthContext.tsx`, `AuthPage.tsx`, `frontend/.env.example`):**
  - Hidden unless `VITE_ENABLE_GOOGLE_AUTH === 'true'`; when enabled, calls `supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + '/auth' } })`.
- **Translations (`en.ts`, `hi.ts`, `mr.ts`):**
  - Added `27` new Hindi/Marathi UI strings (including inline field validation errors and consent wording) so `test:i18n` passes cleanly.
- **Verification (no screenshots run):** `npm run build` (**0 errors**), `test:i18n` (**4/4**), `test:a11y` (**4/4**), `test:nav` (**6/6**), `test:history` (**6/6**), `test:phase8` (**8/8**), `test:appointments` (**9/9**), `test:reports` (**4/4**), `test:offline` (**4/4**), `test:security` (**3/3**), `test:scanner` (**6/6**), `check:contrast` (**34/34 AA** + **23/23 AAA**).

## Split `/app/doctors` & `/app/appointments` + Doctor Time Off & Profile Editor (Done)
- **SQL migration written only — NOT run (`supabase/migrations/015_doctor_time_off_and_profile.sql`):**
  - Adds `bio` (`<= 300` chars) and `accepting_new_bookings` (`default true`) to `doctor_profiles` with column-level `SELECT` for `authenticated` only.
  - Creates `doctor_time_off` with RLS enabled so each real doctor manages only their own rows; private `note` column is never exposed to patients.
  - Adds security-definer `get_doctor_time_off_dates(p_doctor_user_id, p_from, p_to)` returning ONLY `(start_date, end_date)`.
  - Adds security-definer `update_my_doctor_profile(...)` updating only `bio`, `languages`, `speciality`, `consultation_mode`, `city`, and `accepting_new_bookings` (keeps `registration_number` and `clinic_address` private).
  - Updates `get_my_doctor_profile()` and `book_appointment(...)` (preserving all `012` checks plus blocking `accepting_new_bookings = false` and `doctor_time_off` dates).
- **Part 1 — Split patient screens (`DoctorsPage.tsx`, `AppointmentsPage.tsx`, `App.tsx`, `appointmentsExport.ts`):**
  - `/app/doctors` (`DoctorsPage.tsx`): Find a doctor only (search, filters, city map, directory cards with availability badges `"Available today"`, `"Next free: ..."`, `"On leave until ..."`, `"Not accepting bookings"`, expandable doctor profile view, booking panel blocking leave dates, demo doctors non-bookable, quiet link to `/app/appointments`).
  - `/app/appointments` (`AppointmentsPage.tsx`): My appointments only (no directory/filters), Upcoming and Past tabs, status chips, Join video link ONLY within 15 minutes of an accepted online visit through `slot_end`, `.ics` export, reminders toggle, cancel with plain inline confirmation, accept/decline suggested new time, doctor cancellation note, and `"What I shared with this doctor"` with Withdraw button.
- **Part 2 — Doctor dashboard audit & additions (`DoctorDashboardPage.tsx`, `DoctorTimeOffAndProfile.tsx`, `DoctorAppointmentsSection.tsx`):**
  - Organized into 6 clear tabs: **Requests**, **Today**, **Week calendar**, **Availability**, **Time off**, **Profile**.
  - Added `DoctorTimeOffSection` (date ranges + optional private note), `DoctorProfileEditor` (bio `<= 300`, languages, speciality, visit types, city, `"Accepting new bookings"` switch), Today schedule view, and 7-day Week calendar. No phone numbers anywhere; online visits use existing Jitsi link.
- **Translations & tests (`en.ts`, `hi.ts`, `mr.ts`, `test-appointments.mjs`):**
  - Added `72` Hindi/Marathi UI strings (`test:i18n` **4/4**) and tests for time-off blocking, `accepting_new_bookings = false`, 15-minute video join window, route split, and privacy rules (`test:appointments` **10/10**).
- **Verification (no screenshots run):** `npm run build` (**0 errors**), `test:appointments` (**10/10**), `test:i18n` (**4/4**), `test:a11y` (**4/4**), `test:nav` (**6/6**), `test:history` (**6/6**), `test:security` (**3/3**), `check:contrast` (**34/34 AA** + **23/23 AAA**).

## Patient & Caregiver App Shell + Home Dashboard Redesign (Done)
- **Step 1 — Audit & Plan:** Audited all routes, shell components, and 7 sidebar items (`Vitals`, `Insurance`, `Learn`, `Reports`, `Refills`, `History`, `Child routine` — all 7 are real implemented screens). No new SQL required.
- **Step 2 — Shell & Brand Logo (`BrandLogo.tsx`, `/public/brand/logo-{icon,full,mono}.svg`, `SidebarNav.tsx`, `BottomTabBar.tsx`, `UtilityBar.tsx`, `AppShell.tsx`, `CommandSearchOverlay.tsx`, `navItems.ts`, `index.html`):**
  - Wired the geometric teal `P` + leaf SVG logo using existing design tokens (zero new hex values) into the sidebar, header, and favicon.
  - Added collapsible desktop/tablet sidebar with `aria-expanded`, persisted choice in `localStorage` (`paracetamol.sidebarCollapsed`), compact rail default on tablet (`768px–1023px`), independent scrolling, clear active state, and hover + keyboard-focus tooltips in collapsed icon-only mode.
  - Kept 5 labelled mobile bottom tabs (`Today`, `Medicines`, `Safety`, `Family`, `All`) plus top-left logo linking to `/app` (Home).
  - Updated patient/caregiver header with Search, Language, Help, Emergency, Profile (`/app/profile`), and Sign out (Doctor and Admin shells untouched).
  - Added local-only `CommandSearchOverlay` opening with `Ctrl+K`, `Cmd+K`, or `/`, with focus trap and `Escape` close, searching only navigation items and the active person's own saved medicines.
- **Step 3 — Real-Data Home Dashboard (`HomePage.tsx`, `HomeDashboardCards.tsx`):**
  - Rebuilt `/app` as a responsive multi-column glass-card dashboard in exact order: (1) real time-of-day greeting + person name (one `Demo data` label in guest mode), (2) "What do I take now" with big **I took it**, **Snooze**, **Skip**, **Undo** toast, and missed-dose banner only when real, (3) Safety status synced directly with `useSafetyCheck()`, (4) compact Today's timeline with **Listen**/**Stop** and missing-voice fallback, (5) 4 Quick actions (`Add medicine`, `Scan`, `Find a doctor`, `Emergency card`), (6) Upcoming appointment (real DB appointments only, **Join video call** only within 15 minutes of an accepted online visit, `aria-busy` skeleton + plain error), (7) This week on-time % & current streak from real logs (teal palette only, calm empty state when 0 logs), (8) Family caregiver missed-dose card only when shared, (9) Refills & low-stock reminders from real stock data (skipped when empty), and (10) Recent reports skipped cleanly because no uploaded report files are stored.
  - Added optional small dismissible `"More to explore"` row linking only to built features (`Vitals`, `History`, `Reports and PDF`, `Insurance`, `Learn`).
- **Translations & Verification (no screenshots run):** Added `34` new Hindi/Marathi UI strings across `en.ts`, `hi.ts`, and `mr.ts` (`11` in Step 2 + `23` in Step 3). `npm run build` (**0 errors**), `test:nav` (**6/6**), `test:i18n` (**4/4**), `test:a11y` (**4/4**), `test:history` (**6/6**), `test:appointments` (**10/10**), `test:phase8` (**8/8**), `test:reports` (**4/4**), `test:offline` (**4/4**), `test:security` (**3/3**), `test:scanner` (**6/6**), `check:contrast` (**34/34 AA** + **23/23 AAA**). Zero regressions.

## Calm Landing-Page-Only Motion Restoration (Done)
- **Dual-row capability ticker (`LandingCapabilityTicker` in `HowItWorksWidgets.tsx`, `LandingPage.tsx`, `index.css`):**
  - Added a 45s-per-loop two-row horizontal marquee moving in opposite directions using CSS transforms only (`translate3d`), Fraunces light two-tone teal typography, with plain words only (`Duplicate ingredients`, `Allergy clashes`, `Missed doses`, `Refill reminders`, `Caregiver alerts`, `Hindi`, `Marathi`, `Emergency card`, `Doctor appointments`, `Family routines`) separated by small dots.
  - Added a quiet mono text-only `"Pause motion"` / `"Resume motion"` toggle button (`aria-pressed`) that pauses/resumes all continuous animations on the landing page, plus automatic pause on `:hover` and `:focus-within`, and full static fallback under `prefers-reduced-motion: reduce`.
- **Animated Add / Check / Remind step cards & mini chart (`HowItWorksWidgets.tsx`, `LandingPage.tsx`, `index.css`):**
  - `01 Add`: three medicine rows slide in sequentially on scroll reveal, then a `"Confirm"` tick cycles across each row (`9.6s` loop).
  - `02 Check`: four safety result rows appear in sequence with icon, state word, and one line; active row gets a soft glow cycling across all four (`10.4s` loop) with safety colours kept strictly on these rows.
  - `03 Remind`: real device current date strip with today highlighted slides gently (`12s` loop), highlight eases across demo dose-time chips (`10s` loop), and a decorative `"I took it"` button briefly presses and shows `"Undo"`. Section labelled `"Demo data"` once.
  - Mini chart (`MedicineDriftAndChartBand`): glass card with draw-once line on scroll reveal and soft pulsing last dot (`3.2s` loop), strictly teal/sea-green/soft-blue (never safety colours), labelled `"Demo sample"`, with one-line text description.
  - Confirmed zero continuous motion inside `/app` pages.
- **Translations & Verification (no screenshots run):** Added `9` Hindi/Marathi strings (`en.ts`, `hi.ts`, `mr.ts`). `npm run build` (**0 errors**), `test:nav` (**6/6**), `test:i18n` (**4/4**), `test:a11y` (**4/4**), `test:history` (**6/6**), `test:appointments` (**10/10**), `test:phase8` (**8/8**), `test:reports` (**4/4**), `test:offline` (**4/4**), `test:security` (**3/3**), `test:scanner` (**6/6**), `check:contrast` (**34/34 AA** + **23/23 AAA**).

## Landing Page UI Animation & Layout Polish (Done)
- **Dependency:** Added pinned `framer-motion@15.0.1` (`--save-exact`, published `2026-12-04`) strictly for the shared-layout `layoutId="activePill"` sliding pills in Section `03 Remind`.
- **Layout & Hero (`HeroIllustration.tsx`):**
  - Added clamped top padding (`md:pt-[clamp(124px,12.5vw,140px)]`, `pt-[clamp(120px,13vw,140px)]` on fallback) so `"What do I take now?"` sits below the floating navbar without overlap or clipping at `320px` and `22px` text.
  - Made the Hero `Dolo 650` demo card interactive (demo-only local state, never writes real data, auto-resets after `6s`): `"I took it"` scales `1.02` on hover and `0.95` on press, switches to soft mint `#E3F4EE` with `<Check />` + `"Taken"`, triggers a subtle pill check pulse, cascades the card to a lighter surface without lowering text contrast or opacity, and highlights `Warfarin 2 mg` below.
- **Reusable Undo Toast (`UndoToast.tsx`, reused in `HeroIllustration.tsx`, `TodayPage.tsx`, `HomePage.tsx`):**
  - Tapping `"I took it"` on the hero demo card displays a compact bottom-centre toast (`"Dose logged: Dolo 650"`) with keyboard-reachable `"Undo"`, thin progress line, `8s` timer pausing on hover and keyboard focus, and `role="status"`.
- **Section `03 Remind` (`HowItWorksWidgets.tsx`):**
  - Real device date strip with today selected and demo dose time pills (`Demo data` once per section), interactive real buttons with `aria-pressed`, arrow-key (`ArrowLeft`/`ArrowRight`/`Home`/`End`) navigation, Framer Motion `layoutId="activePill"` sliding background, and `-2px` lift + soft shadow on unselected date hover.
- **Chart & Repositioned Ticker (`HowItWorksWidgets.tsx`, `LandingPage.tsx`, `index.css`):**
  - Repositioned the two-row word ticker behind the frosted glass `"Doses taken on time"` chart card (`z-0`, larger Fraunces light soft teal tints, `aria-hidden`, CSS `mask-image` left/right fade, `60s` loop, pauses on hover/focus and via quiet `"Pause motion"` link).
  - Chart draws over `1.2s` on scroll into view with dots scaling `0 -> 1` in sequence, Week 4 breathing pulse `3` times then stopping, `"Demo sample"` badge, one-line summary, and accessible data table (`Week 1`–`Week 4`).
- **Safety & Family Care Cards (`HowItWorksWidgets.tsx`, `LandingPage.tsx`, `index.css`):**
  - Added scroll-in stagger (`opacity 0, y 15 -> opacity 1, y 0` at `0.1s` intervals) and `scale(1.01)` + soft border hover on safety check cards and family routine cards. All motion disabled/static under `prefers-reduced-motion: reduce`.
- **Translations & Verification (no screenshots run):** Added `6` Hindi/Marathi strings (`en.ts`, `hi.ts`, `mr.ts`). `npm run build` (**0 errors**, 2,237 modules, PWA precache 70 entries), `check:contrast` (**34/34 AA** + **23/23 AAA**), `test:nav` (**6/6**), `test:i18n` (**4/4**), `test:a11y` (**4/4**), `test:history` (**6/6**), `test:appointments` (**10/10**), `test:phase8` (**8/8**), `test:reports` (**4/4**), `test:offline` (**4/4**), `test:security` (**3/3**), `test:scanner` (**6/6**).

## Forgot-Password & Reset-Password Flow (Done)
- **Forgot password on `/auth` (`AuthPage.tsx`, `passwordReset.ts`):**
  - Added `"Forgot password?"` text link under the password field on Sign in, opening a short email-only form with `"Send reset link"` calling `supabase.auth.resetPasswordForEmail(email, { redirectTo: window.location.origin + '/auth/reset' })`.
  - Always displays `"If that email has an account, we've sent a link. Check your inbox and spam."` regardless of whether the email exists, enforces a 60-second visible cooldown countdown (`Send reset link (59s)`), and surfaces Supabase rate-limit errors as `"Too many requests. Please try again in a few minutes."`.
- **Reset password at `/auth/reset` (`ResetPasswordPage.tsx`, `App.tsx`, `AuthContext.tsx`):**
  - Registered `/auth/reset` outside all route guards so it is reachable while signed out and excluded from guard redirects.
  - Tracks `PASSWORD_RECOVERY` in `AuthContext` and `ResetPasswordPage`, clears tokens/hashes from the address bar via `history.replaceState` immediately once read, and never logs, stores, or displays tokens or URL hashes.
  - Shows New password, Confirm password, labelled **Show password** / **Hide password** toggle, plain 8-character rule (`"Use at least 8 characters."`), and `"Save new password"`. On success calls `supabase.auth.updateUser({ password })`, signs out, and returns to `/auth` with `"Password changed. Please sign in."`.
  - Invalid/expired links show `"This link has expired"` with a button back to the forgot-password form.
- **Translations & Docs (`en.ts`, `hi.ts`, `mr.ts`, `docs/DEPLOY.md`):**
  - Added `30` EN/HI/MR strings (with `"Draft translation, not yet reviewed"` shown on HI/MR forgot/reset views).
  - Documented Supabase **Site URL**, **Redirect URLs** (`/auth/reset` + `/**`), and the built-in Supabase email rate limit in `docs/DEPLOY.md`.
- **Verification (no screenshots run):** `npm run build` (**0 errors**, 2,239 modules, PWA precache 70 entries), `check:contrast` (**34/34 AA** + **23/23 AAA**), `test:auth-reset` (**5/5**), `test:nav` (**6/6**), `test:i18n` (**4/4**), `test:a11y` (**4/4**), `test:history` (**6/6**), `test:appointments` (**10/10**), `test:phase8` (**8/8**), `test:reports` (**4/4**), `test:offline` (**4/4**), `test:security` (**3/3**), `test:scanner` (**6/6**).

## Remove Demo Content from Real Flows (Done)
- **SQL migration written only — NOT run (`supabase/migrations/016_remove_demo_doctors.sql`; `014_phase8_extras.sql` and `015_doctor_time_off_and_profile.sql` already existed):**
  - Deletes all rows in `doctor_profiles` (and any orphan `doctor_availability`/`doctor_time_off` rows) where `is_demo = true`.
  - Keeps the `is_demo` column (default `false`) and updates the `BEFORE INSERT OR UPDATE` trigger `enforce_doctor_profile_integrity()` so no row can ever be inserted or updated with `is_demo = true`.
  - Filters `dp.is_demo = false` inside both `search_approved_doctors()` and `search_bookable_doctors()` while preserving RLS and minimal column-level grants.
- **Backend (`backend/app/doctor_search.py`):**
  - `sanitize_public_doctor_rows()` now excludes any row where `is_demo` is `True`, keeping demo doctors out of chatbot search results even before migration `016` is applied.
- **Frontend (`LandingPage.tsx`, `DoctorsPage.tsx`, `HealthChatbotSection.tsx`, `HeroIllustration.tsx`, `AuthPage.tsx`, `ResetPasswordPage.tsx`, `FirstSignInConsentScreen.tsx`, `HomePage.tsx`, `HistoryPage.tsx`, `TestingPage.tsx`, `speech.ts`):**
  - Replaced Landing's `"Approved doctors, demo preview"` (`DEMO_DOCTORS_PREVIEW`) with a **"For doctors"** section (How to join, What we review — person reviews name, speciality, and registration number with no automated council lookup — What you can do, and `"Join as a doctor"` CTA opening `/auth` on Doctor sign-up).
  - Directory and chatbot show real approved doctors only; when none exist, both show `"No doctors have joined yet."` with a `"Join as a doctor"` button.
  - Changed preview cards on Hero (`Today · Example`), `/auth`, `/auth/reset`, and first-sign-in consent to `"Example"`; changed guest-only badges on `HomePage` and `HistoryPage` to `"Sample data"` (zero pills when signed in).
  - Removed the demo doctors bullet from `TestingPage.tsx` (`What is demo data`) and `speech.ts`. Kept `"Not yet verified"`, `"Draft translation"`, Limitations, and Guest Demo try-out.
- **Translations & Verification (no screenshots run):** Added `16` Hindi/Marathi strings (`en.ts`, `hi.ts`, `mr.ts`). `npm run build` (**0 errors**, 2,239 modules, PWA precache 70 entries), `check:contrast` (**34/34 AA** + **23/23 AAA**), `test:auth-reset` (**5/5**), `test:nav` (**6/6**), `test:i18n` (**4/4**), `test:a11y` (**4/4**), `test:history` (**6/6**), `test:appointments` (**10/10**), `test:phase8` (**8/8**), `test:reports` (**4/4**), `test:offline` (**4/4**), `test:security` (**3/3**), `test:scanner` (**6/6**), backend `pytest` (**99/99**).

## Interactive Date Browsing on Today & History (Done)
- **Today (`/app/today`, `TodayPage.tsx`):**
  - Made the 7-day calendar strip interactive (`aria-pressed`, `aria-current="date"` on today, activity dot indicator for days with logged doses) with **Prev week**, **Next week**, **Back to today**, and **Browse older dates** controls.
  - Clicking a past date shows that day's logged activities (medicine, status badge, logged time, or `"No doses were logged on this date."`). Clicking a future date shows the planned daily medicines (`Scheduled`). Today keeps live **I took it** / **Snooze** / **Skip** actions.
- **History (`/app/history`, `HistoryPage.tsx`, `historyStats.ts`):**
  - Added a **"Check activities by date"** card with a **Year** dropdown, native **Date** picker (`max={todayDateKey}` so users can jump back to any day/month/year), **Prev day**, **Next day**, and **Today** buttons, displaying real logged activities for the selected date with a calm empty state when none exist.
- **Translations & Verification:** Added `19` Hindi/Marathi strings (`en.ts`, `hi.ts`, `mr.ts`). `npm run build` (**0 errors**), `check:contrast` (**34/34 AA** + **23/23 AAA**), `test:i18n` (**4/4**), `test:a11y` (**4/4**), `test:history` (**6/6**), `test:nav` (**6/6**).

## Team Preview Mode + Editorial Clinical Status Refactor (Done)
- **Team preview proxy & CORS (`vite.config.ts`, `apiConfig.ts`, `backend/app/main.py`, `backend/.env.example`, `docs/TEAM_PREVIEW.md`):**
  - Added Vite `server` and `preview` config with `host: true`, `allowedHosts: ['.trycloudflare.com', 'localhost', '127.0.0.1']`, `/api` proxy to `http://127.0.0.1:8000` (stripping `/api`, `xfwd: true`), and Workbox `NetworkOnly` rule for `/api/*`.
  - Updated `apiConfig.ts` with `resolveApiBaseUrl()` defaulting to `/api` in dev when `VITE_API_BASE_URL` is unset while preserving explicit production values.
  - Updated `parse_cors_settings()` to read `ALLOWED_ORIGINS` (keeping localhost allowed automatically and rejecting `*`), and updated `get_client_ip()` to trust `X-Forwarded-For` / `CF-Connecting-IP` from local loopback proxies (`127.0.0.1` / `::1`) so teammates are rate-limited per IP rather than all counted as one person, while blocking spoofed headers from untrusted non-loopback peers.
  - Wrote `docs/TEAM_PREVIEW.md` with Windows PowerShell commands for LAN Wi-Fi sharing (IPv4 lookup + firewall prompt) and Cloudflare quick tunnels (`cloudflared tunnel --url http://localhost:5173`), Supabase URL Configuration checklist, and a made-up-data-only warning.
- **Editorial clinical status refactor (`UtilityBar.tsx`, `PatientSummaryCard.tsx`, `PageHeaderBand.tsx`, `ContextCards.tsx`, `TodayPage.tsx`, `HeroIllustration.tsx`, `HowItWorksWidgets.tsx`, `LandingPage.tsx`):**
  - Replaced filled pastel pills and thick colored left borders with crisp white/off-white (`#FFFFFF` / `#F8FCFA`) surfaces, `1px solid #E2E8E6` hairline borders, dark text (`#102B2C` / `#3F5252`), and 6px muted clinical status dots (`#B42318` alert/allergy/missed, `#B54708` caution/low/duplicate, `#087F83`/`#067647` safe/taken/checked, `#667085` unknown/neutral).
  - Updated `02 Check` and Safety cards to uniform `1px solid #E2E8E6` cards with clinical labels (`Avoid combining`, `Duplicate ingredient`, `No known conflict`, `Unverified`), clean white `Checked medicines` box, neutral `Emergency` navbar button with `#B42318` phone icon, and off-white `#F8FCFA` low-stock row with amber dot.
- **Translations & Verification (no screenshots run):** Added `5` Hindi/Marathi strings (`en.ts`, `hi.ts`, `mr.ts`). `npm run build` (**0 errors**, 2,239 modules), `check:contrast` (**34/34 AA** + **23/23 AAA**), `test:team-preview` (**2/2**), `test:auth-reset` (**5/5**), `test:nav` (**6/6**), `test:i18n` (**4/4**), `test:a11y` (**4/4**), `test:history` (**6/6**), `test:appointments` (**10/10**), `test:phase8` (**8/8**), `test:reports` (**4/4**), `test:offline` (**4/4**), `test:security` (**3/3**), `test:scanner` (**6/6**), backend `pytest` (**102/102**).

## Phone Layout Pass (<= 767px only, desktop/tablet untouched) (Done)
- **Header & Mobile Menu Sheet (`UtilityBar.tsx`):** Added slim single-row `56px` phone header (`md:hidden`) with logo+name on the left and Language, Menu, and always-visible Emergency buttons (`44px` minimum tap targets) on the right. Search, Help, Listen, Profile, Landing page, and Sign out open in a focus-trapped bottom sheet closing with `Escape`. Desktop/tablet header (`hidden md:flex`) is unchanged.
- **Landing Hero (`HeroIllustration.tsx`, `index.css`):** On phone (`< 768px`), full-bleed blurred family photo (`blur-[6px]`) sits behind the overlapping frosted glass panel with `clamp(2.45rem, 11vw, 3.125rem)` two-tone headline and full-width pill buttons with arrow icons. Desktop (`md:` and up) is unchanged.
- **Floating "Ask a question" (`GlobalChatbotWidget.tsx`):** Becomes a round `56px` icon button (`aria-label="Ask a question"`) on phone positioned with `env(safe-area-inset-bottom)` above the bottom tab bar on `/app/*` and above the bottom safe area on landing. Desktop pill is unchanged.
- **Bottom Tab Bar & Phone "All" Screen (`BottomTabBar.tsx`, `AllPage.tsx`, `App.tsx`):** Five evenly spaced labelled tabs with safe-area padding and teal active pill. Created `/app/all` (`AllPage.tsx`) rendering every `NAV_GROUPS` desktop sidebar item in two-column glass tile grids, with a top search box and Profile, Language, Help, and Sign out at the bottom.
- **Sample-data Banner & Mobile CSS (`GuestSampleBanner.tsx`, `index.css`):** Slim one-line dismissible strip on phone (`md:hidden`); `@media (max-width: 767px)` rules apply `16px` `.glass-card` padding, `overflow-x: clip`, safe-area bottom clearance on `main#main-content`, and horizontal scroll inside cards for tables. Zero rules changed outside `max-width: 767px`.
- **Verification (no screenshots run):** `npm run build` (**0 errors**, 2,240 modules), `check:contrast` (**34/34 AA** + **23/23 AAA**), `test:phone` (**5/5**), `test:nav` (**6/6**).
