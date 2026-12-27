import type { SupportedLanguage } from '../data/demoExperiences';
import type { KnowledgeCategory, LessonJobStatus, UniverseExperience } from '../data/learningUniverse';
import type { ActivityEntry, LessonNote } from '../context/LearningContext';
import type { FlashcardProgress } from './flashcards';
import { loadAudio, saveAudio } from './audioStore';
import type { DailyActivityStat, ProgressRecord } from './progress';
import { supabase } from './supabase';

const BUCKET = 'user-files';

export interface RemoteProfileSnapshot {
  fullName: string;
  username: string;
  bio: string;
  interests: string[];
  role: 'student' | 'learner' | 'professor' | 'researcher';
  designation: string;
  institution: string;
  department: string;
  specialisation: string;
  verified: boolean;
  profileVisibility: 'public' | 'members' | 'private';
  activityVisibility: 'public' | 'followers' | 'private';
  suspendedAt: string | null;
  suspendedReason: string | null;
  preferredLanguage: SupportedLanguage;
  dailyGoalMinutes: number;
  xp: number;
  languagesExplored: SupportedLanguage[];
  unlockedAchievementIds: string[];
  savedTakeawayIds: string[];
  rewardedTakeawayIds: string[];
  bookmarkedExperienceIds: string[];
  favouriteExperienceIds: string[];
  sampleRecords: Record<string, ProgressRecord>;
  dailyStats: Record<string, DailyActivityStat>;
}

export interface RemoteLearningBundle {
  profile: RemoteProfileSnapshot;
  lessons: UniverseExperience[];
  lessonRecords: Record<string, ProgressRecord>;
  notesByExperience: Record<string, LessonNote[]>;
  flashcards: Record<string, FlashcardProgress>;
  activityLog: ActivityEntry[];
}

function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]+/g, '_').slice(0, 80) || 'document';
}

function validLanguage(val: unknown): SupportedLanguage {
  const valid: SupportedLanguage[] = ['English', 'Hindi', 'Gujarati', 'Tamil', 'Hinglish'];
  return typeof val === 'string' && valid.includes(val as SupportedLanguage)
    ? (val as SupportedLanguage)
    : 'English';
}

function rowToExperience(row: any): UniverseExperience {
  const content = row.content && typeof row.content === 'object' ? row.content : {};
  const language = validLanguage(row.language);
  const transcripts =
    content.transcripts && typeof content.transcripts === 'object'
      ? {
          English: String(content.transcripts.English ?? ''),
          Hindi: String(content.transcripts.Hindi ?? ''),
          Gujarati: String(content.transcripts.Gujarati ?? ''),
          Tamil: String(content.transcripts.Tamil ?? ''),
          Hinglish: String(content.transcripts.Hinglish ?? ''),
        }
      : { English: '', Hindi: '', Gujarati: '', Tamil: '', Hinglish: '' };

  return {
    id: String(row.id),
    title: String(row.title ?? 'Untitled lesson'),
    sourceLabel: String(row.source_label ?? 'uploaded document'),
    description: String(content.description ?? ''),
    contentType: content.contentType ?? 'Study Notes',
    category: (row.category ?? 'General Knowledge') as KnowledgeCategory,
    language,
    durationSeconds: Number(content.durationSeconds ?? 120) || 120,
    durationLabel: String(content.durationLabel ?? '2:00'),
    lastAccessed: String(content.lastAccessed ?? 'Synced'),
    initialProgress: Number(row.progress ?? 0) || 0,
    coverVariant: content.coverVariant ?? 'notebook',
    coverAccent: String(content.coverAccent ?? '#3478F6'),
    takeaways: Array.isArray(content.takeaways) ? content.takeaways : [],
    transcripts,
    quiz: Array.isArray(content.quiz) ? content.quiz : [],
    socialPosts:
      content.socialPosts && typeof content.socialPosts === 'object'
        ? {
            linkedin: String(content.socialPosts.linkedin ?? ''),
            x: String(content.socialPosts.x ?? ''),
          }
        : { linkedin: '', x: '' },
    jobStatus: (row.job_status ?? 'ready') as LessonJobStatus,
    jobError: typeof row.job_error === 'string' ? row.job_error : undefined,
    jobStyle: typeof row.style === 'string' ? row.style : undefined,
    sourceText: typeof row.source_text === 'string' ? row.source_text : undefined,
    sourceFilePath: typeof row.source_file_path === 'string' ? row.source_file_path : undefined,
    sourceUrl: typeof content.sourceUrl === 'string' ? content.sourceUrl : undefined,
    isReferenceOnly: Boolean(content.isReferenceOnly),
    audioPaths: row.audio_paths && typeof row.audio_paths === 'object' ? row.audio_paths : {},
  };
}

