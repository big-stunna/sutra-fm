# Sutra.fm

Turns a PDF, DOCX, PPTX, or pasted text into a spoken lesson with a transcript, takeaways, a 3-question quiz (with optional spoken answers), flashcards, and a social post, in English, Hindi, Gujarati, Tamil or Hinglish.

## Run
```bash
bun install
bun run dev        # http://localhost:3000, demo mode without a key
bun run test       # backend & logic tests against fake Sarvam/Supabase
```

## Go live (Sarvam AI)
```bash
cp .env.example .env   # then paste your key after SARVAM_API_KEY=
```
Restart `bun run dev`. On Vercel, add `SARVAM_API_KEY` under Project → Settings → Environment Variables and redeploy.

## Optional Supabase setup (accounts, database sync, and file storage)
Without Supabase env vars, Sutra.fm runs in local browser mode (localStorage + IndexedDB, demo sign-in, and "Try without an account").

To enable real accounts and cross-device sync:
1. Create a new project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** in your Supabase dashboard, run `supabase/migrations/0001_init.sql`, then `supabase/migrations/0002_social.sql`, and then `supabase/migrations/0003_academic.sql`.
   - `0001_init.sql` creates `profiles`, `lessons`, `notes`, `flashcard_reviews`, `activity`, `quiz_attempts`, and `usage_records` with owner-only Row Level Security, the `handle_new_user` sign-up trigger, the private `user-files` storage bucket, and `delete_my_account()`.
   - `0002_social.sql` adds `public_profiles` (without email), `publications` (with private/unlisted/public RLS and slug lookup RPC), `follows`, `publication_reactions`, `publication_comments`, `publication_saves`, `collections`, `collection_items`, `reports`, and the `published-media` bucket.
   - `0003_academic.sql` adds `staff`, `verification_requests`, `institutions`, `institution_members`, `institution_resources`, `classrooms`, `classroom_members`, `classroom_resources`, `classroom_assignments`, `classroom_submissions`, `publication_events`, `copyright_complaints`, `moderation_appeals`, profile/collection/publication extensions, privacy-safe aggregate analytics, and spam rate limits.
   - To make yourself a moderator, run this one SQL statement in the Supabase SQL Editor (replacing the UUID with your `auth.users` id):
     ```sql
     insert into public.staff (user_id, role) values ('<YOUR-AUTH-USER-UUID>', 'moderator') on conflict (user_id) do update set role = 'moderator';
     ```
3. In **Project Settings → API**, copy your **Project URL** and **anon public key** into `.env`:
   ```bash
   VITE_SUPABASE_URL=https://your-project-ref.supabase.co
   VITE_SUPABASE_ANON_KEY=your-anon-key
   ```
4. (Optional for Vercel / standalone Node server) Also set `SUPABASE_URL` and `SUPABASE_ANON_KEY` (or `SUPABASE_SERVICE_ROLE_KEY`) on the server environment if `VITE_*` variables are not passed to server functions.
5. In **Authentication → URL Configuration**, add your app origin (e.g. `http://localhost:3000` and your production URL) to **Redirect URLs** so password reset links work.
6. Restart `bun run dev` (or redeploy on Vercel after adding the environment variables).

## Pipeline
```
PDF / DOCX / PPTX / paste ── read in the browser (no credits)
scanned PDF ──────────────── Sarvam Document AI
      → sarvam-105b (script, quiz, takeaways, posts)
      → Mayura (script translation)
      → Bulbul (MP3; v4-flash, v3 for Gujarati and Tamil)
      → Saaras v4 (/api/transcribe, optional spoken quiz answers in live mode)
```
All Sarvam calls are in `server/sarvam.ts`. The key stays on the server.

## Limits
- One document: the first 16,000 characters. Scans: 10 pages, 4 MB.
- Local mode (without Supabase) keeps lessons and audio in the browser; Supabase mode syncs lessons, notes, flashcards, quiz attempts, audio, and original uploads to your account.
- Signed-in users have a daily lesson generation quota recorded in `usage_records` (default 20/day); anonymous requests are subject to a stricter per-IP rate limit.
- Community posts and built-in library items are sample data.
