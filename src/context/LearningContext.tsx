import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import type { SupportedLanguage } from '../data/demoExperiences';
import {
  ACHIEVEMENTS,
  DAILY_QUESTS,
  DAILY_QUEST_BONUS_XP,
  LEVELS,
  UNIVERSE_EXPERIENCES,
  type AudioBookmark,
  type LevelDefinition,
  type UniverseExperience,
} from '../data/learningUniverse';
import { clearAllAudio, deleteAudioForExperience } from '../lib/audioStore';
import { reviewFlashcard, type FlashcardProgress } from '../lib/flashcards';
import { selectUserLessons } from '../lib/knowledgeMap';
import {
  computeLevelInfo,
  computeLongestStreak,
  computeStreak,
  computeUnlockedAchievements,
  getWeeklySeries,
  statMinutes,
  toLocalDateKey,
  type DailyActivityStat,
  type ProgressRecord,
  type WeeklyDayPoint,
} from '../lib/progress';
import {
  deleteRemoteLesson,
  deleteRemoteNote,
  importLocalLessonsToRemote,
  insertRemoteActivity,
  insertRemoteQuizAttempt,
  loadRemoteLearningData,
  upsertRemoteFlashcard,
  upsertRemoteLesson,
  upsertRemoteNote,
  upsertRemoteProfileStats,
} from '../lib/sync';
import { useDemoAuth } from './DemoAuthContext';

export type ExperienceRecord = ProgressRecord;

export interface LessonNote {
  id: string;
  text: string;
  createdAt: string;
  updatedAt?: string;
  timestampSeconds?: number;
}

export interface ActivityEntry {
  id: string;
  label: string;
  xp: number;
  timestamp: string;
}

export interface CelebrationEvent {
  id: string;
  title: string;
  subtitle: string;
  xp?: number;
  kind: 'xp' | 'quest' | 'achievement' | 'quiz';
}

interface PersistedLearningState {
  xp: number;
  dailyGoalMinutes: number;
  dailyStats: Record<string, DailyActivityStat>;
  records: Record<string, ExperienceRecord>;
  savedTakeawayIds: string[];
  rewardedTakeawayIds: string[];
  bookmarkedExperienceIds: string[];
  favouriteExperienceIds: string[];
  bookmarksByExperience: Record<string, AudioBookmark[]>;
  languagesExplored: SupportedLanguage[];
  unlockedAchievementIds: string[];
  uploadedItems: UniverseExperience[];
  notesByExperience: Record<string, LessonNote[]>;
  flashcards: Record<string, FlashcardProgress>;
  activityLog: ActivityEntry[];
}

export interface LearningViewState extends PersistedLearningState {
  streakDays: number;
  longestStreak: number;
  todayMinutes: number;
  weeklyMinutes: WeeklyDayPoint[];
  completedQuestIds: string[];
  questBonusClaimed: boolean;
}

const STORAGE_KEY = 'sutra_fm_learning_universe_v3';

function emptyDayStat(): DailyActivityStat {
  return {
    seconds: 0,
    episodes: 0,
    quizzes: 0,
    questIds: [],
    questBonusClaimed: false,
  };
}

function buildInitialState(): PersistedLearningState {
  return {
    xp: 0,
    dailyGoalMinutes: 30,
    dailyStats: {},
    records: {},
    savedTakeawayIds: [],
    rewardedTakeawayIds: [],
    bookmarkedExperienceIds: [],
    favouriteExperienceIds: [],
    bookmarksByExperience: {},
    languagesExplored: [],
    unlockedAchievementIds: [],
    uploadedItems: [],
    notesByExperience: {},
    flashcards: {},
    activityLog: [],
  };
}

function loadLocalState(): PersistedLearningState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return buildInitialState();
    const parsed = JSON.parse(raw) as Partial<PersistedLearningState>;
    const fallback = buildInitialState();
    return {
      ...fallback,
      ...parsed,
      dailyStats: parsed.dailyStats && typeof parsed.dailyStats === 'object' ? parsed.dailyStats : {},
      records: parsed.records && typeof parsed.records === 'object' ? parsed.records : {},
      savedTakeawayIds: Array.isArray(parsed.savedTakeawayIds) ? parsed.savedTakeawayIds : [],
      rewardedTakeawayIds: Array.isArray(parsed.rewardedTakeawayIds) ? parsed.rewardedTakeawayIds : [],
      bookmarkedExperienceIds: Array.isArray(parsed.bookmarkedExperienceIds) ? parsed.bookmarkedExperienceIds : [],
      favouriteExperienceIds: Array.isArray(parsed.favouriteExperienceIds) ? parsed.favouriteExperienceIds : [],
      bookmarksByExperience:
        parsed.bookmarksByExperience && typeof parsed.bookmarksByExperience === 'object'
          ? parsed.bookmarksByExperience
          : {},
      languagesExplored: Array.isArray(parsed.languagesExplored) ? parsed.languagesExplored : [],
      unlockedAchievementIds: Array.isArray(parsed.unlockedAchievementIds) ? parsed.unlockedAchievementIds : [],
      uploadedItems: Array.isArray(parsed.uploadedItems) ? parsed.uploadedItems : [],
      notesByExperience:
        parsed.notesByExperience && typeof parsed.notesByExperience === 'object' ? parsed.notesByExperience : {},
      flashcards: parsed.flashcards && typeof parsed.flashcards === 'object' ? parsed.flashcards : {},
      activityLog: Array.isArray(parsed.activityLog) ? parsed.activityLog : [],
    };
  } catch {
    return buildInitialState();
  }
}

export function getLevelInfo(xp: number) {
  return computeLevelInfo(xp, LEVELS);
}

