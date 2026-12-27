/** One handler for local dev (Vite middleware) and Vercel (api/index.ts). */
import type { IncomingMessage, ServerResponse } from 'node:http';
import { buildLesson, MAX_SOURCE_CHARS } from './lesson.js';
import { ApiError, LANGUAGES, isLive, parseStatus, speak, startParse, translate, type Language } from './sarvam.js';

const MAX_UPLOAD = 4 * 1024 * 1024; // Vercel caps request bodies at about 4.5 MB
const MAX_SPEAK_CHARS = 2500;

// ponytail: per-instance memory limit, enough to stop one visitor looping; use a shared store for real quotas.
const hits = new Map<string, number[]>();
function rateLimit(req: IncomingMessage) {
  const ip = String(req.headers['x-forwarded-for'] ?? req.socket.remoteAddress ?? '').split(',')[0];
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 600_000);
  if (recent.length >= 60) throw new ApiError(429, 'Too many requests. Try again in a few minutes.');
  hits.set(ip, [...recent, now]);
}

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

export async function handle(req: IncomingMessage, res: ServerResponse) {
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

    if (req.method === 'GET' && path === 'status') return send(200, { live: isLive() });
    if (req.method === 'GET' && path.startsWith('parse/') && isLive()) {
      return send(200, await parseStatus(path.slice('parse/'.length)));
    }
    if (req.method !== 'POST') throw new ApiError(404, 'Not found.');
    rateLimit(req);

    if (path === 'parse') {
      if (!isLive()) throw new ApiError(400, 'Scanned documents need a Sarvam key. Use a text PDF or paste text in demo mode.');
      const file = await readBody(req);
      if (file.length > MAX_UPLOAD) throw new ApiError(413, 'That file is over 4 MB.');
      if (file.subarray(0, 5).toString() !== '%PDF-') throw new ApiError(400, 'That is not a PDF file.');
      return send(200, { jobId: await startParse(file, 'document.pdf', language(url.searchParams.get('language'))) });
    }
    const body = await readJson(req);
    if (path === 'lesson') {
      // Allow extra length here; buildLesson trims it and tells the user.
      return send(200, await buildLesson(text(body.text, MAX_SOURCE_CHARS * 20), language(body.language), String(body.style)));
    }
    if (path === 'translate') {
      const input = text(body.text, 6000);
      return send(200, { text: isLive() ? await translate(input, language(body.language)) : input });
    }
    if (path === 'speak') {
      const input = text(body.text, MAX_SPEAK_CHARS);
      const lang = language(body.language);
      return send(200, isLive() ? { audio: await speak(input, lang) } : { audio: null });
    }
    throw new ApiError(404, 'Not found.');
  } catch (e) {
    const known = e instanceof ApiError;
    if (!known) console.error('API error:', (e as Error).message);
    // Upstream auth/credit failures are our server's problem, not the visitor's.
    const status = known ? ([401, 402, 403].includes(e.status) ? 502 : e.status) : 500;
    send(status, { error: known ? e.message : 'Something went wrong. Try again.' });
  }
}
