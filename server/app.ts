/** One handler for local dev (Vite middleware) and Vercel (api/index.ts). */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildLesson, MAX_SOURCE_CHARS } from './lesson.js';
import {
  ApiError,
  LANGUAGES,
  isLive,
  parseStatus,
  speak,
  startParse,
  transcribe,
  translate,
  type Language,
} from './sarvam.js';
import {
  DAILY_USER_GENERATION_QUOTA,
  assertDailyGenerationQuota,
  extractBearerToken,
  getSupabaseConfig,
  verifySupabaseUser,
  recordUsage,
  type SupabaseServerConfig,
  type UsageRecordCounts,
  type VerifiedUser,
} from './supabase.js';

const MAX_UPLOAD = 4 * 1024 * 1024; // Vercel caps request bodies at about 4.5 MB
const MAX_SPEAK_CHARS = 2500;
const WINDOW_MS = 600_000;

export interface HandlerDeps {
  isLive: () => boolean;
  buildLesson: typeof buildLesson;
  translate: typeof translate;
  speak: typeof speak;
  startParse: typeof startParse;
  parseStatus: typeof parseStatus;
  transcribe: typeof transcribe;
  getSupabaseConfig: () => SupabaseServerConfig | null;
  verifySupabaseUser: (token: string, config: SupabaseServerConfig) => Promise<VerifiedUser>;
  assertDailyGenerationQuota: (
    userId: string,
    token: string,
    config: SupabaseServerConfig,
    quota?: number,
  ) => Promise<UsageRecordCounts>;
  recordUsage: (token: string, config: SupabaseServerConfig, kind: 'generation' | 'transcription') => Promise<void>;
  dailyGenerationQuota: number;
}

const DEFAULT_DEPS: HandlerDeps = {
  isLive,
  buildLesson,
  translate,
  speak,
  startParse,
  parseStatus,
  transcribe,
  getSupabaseConfig,
  verifySupabaseUser,
  assertDailyGenerationQuota,
  recordUsage,
  dailyGenerationQuota: DAILY_USER_GENERATION_QUOTA,
};