interface LearningContextValue {
  state: LearningViewState;
  allExperiences: UniverseExperience[];
  userExperiences: UniverseExperience[];
  celebration: CelebrationEvent | null;
  dismissCelebration: () => void;
  levelInfo: { current: LevelDefinition; next: LevelDefinition | null; progressPercent: number };
  weeklyTotalMinutes: number;
  completedCount: number;
  remoteSyncLoading: boolean;
  localImportCount: number;
  importingLocal: boolean;
  importLocalLessons: () => Promise<number>;
  dismissLocalImport: () => void;
  markLanguageExplored: (lang: SupportedLanguage) => void;
  recordListeningSeconds: (seconds: number) => void;
  updateExperienceProgress: (experienceId: string, progress: number) => void;
  completeExperience: (experienceId: string) => void;
  completeQuiz: (experienceId: string, score: number, answers?: Record<string, number>) => void;
  toggleSaveTakeaway: (takeawayId: string, label: string) => void;
  toggleBookmarkExperience: (experienceId: string) => void;
  toggleFavouriteExperience: (experienceId: string) => void;
  addAudioBookmark: (experienceId: string, seconds: number, label?: string) => void;
  removeAudioBookmark: (experienceId: string, bookmarkId: string) => void;
  markIdeaRevisited: (label: string) => void;
  addExperience: (experience: UniverseExperience) => void;
  upsertExperience: (experience: UniverseExperience) => void;
  setLessonAudioPath: (experienceId: string, language: SupportedLanguage, path: string) => void;
  deleteUploadedExperience: (experienceId: string) => void;
  setTranscript: (experienceId: string, language: SupportedLanguage, text: string) => void;
  addNote: (experienceId: string, text: string, timestampSeconds?: number) => void;
  updateNote: (experienceId: string, noteId: string, text: string) => void;
  deleteNote: (experienceId: string, noteId: string) => void;
  reviewCard: (cardId: string, remembered: boolean) => void;
  unlockPublishedAchievement: (title: string) => void;
  deleteAllMyData: () => void;
  resetDemoProgress: () => void;
}

const LearningContext = createContext<LearningContextValue | null>(null);

function extractLessonIdFromCardId(cardId: string): string | undefined {
  const tkIdx = cardId.indexOf('-tk-');
  if (cardId.startsWith('fc-') && tkIdx > 3) return cardId.slice(3, tkIdx);
  const qIdx = cardId.indexOf('-q-');
  if (cardId.startsWith('fc-') && qIdx > 3) return cardId.slice(3, qIdx);
  return undefined;
}

