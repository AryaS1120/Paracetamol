import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const FRONTEND_ROOT = path.resolve(__dirname, '..');

async function loadTsModule(relPath) {
  const fullPath = path.join(FRONTEND_ROOT, relPath);
  const source = readFileSync(fullPath, 'utf-8');
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  }).outputText;
  const dataUrl = `data:text/javascript;base64,${Buffer.from(transpiled, 'utf-8').toString('base64')}`;
  return import(dataUrl);
}

test('plainErrors converts backend down, Supabase down, expired session, slow network, and raw SQL errors into plain language', async () => {
  const mod = await loadTsModule('src/lib/plainErrors.ts');

  // 1. Expired session detection + plain message
  assert.equal(mod.isSessionExpiredError({ code: 'PGRST301', message: 'JWT expired' }), true);
  assert.equal(mod.isSessionExpiredError({ status: 401, message: 'Auth session missing' }), true);
  const expiredMsg = mod.toPlainServiceError({ code: 'PGRST301', message: 'JWT expired' });
  assert.match(expiredMsg, /session expired/i);
  assert.doesNotMatch(expiredMsg, /PGRST|JWT/i);

  // 2. Slow network timeout
  const slowMsg = mod.toPlainServiceError(new mod.SlowNetworkError(), 'database');
  assert.match(slowMsg, /slow/i);
  assert.doesNotMatch(slowMsg, /Error|stack/i);

  // 3. Backend down
  const backendDown = mod.toPlainServiceError(new TypeError('Failed to fetch'), 'backend');
  assert.match(backendDown, /safety service could not be reached/i);
  assert.doesNotMatch(backendDown, /TypeError|Failed to fetch/i);

  // 4. Supabase down (network or 503)
  const dbDown = mod.toPlainServiceError(new TypeError('Failed to fetch'), 'database');
  assert.match(dbDown, /account service/i);
  assert.doesNotMatch(dbDown, /TypeError/i);

  const db503 = mod.toPlainServiceError({ status: 503, message: 'Service Unavailable' }, 'database');
  assert.match(db503, /temporarily unavailable/i);

  // 5. Raw Postgres / RLS error never leaks table or SQL details
  const rlsMsg = mod.toPlainServiceError(
    { code: '42501', message: 'permission denied for table medicines' },
    'database',
  );
  assert.doesNotMatch(rlsMsg, /42501|table medicines/i);
  assert.match(rlsMsg, /permission|sign in/i);

  // 6. Known app-authored plain messages stay intact
  const bookingLimit = mod.toPlainServiceError(
    { message: 'You already have 5 upcoming appointments.' },
    'booking',
  );
  assert.equal(bookingLimit, 'You already have 5 upcoming appointments.');
});

test('withTimeout resolves fast promises and rejects slow promises with SlowNetworkError', async () => {
  const mod = await loadTsModule('src/lib/plainErrors.ts');

  const okVal = await mod.withTimeout(Promise.resolve('done'), 500);
  assert.equal(okVal, 'done');

  const never = new Promise(() => {});
  await assert.rejects(() => mod.withTimeout(never, 40), (err) => {
    return err instanceof mod.SlowNetworkError;
  });
});

test('vercel.json security headers and frontend resilience wrappers are wired in place', () => {
  const vercel = JSON.parse(readFileSync(path.join(FRONTEND_ROOT, 'vercel.json'), 'utf-8'));
  const headers = Object.fromEntries(
    vercel.headers.flatMap((rule) => rule.headers.map((h) => [h.key.toLowerCase(), h.value])),
  );

  assert.equal(headers['x-frame-options'], 'DENY');
  assert.equal(headers['x-content-type-options'], 'nosniff');
  assert.ok(headers['referrer-policy'], 'Referrer-Policy must be set');
  assert.match(headers['permissions-policy'], /camera=\(self\)/);
  assert.match(headers['permissions-policy'], /microphone=\(self\)/);
  assert.match(headers['permissions-policy'], /geolocation=\(self\)/);
  assert.match(headers['content-security-policy'], /default-src 'self'/);
  assert.match(headers['content-security-policy'], /script-src 'self'/);
  assert.match(headers['content-security-policy'], /tile\.openstreetmap\.org/);
  assert.match(headers['content-security-policy'], /supabase\.co/);

  // Verify AppErrorBoundary and SessionStatusBanner are wired across layouts/pages
  const appTsx = readFileSync(path.join(FRONTEND_ROOT, 'src/App.tsx'), 'utf-8');
  assert.match(appTsx, /<AppErrorBoundary>/);

  for (const rel of [
    'src/components/layout/AppShell.tsx',
    'src/pages/AuthPage.tsx',
    'src/pages/DoctorDashboardPage.tsx',
    'src/pages/AdminPage.tsx',
    'src/components/auth/FirstSignInConsentScreen.tsx',
  ]) {
    const content = readFileSync(path.join(FRONTEND_ROOT, rel), 'utf-8');
    assert.match(content, /<SessionStatusBanner\s*\/>/, `${rel} must render SessionStatusBanner`);
  }
});