function experienceToRow(userId: string, exp: UniverseExperience, rec?: ProgressRecord) {
  return {
    id: exp.id,
    user_id: userId,
    title: exp.title,
    language: exp.language,
    category: exp.category,
    style: exp.jobStyle ?? 'Concise Briefing',
    source_label: exp.sourceLabel,
    source_file_path: exp.sourceFilePath ?? null,
    source_text: exp.sourceText ? exp.sourceText.slice(0, 32_000) : null,
    audio_paths: exp.audioPaths ?? {},
    job_status: exp.jobStatus ?? 'ready',
    job_error: exp.jobError ?? null,
    content: {
      description: exp.description,
      contentType: exp.contentType,
      durationSeconds: exp.durationSeconds,
      durationLabel: exp.durationLabel,
      lastAccessed: exp.lastAccessed,
      coverVariant: exp.coverVariant,
      coverAccent: exp.coverAccent,
      takeaways: exp.takeaways,
      transcripts: exp.transcripts,
      quiz: exp.quiz,
      socialPosts: exp.socialPosts,
      ...(exp.sourceUrl ? { sourceUrl: exp.sourceUrl } : {}),
      ...(exp.isReferenceOnly ? { isReferenceOnly: true } : {}),
    },
    progress: rec?.progress ?? 0,
    completed: rec?.completed ?? false,
    listened_xp_awarded: rec?.listenedXpAwarded ?? false,
    quiz_completed: rec?.quizCompleted ?? false,
    quiz_score: rec?.quizScore ?? 0,
    quiz_xp_awarded: rec?.quizXpAwarded ?? false,
    updated_at: new Date().toISOString(),
  };
}

export async function loadRemoteLearningData(userId: string): Promise<RemoteLearningBundle | null> {
  if (!supabase) return null;

  const [profRes, lessonsRes, notesRes, fcRes, actRes] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
    supabase.from('lessons').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    supabase.from('notes').select('*').eq('user_id', userId).order('created_at', { ascending: false }),
    supabase.from('flashcard_reviews').select('*').eq('user_id', userId),
    supabase.from('activity').select('*').eq('user_id', userId).order('created_at', { ascending: false }).limit(14),
  ]);

  if (profRes.error) throw profRes.error;
  const prof = profRes.data;

  const lessons: UniverseExperience[] = [];
  const lessonRecords: Record<string, ProgressRecord> = {};
  for (const row of lessonsRes.data ?? []) {
    const exp = rowToExperience(row);
    lessons.push(exp);
    lessonRecords[exp.id] = {
      progress: Number(row.progress ?? 0) || 0,
      completed: Boolean(row.completed),
      listenedXpAwarded: Boolean(row.listened_xp_awarded),
      quizCompleted: Boolean(row.quiz_completed),
      quizScore: Number(row.quiz_score ?? 0) || 0,
      quizXpAwarded: Boolean(row.quiz_xp_awarded),
    };
  }

  const notesByExperience: Record<string, LessonNote[]> = {};
  for (const row of notesRes.data ?? []) {
    const list = notesByExperience[row.lesson_id] ?? [];
    list.push({
      id: String(row.id),
      text: String(row.body ?? ''),
      createdAt: String(row.created_at_label ?? ''),
      updatedAt: typeof row.updated_at_label === 'string' ? row.updated_at_label : undefined,
      timestampSeconds: typeof row.timestamp_seconds === 'number' ? row.timestamp_seconds : undefined,
    });
    notesByExperience[row.lesson_id] = list;
  }

  const flashcards: Record<string, FlashcardProgress> = {};
  for (const row of fcRes.data ?? []) {
    const box = Math.min(5, Math.max(1, Number(row.box ?? 1))) as 1 | 2 | 3 | 4 | 5;
    flashcards[String(row.card_id)] = {
      box,
      dueAt: Number(row.due_at ?? Date.now()),
      lastReviewedAt: Number(row.last_reviewed_at ?? Date.now()),
      reviewCount: Number(row.review_count ?? 0),
    };
  }

  const activityLog: ActivityEntry[] = (actRes.data ?? []).map((row: any) => ({
    id: String(row.id),
    label: String(row.label ?? ''),
    xp: Number(row.xp ?? 0) || 0,
    timestamp: String(row.timestamp_label ?? ''),
  }));

  return {
    profile: {
      fullName: String(prof?.full_name ?? ''),
      username: String(prof?.username ?? ''),
      bio: String(prof?.bio ?? ''),
      interests: Array.isArray(prof?.interests) ? prof.interests.map(String) : [],
      role: (prof?.role ?? 'learner') as RemoteProfileSnapshot['role'],
      designation: String(prof?.designation ?? ''),
      institution: String(prof?.institution ?? ''),
      department: String(prof?.department ?? ''),
      specialisation: String(prof?.specialisation ?? ''),
      verified: Boolean(prof?.verified),
      profileVisibility: (prof?.profile_visibility ?? 'public') as RemoteProfileSnapshot['profileVisibility'],
      activityVisibility: (prof?.activity_visibility ?? 'public') as RemoteProfileSnapshot['activityVisibility'],
      suspendedAt: typeof prof?.suspended_at === 'string' ? prof.suspended_at : null,
      suspendedReason: typeof prof?.suspended_reason === 'string' ? prof.suspended_reason : null,
      preferredLanguage: validLanguage(prof?.preferred_language),
      dailyGoalMinutes: Number(prof?.daily_goal_minutes ?? 30) || 30,
      xp: Number(prof?.xp ?? 0) || 0,
      languagesExplored: Array.isArray(prof?.languages_explored) ? prof.languages_explored : [],
      unlockedAchievementIds: Array.isArray(prof?.unlocked_achievements) ? prof.unlocked_achievements : [],
      savedTakeawayIds: Array.isArray(prof?.saved_takeaway_ids) ? prof.saved_takeaway_ids : [],
      rewardedTakeawayIds: Array.isArray(prof?.rewarded_takeaway_ids) ? prof.rewarded_takeaway_ids : [],
      bookmarkedExperienceIds: Array.isArray(prof?.bookmarked_experience_ids) ? prof.bookmarked_experience_ids : [],
      favouriteExperienceIds: Array.isArray(prof?.favourite_experience_ids) ? prof.favourite_experience_ids : [],
      sampleRecords:
        prof?.sample_records && typeof prof.sample_records === 'object' ? prof.sample_records : {},
      dailyStats: prof?.daily_stats && typeof prof.daily_stats === 'object' ? prof.daily_stats : {},
    },
    lessons,
    lessonRecords,
    notesByExperience,
    flashcards,
    activityLog,
  };
}

