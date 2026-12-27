import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { SupportedLanguage } from '../data/demoExperiences';
import {
  ACHIEVEMENTS,
  DAILY_QUESTS,
  DAILY_QUEST_BONUS_XP,
  LEVELS,
  UNIVERSE_EXPERIENCES,
  WEEKLY_ACTIVITY_TEMPLATE,
  type KnowledgeCategory,
  type LevelDefinition,
  type UniverseExperience,
} from '../data/learningUniverse';

export interface ExperienceRecord {
  progress: number;
  completed: boolean;
  listenedXpAwarded: boolean;
  quizCompleted: boolean;
  quizScore: number;
  quizXpAwarded: boolean;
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
  streakDays: number;
  longestStreak: number;
  todayMinutes: number;
  dailyGoalMinutes: number;
  weeklyMinutes: { day: string; minutes: number }[];
  records: Record<string, ExperienceRecord>;
  completedQuestIds: string[];
  questBonusClaimed: boolean;
  savedTakeawayIds: string[];
  rewardedTakeawayIds: string[];
  bookmarkedExperienceIds: string[];
  languagesExplored: SupportedLanguage[];
  unlockedAchievementIds: string[];
  uploadedItems: UniverseExperience[];
  activityLog: ActivityEntry[];
}

const STORAGE_KEY = 'sutra_fm_learning_universe_v2';

function buildInitialState(): PersistedLearningState {
  const initialRecords: Record<string, ExperienceRecord> = {};
  const initialSavedTakeaways: string[] = [];
  const initialBookmarked: string[] = [];

  for (const exp of UNIVERSE_EXPERIENCES) {
    const done = exp.initialProgress >= 100;
    initialRecords[exp.id] = {
      progress: exp.initialProgress,
      completed: done,
      listenedXpAwarded: done,
      quizCompleted: exp.id === 'deep-work' || exp.id === 'atomic-habits',
      quizScore: exp.id === 'deep-work' ? 3 : exp.id === 'atomic-habits' ? 2 : 0,
      quizXpAwarded: exp.id === 'deep-work' || exp.id === 'atomic-habits',
    };
    if (exp.isBookmarkedInitially) {
      initialBookmarked.push(exp.id);
    }
    for (const tk of exp.takeaways) {
      initialSavedTakeaways.push(tk.id);
    }
  }

  return {
    xp: 265,
    streakDays: 7,
    longestStreak: 12,
    todayMinutes: 18,
    dailyGoalMinutes: 30,
    weeklyMinutes: WEEKLY_ACTIVITY_TEMPLATE,
    records: initialRecords,
    completedQuestIds: [],
    questBonusClaimed: false,
    savedTakeawayIds: initialSavedTakeaways.slice(0, 5),
    rewardedTakeawayIds: initialSavedTakeaways.slice(0, 5),
    bookmarkedExperienceIds: initialBookmarked,
    languagesExplored: ['English', 'Hindi'],
    unlockedAchievementIds: ['first-listen', 'seven-day-streak', 'quiz-champion'],
    uploadedItems: [],
    activityLog: [
      { id: 'act-1', label: 'Finished “The Art of Deep Work”', xp: 20, timestamp: 'Yesterday' },
      { id: 'act-2', label: 'Completed 3/3 quiz on “The Art of Deep Work”', xp: 15, timestamp: 'Yesterday' },
      { id: 'act-3', label: 'Saved takeaway from “Consensus in Distributed Systems”', xp: 5, timestamp: '2 days ago' },
      { id: 'act-4', label: 'Completed Hindi session “Systems Over Sudden Resolutions”', xp: 20, timestamp: '2 days ago' },
    ],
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
      records: { ...fallback.records, ...(parsed.records ?? {}) },
      weeklyMinutes:
        Array.isArray(parsed.weeklyMinutes) && parsed.weeklyMinutes.length === 7
          ? parsed.weeklyMinutes
          : fallback.weeklyMinutes,
    };
  } catch {
    return buildInitialState();
  }
}

export function getLevelInfo(xp: number): {
  current: LevelDefinition;
  next: LevelDefinition | null;
  progressPercent: number;
} {
  let current = LEVELS[0];
  for (const lvl of LEVELS) {
    if (xp >= lvl.minXp) current = lvl;
  }
  const idx = LEVELS.findIndex((l) => l.level === current.level);
  const next = idx >= 0 && idx < LEVELS.length - 1 ? LEVELS[idx + 1] : null;
  if (!next) {
    return { current, next: null, progressPercent: 100 };
  }
  const span = Math.max(1, next.minXp - current.minXp);
  const progressPercent = Math.min(100, Math.max(0, Math.round(((xp - current.minXp) / span) * 100)));
  return { current, next, progressPercent };
}

