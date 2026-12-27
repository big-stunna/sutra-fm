import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer, type Server } from 'node:http';
import { handle, createHandler } from '../server/app.js';
import {
  assertDailyGenerationQuota,
  verifySupabaseUser,
  recordUsage,
} from '../server/supabase.js';
import { matchTranscriptToOption } from '../src/lib/quizVoice.js';

const listen = (s: Server) =>
  new Promise<string>((r) => s.listen(0, () => r(`http://127.0.0.1:${(s.address() as any).port}`)));

// --- 1. Spoken quiz transcript matcher tests ---

test('matchTranscriptToOption matches letters, numbers, and word overlap', () => {
  const options = [
    'Attention residue stays tied to the previous task.',
    'Short breaks erase all working memory.',
    'Notifications double deep reading speed.',
  ];

  assert.deepEqual(matchTranscriptToOption('Option B', options), { matchedIndex: 1, reason: 'letter' });
  assert.deepEqual(matchTranscriptToOption('c', options), { matchedIndex: 2, reason: 'letter' });
  assert.deepEqual(matchTranscriptToOption('answer A.', options), { matchedIndex: 0, reason: 'letter' });
  assert.deepEqual(matchTranscriptToOption('Option D', options), { matchedIndex: null, reason: null });

  assert.deepEqual(matchTranscriptToOption('2', options), { matchedIndex: 1, reason: 'number' });
  assert.deepEqual(matchTranscriptToOption('the third one', options), { matchedIndex: 2, reason: 'number' });
  assert.deepEqual(matchTranscriptToOption('first', options), { matchedIndex: 0, reason: 'number' });

  assert.deepEqual(matchTranscriptToOption('attention residue previous task', options), {
    matchedIndex: 0,
    reason: 'overlap',
  });
  assert.deepEqual(matchTranscriptToOption('erase working memory', options), {
    matchedIndex: 1,
    reason: 'overlap',
  });
  assert.deepEqual(matchTranscriptToOption('', options), { matchedIndex: null, reason: null });
  assert.deepEqual(matchTranscriptToOption('completely unrelated words', options), {
    matchedIndex: null,
    reason: null,
  });
});

// --- 2. /api/transcribe tests against fake Sarvam ---

test('/api/transcribe sends multipart saaras:v4 request and handles missing transcript', async () => {
  const sttRequests: { bodyText: string; apiKey: string | undefined }[] = [];
  let sttResponse: unknown = { transcript: 'Option B' };

  const fakeSarvam = createServer(async (req, res) => {
    const chunks: Buffer[] = [];
    for await (const c of req) chunks.push(c);
    const bodyText = Buffer.concat(chunks).toString('latin1');
    if (req.url === '/speech-to-text') {
      sttRequests.push({ bodyText, apiKey: req.headers['api-subscription-key'] as string | undefined });
      res.statusCode = 200;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(sttResponse));
      return;
    }
    res.statusCode = 404;
    res.end('{}');
  });

  const fakeUrl = await listen(fakeSarvam);
  const app = createServer((q, s) => void handle(q, s));
  const appUrl = await listen(app);

  const prevBase = process.env.SARVAM_BASE_URL;
  const prevKey = process.env.SARVAM_API_KEY;
  process.env.SARVAM_BASE_URL = fakeUrl;
  process.env.SARVAM_API_KEY = 'test-key';

  try {
    const okRes = await fetch(`${appUrl}/api/transcribe?language=Hindi`, {
      method: 'POST',
      headers: { 'Content-Type': 'audio/webm' },
      body: Buffer.from('fake-webm-audio-bytes'),
    });
    assert.equal(okRes.status, 200);
    assert.deepEqual(await okRes.json(), { transcript: 'Option B' });

    assert.equal(sttRequests.length, 1);
    assert.equal(sttRequests[0].apiKey, 'test-key');
    assert.match(sttRequests[0].bodyText, /name="file"/);
    assert.match(sttRequests[0].bodyText, /name="model"\r\n\r\nsaaras:v4/);
    assert.match(sttRequests[0].bodyText, /name="mode"\r\n\r\ntranscribe/);
    assert.match(sttRequests[0].bodyText, /name="language_code"\r\n\r\nhi-IN/);

    // Missing transcript field returns empty string instead of crashing
    sttResponse = { request_id: 'req-missing' };
    const missingRes = await fetch(`${appUrl}/api/transcribe?language=English`, {
      method: 'POST',
      headers: { 'Content-Type': 'audio/webm' },
      body: Buffer.from('fake-webm-audio-bytes'),
    });
    assert.equal(missingRes.status, 200);
    assert.deepEqual(await missingRes.json(), { transcript: '' });

    // Empty body rejected before calling Sarvam
    const emptyRes = await fetch(`${appUrl}/api/transcribe?language=English`, {
      method: 'POST',
      headers: { 'Content-Type': 'audio/webm' },
      body: Buffer.alloc(0),
    });
    assert.equal(emptyRes.status, 400);

    // Demo mode rejects /api/transcribe cleanly
    process.env.SARVAM_API_KEY = '';
    const demoRes = await fetch(`${appUrl}/api/transcribe?language=English`, {
      method: 'POST',
      headers: { 'Content-Type': 'audio/webm' },
      body: Buffer.from('fake-webm-audio-bytes'),
    });
    assert.equal(demoRes.status, 400);
  } finally {
    process.env.SARVAM_BASE_URL = prevBase ?? '';
    process.env.SARVAM_API_KEY = prevKey ?? '';
    fakeSarvam.close();
    app.close();
  }
});

// --- 3. Supabase auth verification, daily quota in usage_records, and stricter anonymous limit ---

