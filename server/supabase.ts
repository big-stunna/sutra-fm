import type { IncomingMessage } from 'node:http';
import { ApiError } from './sarvam.js';

export const DAILY_USER_GENERATION_QUOTA = 20;

export interface SupabaseServerConfig {
  url: string;
  anonKey: string;
  serviceKey: string;
}

export interface VerifiedUser {
  id: string;
  email?: string;
}

export interface UsageRecordCounts {
  generationsCount: number;
  transcriptionsCount: number;
}

export function getSupabaseConfig(): SupabaseServerConfig | null {
  const url = (process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const anonKey = (process.env.SUPABASE_ANON_KEY || process.env.VITE_SUPABASE_ANON_KEY || '').trim();
  const serviceKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!url || (!anonKey && !serviceKey)) return null;
  return { url, anonKey, serviceKey };
}

export function extractBearerToken(req: IncomingMessage): string | null {
  const raw = req.headers.authorization;
  if (typeof raw !== 'string') return null;
  const match = /^Bearer\s+(.+)$/i.exec(raw.trim());
  return match?.[1]?.trim() || null;
}

export function utcDateKey(now = new Date()): string {
  return now.toISOString().slice(0, 10);
}

export async function verifySupabaseUser(
  token: string,
  config: SupabaseServerConfig,
  fetchImpl: typeof fetch = fetch,
): Promise<VerifiedUser> {
  let res: Response;
  try {
    res = await fetchImpl(`${config.url}/auth/v1/user`, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        apikey: config.anonKey || config.serviceKey,
      },
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new ApiError(502, 'Could not verify account session. Try again.');
  }
  if (!res.ok) {
    throw new ApiError(401, 'Your session has expired. Please sign in again.');
  }
  const data: any = await res.json().catch(() => null);
  if (typeof data?.id !== 'string' || !data.id) {
    throw new ApiError(401, 'Invalid user session.');
  }
  return {
    id: data.id,
    email: typeof data.email === 'string' ? data.email : undefined,
  };
}

function restHeaders(userToken: string, config: SupabaseServerConfig): Record<string, string> {
  const authToken = config.serviceKey || userToken;
  const apiKey = config.serviceKey || config.anonKey;
  return {
    apikey: apiKey,
    Authorization: `Bearer ${authToken}`,
    Accept: 'application/json',
  };
}

export async function readUsageRecord(
  userId: string,
  userToken: string,
  config: SupabaseServerConfig,
  dateKey = utcDateKey(),
  fetchImpl: typeof fetch = fetch,
): Promise<UsageRecordCounts> {
  const query = `user_id=eq.${encodeURIComponent(userId)}&usage_date=eq.${encodeURIComponent(dateKey)}&select=generations_count,transcriptions_count`;
  let res: Response;
  try {
    res = await fetchImpl(`${config.url}/rest/v1/usage_records?${query}`, {
      method: 'GET',
      headers: restHeaders(userToken, config),
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw new ApiError(502, 'Could not check daily usage quota.');
  }
  if (!res.ok) {
    throw new ApiError(502, 'Could not check daily usage quota.');
  }
  const rows: any = await res.json().catch(() => []);
  const row = Array.isArray(rows) ? rows[0] : null;
  return {
    generationsCount: Number(row?.generations_count ?? 0) || 0,
    transcriptionsCount: Number(row?.transcriptions_count ?? 0) || 0,
  };
}

export async function assertDailyGenerationQuota(
  userId: string,
  userToken: string,
  config: SupabaseServerConfig,
  quota = DAILY_USER_GENERATION_QUOTA,
  dateKey = utcDateKey(),
  fetchImpl: typeof fetch = fetch,
): Promise<UsageRecordCounts> {
  const current = await readUsageRecord(userId, userToken, config, dateKey, fetchImpl);
  if (current.generationsCount >= quota) {
    throw new ApiError(429, `Daily limit of ${quota} generated lessons reached. Try again tomorrow.`);
  }
  return current;
}

/** Counting goes through a database function that can only add to the caller's own row. */
export async function recordUsage(
  userToken: string,
  config: SupabaseServerConfig,
  kind: 'generation' | 'transcription',
  fetchImpl: typeof fetch = fetch,
): Promise<void> {
  try {
    const res = await fetchImpl(`${config.url}/rest/v1/rpc/record_usage`, {
      method: 'POST',
      headers: {
        apikey: config.anonKey || config.serviceKey,
        Authorization: `Bearer ${userToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ kind }),
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) console.warn('Could not record usage:', res.status);
  } catch {
    console.warn('Could not record usage due to network error.');
  }
}
