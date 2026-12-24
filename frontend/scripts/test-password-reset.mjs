import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const frontendDir = path.resolve(__dirname, '..');
const read = (rel) => fs.readFileSync(path.join(frontendDir, rel), 'utf8');

test('reset form validation enforces valid email and matching >= 8 char passwords', async () => {
  const { validateResetEmail, validateNewPasswordFields } = await import(
    '../src/lib/passwordReset.ts'
  );

  assert.equal(validateResetEmail(''), 'Enter your email address.');
  assert.equal(validateResetEmail('   '), 'Enter your email address.');
  assert.equal(
    validateResetEmail('not-an-email'),
    'Enter a valid email address, like name@example.com.',
  );
  assert.equal(validateResetEmail('sunita@example.com'), null);

  assert.deepEqual(validateNewPasswordFields('', ''), {
    password: 'Enter a new password.',
    confirmPassword: 'Enter your new password again to confirm.',
  });
  assert.deepEqual(validateNewPasswordFields('short7', 'short7'), {
    password: 'Choose a password with at least 8 characters.',
  });
  assert.deepEqual(validateNewPasswordFields('validPass1', 'different1'), {
    confirmPassword: 'Both passwords must match.',
  });
  assert.deepEqual(validateNewPasswordFields('validPass1', 'validPass1'), {});
});

test('requestPasswordReset returns the exact same message for known and unknown emails and handles rate limits', async () => {
  const {
    requestPasswordReset,
    RESET_GENERIC_MESSAGE,
    RESET_RATE_LIMIT_MESSAGE,
  } = await import('../src/lib/passwordReset.ts');

  let lastCall = null;
  const knownClient = {
    auth: {
      resetPasswordForEmail: async (email, options) => {
        lastCall = { email, options };
        return { error: null };
      },
    },
  };

  const unknownClient = {
    auth: {
      resetPasswordForEmail: async () => ({
        error: { message: 'User not found', status: 400 },
      }),
    },
  };

  const rateLimitedClient = {
    auth: {
      resetPasswordForEmail: async () => ({
        error: { message: 'Email rate limit exceeded', status: 429 },
      }),
    },
  };

  const resKnown = await requestPasswordReset(
    knownClient,
    'aaji@example.com',
    'https://paracetamol.example/auth/reset',
  );
  const resUnknown = await requestPasswordReset(
    unknownClient,
    'nobody@example.com',
    'https://paracetamol.example/auth/reset',
  );
  const resRateLimited = await requestPasswordReset(
    rateLimitedClient,
    'aaji@example.com',
    'https://paracetamol.example/auth/reset',
  );

  assert.deepEqual(lastCall, {
    email: 'aaji@example.com',
    options: { redirectTo: 'https://paracetamol.example/auth/reset' },
  });
  assert.equal(resKnown.status, 'sent');
  assert.equal(resUnknown.status, 'sent');
  assert.equal(resKnown.message, RESET_GENERIC_MESSAGE);
  assert.equal(resUnknown.message, RESET_GENERIC_MESSAGE);
  assert.equal(resKnown.message, resUnknown.message);

  assert.equal(resRateLimited.status, 'rate_limited');
  assert.equal(resRateLimited.message, RESET_RATE_LIMIT_MESSAGE);
});

test('recovery route /auth/reset is reachable signed out and excluded from route guards', () => {
  const appSrc = read('src/App.tsx');
  const authSrc = read('src/pages/AuthPage.tsx');

  const resetRouteIdx = appSrc.indexOf('<Route path="/auth/reset" element={<ResetPasswordPage />} />');
  const patientGuardIdx = appSrc.indexOf('<Route element={<PatientOrCaregiverGuard />}>');
  const doctorGuardIdx = appSrc.indexOf('<Route element={<DoctorGuard />}>');
  const adminGuardIdx = appSrc.indexOf('<Route element={<AdminGuard />}>');

  assert.ok(resetRouteIdx > -1, 'Missing /auth/reset route in App.tsx');
  assert.ok(resetRouteIdx < patientGuardIdx, '/auth/reset must sit outside PatientOrCaregiverGuard');
  assert.ok(resetRouteIdx < doctorGuardIdx, '/auth/reset must sit outside DoctorGuard');
  assert.ok(resetRouteIdx < adminGuardIdx, '/auth/reset must sit outside AdminGuard');

  // AuthPage has Forgot password? link, 60s cooldown, and redirectTo /auth/reset
  assert.ok(authSrc.includes('Forgot password?'));
  assert.ok(authSrc.includes('Send reset link'));
  assert.ok(authSrc.includes('/auth/reset'));
  assert.ok(authSrc.includes('RESET_COOLDOWN_SECONDS'));
});

test('expired-link state shows plain heading and back button, and URL error/param helpers work', async () => {
  const {
    hasRecoveryErrorInUrl,
    hasRecoveryParamsInUrl,
    RESET_LINK_EXPIRED_HEADING,
    PASSWORD_CHANGED_NOTICE,
  } = await import('../src/lib/passwordReset.ts');
  const resetSrc = read('src/pages/ResetPasswordPage.tsx');

  assert.equal(hasRecoveryErrorInUrl('', '#error=access_denied&error_code=otp_expired'), true);
  assert.equal(hasRecoveryErrorInUrl('?error=invalid_request', ''), true);
  assert.equal(hasRecoveryErrorInUrl('', '#access_token=abc&type=recovery'), false);

  assert.equal(hasRecoveryParamsInUrl('', '#access_token=abc&type=recovery'), true);
  assert.equal(hasRecoveryParamsInUrl('?code=xyz', ''), true);
  assert.equal(hasRecoveryParamsInUrl('', ''), false);

  assert.equal(RESET_LINK_EXPIRED_HEADING, 'This link has expired');
  assert.equal(PASSWORD_CHANGED_NOTICE, 'Password changed. Please sign in.');
  assert.ok(resetSrc.includes('PASSWORD_RECOVERY'));
  assert.ok(resetSrc.includes('RESET_LINK_EXPIRED_HEADING'));
  assert.ok(resetSrc.includes('Request a new reset link'));
  assert.ok(resetSrc.includes("openForgot: true"));
  assert.ok(resetSrc.includes('supabase.auth.updateUser({ password: newPassword })'));
  assert.ok(resetSrc.includes('await signOut()'));
  assert.ok(resetSrc.includes('Save new password'));
  assert.ok(resetSrc.includes('Show password'));
});

test('password reset code never logs, stores, or displays tokens or URL hashes and clears address bar', async () => {
  const { clearAuthUrlTokens } = await import('../src/lib/passwordReset.ts');

  const filesToCheck = [
    'src/lib/passwordReset.ts',
    'src/pages/ResetPasswordPage.tsx',
    'src/pages/AuthPage.tsx',
  ];

  for (const rel of filesToCheck) {
    const src = read(rel);
    assert.ok(!/console\.(log|info|warn|error|debug)/i.test(src), `${rel} must not log anything`);
    assert.ok(!/localStorage|sessionStorage/i.test(src), `${rel} must not store tokens in web storage`);
    assert.ok(!src.includes('{location.hash}'), `${rel} must not render location.hash`);
    assert.ok(!src.includes('{location.search}'), `${rel} must not render location.search`);
  }

  let replacedPath = null;
  const fakeWindow = {
    location: {
      pathname: '/auth/reset',
      hash: '#access_token=secret_value&type=recovery',
      search: '?code=secret_code',
    },
    history: {
      replaceState: (_state, _title, url) => {
        replacedPath = url;
      },
    },
  };

  clearAuthUrlTokens(fakeWindow);
  assert.equal(replacedPath, '/auth/reset');
});