export function LearningProvider({ children }: { children: ReactNode }) {
  const { user, isSignedIn } = useDemoAuth();
  const remoteUserId = isSignedIn && !user.isDemo && user.id ? user.id : null;

  const [persisted, setPersisted] = useState<PersistedLearningState>(loadLocalState);
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);
  const [remoteSyncLoading, setRemoteSyncLoading] = useState<boolean>(false);
  const [pendingLocalLessons, setPendingLocalLessons] = useState<UniverseExperience[]>([]);
  const [importingLocal, setImportingLocal] = useState<boolean>(false);

  const persistedRef = useRef(persisted);
  persistedRef.current = persisted;

  // Persist to localStorage only in local/guest mode so remote account data stays isolated per user.
  useEffect(() => {
    if (remoteUserId) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // ignore storage limits
    }
  }, [persisted, remoteUserId]);

  // Load remote Supabase workspace when signed in; restore local state on sign-out.
  useEffect(() => {
    if (!remoteUserId) {
      setPersisted(loadLocalState());
      setPendingLocalLessons([]);
      setRemoteSyncLoading(false);
      return;
    }

    let active = true;
    setRemoteSyncLoading(true);
    const localSnapshot = loadLocalState();

    let localBookmarks: Record<string, AudioBookmark[]> = {};
    try {
      const rawBm = localStorage.getItem(`sutra_fm_audio_bookmarks_${remoteUserId}`);
      if (rawBm) localBookmarks = JSON.parse(rawBm);
    } catch {
      localBookmarks = {};
    }

    loadRemoteLearningData(remoteUserId)
      .then((bundle) => {
        if (!active || !bundle) return;
        const nextState: PersistedLearningState = {
          xp: bundle.profile.xp,
          dailyGoalMinutes: bundle.profile.dailyGoalMinutes,
          dailyStats: bundle.profile.dailyStats,
          records: { ...bundle.profile.sampleRecords, ...bundle.lessonRecords },
          savedTakeawayIds: bundle.profile.savedTakeawayIds,
          rewardedTakeawayIds: bundle.profile.rewardedTakeawayIds,
          bookmarkedExperienceIds: bundle.profile.bookmarkedExperienceIds,
          favouriteExperienceIds: bundle.profile.favouriteExperienceIds,
          bookmarksByExperience: localBookmarks,
          languagesExplored: bundle.profile.languagesExplored,
          unlockedAchievementIds: bundle.profile.unlockedAchievementIds,
          uploadedItems: bundle.lessons,
          notesByExperience: bundle.notesByExperience,
          flashcards: bundle.flashcards,
          activityLog: bundle.activityLog,
        };
        setPersisted(nextState);

        const dismissed = localStorage.getItem(`sutra_fm_import_dismissed_${remoteUserId}`) === '1';
        if (!dismissed) {
          const remoteIds = new Set(bundle.lessons.map((l) => l.id));
          const importable = localSnapshot.uploadedItems.filter((l) => !remoteIds.has(l.id));
          setPendingLocalLessons(importable);
        } else {
          setPendingLocalLessons([]);
        }
      })
      .catch((err) => {
        console.warn('Could not load remote Supabase workspace:', err);
      })
      .finally(() => {
        if (active) setRemoteSyncLoading(false);
      });

    return () => {
      active = false;
    };
  }, [remoteUserId]);

  // Debounced remote sync for profile stats & sample records (covers listening seconds & playback progress).
  const syncTimerRef = useRef<number | null>(null);
  const scheduleProfileSync = useCallback(
    (snapshot: PersistedLearningState, changedLessonId?: string) => {
      if (!remoteUserId) return;
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = window.setTimeout(() => {
        const sampleRecords: Record<string, ProgressRecord> = {};
        for (const [id, rec] of Object.entries(snapshot.records)) {
          if (!id.startsWith('up-')) sampleRecords[id] = rec;
        }
        void upsertRemoteProfileStats(remoteUserId, {
          xp: snapshot.xp,
          dailyGoalMinutes: snapshot.dailyGoalMinutes,
          dailyStats: snapshot.dailyStats,
          sampleRecords,
          languagesExplored: snapshot.languagesExplored,
          unlockedAchievementIds: snapshot.unlockedAchievementIds,
          savedTakeawayIds: snapshot.savedTakeawayIds,
          rewardedTakeawayIds: snapshot.rewardedTakeawayIds,
          bookmarkedExperienceIds: snapshot.bookmarkedExperienceIds,
          favouriteExperienceIds: snapshot.favouriteExperienceIds,
        }).catch(() => undefined);
        if (changedLessonId && changedLessonId.startsWith('up-')) {
          const lesson = snapshot.uploadedItems.find((l) => l.id === changedLessonId);
          if (lesson) void upsertRemoteLesson(remoteUserId, lesson, snapshot.records[changedLessonId]);
        }
      }, 900);
    },
    [remoteUserId],
  );

  useEffect(() => () => {
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
  }, []);

  const syncProfileNow = useCallback(
    (draft: PersistedLearningState) => {
      if (!remoteUserId) return;
      const sampleRecords: Record<string, ProgressRecord> = {};
      for (const [id, rec] of Object.entries(draft.records)) {
        if (!id.startsWith('up-')) sampleRecords[id] = rec;
      }
      void upsertRemoteProfileStats(remoteUserId, {
        xp: draft.xp,
        dailyGoalMinutes: draft.dailyGoalMinutes,
        dailyStats: draft.dailyStats,
        sampleRecords,
        languagesExplored: draft.languagesExplored,
        unlockedAchievementIds: draft.unlockedAchievementIds,
        savedTakeawayIds: draft.savedTakeawayIds,
        rewardedTakeawayIds: draft.rewardedTakeawayIds,
        bookmarkedExperienceIds: draft.bookmarkedExperienceIds,
        favouriteExperienceIds: draft.favouriteExperienceIds,
      }).catch(() => undefined);
    },
    [remoteUserId],
  );

  const importLocalLessons = useCallback(async (): Promise<number> => {
    if (!remoteUserId || pendingLocalLessons.length === 0) return 0;
    setImportingLocal(true);
    try {
      const localSnapshot = loadLocalState();
      const imported = await importLocalLessonsToRemote({
        userId: remoteUserId,
        lessons: pendingLocalLessons,
        records: localSnapshot.records,
        notesByExperience: localSnapshot.notesByExperience,
        flashcards: localSnapshot.flashcards,
      });

      const importedIds = new Set(imported.map((i) => i.id));
      setPersisted((prev) => {
        const mergedLessons = [...imported, ...prev.uploadedItems.filter((i) => !importedIds.has(i.id))];
        const mergedRecords = { ...prev.records };
        const mergedNotes = { ...prev.notesByExperience };
        const mergedFlashcards = { ...prev.flashcards };
        for (const id of importedIds) {
          if (localSnapshot.records[id] && !mergedRecords[id]) mergedRecords[id] = localSnapshot.records[id];
          if (localSnapshot.notesByExperience[id]) mergedNotes[id] = localSnapshot.notesByExperience[id];
        }
        for (const [cid, prog] of Object.entries(localSnapshot.flashcards)) {
          const lid = extractLessonIdFromCardId(cid);
          if (lid && importedIds.has(lid) && !mergedFlashcards[cid]) {
            mergedFlashcards[cid] = prog;
          }
        }
        const next: PersistedLearningState = {
          ...prev,
          uploadedItems: mergedLessons,
          records: mergedRecords,
          notesByExperience: mergedNotes,
          flashcards: mergedFlashcards,
        };
        return next;
      });

      // Remove imported items from localStorage so they are not re-offered.
      const remainingLocal = localSnapshot.uploadedItems.filter((i) => !importedIds.has(i.id));
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...localSnapshot, uploadedItems: remainingLocal }));
        localStorage.setItem(`sutra_fm_import_dismissed_${remoteUserId}`, '1');
      } catch {
        // ignore
      }
      setPendingLocalLessons([]);
      return imported.length;
    } finally {
      setImportingLocal(false);
    }
  }, [pendingLocalLessons, remoteUserId]);

  const dismissLocalImport = useCallback(() => {
    if (remoteUserId) {
      try {
        localStorage.setItem(`sutra_fm_import_dismissed_${remoteUserId}`, '1');
      } catch {
        // ignore
      }
    }
    setPendingLocalLessons([]);
  }, [remoteUserId]);

  const queueCelebration = useCallback((event: CelebrationEvent) => {
    setCelebration(event);
  }, []);

  const dismissCelebration = useCallback(() => {
    setCelebration(null);
  }, []);

  const allExperiences = useMemo(
    () => [...persisted.uploadedItems, ...UNIVERSE_EXPERIENCES],
    [persisted.uploadedItems],
  );

  const userExperiences = useMemo(
    () =>
      selectUserLessons(
        allExperiences,
        persisted.records,
        persisted.bookmarkedExperienceIds,
        persisted.savedTakeawayIds,
      ),
    [allExperiences, persisted.records, persisted.bookmarkedExperienceIds, persisted.savedTakeawayIds],
  );

  const evaluateAchievements = useCallback(
    (draft: PersistedLearningState, allItems: UniverseExperience[]) => {
      const todayKey = toLocalDateKey();
      const streakDays = computeStreak(draft.dailyStats, todayKey);
      const weeklyTotalMinutes = getWeeklySeries(draft.dailyStats, todayKey).reduce((s, d) => s + d.minutes, 0);
      return computeUnlockedAchievements({
        existingUnlockedIds: draft.unlockedAchievementIds,
        records: draft.records,
        allExperiences: allItems,
        streakDays,
        weeklyTotalMinutes,
        dailyGoalMinutes: draft.dailyGoalMinutes,
        languagesExplored: draft.languagesExplored,
      });
    },
    [],
  );

  const awardQuestIfNew = useCallback(
    (
      draft: PersistedLearningState,
      questId: 'quest-listen' | 'quest-quiz' | 'quest-revisit',
    ): { bonusEarned: number; questXp: number; completedAll: boolean; newActivities: ActivityEntry[] } => {
      const todayKey = toLocalDateKey();
      const dayStat = draft.dailyStats[todayKey] ?? emptyDayStat();
      if (dayStat.questIds.includes(questId)) {
        return { bonusEarned: 0, questXp: 0, completedAll: false, newActivities: [] };
      }
      const def = DAILY_QUESTS.find((q) => q.id === questId);
      const questXp = def?.xpReward ?? 15;
      const nextQuestIds = [...dayStat.questIds, questId];
      let nextBonusClaimed = dayStat.questBonusClaimed;
      let bonusEarned = 0;
      const newActivities: ActivityEntry[] = [];

      draft.xp += questXp;
      const questAct: ActivityEntry = {
        id: `act-${Date.now()}-${questId}`,
        label: `Completed quest: ${def?.title ?? questId}`,
        xp: questXp,
        timestamp: 'Just now',
      };
      newActivities.push(questAct);

      const completedAll = DAILY_QUESTS.every((q) => nextQuestIds.includes(q.id));
      if (completedAll && !nextBonusClaimed) {
        nextBonusClaimed = true;
        bonusEarned = DAILY_QUEST_BONUS_XP;
        draft.xp += bonusEarned;
        newActivities.unshift({
          id: `act-${Date.now()}-bonus`,
          label: 'All daily quests completed bonus',
          xp: bonusEarned,
          timestamp: 'Just now',
        });
      }

      draft.activityLog = [...newActivities, ...draft.activityLog].slice(0, 14);
      draft.dailyStats = {
        ...draft.dailyStats,
        [todayKey]: {
          ...dayStat,
          questIds: nextQuestIds,
          questBonusClaimed: nextBonusClaimed,
        },
      };

      return { bonusEarned, questXp, completedAll, newActivities };
    },
    [],
  );

  const markLanguageExplored = useCallback(
    (lang: SupportedLanguage) => {
      setPersisted((prev) => {
        if (prev.languagesExplored.includes(lang)) return prev;
        const next: PersistedLearningState = {
          ...prev,
          languagesExplored: [...prev.languagesExplored, lang],
        };
        const ach = evaluateAchievements(next, [...next.uploadedItems, ...UNIVERSE_EXPERIENCES]);
        next.unlockedAchievementIds = ach.ids;
        if (ach.newlyUnlocked.length > 0) {
          const badge = ACHIEVEMENTS.find((a) => a.id === ach.newlyUnlocked[0]);
          if (badge) {
            queueCelebration({
              id: `cel-${Date.now()}`,
              title: `Achievement unlocked: ${badge.title}`,
              subtitle: badge.description,
              kind: 'achievement',
            });
          }
        }
        syncProfileNow(next);
        return next;
      });
    },
    [evaluateAchievements, queueCelebration, syncProfileNow],
  );

  const recordListeningSeconds = useCallback(
    (seconds: number) => {
      if (seconds <= 0) return;
      const todayKey = toLocalDateKey();
      setPersisted((prev) => {
        const day = prev.dailyStats[todayKey] ?? emptyDayStat();
        const next: PersistedLearningState = {
          ...prev,
          dailyStats: {
            ...prev.dailyStats,
            [todayKey]: { ...day, seconds: day.seconds + Math.round(seconds) },
          },
        };
        scheduleProfileSync(next);
        return next;
      });
    },
    [scheduleProfileSync],
  );

  const updateExperienceProgress = useCallback(
    (experienceId: string, progress: number) => {
      setPersisted((prev) => {
        const existing = prev.records[experienceId] ?? {
          progress: 0,
          completed: false,
          listenedXpAwarded: false,
          quizCompleted: false,
          quizScore: 0,
          quizXpAwarded: false,
        };
        const clamped = Math.max(existing.progress, Math.min(100, Math.round(progress)));
        if (clamped === existing.progress) return prev;
        const next: PersistedLearningState = {
          ...prev,
          records: {
            ...prev.records,
            [experienceId]: { ...existing, progress: clamped },
          },
        };
        scheduleProfileSync(next, experienceId);
        return next;
      });
    },
    [scheduleProfileSync],
  );

  const completeExperience = useCallback(
    (experienceId: string) => {
      const exp = allExperiences.find((item) => item.id === experienceId);
      const todayKey = toLocalDateKey();
      setPersisted((prev) => {
        const existing = prev.records[experienceId] ?? {
          progress: 0,
          completed: false,
          listenedXpAwarded: false,
          quizCompleted: false,
          quizScore: 0,
          quizXpAwarded: false,
        };
        const day = prev.dailyStats[todayKey] ?? emptyDayStat();
        const creditSeconds = existing.listenedXpAwarded ? 0 : Math.max(60, exp?.durationSeconds ?? 120);
        const nextRecord: ExperienceRecord = {
          ...existing,
          progress: 100,
          completed: true,
          listenedXpAwarded: true,
        };

        const draft: PersistedLearningState = {
          ...prev,
          records: {
            ...prev.records,
            [experienceId]: nextRecord,
          },
          dailyStats: {
            ...prev.dailyStats,
            [todayKey]: {
              ...day,
              seconds: day.seconds + creditSeconds,
              episodes: day.episodes + (existing.listenedXpAwarded ? 0 : 1),
            },
          },
        };

        let gainedXp = 0;
        const addedActs: ActivityEntry[] = [];
        if (!existing.listenedXpAwarded) {
          gainedXp += 20;
          draft.xp += 20;
          const act: ActivityEntry = {
            id: `act-${Date.now()}-listen`,
            label: `Completed “${exp?.title ?? 'Learning session'}”`,
            xp: 20,
            timestamp: 'Just now',
          };
          addedActs.push(act);
          draft.activityLog = [act, ...draft.activityLog].slice(0, 14);
        }

        const quest = awardQuestIfNew(draft, 'quest-listen');
        gainedXp += quest.questXp + quest.bonusEarned;
        addedActs.push(...quest.newActivities);

        const ach = evaluateAchievements(draft, [...draft.uploadedItems, ...UNIVERSE_EXPERIENCES]);
        draft.unlockedAchievementIds = ach.ids;

        if (ach.newlyUnlocked.length > 0) {
          const badge = ACHIEVEMENTS.find((a) => a.id === ach.newlyUnlocked[0]);
          queueCelebration({
            id: `cel-${Date.now()}`,
            title: `Achievement unlocked: ${badge?.title ?? 'Milestone'}`,
            subtitle: badge?.description ?? 'Great consistency.',
            xp: gainedXp || undefined,
            kind: 'achievement',
          });
        } else if (gainedXp > 0) {
          queueCelebration({
            id: `cel-${Date.now()}`,
            title: quest.completedAll ? 'Daily quest complete!' : 'Session completed',
            subtitle: exp ? `Finished “${exp.title}”` : 'Added to your learning streak.',
            xp: gainedXp,
            kind: quest.completedAll ? 'quest' : 'xp',
          });
        }

        if (remoteUserId) {
          syncProfileNow(draft);
          if (experienceId.startsWith('up-')) {
            const lesson = draft.uploadedItems.find((l) => l.id === experienceId);
            if (lesson) void upsertRemoteLesson(remoteUserId, lesson, nextRecord);
          }
          for (const a of addedActs) void insertRemoteActivity(remoteUserId, a);
        }

        return draft;
      });
    },
    [allExperiences, awardQuestIfNew, evaluateAchievements, queueCelebration, remoteUserId, syncProfileNow],
  );

  const completeQuiz = useCallback(
    (experienceId: string, score: number, answers: Record<string, number> = {}) => {
      const exp = allExperiences.find((item) => item.id === experienceId);
      const todayKey = toLocalDateKey();
      setPersisted((prev) => {
        const existing = prev.records[experienceId] ?? {
          progress: 0,
          completed: false,
          listenedXpAwarded: false,
          quizCompleted: false,
          quizScore: 0,
          quizXpAwarded: false,
        };
        const day = prev.dailyStats[todayKey] ?? emptyDayStat();
        const bestScore = Math.max(existing.quizScore, score);
        const nextRecord: ExperienceRecord = {
          ...existing,
          quizCompleted: true,
          quizScore: bestScore,
          quizXpAwarded: true,
        };

        const draft: PersistedLearningState = {
          ...prev,
          records: {
            ...prev.records,
            [experienceId]: nextRecord,
          },
          dailyStats: {
            ...prev.dailyStats,
            [todayKey]: {
              ...day,
              quizzes: day.quizzes + (existing.quizXpAwarded ? 0 : 1),
            },
          },
        };

        let gainedXp = 0;
        const addedActs: ActivityEntry[] = [];
        if (!existing.quizXpAwarded) {
          gainedXp += 15;
          draft.xp += 15;
          const act: ActivityEntry = {
            id: `act-${Date.now()}-quiz`,
            label: `Quiz ${score}/3 on “${exp?.title ?? 'Session'}”`,
            xp: 15,
            timestamp: 'Just now',
          };
          addedActs.push(act);
          draft.activityLog = [act, ...draft.activityLog].slice(0, 14);
        }

        const quest = awardQuestIfNew(draft, 'quest-quiz');
        gainedXp += quest.questXp + quest.bonusEarned;
        addedActs.push(...quest.newActivities);

        const ach = evaluateAchievements(draft, [...draft.uploadedItems, ...UNIVERSE_EXPERIENCES]);
        draft.unlockedAchievementIds = ach.ids;

        if (ach.newlyUnlocked.length > 0) {
          const badge = ACHIEVEMENTS.find((a) => a.id === ach.newlyUnlocked[0]);
          queueCelebration({
            id: `cel-${Date.now()}`,
            title: `Achievement unlocked: ${badge?.title ?? 'Quiz Champion'}`,
            subtitle: `Scored ${score}/3 on ${exp?.title ?? 'the knowledge check'}.`,
            xp: gainedXp || undefined,
            kind: 'achievement',
          });
        } else if (gainedXp > 0) {
          queueCelebration({
            id: `cel-${Date.now()}`,
            title: `Knowledge check complete · ${score}/3`,
            subtitle: quest.completedAll
              ? 'All daily quests complete! Bonus XP added.'
              : 'Recall strengthened and XP recorded.',
            xp: gainedXp,
            kind: 'quiz',
          });
        }

        if (remoteUserId) {
          syncProfileNow(draft);
          void insertRemoteQuizAttempt(remoteUserId, experienceId, score, exp?.quiz.length ?? 3, answers);
          if (experienceId.startsWith('up-')) {
            const lesson = draft.uploadedItems.find((l) => l.id === experienceId);
            if (lesson) void upsertRemoteLesson(remoteUserId, lesson, nextRecord);
          }
          for (const a of addedActs) void insertRemoteActivity(remoteUserId, a);
        }

        return draft;
      });
    },
    [allExperiences, awardQuestIfNew, evaluateAchievements, queueCelebration, remoteUserId, syncProfileNow],
  );

  const toggleSaveTakeaway = useCallback(
    (takeawayId: string, label: string) => {
      setPersisted((prev) => {
        const exists = prev.savedTakeawayIds.includes(takeawayId);
        if (exists) {
          const next = {
            ...prev,
            savedTakeawayIds: prev.savedTakeawayIds.filter((id) => id !== takeawayId),
          };
          syncProfileNow(next);
          return next;
        }
        const alreadyRewarded = prev.rewardedTakeawayIds.includes(takeawayId);
        const nextSaved = [takeawayId, ...prev.savedTakeawayIds];
        const draft: PersistedLearningState = {
          ...prev,
          savedTakeawayIds: nextSaved,
          rewardedTakeawayIds: alreadyRewarded
            ? prev.rewardedTakeawayIds
            : [...prev.rewardedTakeawayIds, takeawayId],
        };
        const addedActs: ActivityEntry[] = [];
        if (!alreadyRewarded) {
          draft.xp += 5;
          const act: ActivityEntry = {
            id: `act-${Date.now()}-${takeawayId}`,
            label: `Saved idea: ${label.slice(0, 42)}${label.length > 42 ? '…' : ''}`,
            xp: 5,
            timestamp: 'Just now',
          };
          addedActs.push(act);
          draft.activityLog = [act, ...draft.activityLog].slice(0, 14);
        }
        if (nextSaved.length >= 3) {
          const q = awardQuestIfNew(draft, 'quest-revisit');
          addedActs.push(...q.newActivities);
        }
        if (!alreadyRewarded) {
          queueCelebration({
            id: `cel-${Date.now()}`,
            title: 'Added to Ideas worth keeping',
            subtitle: 'Saved to your personal knowledge collection.',
            xp: 5,
            kind: 'xp',
          });
        }
        if (remoteUserId) {
          syncProfileNow(draft);
          for (const a of addedActs) void insertRemoteActivity(remoteUserId, a);
        }
        return draft;
      });
    },
    [awardQuestIfNew, queueCelebration, remoteUserId, syncProfileNow],
  );

  const toggleBookmarkExperience = useCallback(
    (experienceId: string) => {
      setPersisted((prev) => {
        const exists = prev.bookmarkedExperienceIds.includes(experienceId);
        const next = {
          ...prev,
          bookmarkedExperienceIds: exists
            ? prev.bookmarkedExperienceIds.filter((id) => id !== experienceId)
            : [experienceId, ...prev.bookmarkedExperienceIds],
        };
        syncProfileNow(next);
        return next;
      });
    },
    [syncProfileNow],
  );

  const toggleFavouriteExperience = useCallback(
    (experienceId: string) => {
      setPersisted((prev) => {
        const exists = prev.favouriteExperienceIds.includes(experienceId);
        const next = {
          ...prev,
          favouriteExperienceIds: exists
            ? prev.favouriteExperienceIds.filter((id) => id !== experienceId)
            : [experienceId, ...prev.favouriteExperienceIds],
        };
        syncProfileNow(next);
        return next;
      });
    },
    [syncProfileNow],
  );

  const addAudioBookmark = useCallback(
    (experienceId: string, seconds: number, label = '') => {
      const cleanSec = Math.max(0, Math.floor(seconds));
      const bm: AudioBookmark = {
        id: `bm-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        seconds: cleanSec,
        label: label.trim() || `Bookmark @ ${Math.floor(cleanSec / 60)}:${String(cleanSec % 60).padStart(2, '0')}`,
      };
      setPersisted((prev) => {
        const current = prev.bookmarksByExperience[experienceId] ?? [];
        const updatedMap = {
          ...prev.bookmarksByExperience,
          [experienceId]: [...current, bm].sort((a, b) => a.seconds - b.seconds),
        };
        if (remoteUserId) {
          try {
            localStorage.setItem(`sutra_fm_audio_bookmarks_${remoteUserId}`, JSON.stringify(updatedMap));
          } catch {
            // ignore
          }
        }
        return { ...prev, bookmarksByExperience: updatedMap };
      });
    },
    [remoteUserId],
  );

  const removeAudioBookmark = useCallback(
    (experienceId: string, bookmarkId: string) => {
      setPersisted((prev) => {
        const current = prev.bookmarksByExperience[experienceId] ?? [];
        const updatedMap = {
          ...prev.bookmarksByExperience,
          [experienceId]: current.filter((b) => b.id !== bookmarkId),
        };
        if (remoteUserId) {
          try {
            localStorage.setItem(`sutra_fm_audio_bookmarks_${remoteUserId}`, JSON.stringify(updatedMap));
          } catch {
            // ignore
          }
        }
        return { ...prev, bookmarksByExperience: updatedMap };
      });
    },
    [remoteUserId],
  );

  const markIdeaRevisited = useCallback(
    (label: string) => {
      setPersisted((prev) => {
        const draft: PersistedLearningState = { ...prev };
        const quest = awardQuestIfNew(draft, 'quest-revisit');
        if (quest.questXp > 0) {
          queueCelebration({
            id: `cel-${Date.now()}`,
            title: quest.completedAll ? 'Daily quest complete!' : 'Idea revisited',
            subtitle: label,
            xp: quest.questXp + quest.bonusEarned,
            kind: 'quest',
          });
          if (remoteUserId) {
            syncProfileNow(draft);
            for (const a of quest.newActivities) void insertRemoteActivity(remoteUserId, a);
          }
        }
        return draft;
      });
    },
    [awardQuestIfNew, queueCelebration, remoteUserId, syncProfileNow],
  );

  const upsertExperience = useCallback(
    (experience: UniverseExperience) => {
      setPersisted((prev) => {
        const exists = prev.uploadedItems.some((item) => item.id === experience.id);
        const nextItems = exists
          ? prev.uploadedItems.map((item) => (item.id === experience.id ? experience : item))
          : [experience, ...prev.uploadedItems];
        const shouldLog = !exists && (experience.jobStatus ?? 'ready') === 'ready';
        const addedAct: ActivityEntry | null = shouldLog
          ? { id: `act-${Date.now()}-upload`, label: `Created “${experience.title}”`, xp: 0, timestamp: 'Just now' }
          : null;
        const next: PersistedLearningState = {
          ...prev,
          uploadedItems: nextItems,
          activityLog: addedAct ? [addedAct, ...prev.activityLog].slice(0, 14) : prev.activityLog,
        };
        if (remoteUserId) {
          void upsertRemoteLesson(remoteUserId, experience, prev.records[experience.id]);
          if (addedAct) void insertRemoteActivity(remoteUserId, addedAct);
        }
        return next;
      });
    },
    [remoteUserId],
  );

  const addExperience = upsertExperience;

  const setLessonAudioPath = useCallback(
    (experienceId: string, language: SupportedLanguage, path: string) => {
      setPersisted((prev) => {
        const target = prev.uploadedItems.find((i) => i.id === experienceId);
        if (!target) return prev;
        const updated: UniverseExperience = {
          ...target,
          audioPaths: { ...(target.audioPaths ?? {}), [language]: path },
        };
        if (remoteUserId) {
          void upsertRemoteLesson(remoteUserId, updated, prev.records[experienceId]);
        }
        return {
          ...prev,
          uploadedItems: prev.uploadedItems.map((i) => (i.id === experienceId ? updated : i)),
        };
      });
    },
    [remoteUserId],
  );

  const deleteUploadedExperience = useCallback(
    (experienceId: string) => {
      void deleteAudioForExperience(experienceId);
      const target = persistedRef.current.uploadedItems.find((item) => item.id === experienceId);
      if (remoteUserId) {
        void deleteRemoteLesson(remoteUserId, target, experienceId);
      }
      setPersisted((prev) => {
        const takeawayIds = new Set((target?.takeaways ?? []).map((t) => t.id));
        const { [experienceId]: _rec, ...restRecords } = prev.records;
        const { [experienceId]: _notes, ...restNotes } = prev.notesByExperience;
        const flashcardPrefix = `fc-${experienceId}-`;
        const restFlashcards: Record<string, FlashcardProgress> = {};
        for (const [k, v] of Object.entries(prev.flashcards)) {
          if (!k.startsWith(flashcardPrefix)) restFlashcards[k] = v;
        }
        const next: PersistedLearningState = {
          ...prev,
          uploadedItems: prev.uploadedItems.filter((item) => item.id !== experienceId),
          records: restRecords,
          notesByExperience: restNotes,
          flashcards: restFlashcards,
          bookmarkedExperienceIds: prev.bookmarkedExperienceIds.filter((id) => id !== experienceId),
          savedTakeawayIds: prev.savedTakeawayIds.filter((id) => !takeawayIds.has(id)),
          rewardedTakeawayIds: prev.rewardedTakeawayIds.filter((id) => !takeawayIds.has(id)),
        };
        syncProfileNow(next);
        return next;
      });
    },
    [remoteUserId, syncProfileNow],
  );

  const setTranscript = useCallback(
    (experienceId: string, language: SupportedLanguage, text: string) => {
      setPersisted((prev) => {
        const target = prev.uploadedItems.find((i) => i.id === experienceId);
        if (!target) return prev;
        const updated: UniverseExperience = {
          ...target,
          transcripts: { ...target.transcripts, [language]: text },
        };
        if (remoteUserId) {
          void upsertRemoteLesson(remoteUserId, updated, prev.records[experienceId]);
        }
        return {
          ...prev,
          uploadedItems: prev.uploadedItems.map((item) => (item.id === experienceId ? updated : item)),
        };
      });
    },
    [remoteUserId],
  );

  const addNote = useCallback(
    (experienceId: string, text: string, timestampSeconds?: number) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const note: LessonNote = {
        id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        text: trimmed,
        createdAt: new Date().toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
        timestampSeconds,
      };
      if (remoteUserId) void upsertRemoteNote(remoteUserId, experienceId, note);
      setPersisted((prev) => ({
        ...prev,
        notesByExperience: {
          ...prev.notesByExperience,
          [experienceId]: [note, ...(prev.notesByExperience[experienceId] ?? [])],
        },
      }));
    },
    [remoteUserId],
  );

  const updateNote = useCallback(
    (experienceId: string, noteId: string, text: string) => {
      const trimmed = text.trim();
      if (!trimmed) return;
      const editedLabel = new Date().toLocaleString(undefined, {
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
      setPersisted((prev) => {
        const nextNotes = (prev.notesByExperience[experienceId] ?? []).map((n) =>
          n.id === noteId ? { ...n, text: trimmed, updatedAt: editedLabel } : n,
        );
        const updated = nextNotes.find((n) => n.id === noteId);
        if (remoteUserId && updated) void upsertRemoteNote(remoteUserId, experienceId, updated);
        return {
          ...prev,
          notesByExperience: {
            ...prev.notesByExperience,
            [experienceId]: nextNotes,
          },
        };
      });
    },
    [remoteUserId],
  );

  const deleteNote = useCallback(
    (experienceId: string, noteId: string) => {
      if (remoteUserId) void deleteRemoteNote(remoteUserId, noteId);
      setPersisted((prev) => ({
        ...prev,
        notesByExperience: {
          ...prev.notesByExperience,
          [experienceId]: (prev.notesByExperience[experienceId] ?? []).filter((n) => n.id !== noteId),
        },
      }));
    },
    [remoteUserId],
  );

  const reviewCard = useCallback(
    (cardId: string, remembered: boolean) => {
      setPersisted((prev) => {
        const nextProgress = reviewFlashcard(prev.flashcards[cardId], remembered);
        const draft: PersistedLearningState = {
          ...prev,
          flashcards: {
            ...prev.flashcards,
            [cardId]: nextProgress,
          },
        };
        let newActs: ActivityEntry[] = [];
        if (remembered) {
          newActs = awardQuestIfNew(draft, 'quest-revisit').newActivities;
        }
        if (remoteUserId) {
          void upsertRemoteFlashcard(remoteUserId, cardId, extractLessonIdFromCardId(cardId), nextProgress);
          if (remembered) {
            syncProfileNow(draft);
            for (const a of newActs) void insertRemoteActivity(remoteUserId, a);
          }
        }
        return draft;
      });
    },
    [awardQuestIfNew, remoteUserId, syncProfileNow],
  );

  const unlockPublishedAchievement = useCallback(
    (title: string) => {
      setPersisted((prev) => {
        const already = prev.unlockedAchievementIds.includes('first-published');
        const act: ActivityEntry = {
          id: `act-${Date.now()}-pub`,
          label: `Published “${title}”`,
          xp: already ? 0 : 30,
          timestamp: 'Just now',
        };
        const next: PersistedLearningState = {
          ...prev,
          xp: already ? prev.xp : prev.xp + 30,
          unlockedAchievementIds: already
            ? prev.unlockedAchievementIds
            : [...prev.unlockedAchievementIds, 'first-published'],
          activityLog: [act, ...prev.activityLog].slice(0, 14),
        };
        if (!already) {
          queueCelebration({
            id: `cel-${Date.now()}-pub`,
            title: 'Achievement unlocked: First Published Resource',
            subtitle: `Shared “${title}” with the Sutra.fm community.`,
            xp: 30,
            kind: 'achievement',
          });
        }
        if (remoteUserId) {
          syncProfileNow(next);
          void insertRemoteActivity(remoteUserId, act);
        }
        return next;
      });
    },
    [queueCelebration, remoteUserId, syncProfileNow],
  );

  const deleteAllMyData = useCallback(() => {
    const prevItems = persistedRef.current.uploadedItems;
    if (remoteUserId) {
      for (const item of prevItems) {
        void deleteRemoteLesson(remoteUserId, item, item.id);
      }
      void upsertRemoteProfileStats(remoteUserId, {
        xp: 0,
        dailyStats: {},
        sampleRecords: {},
        languagesExplored: [],
        unlockedAchievementIds: [],
        savedTakeawayIds: [],
        rewardedTakeawayIds: [],
        bookmarkedExperienceIds: [],
        favouriteExperienceIds: [],
      }).catch(() => undefined);
    }
    const fresh = buildInitialState();
    setPersisted(fresh);
    void clearAllAudio();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, [remoteUserId]);

  const todayKey = toLocalDateKey();
  const todayStat = persisted.dailyStats[todayKey];
  const weeklyMinutes = useMemo(() => getWeeklySeries(persisted.dailyStats, todayKey), [persisted.dailyStats, todayKey]);
  const weeklyTotalMinutes = useMemo(
    () => weeklyMinutes.reduce((sum, item) => sum + item.minutes, 0),
    [weeklyMinutes],
  );
  const streakDays = useMemo(() => computeStreak(persisted.dailyStats, todayKey), [persisted.dailyStats, todayKey]);
  const longestStreak = useMemo(() => computeLongestStreak(persisted.dailyStats), [persisted.dailyStats]);

  const viewState: LearningViewState = useMemo(
    () => ({
      ...persisted,
      streakDays,
      longestStreak,
      todayMinutes: statMinutes(todayStat),
      weeklyMinutes,
      completedQuestIds: todayStat?.questIds ?? [],
      questBonusClaimed: todayStat?.questBonusClaimed ?? false,
    }),
    [persisted, streakDays, longestStreak, todayStat, weeklyMinutes],
  );

  const levelInfo = useMemo(() => computeLevelInfo(persisted.xp, LEVELS), [persisted.xp]);
  const completedCount = useMemo(
    () => Object.values(persisted.records).filter((r) => r.completed).length,
    [persisted.records],
  );

  return (
    <LearningContext.Provider
      value={{
        state: viewState,
        allExperiences,
        userExperiences,
        celebration,
        dismissCelebration,
        levelInfo,
        weeklyTotalMinutes,
        completedCount,
        remoteSyncLoading,
        localImportCount: pendingLocalLessons.length,
        importingLocal,
        importLocalLessons,
        dismissLocalImport,
        markLanguageExplored,
        recordListeningSeconds,
        updateExperienceProgress,
        completeExperience,
        completeQuiz,
        toggleSaveTakeaway,
        toggleBookmarkExperience,
        toggleFavouriteExperience,
        addAudioBookmark,
        removeAudioBookmark,
        markIdeaRevisited,
        addExperience,
        upsertExperience,
        setLessonAudioPath,
        deleteUploadedExperience,
        setTranscript,
        addNote,
        updateNote,
        deleteNote,
        reviewCard,
        unlockPublishedAchievement,
        deleteAllMyData,
        resetDemoProgress: deleteAllMyData,
      }}
    >
      {children}
    </LearningContext.Provider>
  );
}

export function useLearning() {
  const ctx = useContext(LearningContext);
  if (!ctx) throw new Error('useLearning must be used inside LearningProvider');
  return ctx;
}
