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

### Remaining in Phase 1
- [ ] Step 5: Landing page (tabbed feature section & final review)
- [ ] Step 6: Placeholder tab pages, automated WCAG contrast check, and Lighthouse accessibility check (95+)
