Batch 1: learning features, all local (accounts come in batch 2).
1. DOCX and PPTX upload: extract text in src/lib/extract.ts with fflate + DOMParser (word/document.xml; ppt/slides/slideN.xml in numeric order). Cap decompressed size.
2. Personal notes per lesson (add, edit, delete) in the player.
3. Delete an uploaded lesson (with its IndexedDB audio and notes) and "delete all my data" in Settings, with in-app confirmation (no window.confirm).
4. Transcript chapters and highlighting by playback position (estimate by character share); click to seek.
5. Flashcards from takeaways and quiz (no extra API call) with Leitner-box spaced repetition stored locally.
6. Real progress: XP, level, streak, weekly activity, achievements and daily quests computed from the user's own activity. New users start at zero with good empty states. Remove seeded fake stats and activity. The built-in library stays, labelled "Sample".
7. Knowledge map built from the user's own lessons (category -> lesson -> takeaway), list view on mobile.
8. Label any non-functional landing page player or demo as an illustration.
9. In src/data/communityData.ts replace real institution names (IISc, NCBS, IIT, etc.) with obviously fictional ones.
10. Two-host conversation style: script lines alternate between two speakers; server synthesizes each with a different voice (speakers: simran_en_customer or ishita_hi_ads for one, shubh_enhi_ads for the other on bulbul:v4-flash).
