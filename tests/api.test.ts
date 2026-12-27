/** Runs the real client against a fake Sarvam that enforces the documented request shapes. */
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import { zipSync, strToU8 } from 'fflate';
import { handle } from '../server/app.js';
import { chunkText } from '../server/sarvam.js';

const LESSON = {
  title: 'Paging', script_english: 'Paging splits memory into frames. '.repeat(60),
  takeaways: ['a', 'b', 'c'],
  quiz: [0, 1, 2].map((i) => ({ question: `q${i}`, options: ['w', 'x', 'y', 'z'], correctIndex: i, explanation: 'e' })),
  linkedin: 'li', x: 'x',
};
const calls: string[] = [];
const ttsCalls: { text: string; speaker: string; model: string; language_code: string }[] = [];
let fail: number | null = null;
let fake: Server, app: Server, url = '', fakeUrl = '';

const listen = (s: Server) => new Promise<string>((r) => s.listen(0, () => r(`http://127.0.0.1:${(s.address() as any).port}`)));

before(async () => {
  fake = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c);
    const raw = Buffer.concat(chunks).toString('latin1');
    const send = (s: number, b: unknown) => { res.statusCode = s; res.end(JSON.stringify(b)); };
    const path = req.url!;
    calls.push(path);
    if (path === '/dl') {
      return res.end(Buffer.from(zipSync({ 'document.md': strToU8('# Parsed text'), 'manifest.json': strToU8('{}') })));
    }
    if (req.headers['api-subscription-key'] !== 'test-key') return send(403, {});
    if (fail) return send(fail, { error: { message: 'nope' } });
    const b = req.headers['content-type']?.includes('json') ? JSON.parse(Buffer.concat(chunks).toString()) : null;
    if (path === '/v2/chat/completions') {
      assert.equal(b.model, 'sarvam-105b');
      return send(200, { choices: [{ message: { content: '```json\n' + JSON.stringify(LESSON) + '\n```' } }] });
    }
    if (path === '/translate') {
      assert.ok(b.input.length <= 1000, 'mayura limit');
      assert.equal(b.source_language_code, 'en-IN');
      assert.equal(b.model, 'mayura:v1');
      return send(200, { translated_text: `HI(${b.input.length})` });
    }
    if (path === '/text-to-speech') {
      assert.ok(b.text.length <= 2500 && b.language_code && b.speaker);
      ttsCalls.push({ text: b.text, speaker: b.speaker, model: b.model, language_code: b.language_code });
      if (b.model === 'bulbul:v4-flash' && b.speaker === 'shubh') return send(400, {});
      return send(200, { request_id: 'r', audios: [Buffer.from(b.model).toString('base64')] });
    }
    if (path === '/doc-ai/v1/job/parse') {
      assert.match(raw, /name="file"/);
      assert.match(raw, /name="language"\r\n\r\nhi-IN/);
      assert.match(raw, /name="output_format"\r\n\r\nmd/);
      return send(200, { job_id: 'job1', status: 'pending' });
    }
    if (path === '/doc-ai/v1/job/job1/status') return send(200, { status: 'completed' });
    if (path === '/doc-ai/v1/job/job1/download-url') return send(200, { url: `${fakeUrl}/dl` });
    send(404, {});
  });
  fakeUrl = await listen(fake);
  app = createServer((q, s) => void handle(q, s));
  url = await listen(app);
  process.env.SARVAM_BASE_URL = fakeUrl;
  process.env.SARVAM_API_KEY = 'test-key';
});
after(() => { fake.close(); app.close(); });

const post = async (path: string, body: unknown, type = 'application/json') => {
  const res = await fetch(url + path, { method: 'POST', headers: { 'Content-Type': type }, body: (type === 'application/json' ? JSON.stringify(body) : body) as BodyInit });
  return { status: res.status, body: (await res.json()) as any };
};

test('chunks respect the limit and lose nothing', () => {
  const text = 'One two three. '.repeat(200) + 'x'.repeat(2000);
  const parts = chunkText(text, 950);
  assert.ok(parts.every((p) => p.length <= 950));
  assert.equal(parts.join('').replace(/\s/g, ''), text.replace(/\s/g, ''));
});

