# Sutra.fm

Turns a PDF or pasted text into a spoken lesson with a transcript, takeaways, a 3-question quiz and a social post, in English, Hindi, Gujarati, Tamil or Hinglish.

## Run
```bash
bun install
bun run dev        # http://localhost:3000, demo mode without a key
bun run test       # backend tests against a fake Sarvam
```

## Go live
```bash
cp .env.example .env   # then paste your key after SARVAM_API_KEY=
```
Restart `bun run dev`. On Vercel, add `SARVAM_API_KEY` under Project → Settings → Environment Variables and redeploy.

## Pipeline
```
text PDF / paste ── read in the browser (no credits)
scanned PDF ─────── Sarvam Document AI
      → sarvam-105b (script, quiz, takeaways, posts)
      → Mayura (script translation)
      → Bulbul (MP3; v4-flash, v3 for Gujarati and Tamil)
```
All Sarvam calls are in `server/sarvam.ts`. The key stays on the server.

## Limits
- One document: the first 16,000 characters. Scans: 10 pages, 4 MB.
- Lessons are stored in the browser, not in an account. Sign-in is a demo.
- XP, streaks, weekly charts and the built-in library are sample data.
- The rate limit is per server instance, not a spending cap.
