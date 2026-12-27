import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { SupportedLanguage } from '../data/demoExperiences';
import {
  ACHIEVEMENTS,
  DAILY_QUESTS,
  DAILY_QUEST_BONUS_XP,
  LEVELS,
  UNIVERSE_EXPERIENCES,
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
    languagesExplored: [],
    unlockedAchievementIds: [],
    uploadedItems: [],
    notesByExperience: {},
    flashcards: {},
    activityLog: [],
  };
}

function loadState(): PersistedLearningState {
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
  markLanguageExplored: (lang: SupportedLanguage) => void;
  recordListeningSeconds: (seconds: number) => void;
  updateExperienceProgress: (experienceId: string, progress: number) => void;
  completeExperience: (experienceId: string) => void;
  completeQuiz: (experienceId: string, score: number) => void;
  toggleSaveTakeaway: (takeawayId: string, label: string) => void;
  toggleBookmarkExperience: (experienceId: string) => void;
  markIdeaRevisited: (label: string) => void;
  addExperience: (experience: UniverseExperience) => void;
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

export function LearningProvider({ children }: { children: ReactNode }) {
  const [persisted, setPersisted] = useState<PersistedLearningState>(loadState);
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(persisted));
    } catch {
      // ignore storage limits
    }
  }, [persisted]);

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
    ): { bonusEarned: number; questXp: number; completedAll: boolean } => {
      const todayKey = toLocalDateKey();
      const dayStat = draft.dailyStats[todayKey] ?? emptyDayStat();
      if (dayStat.questIds.includes(questId)) {
        return { bonusEarned: 0, questXp: 0, completedAll: false };
      }
      const def = DAILY_QUESTS.find((q) => q.id === questId);
      const questXp = def?.xpReward ?? 15;
      const nextQuestIds = [...dayStat.questIds, questId];
      let nextBonusClaimed = dayStat.questBonusClaimed;
      let bonusEarned = 0;

      draft.xp += questXp;
      draft.activityLog = [
        {
          id: `act-${Date.now()}-${questId}`,
          label: `Completed quest: ${def?.title ?? questId}`,
          xp: questXp,
          timestamp: 'Just now',
        },
        ...draft.activityLog,
      ].slice(0, 14);

      const completedAll = DAILY_QUESTS.every((q) => nextQuestIds.includes(q.id));
      if (completedAll && !nextBonusClaimed) {
        nextBonusClaimed = true;
        bonusEarned = DAILY_QUEST_BONUS_XP;
        draft.xp += bonusEarned;
        draft.activityLog = [
          {
            id: `act-${Date.now()}-bonus`,
            label: 'All daily quests completed bonus',
            xp: bonusEarned,
            timestamp: 'Just now',
          },
          ...draft.activityLog,
        ].slice(0, 14);
      }

      draft.dailyStats = {
        ...draft.dailyStats,
        [todayKey]: {
          ...dayStat,
          questIds: nextQuestIds,
          questBonusClaimed: nextBonusClaimed,
        },
      };

      return { bonusEarned, questXp, completedAll };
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
        return next;
      });
    },
    [evaluateAchievements, queueCelebration],
  );

  const recordListeningSeconds = useCallback((seconds: number) => {
    if (seconds <= 0) return;
    const todayKey = toLocalDateKey();
    setPersisted((prev) => {
      const day = prev.dailyStats[todayKey] ?? emptyDayStat();
      return {
        ...prev,
        dailyStats: {
          ...prev.dailyStats,
          [todayKey]: { ...day, seconds: day.seconds + Math.round(seconds) },
        },
      };
    });
  }, []);

  const updateExperienceProgress = useCallback((experienceId: string, progress: number) => {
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
      return {
        ...prev,
        records: {
          ...prev.records,
          [experienceId]: { ...existing, progress: clamped },
        },
      };
    });
  }, []);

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

        const draft: PersistedLearningState = {
          ...prev,
          records: {
            ...prev.records,
            [experienceId]: {
              ...existing,
              progress: 100,
              completed: true,
              listenedXpAwarded: true,
            },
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
        if (!existing.listenedXpAwarded) {
          gainedXp += 20;
          draft.xp += 20;
          draft.activityLog = [
            {
              id: `act-${Date.now()}-listen`,
              label: `Completed “${exp?.title ?? 'Learning session'}”`,
              xp: 20,
              timestamp: 'Just now',
            },
            ...draft.activityLog,
          ].slice(0, 14);
        }

        const quest = awardQuestIfNew(draft, 'quest-listen');
        gainedXp += quest.questXp + quest.bonusEarned;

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

        return draft;
      });
    },
    [allExperiences, awardQuestIfNew, evaluateAchievements, queueCelebration],
  );

  const completeQuiz = useCallback(
    (experienceId: string, score: number) => {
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

        const draft: PersistedLearningState = {
          ...prev,
          records: {
            ...prev.records,
            [experienceId]: {
              ...existing,
              quizCompleted: true,
              quizScore: bestScore,
              quizXpAwarded: true,
            },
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
        if (!existing.quizXpAwarded) {
          gainedXp += 15;
          draft.xp += 15;
          draft.activityLog = [
            {
              id: `act-${Date.now()}-quiz`,
              label: `Quiz ${score}/3 on “${exp?.title ?? 'Session'}”`,
              xp: 15,
              timestamp: 'Just now',
            },
            ...draft.activityLog,
          ].slice(0, 14);
        }

        const quest = awardQuestIfNew(draft, 'quest-quiz');
        gainedXp += quest.questXp + quest.bonusEarned;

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

        return draft;
      });
    },
    [allExperiences, awardQuestIfNew, evaluateAchievements, queueCelebration],
  );

  const toggleSaveTakeaway = useCallback(
    (takeawayId: string, label: string) => {
      setPersisted((prev) => {
        const exists = prev.savedTakeawayIds.includes(takeawayId);
        if (exists) {
          return {
            ...prev,
            savedTakeawayIds: prev.savedTakeawayIds.filter((id) => id !== takeawayId),
          };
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
        if (!alreadyRewarded) {
          draft.xp += 5;
          draft.activityLog = [
            {
              id: `act-${Date.now()}-${takeawayId}`,
              label: `Saved idea: ${label.slice(0, 42)}${label.length > 42 ? '…' : ''}`,
              xp: 5,
              timestamp: 'Just now',
            },
            ...draft.activityLog,
          ].slice(0, 14);
        }
        if (nextSaved.length >= 3) {
          awardQuestIfNew(draft, 'quest-revisit');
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
        return draft;
      });
    },
    [awardQuestIfNew, queueCelebration],
  );

  const toggleBookmarkExperience = useCallback((experienceId: string) => {
    setPersisted((prev) => {
      const exists = prev.bookmarkedExperienceIds.includes(experienceId);
      return {
        ...prev,
        bookmarkedExperienceIds: exists
          ? prev.bookmarkedExperienceIds.filter((id) => id !== experienceId)
          : [experienceId, ...prev.bookmarkedExperienceIds],
      };
    });
  }, []);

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
        }
        return draft;
      });
    },
    [awardQuestIfNew, queueCelebration],
  );

  const addExperience = useCallback((experience: UniverseExperience) => {
    setPersisted((prev) => ({
      ...prev,
      uploadedItems: [experience, ...prev.uploadedItems],
      activityLog: [
        { id: `act-${Date.now()}-upload`, label: `Created “${experience.title}”`, xp: 0, timestamp: 'Just now' },
        ...prev.activityLog,
      ].slice(0, 14),
    }));
  }, []);

  const deleteUploadedExperience = useCallback((experienceId: string) => {
    void deleteAudioForExperience(experienceId);
    setPersisted((prev) => {
      const target = prev.uploadedItems.find((item) => item.id === experienceId);
      const takeawayIds = new Set((target?.takeaways ?? []).map((t) => t.id));
      const { [experienceId]: _rec, ...restRecords } = prev.records;
      const { [experienceId]: _notes, ...restNotes } = prev.notesByExperience;
      const flashcardPrefix = `fc-${experienceId}-`;
      const restFlashcards: Record<string, FlashcardProgress> = {};
      for (const [k, v] of Object.entries(prev.flashcards)) {
        if (!k.startsWith(flashcardPrefix)) restFlashcards[k] = v;
      }
      return {
        ...prev,
        uploadedItems: prev.uploadedItems.filter((item) => item.id !== experienceId),
        records: restRecords,
        notesByExperience: restNotes,
        flashcards: restFlashcards,
        bookmarkedExperienceIds: prev.bookmarkedExperienceIds.filter((id) => id !== experienceId),
        savedTakeawayIds: prev.savedTakeawayIds.filter((id) => !takeawayIds.has(id)),
        rewardedTakeawayIds: prev.rewardedTakeawayIds.filter((id) => !takeawayIds.has(id)),
      };
    });
  }, []);

  const setTranscript = useCallback((experienceId: string, language: SupportedLanguage, text: string) => {
    setPersisted((prev) => ({
      ...prev,
      uploadedItems: prev.uploadedItems.map((item) =>
        item.id === experienceId ? { ...item, transcripts: { ...item.transcripts, [language]: text } } : item,
      ),
    }));
  }, []);

  const addNote = useCallback((experienceId: string, text: string, timestampSeconds?: number) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const note: LessonNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      text: trimmed,
      createdAt: new Date().toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
      timestampSeconds,
    };
    setPersisted((prev) => ({
      ...prev,
      notesByExperience: {
        ...prev.notesByExperience,
        [experienceId]: [note, ...(prev.notesByExperience[experienceId] ?? [])],
      },
    }));
  }, []);

  const updateNote = useCallback((experienceId: string, noteId: string, text: string) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    setPersisted((prev) => ({
      ...prev,
      notesByExperience: {
        ...prev.notesByExperience,
        [experienceId]: (prev.notesByExperience[experienceId] ?? []).map((n) =>
          n.id === noteId
            ? {
                ...n,
                text: trimmed,
                updatedAt: new Date().toLocaleString(undefined, {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                }),
              }
            : n,
        ),
      },
    }));
  }, []);

  const deleteNote = useCallback((experienceId: string, noteId: string) => {
    setPersisted((prev) => ({
      ...prev,
      notesByExperience: {
        ...prev.notesByExperience,
        [experienceId]: (prev.notesByExperience[experienceId] ?? []).filter((n) => n.id !== noteId),
      },
    }));
  }, []);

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
        if (remembered) {
          awardQuestIfNew(draft, 'quest-revisit');
        }
        return draft;
      });
    },
    [awardQuestIfNew],
  );

  const unlockPublishedAchievement = useCallback(
    (title: string) => {
      setPersisted((prev) => {
        const already = prev.unlockedAchievementIds.includes('first-published');
        const next: PersistedLearningState = {
          ...prev,
          xp: already ? prev.xp : prev.xp + 30,
          unlockedAchievementIds: already
            ? prev.unlockedAchievementIds
            : [...prev.unlockedAchievementIds, 'first-published'],
          activityLog: [
            {
              id: `act-${Date.now()}-pub`,
              label: `Published “${title}”`,
              xp: already ? 0 : 30,
              timestamp: 'Just now',
            },
            ...prev.activityLog,
          ].slice(0, 14),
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
        return next;
      });
    },
    [queueCelebration],
  );

  const deleteAllMyData = useCallback(() => {
    const fresh = buildInitialState();
    setPersisted(fresh);
    void clearAllAudio();
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }, []);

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
        markLanguageExplored,
        recordListeningSeconds,
        updateExperienceProgress,
        completeExperience,
        completeQuiz,
        toggleSaveTakeaway,
        toggleBookmarkExperience,
        markIdeaRevisited,
        addExperience,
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