export async function upsertRemoteProfileStats(
  userId: string,
  patch: Partial<{
    fullName: string;
    username: string;
    bio: string;
    interests: string[];
    role: 'student' | 'learner' | 'professor' | 'researcher';
    designation: string;
    institution: string;
    department: string;
    specialisation: string;
    profileVisibility: 'public' | 'members' | 'private';
    activityVisibility: 'public' | 'followers' | 'private';
    preferredLanguage: SupportedLanguage;
    dailyGoalMinutes: number;
    xp: number;
    languagesExplored: SupportedLanguage[];
    unlockedAchievementIds: string[];
    savedTakeawayIds: string[];
    rewardedTakeawayIds: string[];
    bookmarkedExperienceIds: string[];
    favouriteExperienceIds: string[];
    sampleRecords: Record<string, ProgressRecord>;
    dailyStats: Record<string, DailyActivityStat>;
  }>,
): Promise<void> {
  if (!supabase) return;
  const payload: Record<string, unknown> = { id: userId, updated_at: new Date().toISOString() };
  if (patch.fullName !== undefined) payload.full_name = patch.fullName;
  if (patch.username !== undefined) payload.username = patch.username;
  if (patch.bio !== undefined) payload.bio = patch.bio;
  if (patch.interests !== undefined) payload.interests = patch.interests;
  if (patch.role !== undefined) payload.role = patch.role;
  if (patch.designation !== undefined) payload.designation = patch.designation;
  if (patch.institution !== undefined) payload.institution = patch.institution;
  if (patch.department !== undefined) payload.department = patch.department;
  if (patch.specialisation !== undefined) payload.specialisation = patch.specialisation;
  if (patch.profileVisibility !== undefined) payload.profile_visibility = patch.profileVisibility;
  if (patch.activityVisibility !== undefined) payload.activity_visibility = patch.activityVisibility;
  if (patch.preferredLanguage !== undefined) payload.preferred_language = patch.preferredLanguage;
  if (patch.dailyGoalMinutes !== undefined) payload.daily_goal_minutes = patch.dailyGoalMinutes;
  if (patch.xp !== undefined) payload.xp = patch.xp;
  if (patch.languagesExplored !== undefined) payload.languages_explored = patch.languagesExplored;
  if (patch.unlockedAchievementIds !== undefined) payload.unlocked_achievements = patch.unlockedAchievementIds;
  if (patch.savedTakeawayIds !== undefined) payload.saved_takeaway_ids = patch.savedTakeawayIds;
  if (patch.rewardedTakeawayIds !== undefined) payload.rewarded_takeaway_ids = patch.rewardedTakeawayIds;
  if (patch.bookmarkedExperienceIds !== undefined) payload.bookmarked_experience_ids = patch.bookmarkedExperienceIds;
  if (patch.favouriteExperienceIds !== undefined) payload.favourite_experience_ids = patch.favouriteExperienceIds;
  if (patch.sampleRecords !== undefined) payload.sample_records = patch.sampleRecords;
  if (patch.dailyStats !== undefined) payload.daily_stats = patch.dailyStats;

  const { error } = await supabase.from('profiles').upsert(payload, { onConflict: 'id' });
  if (error) throw new Error(error.message);
}

