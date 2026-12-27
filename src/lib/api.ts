import type { SupportedLanguage } from '../data/demoExperiences';
import { getAccessToken } from './supabase';

export interface LessonResponse {
  title: string;
  script: string;
  takeaways: string[];
  quiz: { question: string; options: string[]; correctIndex: number; explanation: string }[];
  linkedin: string;
  x: string;
  truncated: boolean;
  demo: boolean;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const token = await getAccessToken().catch(() => null);
  const headers = new Headers(init?.headers);
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  let res: Response;
  try {
    res = await fetch(`/api/${path}`, { ...init, headers });
  } catch (e) {
    if (init?.signal?.aborted) throw e;
    throw new Error('Could not reach the server. Check your connection and try again.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error ?? `The server returned an error (${res.status}).`);
  return data as T;
}

const post = <T,>(path: string, body: unknown, signal?: AbortSignal) =>
  request<T>(path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal });

export const getStatus = () => request<{ live: boolean; supabase?: boolean }>('status');

export const createLesson = (text: string, language: SupportedLanguage, style: string, signal?: AbortSignal) =>
  post<LessonResponse>('lesson', { text, language, style }, signal);

export const translateText = async (text: string, language: SupportedLanguage) =>
  (await post<{ text: string }>('translate', { text, language })).text;

export const transcribeAnswer = async (
  audio: Blob,
  language: SupportedLanguage,
  signal?: AbortSignal,
): Promise<string> => {
  const res = await request<{ transcript?: string }>(`transcribe?language=${encodeURIComponent(language)}`, {
    method: 'POST',
    headers: { 'Content-Type': audio.type || 'audio/webm' },
    body: audio,
    signal,
  });
  return typeof res.transcript === 'string' ? res.transcript.trim() : '';
};

export async function parseScanned(file: File, language: SupportedLanguage, signal?: AbortSignal): Promise<string> {
  const { jobId } = await request<{ jobId: string }>(`parse?language=${language}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/pdf' },
    body: file,
    signal,
  });
  for (let i = 0; i < 80; i++) {
    await new Promise((r) => setTimeout(r, 3000));
    signal?.throwIfAborted();
    const status = await request<{ state: string; text?: string }>(`parse/${jobId}`, { signal });
    if (status.state === 'failed') throw new Error('The document could not be read. Try a clearer scan.');
    if (status.state === 'done') return status.text ?? '';
  }
  throw new Error('Reading the document took too long. Try fewer pages.');
}

/** Short tone used as stand-in audio when no key is configured. */
function placeholderTone(): Blob {
  const rate = 8000;
  const samples = rate * 8;
  const view = new DataView(new ArrayBuffer(44 + samples * 2));
  const tag = (at: number, s: string) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
  tag(0, 'RIFF');
  view.setUint32(4, 36 + samples * 2, true);
  tag(8, 'WAVEfmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, rate, true);
  view.setUint32(28, rate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  tag(36, 'data');
  view.setUint32(40, samples * 2, true);
  for (let i = 0; i < samples; i++) {
    const fade = i % rate < rate / 4 ? Math.sin((Math.PI * (i % rate)) / (rate / 4)) : 0;
    view.setInt16(44 + i * 2, Math.sin((2 * Math.PI * 440 * i) / rate) * fade * 4000, true);
  }
  return new Blob([view.buffer], { type: 'audio/wav' });
}

/** Splits text into <=1500-char chunks, keeping Host A/B dialogue lines intact. */
function chunkForSpeak(text: string): string[] {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  if (lines.length > 1 && lines.some((l) => /^(?:Host\s*[AB]|Speaker\s*[12])\s*:/i.test(l))) {
    const chunks: string[] = [];
    let current = '';
    for (const line of lines) {
      if (line.length > 1500) {
        if (current) {
          chunks.push(current);
          current = '';
        }
        const sub = line.match(/[\s\S]{1,1500}(?:\s|$)|[\s\S]{1,1500}/g) ?? [];
        chunks.push(...sub);
      } else if (current && current.length + line.length + 1 > 1500) {
        chunks.push(current);
        current = line;
      } else {
        current = current ? `${current}\n${line}` : line;
      }
    }
    if (current) chunks.push(current);
    return chunks;
  }
  return text.match(/[\s\S]{1,1500}(?:\s|$)|[\s\S]{1,1500}/g) ?? [];
}

export async function synthesize(text: string, language: SupportedLanguage, signal?: AbortSignal): Promise<Blob> {
  const parts: BlobPart[] = [];
  // Small pieces keep each response under serverless size limits.
  const pieces = chunkForSpeak(text);
  for (const piece of pieces) {
    const { audio } = await post<{ audio: string | null }>('speak', { text: piece, language }, signal);
    if (!audio) return placeholderTone();
    parts.push(Uint8Array.from(atob(audio), (c) => c.charCodeAt(0)));
  }
  return new Blob(parts, { type: 'audio/mpeg' });
}
