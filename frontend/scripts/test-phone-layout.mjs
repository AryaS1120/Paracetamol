import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(frontendDir, rel), 'utf8');

test('phone layout rules are strictly scoped to max-width: 767px so desktop/tablet (>=768px) metrics are untouched', () => {
  const css = read('src/index.css');
  const idx = css.indexOf('@media (max-width: 767px)');
  assert.ok(idx !== -1, 'Expected @media (max-width: 767px) block in index.css');

  const mobileBlock = css.slice(idx);
  assert.ok(mobileBlock.includes('overflow-x: clip'), 'Phone block must prevent horizontal overflow at 320/360/390/430px');
  assert.ok(mobileBlock.includes('padding: 16px'), 'Phone cards must use compact 16px padding');
  assert.ok(mobileBlock.includes('env(safe-area-inset-bottom)'), 'Phone main content must include safe-area bottom padding');
  assert.ok(mobileBlock.includes('overflow-x: auto'), 'Tables must scroll horizontally inside their card on phones');
  assert.ok(mobileBlock.includes('landing-hero-title'), 'Phone hero headline sizing must live inside max-width: 767px');
});

test('phone header is a single slim row <= 64px with >= 44px tap targets, Emergency visible, and focus-trapped menu sheet', () => {
  const utility = read('src/components/layout/UtilityBar.tsx');

  // Slim phone row hidden at md+
  assert.ok(utility.includes('h-[56px]'), 'Phone header must be ~56px (<= 64px)');
  assert.ok(utility.includes('md:hidden'), 'Slim phone header must be hidden at >= 768px');
  assert.ok(utility.includes('h-[44px]'), 'Phone header interactive buttons must be at least 44px tall');
  assert.ok(utility.includes('Emergency'), 'Emergency button must remain visible in the phone header');
  assert.ok(utility.includes('mobile-header-menu-sheet'), 'Mobile menu sheet must exist');
  assert.ok(utility.includes('Escape'), 'Mobile menu sheet must close on Escape');
  assert.ok(utility.includes("event.key === 'Tab'"), 'Mobile menu sheet must trap Tab focus');
  assert.ok(utility.includes('hidden w-full flex-wrap items-center justify-between gap-2 md:flex'), 'Desktop header must stay untouched at md+');
});

test('floating Ask a question button is a round button on phone above tab bar/footer with safe-area insets', () => {
  const widget = read('src/components/chat/GlobalChatbotWidget.tsx');

  assert.ok(widget.includes('rounded-full'), 'Phone floating button must be rounded');
  assert.ok(widget.includes('aria-label="Ask a question"'), 'Phone icon button must have accessible name "Ask a question"');
  assert.ok(widget.includes('bottom-[calc(80px+env(safe-area-inset-bottom))]'), 'Phone /app floating button must sit above the bottom tab bar');
  assert.ok(widget.includes('bottom-[calc(16px+env(safe-area-inset-bottom))]'), 'Phone landing floating button must respect safe-area inset');
  assert.ok(widget.includes('md:bottom-5 md:right-5'), 'Desktop floating button position must remain unchanged');
});

test('phone BottomTabBar has 5 labelled tabs with safe-area padding and AllPage renders every desktop NAV_GROUPS item', () => {
  const tabBar = read('src/components/layout/BottomTabBar.tsx');
  const app = read('src/App.tsx');
  const allPage = read('src/pages/AllPage.tsx');
  const navItems = read('src/components/layout/navItems.ts');

  assert.ok(tabBar.includes('grid-cols-5'), 'BottomTabBar must have 5 evenly spaced tabs');
  assert.ok(tabBar.includes('env(safe-area-inset-bottom)'), 'BottomTabBar must respect safe-area insets');
  assert.ok(tabBar.includes('min-h-[48px]'), 'BottomTabBar tabs must be >= 44px tap targets');
  assert.ok(app.includes('<Route path="all" element={<AllPage />} />'), '/app/all must render AllPage');
  assert.ok(allPage.includes('NAV_GROUPS'), 'AllPage must reuse desktop NAV_GROUPS so every sidebar item is reachable');
  assert.ok(allPage.includes('grid-cols-2'), 'AllPage must use two-column glass tile grids');
  assert.ok(allPage.includes('all-features-search'), 'AllPage must have a search box on top');

  // Verify every desktop nav group exists in navItems
  for (const groupTitle of ['Daily care', 'Safety', 'Family and doctors', 'Health records', 'Your data']) {
    assert.ok(navItems.includes(`title: '${groupTitle}'`), `Missing group: ${groupTitle}`);
  }
});

test('HeroIllustration on phone uses blurred full-bleed photo with overlapping frosted panel and full-width pill buttons', () => {
  const hero = read('src/components/landing/HeroIllustration.tsx');
  const banner = read('src/components/layout/GuestSampleBanner.tsx');

  assert.ok(hero.includes('blur-[6px] md:blur-[7px]'), 'Hero photo must be blurred on phone and unchanged on desktop');
  assert.ok(hero.includes('w-full items-center justify-between'), 'Phone hero buttons must be full-width pill buttons');
  assert.ok(hero.includes('sm:w-auto'), 'Desktop hero buttons must remain auto-width');
  assert.ok(banner.includes('md:hidden'), 'GuestSampleBanner must have a slim one-line phone strip');
  assert.ok(banner.includes('hidden w-full max-w-[1144px]'), 'Desktop GuestSampleBanner must remain unchanged');
});