async function readBody(req: IncomingMessage & { body?: unknown }): Promise<Buffer> {
  // Vercel may have consumed the stream already and put the result on req.body.
  if (req.body !== undefined) {
    const b = req.body;
    return Buffer.isBuffer(b) ? b : Buffer.from(typeof b === 'string' ? b : JSON.stringify(b));
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_UPLOAD) throw new ApiError(413, 'That file is over 4 MB.');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function readJson(req: IncomingMessage): Promise<any> {
  try {
    return JSON.parse((await readBody(req)).toString('utf8')) ?? {};
  } catch (e) {
    if (e instanceof ApiError) throw e;
    throw new ApiError(400, 'Invalid request.');
  }
}

function language(value: unknown): Language {
  if (typeof value === 'string' && Object.hasOwn(LANGUAGES, value)) return value as Language;
  throw new ApiError(400, 'Unsupported language.');
}

function text(value: unknown, max: number): string {
  if (typeof value !== 'string' || !value.trim()) throw new ApiError(400, 'No text to work with.');
  if (value.length > max) throw new ApiError(413, 'That text is too long.');
  return value;
}

function audioMeta(header: unknown): { contentType: string; filename: string } {
  const raw = typeof header === 'string' ? header.split(';')[0].trim().toLowerCase() : '';
  if (raw === 'audio/mp4' || raw === 'audio/m4a') return { contentType: raw, filename: 'answer.m4a' };
  if (raw === 'audio/ogg' || raw === 'audio/opus') return { contentType: raw, filename: 'answer.ogg' };
  if (raw === 'audio/wav' || raw === 'audio/wave' || raw === 'audio/x-wav') return { contentType: 'audio/wav', filename: 'answer.wav' };
  if (raw === 'audio/mpeg' || raw === 'audio/mp3') return { contentType: 'audio/mpeg', filename: 'answer.mp3' };
  return { contentType: raw.startsWith('audio/') ? raw : 'audio/webm', filename: 'answer.webm' };
}

export function createHandler(overrides: Partial<HandlerDeps> = {}) {
  const deps: HandlerDeps = { ...DEFAULT_DEPS, ...overrides };
  // Per-instance burst limiter; signed-in users also enforce persistent daily quotas in usage_records.
  const hits = new Map<string, number[]>();
  const anonLessonHits = new Map<string, number[]>();

  function checkLimit(map: Map<string, number[]>, key: string, limit: number, message: string) {
    const now = Date.now();
    const recent = (map.get(key) ?? []).filter((t) => now - t < WINDOW_MS);
    if (recent.length >= limit) throw new ApiError(429, message);
    map.set(key, [...recent, now]);
  }

  function clientIp(req: IncomingMessage): string {
    return String(req.headers['x-forwarded-for'] ?? req.socket?.remoteAddress ?? '').split(',')[0].trim();
  }

  return async function handle(req: IncomingMessage, res: ServerResponse) {
    const send = (status: number, body: unknown) => {
      res.statusCode = status;
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify(body));
    };

    try {
      const url = new URL(req.url ?? '/', 'http://local');
      // Vercel rewrites /api/x/y to /api?path=x/y
      const path = url.searchParams.get('path') ?? url.pathname.replace(/^\/api\/?/, '');
      const supaConfig = deps.getSupabaseConfig();

      if (req.method === 'GET' && path === 'status') {
        return send(200, { live: deps.isLive(), ...(supaConfig && { supabase: true }) });
      }
      if (req.method === 'GET' && path.startsWith('parse/') && deps.isLive()) {
        return send(200, await deps.parseStatus(path.slice('parse/'.length)));
      }
      if (req.method !== 'POST') throw new ApiError(404, 'Not found.');

      const token = extractBearerToken(req);
      let user: VerifiedUser | null = null;
      if (supaConfig && token) {
        user = await deps.verifySupabaseUser(token, supaConfig);
      }

      const ip = clientIp(req);
      if (user) {
        checkLimit(hits, `user:${user.id}`, 60, 'Too many requests. Try again in a few minutes.');
      } else {
        // Anonymous visitors get a stricter rate limit than signed-in users.
        const anonLimit = supaConfig ? 15 : 30;
        checkLimit(hits, `ip:${ip}`, anonLimit, 'Too many anonymous requests. Sign in or try again in a few minutes.');
      }

      if (path === 'parse') {
        if (!deps.isLive()) {
          throw new ApiError(400, 'Scanned documents need a Sarvam key. Use a text PDF or paste text in demo mode.');
        }
        const file = await readBody(req);
        if (file.length > MAX_UPLOAD) throw new ApiError(413, 'That file is over 4 MB.');
        if (file.subarray(0, 5).toString() !== '%PDF-') throw new ApiError(400, 'That is not a PDF file.');
        return send(200, {
          jobId: await deps.startParse(file, 'document.pdf', language(url.searchParams.get('language'))),
        });
      }

      if (path === 'transcribe') {
        if (!deps.isLive()) throw new ApiError(400, 'Voice answers require a Sarvam API key.');
        const lang = language(url.searchParams.get('language'));
        const audio = await readBody(req);
        if (audio.length === 0) throw new ApiError(400, 'No audio recorded.');
        if (audio.length > MAX_UPLOAD) throw new ApiError(413, 'That recording is over 4 MB.');
        const meta = audioMeta(req.headers['content-type']);
        const transcript = await deps.transcribe(audio, meta.filename, meta.contentType, lang);
        if (user && supaConfig && token) await deps.recordUsage(token, supaConfig, 'transcription');
        return send(200, { transcript });
      }

      const body = await readJson(req);
      if (path === 'lesson') {
        // Allow extra length here; buildLesson trims it and tells the user.
        const input = text(body.text, MAX_SOURCE_CHARS * 20);
        const lang = language(body.language);
        const style = String(body.style);

        if (user && supaConfig && token) {
          await deps.assertDailyGenerationQuota(
            user.id,
            token,
            supaConfig,
            deps.dailyGenerationQuota,
          );
        } else if (supaConfig) {
          checkLimit(
            anonLessonHits,
            `ip:${ip}`,
            5,
            'Anonymous generation limit reached. Sign in for a higher daily allowance.',
          );
        }

        const lesson = await deps.buildLesson(input, lang, style);

        if (user && supaConfig && token && !lesson.demo) await deps.recordUsage(token, supaConfig, 'generation');
        return send(200, lesson);
      }
      if (path === 'translate') {
        const input = text(body.text, 6000);
        return send(200, { text: deps.isLive() ? await deps.translate(input, language(body.language)) : input });
      }
      if (path === 'speak') {
        const input = text(body.text, MAX_SPEAK_CHARS);
        const lang = language(body.language);
        return send(200, deps.isLive() ? { audio: await deps.speak(input, lang) } : { audio: null });
      }
      throw new ApiError(404, 'Not found.');
    } catch (e) {
      const known = e instanceof ApiError;
      if (!known) console.error('API error:', (e as Error).message);
      // Upstream auth/credit failures are our server's problem, not the visitor's.
      const status = known ? (e.upstream && [401, 402, 403].includes(e.status) ? 502 : e.status) : 500;
      send(status, { error: known ? e.message : 'Something went wrong. Try again.' });
    }
  };
}

export const handle = createHandler();
