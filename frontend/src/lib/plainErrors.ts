export type ErrorContextKind = 'database' | 'backend' | 'auth' | 'booking';

export class SlowNetworkError extends Error {
  constructor() {
    super('Request timed out on a slow network.');
    this.name = 'SlowNetworkError';
  }
}

function extractRawMessage(err: unknown): string {
  if (typeof err === 'string') return err.trim();
  if (err && typeof err === 'object') {
    const rec = err as Record<string, unknown>;
    if (typeof rec.message === 'string' && rec.message.trim()) {
      return rec.message.trim();
    }
    if (typeof rec.error_description === 'string' && rec.error_description.trim()) {
      return rec.error_description.trim();
    }
  }
  return '';
}

function extractCode(err: unknown): string {
  if (err && typeof err === 'object') {
    const rec = err as Record<string, unknown>;
    if (typeof rec.code === 'string') return rec.code.trim();
    if (typeof rec.status === 'number') return String(rec.status);
  }
  return '';
}

export function isSessionExpiredError(err: unknown): boolean {
  const raw = extractRawMessage(err).toLowerCase();
  const code = extractCode(err).toLowerCase();
  return (
    code === 'pgrst301' ||
    code === '401' ||
    raw.includes('jwt expired') ||
    raw.includes('invalid jwt') ||
    raw.includes('invalid refresh token') ||
    raw.includes('refresh token not found') ||
    raw.includes('session_not_found') ||
    raw.includes('auth session missing') ||
    raw.includes('token has expired')
  );
}

const KNOWN_PLAIN_APP_MESSAGES = [
  'you already have 5 upcoming appointments',
  'you can book up to 60 days ahead',
  'this doctor is not available on that day',
  'outside the doctor',
  'standard slot of',
  'listed slot times',
  'start and end on the same day',
  'this slot is already booked',
  'demo doctors cannot receive bookings',
  'future appointment slot',
  'only accepts in-person',
  'only accepts online',
  'cannot overlap',
  'at least one slot length',
  'between 10 and 120 minutes',
  'short reason',
  'only accepted appointments can be cancelled',
  'type delete in uppercase',
  'invalid or expired invite',
  'invite code',
  'too many',
  'we are busy, please try again tomorrow',
  'doctor speciality is required',
  'doctor city is required',
  'doctor registration number is required',
];

/**
 * Convert any raw network, Supabase, PostgREST, timeout, or runtime error into a
 * warm, plain-language message. Never returns stack traces, SQL codes, or raw JS errors.
 */
export function toPlainServiceError(
  err: unknown,
  context: ErrorContextKind = 'database',
): string {
  if (isSessionExpiredError(err)) {
    return 'Your sign-in session expired. Please sign in again to continue.';
  }

  if (err instanceof SlowNetworkError) {
    return 'The connection is slow right now and took too long to respond. Please try again in a moment.';
  }

  const raw = extractRawMessage(err);
  const lower = raw.toLowerCase();
  const code = extractCode(err);

  if (
    lower.includes('aborterror') ||
    lower.includes('aborted') ||
    lower.includes('timed out') ||
    lower.includes('timeout')
  ) {
    return 'The connection is slow right now and took too long to respond. Please try again in a moment.';
  }

  if (
    (typeof navigator !== 'undefined' && navigator.onLine === false) ||
    lower.includes('failed to fetch') ||
    lower.includes('networkerror') ||
    lower.includes('network request failed') ||
    lower.includes('load failed') ||
    lower.includes('err_network') ||
    lower.includes('fetch failed')
  ) {
    if (context === 'backend') {
      return 'The safety service could not be reached right now. Check your internet connection and try again.';
    }
    return 'We could not reach your account service right now. Check your internet connection and try again.';
  }

  if (
    code === '500' ||
    code === '502' ||
    code === '503' ||
    code === '504' ||
    lower.includes('bad gateway') ||
    lower.includes('service unavailable') ||
    lower.includes('gateway timeout')
  ) {
    return context === 'backend'
      ? 'The safety service is temporarily unavailable. Please try again in a few minutes.'
      : 'The account service is temporarily unavailable. Please try again in a few minutes.';
  }

  // Keep known user-friendly RPC messages written by our own app
  if (raw && KNOWN_PLAIN_APP_MESSAGES.some((m) => lower.includes(m))) {
    return raw;
  }

  // Never leak raw Postgres, PostgREST, or JS internals
  if (
    !raw ||
    code.startsWith('PGRST') ||
    /^[0-9A-Z]{5}$/.test(code) ||
    lower.includes('row-level security') ||
    lower.includes('permission denied') ||
    lower.includes('does not exist') ||
    lower.includes('syntax error') ||
    lower.includes('violates ') ||
    lower.includes('traceback') ||
    lower.includes('typeerror') ||
    lower.includes('referenceerror') ||
    lower.includes('unexpected token') ||
    lower.includes('json')
  ) {
    if (lower.includes('permission denied') || lower.includes('row-level security')) {
      return 'You do not have permission for this action. If your session expired, please sign in again.';
    }
    if (context === 'backend') {
      return 'We could not complete this request right now. Please try again shortly.';
    }
    return 'Something went wrong while loading your data. Please try again in a moment.';
  }

  return raw.length > 220 ? `${raw.slice(0, 217)}...` : raw;
}

/**
 * Bound any async call (e.g. Supabase queries/RPCs) with a clean slow-network timeout
 * so pages never hang on an infinite spinner.
 */
export async function withTimeout<T>(
  promise: PromiseLike<T>,
  timeoutMs = 12000,
): Promise<T> {
  let timerId: ReturnType<typeof setTimeout> | undefined;
  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = setTimeout(() => {
      reject(new SlowNetworkError());
    }, timeoutMs);
  });

  try {
    return await Promise.race([Promise.resolve(promise), timeoutPromise]);
  } finally {
    if (timerId !== undefined) {
      clearTimeout(timerId);
    }
  }
}