test('lesson: one chat call, script translated in pieces', async () => {
  calls.length = 0;
  const { status, body } = await post('/api/lesson', { text: 'Paging notes', language: 'Hindi', style: 'Concise Briefing' });
  assert.equal(status, 200);
  assert.equal(body.demo, false);
  assert.equal(body.quiz.length, 3);
  assert.match(body.script, /^HI\(/);
  assert.equal(calls.filter((c) => c === '/v2/chat/completions').length, 1);
  assert.ok(calls.filter((c) => c === '/translate').length >= 2);
});

test('speak: v4-flash for Hindi, v3 for Gujarati', async () => {
  const model = async (language: string) =>
    Buffer.from((await post('/api/speak', { text: 'hello', language })).body.audio, 'base64').toString();
  assert.equal(await model('Hindi'), 'bulbul:v4-flash');
  assert.equal(await model('Gujarati'), 'bulbul:v3');
});

test('scanned PDF: start, poll, unzip markdown', async () => {
  const start = await post('/api/parse?language=Hindi', Buffer.from('%PDF-1.4 x'), 'application/pdf');
  assert.equal(start.body.jobId, 'job1');
  const status = await (await fetch(`${url}/api/parse/job1`)).json();
  assert.deepEqual(status, { state: 'done', text: '# Parsed text' });
});

test('Vercel rewrite form of the path works', async () => {
  assert.deepEqual(await (await fetch(`${url}/api?path=status`)).json(), { live: true });
});

test('bad input is rejected before any credit is spent', async () => {
  calls.length = 0;
  assert.equal((await post('/api/speak', { text: 'x'.repeat(2501), language: 'Hindi' })).status, 413);
  assert.equal((await post('/api/lesson', { text: 'a', language: 'constructor' })).status, 400);
  assert.equal((await post('/api/parse?language=Hindi', Buffer.from('not a pdf'), 'application/pdf')).status, 400);
  assert.equal((await post('/api/parse?language=Hindi', Buffer.alloc(5 * 1024 * 1024), 'application/pdf')).status, 413);
  assert.equal(calls.length, 0);
});

test('provider errors become readable and never leak the key', async () => {
  for (const [code, words] of [[402, /out of credits/], [403, /rejected the API key/]] as const) {
    fail = code;
    const { status, body } = await post('/api/speak', { text: 'hi', language: 'English' });
    assert.equal(status, 502);
    assert.match(body.error, words);
    assert.doesNotMatch(body.error, /test-key/);
  }
  fail = null;
});

test('two-host speak alternates simran/ishita and shubh_enhi_ads on bulbul:v4-flash', async () => {
  ttsCalls.length = 0;
  const script = 'Host A: Welcome to the session.\nHost B: Thanks for tuning in today.';
  const en = await post('/api/speak', { text: script, language: 'English' });
  assert.equal(en.status, 200);
  assert.ok(en.body.audio);
  assert.deepEqual(
    ttsCalls.map((c) => ({ speaker: c.speaker, model: c.model, text: c.text })),
    [
      { speaker: 'simran_en_customer', model: 'bulbul:v4-flash', text: 'Welcome to the session.' },
      { speaker: 'shubh_enhi_ads', model: 'bulbul:v4-flash', text: 'Thanks for tuning in today.' },
    ],
  );

  ttsCalls.length = 0;
  const hi = await post('/api/speak', { text: script, language: 'Hindi' });
  assert.equal(hi.status, 200);
  assert.deepEqual(
    ttsCalls.map((c) => c.speaker),
    ['ishita_hi_ads', 'shubh_enhi_ads'],
  );
});

test('translate preserves Host A / Host B dialogue lines', async () => {
  const { status, body } = await post('/api/translate', {
    text: 'Host A: First point.\nHost B: Second point.',
    language: 'Hindi',
  });
  assert.equal(status, 200);
  assert.match(body.text, /^Host A: HI\(\d+\)\nHost B: HI\(\d+\)$/);
});

test('demo mode works with no key and calls nothing', async () => {
  process.env.SARVAM_API_KEY = '';
  calls.length = 0;
  const lesson = await post('/api/lesson', { text: 'Memory paging splits memory into frames of equal size. '.repeat(5), language: 'Tamil' });
  assert.equal(lesson.body.demo, true);
  assert.equal(lesson.body.quiz.length, 3);
  const twoHost = await post('/api/lesson', {
    text: 'First concept explains paging frames. Second concept covers page tables in detail.'.repeat(3),
    language: 'English',
    style: 'Two-Host Conversation',
  });
  assert.equal(twoHost.body.demo, true);
  assert.match(twoHost.body.script, /^Host A: /);
  assert.match(twoHost.body.script, /\nHost B: /);
  assert.equal((await post('/api/speak', { text: 'hi', language: 'Tamil' })).body.audio, null);
  assert.equal(calls.length, 0);
});
