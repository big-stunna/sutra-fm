Batch 4: academic, classroom, institution, research and moderation features (vision doc sections 2.3-2.5, 3, 7, 8, 14).
Read supabase/migrations/0001_init.sql, 0002_social.sql and the batch 3 code first. Extend those tables; do not duplicate them.
Without Supabase every screen here is either a clearly labelled local preview or says it needs an account. No invented people, papers or numbers.

1. supabase/migrations/0003_academic.sql, with RLS on every table:
   - role (student, learner, professor, researcher), professional profile fields, verification_requests (evidence link and note).
   - Users can never set their own verified flag, moderator role or institution-verified status. These change only through security definer functions that check a `staff` table which has no user write policy. Document the one SQL statement the owner runs to make themselves a moderator.
2. Professional profile on /u/:username (designation, institution, department, specialisation, publications, courses). "Verified" badge only after moderator approval; otherwise affiliation is labelled "self-reported".
3. Professional dashboard: overview, publications, research, courses (ordered collections), classrooms, analytics, profile.
4. Analytics: views, unique listeners, listening completion, quiz attempts, average score, saves, shares. Record events through a rate-limited security definer function. The owner reads aggregates only, never who did what. Show nothing for averages with fewer than 5 people.
5. Classrooms: create, join by code, resources, assignments (a publication, optional due date, quiz), submissions, class progress. Before joining, state plainly that the teacher will see the student's assignment completion and scores. Students can leave. Codes are not listable.
6. Institutions: page with departments, members, resource library. Membership needs approval by the institution admin; institution verification needs a moderator.
7. Research and resources page: publications of type research/paper with authors, abstract, year, subject, institution, language, keywords, source link and access note. Search and filter on those. Related items by shared subject/keywords. "Add to my learning": save the reference; generate a lesson only from text the user provides or that the author allowed to download; restricted papers keep citation and link only.
8. Moderation: copyright complaint form (also usable signed out), moderator queue for reports and complaints, remove content, suspend account (enforced in RLS), appeal by the affected user, simple spam limits (rate limit on publish and comment).
9. Gaps from the vision doc: check each and add what is missing after batches 1-3: publication type, category and language; feed tabs (For you, Following, Research, Study Notes, Podcasts, Milestones, Trending, Recent); collection cover, subject, visibility, ordering and share URL; profile visibility and learning-activity visibility settings; player speed, seek, chapters, resume, bookmarks, background playback (Media Session API); favourites and completed filters in the library.
   - Audio file upload as study material: transcribe with the existing transcribe function, within its current limits; state the limit in the UI. External links: save as a reference only, do not fetch them.
10. Do not add direct messaging or collaborative collections (the vision doc defers them).
