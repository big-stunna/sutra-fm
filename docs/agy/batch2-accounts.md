Batch 2: accounts, database, storage (Supabase), plus spoken quiz answers.
Supabase is optional: it is on only when VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY exist. Without them the app behaves exactly as now (local mode, demo sign-in). Add both names, empty, to .env.example.
1. supabase/migrations/0001_init.sql: profiles, lessons (jsonb content), notes, flashcard_reviews, activity, quiz_attempts, usage_records; a private storage bucket "user-files" with per-user folder policies for audio and original uploads. Row level security on every table, owner-only. A trigger creates the profile on sign-up. A security definer function delete_my_account().
2. Real email/password sign-up, sign-in, sign-out, password reset and profile editing when configured. Remove the Google button unless it really calls Supabase OAuth.
3. The dashboard must stay usable without signing up ("try without an account").
4. Sync lessons, notes, progress, flashcards, quiz attempts, audio and original files; works on another device. Offer to import local lessons after first sign-in. Delete lesson and delete account remove the remote data and files.
5. Server: when Supabase is configured and a request carries a Bearer token, verify it against SUPABASE_URL /auth/v1/user and apply a per-user daily generation quota recorded in usage_records; anonymous requests keep the IP rate limit, stricter.
6. Creation shows real job status (stored on the lesson row) and a failed lesson can be retried without duplicating it.
7. Spoken quiz answers: a mic button on each question. New endpoint /api/transcribe calls POST https://api.sarvam.ai/speech-to-text, multipart fields file, model=saaras:v4, mode=transcribe, language_code; read the response field "transcript" (handle it missing). Match the transcript to an option (by number/letter or word overlap) and let the user confirm. Hidden in demo mode.
8. README: exact Supabase setup steps.
