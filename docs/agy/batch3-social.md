Batch 3: real publishing and social features on Supabase. Read supabase/migrations/0001_init.sql and src/lib/sync.ts first.
Without Supabase the existing community screens stay as a clearly labelled local preview.
1. supabase/migrations/0002_social.sql: public profile fields (username, bio, interests), publications (snapshot of a lesson; visibility private/unlisted/public; permissions: listen, download original, comments, save), follows, reactions, comments, saves, collections and items, reports. RLS enforces visibility; unlisted never appears in listings (fetch by slug through a security definer function). Other users can never read the owner's lessons table or original file unless download was granted. Do not expose email addresses.
2. Publish from a lesson; edit visibility and unpublish.
3. Public page /p/:slug (no sign-in needed): title, author, source, AI-generated label, player if permitted, transcript, takeaways, quiz, save and share. Share links use window.location.origin.
4. Public profile /u/:username, follow/unfollow, comments with replies, appreciate, save, community feed (For you, Following, Recent) with real data, search, collections.
5. Milestone cards: draw to canvas, download PNG, share to LinkedIn/X/WhatsApp; never include private scores without consent.
6. Report a publication, comment or user.
