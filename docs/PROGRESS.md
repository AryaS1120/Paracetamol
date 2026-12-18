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

### Remaining in Phase 1
- [ ] Step 2: Emergency sheet (112 / 108 confirm-tap + Emergency Health Card preview)
- [ ] Step 3: Today screen with guest demo data
- [ ] Step 4: All screen with grouped tiles and search
- [ ] Step 5: Landing page
- [ ] Step 6: Placeholder tab pages, automated WCAG contrast check, and Lighthouse accessibility check (95+)
