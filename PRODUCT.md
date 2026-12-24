# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Primary users:** Individual patients in India tracking their own prescriptions, daily dose schedules, refills, vitals, and safety checks.
- **Secondary users:** Optional family caregivers who follow doses and missed-dose alerts that an adult explicitly shares, parents managing a locked child routine, approved doctors handling sharing requests and appointments, and admins reviewing doctor registrations manually.

## Product Purpose

Paracetamol is a multilingual medication safety and adherence web application. It answers **"What do I take now?"**, checks whether medicines conflict with each other or recorded allergies, helps patients log daily doses with Undo, and keeps an emergency health card and printable summary ready.

Success means patients can track their schedule calmly without guesswork, never receive a false "safe" result for an unchecked or unknown medicine, and keep full control over what they share and store.

## Positioning

Fixed, deterministic CSV-backed rules decide medicine safety — never AI. Unknown medicines or unreachable checkers always return the **grey** state ("we can't tell") and never green. The interface supports 9 Indian-language packs (with English, Hindi, and Marathi built out across primary screens) and labels unverified rules and draft translations plainly.

## Operating Context

- Used on phones and desktops, often in quick daily check-ins (morning to night doses, snooze/skip/undo) or at pharmacy/clinic visits (emergency health card, printable one-page doctor summary, `.ics` calendar exports).
- Works in Guest Demo mode with browser-local sample data, and with signed-in Supabase accounts backed by Row Level Security and a FastAPI rules engine.
- Prescription scanning (JPG, PNG, WebP, PDF, pasted text) requires mandatory field-by-field user confirmation before anything is saved.
- Read-aloud uses the device's speech voices with a short data-built script per page and an English fallback when a local voice is unavailable.

## Capabilities and Constraints

- **Safety rules engine:** FastAPI backend checking brands, interactions, allergy groups, contraindications, food/alcohol cautions, and generic-alternative notes. Every unverified row displays **"Not yet verified"**.
- **AI boundaries:** AI is used only for optional prescription reading, "About this medicine" general info cards, and the general health Q&A chatbot (with fixed warning-sign rules running first). AI never diagnoses, prescribes, gives or changes doses, or overrides a safety status. The chatbot never receives a patient's medicines, doses, profile, or health records.
- **Privacy & data control:** Opt-in consent screen on first sign-in, JSON export of only the user's own rows, security-definer "Delete my data", patient-visible doctor access log, and withdrawable sharing.
- **Doctor directory & appointments:** Only real doctors who sign up and pass manual admin review appear (no automated council lookup, no demo doctors in real flows). Patients book slots in India time (IST) with no double booking, online Jitsi join links only within 15 minutes of visit time, and time-off blocking.
- **Hard constraints:** Never fabricate statistics, awards, ratings, or "verified doctors" claims. Never store chats, scan uploads, or API keys in logs or frontend code. Offline snapshot never displays stale safety results as current.

## Brand Commitments

- **Name:** Paracetamol.
- **Voice:** Calm, warm, specific, and plain — editorial and clinical rather than startup hype. Avoid words like "empower", "seamless", "journey", "unlock", or "revolutionize"; avoid exclamation marks and emoji. Button labels state the exact action (for example, "I took it").
- **Existing assets:** Geometric teal `P` + leaf SVG brand mark in `frontend/public/brand/`, self-hosted Fraunces and Atkinson Hyperlegible (plus Noto Sans Devanagari) fonts, and licensed/uploaded real family photography in `frontend/public/images/`.

## Evidence on Hand

- Real FastAPI deterministic rules engine with CSV seed tables (`backend/data/`) — all current rows marked `verified = false`.
- Evaluation runner and cases (`backend/tests/cases.csv`, `/app/testing` Limitations & evaluation page).
- Made-up sample prescription fixtures in `docs/samples/`.
- Real frontend assets in `frontend/public/brand/` and `frontend/public/images/`.
- **Absences not to fabricate:** No clinically reviewed/cited production drug database yet, no real testimonials, no doctor count or review counts, and no real approved doctors listed until real doctors sign up and are manually approved.

## Product Principles

1. **Fixed rules decide safety, never AI.** AI assists with reading and general education only.
2. **Unknown means grey, never green.** If a check cannot be completed, say so plainly.
3. **Honest about limits.** Label unverified rules, draft translations, and example/sample data clearly.
4. **Patient owns the data.** Sharing is opt-in, scoped, time-limited, and withdrawable anytime.
5. **Accessible by default.** Calm, legible UI designed for older adults, phones, high contrast, and keyboard navigation.

## Accessibility & Inclusion

- WCAG 2.2 AA contrast minimum (`>= 4.5:1` standard mode; AAA `>= 7:1` high-contrast mode).
- `18px` minimum body text with a `22px` text-size toggle.
- Clean responsive layout at `320px` width and `200%` zoom without overlap or horizontal clipping.
- Keyboard-first navigation with visible focus outlines, focus traps in dialogs/drawers, and `Escape` to close.
- Every icon button carries a visible text label (never icon-only).
- Semantic safety states never rely on colour alone (always paired with icon and words).
- Respect `prefers-reduced-motion` and `prefers-reduced-transparency`.