export async function upsertRemoteLesson(
  userId: string,
  exp: UniverseExperience,
  rec?: ProgressRecord,
): Promise<void> {
  if (!supabase) return;
  await supabase.from('lessons').upsert(experienceToRow(userId, exp, rec), { onConflict: 'user_id,id' });
}

export async function deleteRemoteLesson(
  userId: string,
  exp: UniverseExperience | undefined,
  experienceId: string,
): Promise<void> {
  if (!supabase) return;
  const paths = new Set<string>();
  if (exp?.sourceFilePath) paths.add(exp.sourceFilePath);
  if (exp?.audioPaths) {
    for (const p of Object.values(exp.audioPaths)) {
      if (p) paths.add(p);
    }
  }
  const [audioList, uploadList] = await Promise.all([
    supabase.storage.from(BUCKET).list(`${userId}/audio/${experienceId}`),
    supabase.storage.from(BUCKET).list(`${userId}/uploads/${experienceId}`),
  ]);
  for (const item of audioList.data ?? []) {
    if (item.name) paths.add(`${userId}/audio/${experienceId}/${item.name}`);
  }
  for (const item of uploadList.data ?? []) {
    if (item.name) paths.add(`${userId}/uploads/${experienceId}/${item.name}`);
  }
  if (paths.size > 0) {
    await supabase.storage.from(BUCKET).remove(Array.from(paths));
  }

  await Promise.all([
    supabase.from('notes').delete().eq('user_id', userId).eq('lesson_id', experienceId),
    supabase.from('quiz_attempts').delete().eq('user_id', userId).eq('lesson_id', experienceId),
    supabase.from('flashcard_reviews').delete().eq('user_id', userId).eq('lesson_id', experienceId),
    supabase.from('lessons').delete().eq('user_id', userId).eq('id', experienceId),
  ]);
}

