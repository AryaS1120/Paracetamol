export const RESET_PASSWORD_MIN_LENGTH = 8;
export const RESET_COOLDOWN_SECONDS = 60;

export const RESET_GENERIC_MESSAGE =
  "If that email has an account, we've sent a link. Check your inbox and spam.";

export const RESET_RATE_LIMIT_MESSAGE =
  'Too many requests. Please try again in a few minutes.';

export const RESET_LINK_EXPIRED_HEADING = 'This link has expired';

export const PASSWORD_CHANGED_NOTICE = 'Password changed. Please sign in.';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateResetEmail(email: string): string | null {
  const trimmed = email.trim();
  if (!trimmed) {
    return 'Enter your email address.';
  }
  if (!EMAIL_PATTERN.test(trimmed)) {
    return 'Enter a valid email address, like name@example.com.';
  }
  return null;
}

export interface ResetPasswordFieldErrors {
  password?: string;
  confirmPassword?: string;
}

export function validateNewPasswordFields(
  password: string,
  confirmPassword: string,
): ResetPasswordFieldErrors {
  const errors: ResetPasswordFieldErrors = {};

  if (!password) {
    errors.password = 'Enter a new password.';
  } else if (password.length < RESET_PASSWORD_MIN_LENGTH) {
    errors.password = 'Choose a password with at least 8 characters.';
  }

  if (!confirmPassword) {
    errors.confirmPassword = 'Enter your new password again to confirm.';
  } else if (password && password !== confirmPassword) {
    errors.confirmPassword = 'Both passwords must match.';
  }

  return errors;
}

export function isRateLimitError(
  error: { message?: string; status?: number; code?: string } | null | undefined,
): boolean {
  if (!error) return false;
  if (error.status === 429) return true;
  const code = (error.code || '').toLowerCase();
  if (code.includes('rate_limit') || code.includes('over_email_send_rate_limit')) {
    return true;
  }
  const msg = (error.message || '').toLowerCase();
  return (
    msg.includes('rate limit') ||
    msg.includes('too many requests') ||
    msg.includes('for security purposes') ||
    msg.includes('email rate limit exceeded')
  );
}

export interface ResetEmailClient {
  auth: {
    resetPasswordForEmail: (
      email: string,
      options?: { redirectTo?: string },
    ) => Promise<{ error: { message?: string; status?: number; code?: string } | null }>;
  };
}

export async function requestPasswordReset(
  client: ResetEmailClient,
  email: string,
  redirectTo: string,
): Promise<{ status: 'sent' | 'rate_limited'; message: string }> {
  try {
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    if (error && isRateLimitError(error)) {
      return { status: 'rate_limited', message: RESET_RATE_LIMIT_MESSAGE };
    }
    // Always return the same plain message whether the email exists or not.
    return { status: 'sent', message: RESET_GENERIC_MESSAGE };
  } catch (err) {
    if (isRateLimitError(err as { message?: string; status?: number; code?: string })) {
      return { status: 'rate_limited', message: RESET_RATE_LIMIT_MESSAGE };
    }
    return { status: 'sent', message: RESET_GENERIC_MESSAGE };
  }
}

export function hasRecoveryParamsInUrl(search: string, hash: string): boolean {
  const combined = `${search}&${hash.replace(/^#/, '')}`.toLowerCase();
  return (
    combined.includes('type=recovery') ||
    combined.includes('access_token=') ||
    combined.includes('token_hash=') ||
    combined.includes('code=')
  );
}

export function hasRecoveryErrorInUrl(search: string, hash: string): boolean {
  const combined = `${search}&${hash.replace(/^#/, '')}`.toLowerCase();
  return (
    combined.includes('error=') ||
    combined.includes('error_code=') ||
    combined.includes('otp_expired') ||
    combined.includes('access_denied')
  );
}

export function clearAuthUrlTokens(win?: Window): void {
  const target = win ?? (typeof window !== 'undefined' ? window : undefined);
  if (!target?.history?.replaceState || !target.location) return;
  if (target.location.hash || target.location.search) {
    target.history.replaceState(null, '', target.location.pathname);
  }
}