interface LearningContextValue {
  state: PersistedLearningState;
  allExperiences: UniverseExperience[];
  celebration: CelebrationEvent | null;
  dismissCelebration: () => void;
  levelInfo: { current: LevelDefinition; next: LevelDefinition | null; progressPercent: number };
  weeklyTotalMinutes: number;
  completedCount: number;
  markLanguageExplored: (lang: SupportedLanguage) => void;
  updateExperienceProgress: (experienceId: string, progress: number) => void;
  completeExperience: (experienceId: string) => void;
  completeQuiz: (experienceId: string, score: number) => void;
  toggleSaveTakeaway: (takeawayId: string, label: string) => void;
  toggleBookmarkExperience: (experienceId: string) => void;
  markIdeaRevisited: (label: string) => void;
  completeQuestManually: (questId: 'quest-listen' | 'quest-quiz' | 'quest-revisit') => void;
  addExperience: (experience: UniverseExperience) => void;
  setTranscript: (experienceId: string, language: SupportedLanguage, text: string) => void;
  unlockPublishedAchievement: (title: string) => void;
  resetDemoProgress: () => void;
}

const LearningContext = createContext<LearningContextValue | null>(null);

export function LearningProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedLearningState>(loadState);
  const [celebration, setCelebration] = useState<CelebrationEvent | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage limits
    }
  }, [state]);

  const queueCelebration = useCallback((event: CelebrationEvent) => {
    setCelebration(event);
  }, []);

  const dismissCelebration = useCallback(() => {
    setCelebration(null);
  }, []);

  const allExperiences = useMemo(
    () => [...state.uploadedItems, ...UNIVERSE_EXPERIENCES],
    [state.uploadedItems]
  );

  // Evaluate newly unlocked achievements cleanly
  const checkAchievements = useCallback(
    (next: PersistedLearningState): { ids: string[]; newlyUnlocked: string[] } => {
      const completedTotal = Object.values(next.records).filter((r) => r.completed).length;
      const hasPerfectQuiz = Object.values(next.records).some((r) => r.quizCompleted && r.quizScore === 3);
      const nextSet = new Set(next.unlockedAchievementIds);
      const newlyUnlocked: string[] = [];

      const unlock = (id: string) => {
        if (!nextSet.has(id)) {
          nextSet.add(id);
          newlyUnlocked.push(id);
        }
      };

      if (completedTotal >= 1) unlock('first-listen');
      if (completedTotal >= 5) unlock('curious-mind');
      if (completedTotal >= 10) unlock('knowledge-seeker');
      if (next.streakDays >= 7) unlock('seven-day-streak');
      if (hasPerfectQuiz) unlock('quiz-champion');
      if (next.languagesExplored.length >= 3) unlock('multilingual-explorer');
      const weeklyMins = next.weeklyMinutes.reduce((s, d) => s + d.minutes, 0);
      if (weeklyMins >= next.dailyGoalMinutes * 7) unlock('weekly-goal-achieved');
      const completedPaper = UNIVERSE_EXPERIENCES.some(
        (exp) => exp.contentType === 'Research Paper' && next.records[exp.id]?.completed
      );
      if (completedPaper) unlock('first-research-paper');

      return { ids: Array.from(nextSet), newlyUnlocked };
    },
    []
  );

  const awardQuestIfNew = useCallback(
    (
      draft: PersistedLearningState,
      questId: 'quest-listen' | 'quest-quiz' | 'quest-revisit'
    ): { bonusEarned: number; questXp: number; completedAll: boolean } => {
      if (draft.completedQuestIds.includes(questId)) {
        return { bonusEarned: 0, questXp: 0, completedAll: false };
      }
      const def = DAILY_QUESTS.find((q) => q.id === questId);
      const questXp = def?.xpReward ?? 15;
      draft.completedQuestIds = [...draft.completedQuestIds, questId];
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

      const completedAll = DAILY_QUESTS.every((q) => draft.completedQuestIds.includes(q.id));
      let bonusEarned = 0;
      if (completedAll && !draft.questBonusClaimed) {
        draft.questBonusClaimed = true;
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

      return { bonusEarned, questXp, completedAll };
    },
    []
  );

  const markLanguageExplored = useCallback(
    (lang: SupportedLanguage) => {
      setState((prev) => {
        if (prev.languagesExplored.includes(lang)) return prev;
        const next: PersistedLearningState = {
          ...prev,
          languagesExplored: [...prev.languagesExplored, lang],
        };
        const ach = checkAchievements(next);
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
    [checkAchievements, queueCelebration]
  );

  const updateExperienceProgress = useCallback((experienceId: string, progress: number) => {
    setState((prev) => {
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
      setState((prev) => {
        const existing = prev.records[experienceId] ?? {
          progress: 0,
          completed: false,
          listenedXpAwarded: false,
          quizCompleted: false,
          quizScore: 0,
          quizXpAwarded: false,
        };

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
          weeklyMinutes: prev.weeklyMinutes.map((d, i) =>
            i === 6 ? { ...d, minutes: d.minutes + (existing.listenedXpAwarded ? 0 : 2) } : d
          ),
          todayMinutes: prev.todayMinutes + (existing.listenedXpAwarded ? 0 : 2),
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

        const ach = checkAchievements(draft);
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
    [allExperiences, awardQuestIfNew, checkAchievements, queueCelebration]
  );

  const completeQuiz = useCallback(
    (experienceId: string, score: number) => {
      const exp = allExperiences.find((item) => item.id === experienceId);
      setState((prev) => {
        const existing = prev.records[experienceId] ?? {
          progress: 0,
          completed: false,
          listenedXpAwarded: false,
          quizCompleted: false,
          quizScore: 0,
          quizXpAwarded: false,
        };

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

        const ach = checkAchievements(draft);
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
    [allExperiences, awardQuestIfNew, checkAchievements, queueCelebration]
  );

  const toggleSaveTakeaway = useCallback(
    (takeawayId: string, label: string) => {
      setState((prev) => {
        const exists = prev.savedTakeawayIds.includes(takeawayId);
        if (exists) {
          return {
            ...prev,
            savedTakeawayIds: prev.savedTakeawayIds.filter((id) => id !== takeawayId),
          };
        }
        const alreadyRewarded = prev.rewardedTakeawayIds.includes(takeawayId);
        const draft: PersistedLearningState = {
          ...prev,
          savedTakeawayIds: [takeawayId, ...prev.savedTakeawayIds],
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
    [queueCelebration]
  );

  const toggleBookmarkExperience = useCallback((experienceId: string) => {
    setState((prev) => {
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
      setState((prev) => {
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
    [awardQuestIfNew, queueCelebration]
  );

  const completeQuestManually = useCallback(
    (questId: 'quest-listen' | 'quest-quiz' | 'quest-revisit') => {
      setState((prev) => {
        if (prev.completedQuestIds.includes(questId)) return prev;
        const draft: PersistedLearningState = { ...prev };
        const result = awardQuestIfNew(draft, questId);
        if (result.questXp > 0) {
          queueCelebration({
            id: `cel-${Date.now()}`,
            title: result.completedAll ? 'All daily quests finished!' : 'Quest step checked off',
            subtitle: result.completedAll
              ? `Earned +${DAILY_QUEST_BONUS_XP} bonus XP for today’s rhythm.`
              : 'Consistent curiosity keeps your streak strong.',
            xp: result.questXp + result.bonusEarned,
            kind: 'quest',
          });
        }
        return draft;
      });
    },
    [awardQuestIfNew, queueCelebration]
  );

  const addExperience = useCallback((experience: UniverseExperience) => {
    setState((prev) => ({
      ...prev,
      uploadedItems: [experience, ...prev.uploadedItems],
      activityLog: [
        { id: `act-${Date.now()}-upload`, label: `Created “${experience.title}”`, xp: 0, timestamp: 'Just now' },
        ...prev.activityLog,
      ].slice(0, 14),
    }));
  }, []);

  const setTranscript = useCallback((experienceId: string, language: SupportedLanguage, text: string) => {
    setState((prev) => ({
      ...prev,
      uploadedItems: prev.uploadedItems.map((item) =>
        item.id === experienceId ? { ...item, transcripts: { ...item.transcripts, [language]: text } } : item
      ),
    }));
  }, []);

  const unlockPublishedAchievement = useCallback(
    (title: string) => {
      setState((prev) => {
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
    [queueCelebration]
  );

  const resetDemoProgress = useCallback(() => {
    const fresh = buildInitialState();
    setState(fresh);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }, []);

  const levelInfo = useMemo(() => getLevelInfo(state.xp), [state.xp]);
  const weeklyTotalMinutes = useMemo(
    () => state.weeklyMinutes.reduce((sum, item) => sum + item.minutes, 0),
    [state.weeklyMinutes]
  );
  const completedCount = useMemo(
    () => Object.values(state.records).filter((r) => r.completed).length,
    [state.records]
  );

  return (
    <LearningContext.Provider
      value={{
        state,
        allExperiences,
        celebration,
        dismissCelebration,
        levelInfo,
        weeklyTotalMinutes,
        completedCount,
        markLanguageExplored,
        updateExperienceProgress,
        completeExperience,
        completeQuiz,
        toggleSaveTakeaway,
        toggleBookmarkExperience,
        markIdeaRevisited,
        completeQuestManually,
        addExperience,
        setTranscript,
        unlockPublishedAchievement,
        resetDemoProgress,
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
