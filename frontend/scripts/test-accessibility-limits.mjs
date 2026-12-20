import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_ROOT = path.resolve(__dirname, '..');

function walkTsx(dir) {
  const results = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...walkTsx(full));
    } else if (/\.tsx$/.test(entry.name)) {
      results.push(full);
    }
  }
  return results;
}

test('every icon button across frontend/src has a visible text label (including Listen buttons)', () => {
  const offenders = [];
  for (const file of walkTsx(path.join(FRONTEND_ROOT, 'src'))) {
    const src = readFileSync(file, 'utf-8');
    const re = /<button\b[^>]*>([\s\S]*?)<\/button>/g;
    let m;
    while ((m = re.exec(src))) {
      const inner = m[1]
        .replace(/<[^>]+>/g, ' ')
        .replace(/\{[^}]*\}/g, '{expr}')
        .replace(/\s+/g, ' ')
        .trim();
      const hasIcon = /<[A-Z][A-Za-z0-9]*\b/.test(m[1]) || /<svg/.test(m[1]);
      const hidesLabel = /sr-only|hidden\s+sm:inline/.test(m[1]);
      if (hasIcon && (inner === '' || hidesLabel)) {
        const line = src.slice(0, m.index).split('\n').length;
        offenders.push(`${path.relative(FRONTEND_ROOT, file)}:${line}`);
      }
    }
  }
  assert.deepEqual(offenders, [], `Found icon-only buttons without visible text: ${offenders.join(', ')}`);
});

test('SiteFooter with visible Limitations link is mounted on every page layout', () => {
  const footerSrc = readFileSync(
    path.join(FRONTEND_ROOT, 'src/components/layout/SiteFooter.tsx'),
    'utf-8',
  );
  assert.match(footerSrc, /<footer\b/);
  assert.match(footerSrc, /to="\/app\/testing#limitations"/);
  assert.match(footerSrc, />\s*Limitations\s*</);

  const layouts = [
    'src/components/layout/AppShell.tsx',
    'src/pages/LandingPage.tsx',
    'src/pages/AuthPage.tsx',
    'src/pages/DoctorDashboardPage.tsx',
    'src/pages/AdminPage.tsx',
    'src/components/auth/FirstSignInConsentScreen.tsx',
    'src/components/auth/RouteGuards.tsx',
  ];
  for (const rel of layouts) {
    const src = readFileSync(path.join(FRONTEND_ROOT, rel), 'utf-8');
    assert.match(src, /<SiteFooter\b/, `${rel} must render <SiteFooter />`);
  }
});

test('TestingPage limitations cover built, demo, unverified, and planned without banned claims anywhere in UI', () => {
  const testingSrc = readFileSync(path.join(FRONTEND_ROOT, 'src/pages/TestingPage.tsx'), 'utf-8');
  assert.match(testingSrc, /id="limitations"/);
  assert.match(testingSrc, /What is built/);
  assert.match(testingSrc, /What is demo data/);
  assert.match(testingSrc, /What is unverified/);
  assert.match(testingSrc, /What is planned/);

  const bannedRe = /\b(secure|compliant|verified doctors?|accurate|replaces a doctor)\b/i;
  const violations = [];
  for (const dir of ['src/pages', 'src/components']) {
    for (const file of walkTsx(path.join(FRONTEND_ROOT, dir))) {
      const src = readFileSync(file, 'utf-8');
      const match = src.match(bannedRe);
      if (match) {
        violations.push(`${path.relative(FRONTEND_ROOT, file)}: ${match[0]}`);
      }
    }
  }
  assert.deepEqual(violations, [], `Found banned claim wording: ${violations.join(', ')}`);
});

test('chatbot emergency/self-harm banner scrolls into view below navbar, moves focus, and marks HI/MR wording as needing review', async () => {
  const chatSrc = readFileSync(
    path.join(FRONTEND_ROOT, 'src/components/landing/HealthChatbotSection.tsx'),
    'utf-8',
  );
  assert.match(chatSrc, /ref=\{warningBannerRef\}/);
  assert.match(chatSrc, /tabIndex=\{-1\}/);
  assert.match(chatSrc, /scroll-mt-28/);
  assert.match(chatSrc, /bannerEl\.scrollIntoView\(/);
  assert.match(chatSrc, /bannerEl\.focus\(\{\s*preventScroll:\s*true\s*\}\)/);
  assert.match(chatSrc, /Draft translation — needs review/);

  const warningSrc = readFileSync(
    path.join(FRONTEND_ROOT, 'src/lib/warningSigns.ts'),
    'utf-8',
  );
  assert.match(
    warningSrc,
    /I am really sorry you are going through such a hard time right now\./,
  );
  assert.match(
    warningSrc,
    /मुझे बहुत दुख है कि आप इस समय इतने कठिन दौर से गुजर रहे हैं।/,
  );
  assert.match(
    warningSrc,
    /तुम्ही सध्या इतक्या कठीण प्रसंगातून जात आहात हे ऐकून खूप वाईट वाटले\./,
  );
  assert.match(warningSrc, /translation_needs_review:\s*true/);
});