describeSupabaseSuite();

function describeSupabaseSuite() {
  let fakeSupa: Server;
  let supaUrl = '';
  const usageStore = new Map<string, { generations_count: number; transcriptions_count: number }>();

  before(async () => {
    fakeSupa = createServer(async (req, res) => {
      const chunks: Buffer[] = [];
      for await (const c of req) chunks.push(c);
      const raw = Buffer.concat(chunks).toString('utf8');
      const send = (s: number, b: unknown) => {
        res.statusCode = s;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(b));
      };

      const url = new URL(req.url ?? '/', 'http://supa');
      if (url.pathname === '/auth/v1/user') {
        const auth = req.headers.authorization;
        if (auth === 'Bearer valid-token-1') {
          return send(200, { id: 'user-1', email: 'learner@example.com' });
        }
        return send(401, { error: 'invalid_token' });
      }

      if (url.pathname === '/rest/v1/usage_records') {
        if (req.method === 'GET') {
          const userParam = url.searchParams.get('user_id') ?? '';
          const uid = userParam.replace(/^eq\./, '');
          const row = usageStore.get(uid);
          return send(200, row ? [row] : []);
        }
        return send(403, {}); // users have no direct write access
      }

      if (url.pathname === '/rest/v1/rpc/record_usage') {
        assert.equal(req.headers.authorization, 'Bearer valid-token-1');
        const { kind } = JSON.parse(raw);
        const row = usageStore.get('user-1') ?? { generations_count: 0, transcriptions_count: 0 };
        if (kind === 'generation') row.generations_count++;
        else row.transcriptions_count++;
        usageStore.set('user-1', row);
        res.statusCode = 204;
        res.end();
        return;
      }

      return send(404, {});
    });
    supaUrl = await listen(fakeSupa);
  });

  after(() => {
    fakeSupa.close();
  });

  test('verifySupabaseUser + usage_records quota enforcement', async () => {
    usageStore.clear();
    const config = { url: supaUrl, anonKey: 'anon-key', serviceKey: '' };

    const user = await verifySupabaseUser('valid-token-1', config);
    assert.equal(user.id, 'user-1');

    await assert.rejects(() => verifySupabaseUser('bad-token', config), (err: any) => err.status === 401);

    const initial = await assertDailyGenerationQuota('user-1', 'valid-token-1', config, 2, '2026-12-27');
    assert.equal(initial.generationsCount, 0);

    await recordUsage('valid-token-1', config, 'generation');
    await recordUsage('valid-token-1', config, 'generation');
    await assert.rejects(
      () => assertDailyGenerationQuota('user-1', 'valid-token-1', config, 2, '2026-12-27'),
      (err: any) => err.status === 429,
    );
  });

  test('server handler enforces Bearer verification, daily user quota, and stricter anonymous limit', async () => {
    usageStore.clear();
    const config = { url: supaUrl, anonKey: 'anon-key', serviceKey: '' };
    const customHandle = createHandler({
      isLive: () => true,
      getSupabaseConfig: () => config,
      dailyGenerationQuota: 2,
      buildLesson: async (source) => ({
        title: 'Test',
        script: source.slice(0, 40),
        takeaways: ['a'],
        quiz: [
          { question: 'q1', options: ['a', 'b'], correctIndex: 0, explanation: 'e' },
          { question: 'q2', options: ['a', 'b'], correctIndex: 0, explanation: 'e' },
          { question: 'q3', options: ['a', 'b'], correctIndex: 0, explanation: 'e' },
        ],
        linkedin: 'li',
        x: 'x',
        truncated: false,
        demo: false,
      }),
    });

    const srv = createServer((q, s) => void customHandle(q, s));
    const srvUrl = await listen(srv);

    try {
      // Status reflects Supabase enabled
      const st = await (await fetch(`${srvUrl}/api/status`)).json();
      assert.equal(st.supabase, true);

      // Invalid Bearer token returns 401 (not 502)
      const badAuth = await fetch(`${srvUrl}/api/lesson`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer expired-token' },
        body: JSON.stringify({ text: 'Hello world notes.', language: 'English', style: 'Concise Briefing' }),
      });
      assert.equal(badAuth.status, 401);

      // Signed-in user can generate up to dailyGenerationQuota (2), 3rd returns 429
      for (let i = 0; i < 2; i++) {
        const res = await fetch(`${srvUrl}/api/lesson`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-token-1' },
          body: JSON.stringify({ text: 'Hello world notes.', language: 'English', style: 'Concise Briefing' }),
        });
        assert.equal(res.status, 200);
      }
      assert.equal(usageStore.get('user-1')?.generations_count, 2);

      const third = await fetch(`${srvUrl}/api/lesson`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-token-1' },
        body: JSON.stringify({ text: 'Hello world notes.', language: 'English', style: 'Concise Briefing' }),
      });
      assert.equal(third.status, 429);

      // Anonymous IP rate limit is stricter (5 lessons per IP window when Supabase is configured)
      for (let i = 0; i < 5; i++) {
        const anonOk = await fetch(`${srvUrl}/api/lesson`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.42' },
          body: JSON.stringify({ text: 'Hello world notes.', language: 'English', style: 'Concise Briefing' }),
        });
        assert.equal(anonOk.status, 200);
      }
      const anonBlocked = await fetch(`${srvUrl}/api/lesson`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-forwarded-for': '198.51.100.42' },
        body: JSON.stringify({ text: 'Hello world notes.', language: 'English', style: 'Concise Briefing' }),
      });
      assert.equal(anonBlocked.status, 429);
    } finally {
      srv.close();
    }
  });
}