export async function upsertRemoteNote(userId: string, lessonId: string, note: LessonNote): Promise<void> {
  if (!supabase) return;
  await supabase.from('notes').upsert(
    {
      id: note.id,
      user_id: userId,
      lesson_id: lessonId,
      body: note.text,
      timestamp_seconds: note.timestampSeconds ?? null,
      created_at_label: note.createdAt,
      updated_at_label: note.updatedAt ?? null,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,id' },
  );
}

export async function deleteRemoteNote(userId: string, noteId: string): Promise<void> {
  if (!supabase) return;
  await supabase.from('notes').delete().eq('user_id', userId).eq('id', noteId);
}

export async function upsertRemoteFlashcard(
  userId: string,
  cardId: string,
  lessonId: string | undefined,
  progress: FlashcardProgress,
): Promise<void> {
  if (!supabase) return;
  await supabase.from('flashcard_reviews').upsert(
    {
      card_id: cardId,
      user_id: userId,
      lesson_id: lessonId ?? null,
      box: progress.box,
      due_at: progress.dueAt,
      last_reviewed_at: progress.lastReviewedAt,
      review_count: progress.reviewCount,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'user_id,card_id' },
  );
}

export async function insertRemoteQuizAttempt(
  userId: string,
  lessonId: string,
  score: number,
  total: number,
  answers: Record<string, number>,
): Promise<void> {
  if (!supabase) return;
  await supabase.from('quiz_attempts').insert({
    user_id: userId,
    lesson_id: lessonId,
    score,
    total,
    answers,
  });
}

export async function insertRemoteActivity(userId: string, entry: ActivityEntry): Promise<void> {
  if (!supabase) return;
  await supabase.from('activity').upsert(
    {
      id: entry.id,
      user_id: userId,
      label: entry.label,
      xp: entry.xp,
      timestamp_label: entry.timestamp,
      activity_date: new Date().toISOString().slice(0, 10),
    },
    { onConflict: 'user_id,id' },
  );
}

export async function uploadOriginalDocument(
  userId: string,
  experienceId: string,
  file: File,
): Promise<string | undefined> {
  if (!supabase) return undefined;
  const path = `${userId}/uploads/${experienceId}/${sanitizeFileName(file.name)}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, file, {
    upsert: true,
    contentType: file.type || 'application/octet-stream',
  });
  return error ? undefined : path;
}

export async function downloadOriginalDocument(path: string): Promise<Blob | null> {
  if (!supabase || !path) return null;
  const { data, error } = await supabase.storage.from(BUCKET).download(path);
  return error ? null : data;
}

export async function uploadUserAudio(
  userId: string,
  experienceId: string,
  language: SupportedLanguage,
  blob: Blob,
): Promise<string | undefined> {
  if (!supabase) return undefined;
  const ext = blob.type.includes('wav') ? 'wav' : 'mp3';
  const path = `${userId}/audio/${experienceId}/${language}.${ext}`;
  const { error } = await supabase.storage.from(BUCKET).upload(path, blob, {
    upsert: true,
    contentType: blob.type || 'audio/mpeg',
  });
  return error ? undefined : path;
}

export async function downloadUserAudio(path: string): Promise<Blob | null> {
  if (!supabase || !path) return null;
  const { data, error } = await supabase.storage.from(BUCKET).download(path);
  return error ? null : data;
}

export async function importLocalLessonsToRemote(params: {
  userId: string;
  lessons: UniverseExperience[];
  records: Record<string, ProgressRecord>;
  notesByExperience: Record<string, LessonNote[]>;
  flashcards: Record<string, FlashcardProgress>;
}): Promise<UniverseExperience[]> {
  if (!supabase) return params.lessons;
  const { userId, lessons, records, notesByExperience, flashcards } = params;
  const languages: SupportedLanguage[] = ['English', 'Hindi', 'Gujarati', 'Tamil', 'Hinglish'];
  const imported: UniverseExperience[] = [];

  for (const exp of lessons) {
    const audioPaths: Partial<Record<SupportedLanguage, string>> = { ...(exp.audioPaths ?? {}) };
    for (const lang of languages) {
      const blob = await loadAudio(`${exp.id}:${lang}`);
      if (blob) {
        const uploadedPath = await uploadUserAudio(userId, exp.id, lang, blob);
        if (uploadedPath) audioPaths[lang] = uploadedPath;
      }
    }
    const nextExp: UniverseExperience = { ...exp, audioPaths };
    await upsertRemoteLesson(userId, nextExp, records[exp.id]);
    imported.push(nextExp);

    for (const note of notesByExperience[exp.id] ?? []) {
      await upsertRemoteNote(userId, exp.id, note);
    }
    const prefix = `fc-${exp.id}-`;
    for (const [cardId, prog] of Object.entries(flashcards)) {
      if (cardId.startsWith(prefix)) {
        await upsertRemoteFlashcard(userId, cardId, exp.id, prog);
      }
    }
  }

  // Ensure imported audio stays locally cached under same key
  for (const exp of imported) {
    for (const lang of languages) {
      const p = exp.audioPaths?.[lang];
      if (p && !(await loadAudio(`${exp.id}:${lang}`))) {
        const blob = await downloadUserAudio(p);
        if (blob) await saveAudio(`${exp.id}:${lang}`, blob);
      }
    }
  }

  return imported;
}

export async function removeAllUserFiles(userId: string): Promise<void> {
  if (!supabase) return;
  for (const bucket of [BUCKET, 'published-media']) {
  const collect = async (folder: string): Promise<string[]> => {
    const { data } = await supabase!.storage.from(bucket).list(folder, { limit: 1000 });
    if (!data) return [];
    const paths: string[] = [];
    for (const entry of data) {
      const full = `${folder}/${entry.name}`;
      if (entry.id) {
        paths.push(full);
      } else {
        paths.push(...(await collect(full)));
      }
    }
    return paths;
  };
  const allPaths = await collect(userId);
  if (allPaths.length > 0) {
    await supabase.storage.from(bucket).remove(allPaths);
  }
  }
}

export async function deleteRemoteAccount(userId: string): Promise<void> {
  if (!supabase) return;
  await removeAllUserFiles(userId);
  const { error } = await supabase.rpc('delete_my_account');
  if (error) throw error;
}
