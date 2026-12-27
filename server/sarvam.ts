/** Every Sarvam call lives in this file. Server-side only. */
import { unzipSync, strFromU8 } from 'fflate';

const base = () => process.env.SARVAM_BASE_URL || 'https://api.sarvam.ai';
const key = () => (process.env.SARVAM_API_KEY || '').trim();

export const isLive = () => key().length > 0;

export class ApiError extends Error {
  constructor(public status: number, message: string, public upstream = false) {
    super(message);
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

function friendly(status: number, detail: string) {
  if (status === 401 || status === 403) return 'Sarvam rejected the API key. Check SARVAM_API_KEY.';
  if (status === 402) return 'The Sarvam account is out of credits.';
  if (status === 429) return 'Sarvam is rate limiting requests. Wait a minute and try again.';
  return `Sarvam request failed (${status}). ${detail}`.trim();
}

async function call(path: string, init: RequestInit = {}): Promise<any> {
  const headers = { 'api-subscription-key': key(), ...(init.headers as Record<string, string>) };
  for (let attempt = 0; ; attempt++) {
    let res: Response;
    try {
      res = await fetch(base() + path, { ...init, headers, signal: AbortSignal.timeout(120_000) });
    } catch {
      throw new ApiError(504, 'Could not reach Sarvam. Try again.', true);
    }
    if (res.ok) return res.json();
    // 429 and 503 mean the work was not done, so retrying cannot double-charge.
    if ((res.status === 429 || res.status === 503) && attempt < 2) {
      await sleep(1500 * (attempt + 1));
      continue;
    }
    const body: any = await res.json().catch(() => ({}));
    const detail = String(body?.error?.message ?? body?.message ?? body?.detail ?? '').slice(0, 300);
    throw new ApiError(res.status, friendly(res.status, detail), true);
  }
}

const json = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

export async function chat(system: string, user: string): Promise<string> {
  const data = await call(
    '/v2/chat/completions',
    json({
      model: 'sarvam-105b',
      messages: [
        { role: 'system', content: system },
        { role: 'user', content: user },
      ],
      response_format: { type: 'json_object' },
      reasoning_effort: 'low',
      max_tokens: 8000, // includes reasoning tokens
      temperature: 0.4,
    }),
  );
  return data?.choices?.[0]?.message?.content ?? '';
}

/** Split at sentence ends so each piece fits a documented per-request limit. */
export function chunkText(text: string, limit: number): string[] {
  const out: string[] = [];
  let current = '';
  for (const sentence of text.split(/(?<=[.!?।])\s+|\n+/).filter((s) => s.trim())) {
    let rest = sentence.trim();
    while (rest.length > limit) {
      const space = rest.lastIndexOf(' ', limit);
      const cut = space > 0 ? space : limit;
      if (current) out.push(current);
      current = '';
      out.push(rest.slice(0, cut));
      rest = rest.slice(cut).trim();
    }
    if (current && current.length + rest.length + 1 > limit) {
      out.push(current);
      current = rest;
    } else current = current ? `${current} ${rest}` : rest;
  }
  if (current) out.push(current);
  return out;
}

export const LANGUAGES = {
  English: 'en-IN',
  Hindi: 'hi-IN',
  Gujarati: 'gu-IN',
  Tamil: 'ta-IN',
  Hinglish: 'hi-IN',
} as const;
export type Language = keyof typeof LANGUAGES;

export async function translate(text: string, language: Language): Promise<string> {
  if (language === 'English') return text;
  const dialogue = parseDialogueLines(text);
  if (dialogue) {
    const out: string[] = [];
    for (const turn of dialogue) {
      const prefix = turn.speaker === 0 ? 'Host A' : 'Host B';
      const translated = await translateSingle(turn.text, language);
      out.push(`${prefix}: ${translated}`);
    }
    return out.join('\n');
  }
  return translateSingle(text, language);
}

async function translateSingle(text: string, language: Language): Promise<string> {
  const parts: string[] = [];
  for (const input of chunkText(text, 950)) {
    const data = await call(
      '/translate',
      json({
        input,
        source_language_code: 'en-IN',
        target_language_code: LANGUAGES[language],
        model: 'mayura:v1',
        mode: language === 'Hinglish' ? 'code-mixed' : 'modern-colloquial',
      }),
    );
    parts.push(data.translated_text);
  }
  return parts.join(' ');
}

const V4_SPEAKERS: Partial<Record<Language, string>> = {
  English: 'simran_en_customer',
  Hindi: 'ishita_hi_ads',
  Hinglish: 'ishita_hi_ads',
};

const V4_SECOND_SPEAKER = 'shubh_enhi_ads';

export interface DialogueLine {
  speaker: 0 | 1;
  text: string;
}

const HOST_A_RE = /^(?:Host\s*A|Speaker\s*1)\s*:\s*/i;
const HOST_B_RE = /^(?:Host\s*B|Speaker\s*2)\s*:\s*/i;

/** Parses alternating "Host A:" / "Host B:" lines; returns null if not a two-host script. */
export function parseDialogueLines(text: string): DialogueLine[] | null {
  const rawLines = text
    .split(/\r?\n+/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (rawLines.length < 2) return null;

  let taggedCount = 0;
  const parsed: DialogueLine[] = [];
  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i];
    if (HOST_A_RE.test(line)) {
      taggedCount++;
      const clean = line.replace(HOST_A_RE, '').trim();
      if (clean) parsed.push({ speaker: 0, text: clean });
    } else if (HOST_B_RE.test(line)) {
      taggedCount++;
      const clean = line.replace(HOST_B_RE, '').trim();
      if (clean) parsed.push({ speaker: 1, text: clean });
    } else {
      parsed.push({ speaker: (i % 2) as 0 | 1, text: line });
    }
  }
  return taggedCount >= 2 && parsed.length >= 2 ? parsed : null;
}

async function synthesizeSingle(text: string, language: Language, speakerSlot: 0 | 1 = 0): Promise<string> {
  const request = (model: string, speaker: string) =>
    call(
      '/text-to-speech',
      json({
        text,
        language_code: LANGUAGES[language],
        model,
        speaker,
        output_audio_codec: 'mp3',
        speech_sample_rate: 22050,
      }),
    );
  const v4 = speakerSlot === 1 && V4_SPEAKERS[language] ? V4_SECOND_SPEAKER : V4_SPEAKERS[language];
  // ponytail: no confirmed v4-flash persona for Gujarati/Tamil, so those use v3.
  let data: any;
  try {
    data = v4 ? await request('bulbul:v4-flash', v4) : await request('bulbul:v3', 'shubh');
  } catch (e) {
    if (!v4 || !(e instanceof ApiError) || e.status !== 400) throw e;
    data = await request('bulbul:v3', 'shubh');
  }
  const audio = data?.audios?.[0];
  if (!audio) throw new ApiError(502, 'Sarvam returned no audio.');
  return audio;
}

/** Returns base64 MP3 for up to 2500 characters. Alternates speakers for two-host scripts. */
export async function speak(text: string, language: Language): Promise<string> {
  const dialogue = parseDialogueLines(text);
  if (!dialogue) {
    return synthesizeSingle(text, language, 0);
  }
  const buffers: Buffer[] = [];
  for (const turn of dialogue) {
    for (const part of chunkText(turn.text, 2400)) {
      const b64 = await synthesizeSingle(part, language, turn.speaker);
      buffers.push(Buffer.from(b64, 'base64'));
    }
  }
  return Buffer.concat(buffers).toString('base64');
}

export async function startParse(file: Uint8Array, filename: string, language: Language): Promise<string> {
  const form = new FormData();
  form.append('file', new Blob([file as BlobPart], { type: 'application/pdf' }), filename);
  form.append('language', LANGUAGES[language]);
  form.append('output_format', 'md');
  const data = await call('/doc-ai/v1/job/parse', { method: 'POST', body: form });
  return data.job_id;
}

export async function parseStatus(jobId: string): Promise<{ state: 'running' | 'done' | 'failed'; text?: string }> {
  const id = encodeURIComponent(jobId);
  const data = await call(`/doc-ai/v1/job/${id}/status`);
  if (data.status === 'failed' || data.status === 'rejected') return { state: 'failed' };
  if (data.status !== 'completed' && data.status !== 'partially_completed') return { state: 'running' };
  const link = await call(`/doc-ai/v1/job/${id}/download-url`);
  const res = await fetch(link.url, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new ApiError(502, 'Could not download the parsed document.');
  const files = unzipSync(new Uint8Array(await res.arrayBuffer()));
  const text = Object.keys(files)
    .filter((name) => name.endsWith('.md'))
    .sort()
    .map((name) => strFromU8(files[name]))
    .join('\n\n')
    .trim();
  return { state: 'done', text };
}

export async function transcribe(
  audio: Uint8Array,
  filename: string,
  contentType: string,
  language: Language,
): Promise<string> {
  const form = new FormData();
  form.append('file', new Blob([audio as BlobPart], { type: contentType || 'audio/webm' }), filename || 'answer.webm');
  form.append('model', 'saaras:v4');
  form.append('mode', 'transcribe');
  form.append('language_code', LANGUAGES[language]);
  const data = await call('/speech-to-text', { method: 'POST', body: form });
  return typeof data?.transcript === 'string' ? data.transcript.trim() : '';
}
