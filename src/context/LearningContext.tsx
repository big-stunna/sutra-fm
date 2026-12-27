import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { SupportedLanguage } from '../data/demoExperiences';
import {
  ACHIEVEMENTS,
  DAILY_QUESTS,
  DAILY_QUEST_BONUS_XP,
  LEVELS,
  UNIVERSE_EXPERIENCES,
  WEEKLY_ACTIVITY_TEMPLATE,
  type ContentType,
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

export interface UploadedExperienceMeta {
  id: string;
  title: string;
  fileName: string;
  fileSize: string;
  language: SupportedLanguage;
  category: KnowledgeCategory;
  style: string;
  createdAt: string;
  durationLabel: string;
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
  uploadedItems: UploadedExperienceMeta[];
  activityLog: ActivityEntry[];
}

const STORAGE_KEY = 'sutra_fm_learning_universe_v1';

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
    uploadedItems: [
      {
        id: 'up-sample-1',
        title: 'Operating Systems — Memory Paging Notes',
        fileName: 'os-memory-paging.pdf',
        fileSize: '1.8 MB',
        language: 'Hinglish',
        category: 'Engineering',
        style: 'Exam Revision',
        createdAt: '2 days ago',
        durationLabel: '2:12',
      },
    ],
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
  addUploadedExperience: (payload: {
    fileName: string;
    fileSize: string;
    language: SupportedLanguage;
    style: string;
    category: KnowledgeCategory;
  }) => UniverseExperience;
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

  const addUploadedExperiencesAsUniverse = useMemo<UniverseExperience[]>(() => {
    return state.uploadedItems.map((item) => ({
      id: item.id,
      title: item.title,
      sourceLabel: `Uploaded Document · ${item.fileName}`,
      description: `Preview learning experience staged locally from ${item.fileName} (${item.fileSize}) in ${item.style} format. Live synthesis connects in the next phase.`,
      contentType: 'Study Notes' as ContentType,
      category: item.category ?? ('General Knowledge' as KnowledgeCategory),
      language: item.language,
      durationSeconds: 132,
      durationLabel: item.durationLabel,
      lastAccessed: item.createdAt,
      initialProgress: 0,
      coverVariant: 'notebook',
      coverAccent: '#3478F6',
      takeaways: [
        {
          id: `tk-${item.id}-1`,
          experienceId: item.id,
          text: `Staged locally from ${item.fileName} in ${item.style} style for ${item.language} listening.`,
          sourceTitle: item.title,
          category: item.category ?? 'General Knowledge',
          savedDate: 'Today',
        },
      ],
      transcripts: {
        English: `This is a frontend preview workspace created from “${item.fileName}”. Connect the Sarvam Vision, Sarvam 105B, Mayura, and Bulbul pipeline to generate a tailored spoken briefing.`,
        Hindi: `यह “${item.fileName}” से तैयार किया गया एक फ्रंटएंड पूर्वावलोकन है। वास्तविक ऑडियो निर्माण अगले चरण में जुड़ेगा।`,
        Gujarati: `આ “${item.fileName}” પરથી તૈયાર થયેલું ફ્રન્ટએન્ડ પૂર્વાવલોકન છે. જીવંત ઓડિયો આગામી તબક્કામાં જોડાશે.`,
        Tamil: `இது “${item.fileName}” ஆவணத்திலிருந்து உருவாக்கப்பட்ட முன்னோட்டம். நேரடி ஆடியோ அடுத்த கட்டத்தில் இணைக்கப்படும்.`,
        Hinglish: `Yeh “${item.fileName}” se banaya gaya demo preview hai. Real voice synthesis next phase mein Sarvam backend ke saath connect hogi.`,
      },
      quiz: [
        {
          id: `q-${item.id}-1`,
          question: 'Which stage turns document pages into structured key concepts in Sutra.fm?',
          options: ['Sarvam Vision & 105B pipeline', 'Manual copy-pasting only', 'Browser cache clearing'],
          correctIndex: 0,
          explanation: 'The planned pipeline reads document structure and condenses core ideas before speech synthesis.',
        },
        {
          id: `q-${item.id}-2`,
          question: 'Which language was selected for this staged preview?',
          options: [item.language, 'Klingon', 'Esperanto'],
          correctIndex: 0,
          explanation: `You selected ${item.language} when setting up this experience.`,
        },
        {
          id: `q-${item.id}-3`,
          question: 'What reinforces understanding after listening to a short audio briefing?',
          options: ['A quick three-question knowledge check.', 'Closing notes permanently.', 'Skipping all reflection.'],
          correctIndex: 0,
          explanation: 'Active recall strengthens memory far better than passive listening alone.',
        },
      ],
      socialPosts: {
        linkedin: `Preparing my study notes from “${item.fileName}” as a concise 2-minute ${item.language} audio briefing on Sutra.fm.`,
        x: `Turning “${item.fileName}” into a 2-min ${item.language} audio reflection — preview staged in Sutra.fm.`,
      },
    }));
  }, [state.uploadedItems]);

  const allExperiences = useMemo(
    () => [...addUploadedExperiencesAsUniverse, ...UNIVERSE_EXPERIENCES],
    [addUploadedExperiencesAsUniverse]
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

  const addUploadedExperience = useCallback(
    (payload: {
      fileName: string;
      fileSize: string;
      language: SupportedLanguage;
      style: string;
      category: KnowledgeCategory;
    }): UniverseExperience => {
      const cleanTitle = payload.fileName
        .replace(/\.[^/.]+$/, '')
        .replace(/[_-]+/g, ' ')
        .replace(/\b\w/g, (c) => c.toUpperCase());

      const id = `up-${Date.now()}`;
      const newMeta: UploadedExperienceMeta = {
        id,
        title: cleanTitle || payload.fileName,
        fileName: payload.fileName,
        fileSize: payload.fileSize,
        language: payload.language,
        category: payload.category,
        style: payload.style,
        createdAt: 'Just now (demo)',
        durationLabel: '2:12',
      };

      setState((prev) => ({
        ...prev,
        uploadedItems: [newMeta, ...prev.uploadedItems],
        bookmarkedExperienceIds: [id, ...prev.bookmarkedExperienceIds],
        activityLog: [
          {
            id: `act-${Date.now()}-upload`,
            label: `Staged preview from “${payload.fileName}”`,
            xp: 0,
            timestamp: 'Just now',
          },
          ...prev.activityLog,
        ].slice(0, 14),
      }));

      return {
        id,
        title: newMeta.title,
        sourceLabel: `Uploaded Document · ${payload.fileName}`,
        description: `Frontend preview staged locally in ${payload.style} style for ${payload.language} narration.`,
        contentType: 'Study Notes',
        category: payload.category,
        language: payload.language,
        durationSeconds: 132,
        durationLabel: '2:12',
        lastAccessed: 'Just now',
        initialProgress: 0,
        coverVariant: 'notebook',
        coverAccent: '#3478F6',
        takeaways: [
          {
            id: `tk-${id}-1`,
            experienceId: id,
            text: `Staged locally from ${payload.fileName} in ${payload.style} style.`,
            sourceTitle: newMeta.title,
            category: payload.category,
            savedDate: 'Today',
          },
        ],
        transcripts: {
          English: `Demo preview prepared for “${payload.fileName}”. Once backend synthesis is connected, your uploaded material will become a concise spoken briefing.`,
          Hindi: `“${payload.fileName}” के लिए यह फ्रंटएंड पूर्वावलोकन तैयार है। वास्तविक ऑडियो अगले चरण में जुड़ेगा।`,
          Gujarati: `“${payload.fileName}” માટે આ ફ્રન્ટએન્ડ પૂર્વાવલોકન તૈયાર છે.`,
          Tamil: `“${payload.fileName}” ஆவணத்திற்கான முன்னோட்டம் தயார்.`,
          Hinglish: `“${payload.fileName}” ke liye demo preview ready hai. Live voice next phase mein connect hogi.`,
        },
        quiz: [
          {
            id: `q-${id}-1`,
            question: 'Which stage turns document pages into structured ideas in Sutra.fm?',
            options: ['Sarvam Vision & 105B pipeline', 'Random text shuffling', 'Browser refresh'],
            correctIndex: 0,
            explanation: 'Vision reads structure while 105B shapes core takeaways into a clear briefing.',
          },
          {
            id: `q-${id}-2`,
            question: 'Which language did you choose for this preview?',
            options: [payload.language, 'Latin', 'Ancient Greek'],
            correctIndex: 0,
            explanation: `Configured for ${payload.language}.`,
          },
          {
            id: `q-${id}-3`,
            question: 'Why include a three-question quiz right after listening?',
            options: ['To reinforce recall while ideas are fresh.', 'To slow down reading.', 'To hide takeaways.'],
            correctIndex: 0,
            explanation: 'Active recall locks key points into long-term memory.',
          },
        ],
        socialPosts: {
          linkedin: `Staged a new 2-minute ${payload.language} learning preview from “${payload.fileName}” in Sutra.fm.`,
          x: `Turning “${payload.fileName}” into a concise ${payload.language} learning session on Sutra.fm.`,
        },
      };
    },
    []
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
        addUploadedExperience,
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
