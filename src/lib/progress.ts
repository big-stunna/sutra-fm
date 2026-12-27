import type { SupportedLanguage } from '../data/demoExperiences';
import type { LevelDefinition, UniverseExperience } from '../data/learningUniverse';

export interface DailyActivityStat {
  seconds: number;
  episodes: number;
  quizzes: number;
  questIds: string[];
  questBonusClaimed: boolean;
}

export interface ProgressRecord {
  progress: number;
  completed: boolean;
  listenedXpAwarded: boolean;
  quizCompleted: boolean;
  quizScore: number;
  quizXpAwarded: boolean;
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

export function toLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return toLocalDateKey(dt);
}

export function isDayActive(stat: DailyActivityStat | undefined): boolean {
  if (!stat) return false;
  return stat.seconds > 0 || stat.episodes > 0 || stat.quizzes > 0;
}

export function statMinutes(stat: DailyActivityStat | undefined): number {
  if (!stat || stat.seconds <= 0) return 0;
  return Math.floor(stat.seconds / 60);
}

export function computeStreak(dailyStats: Record<string, DailyActivityStat>, todayKey: string): number {
  let cursor = isDayActive(dailyStats[todayKey]) ? todayKey : shiftDateKey(todayKey, -1);
  if (!isDayActive(dailyStats[cursor])) return 0;
  let streak = 0;
  while (isDayActive(dailyStats[cursor])) {
    streak++;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

export function computeLongestStreak(dailyStats: Record<string, DailyActivityStat>): number {
  const activeDates = Object.keys(dailyStats).filter((k) => isDayActive(dailyStats[k])).sort();
  if (activeDates.length === 0) return 0;
  let best = 1;
  let run = 1;
  for (let i = 1; i < activeDates.length; i++) {
    if (shiftDateKey(activeDates[i - 1], 1) === activeDates[i]) {
      run++;
      if (run > best) best = run;
    } else {
      run = 1;
    }
  }
  return best;
}

export interface WeeklyDayPoint {
  dateKey: string;
  day: string;
  minutes: number;
  episodes: number;
  quizzes: number;
}

export function getWeeklySeries(
  dailyStats: Record<string, DailyActivityStat>,
  todayKey: string,
): WeeklyDayPoint[] {
  const out: WeeklyDayPoint[] = [];
  for (let offset = -6; offset <= 0; offset++) {
    const dateKey = shiftDateKey(todayKey, offset);
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1);
    const stat = dailyStats[dateKey];
    out.push({
      dateKey,
      day: WEEKDAYS[dt.getDay()],
      minutes: statMinutes(stat),
      episodes: stat?.episodes ?? 0,
      quizzes: stat?.quizzes ?? 0,
    });
  }
  return out;
}

export function computeLevelInfo(
  xp: number,
  levels: LevelDefinition[],
): {
  current: LevelDefinition;
  next: LevelDefinition | null;
  progressPercent: number;
} {
  let current = levels[0];
  for (const lvl of levels) {
    if (xp >= lvl.minXp) current = lvl;
  }
  const idx = levels.findIndex((l) => l.level === current.level);
  const next = idx >= 0 && idx < levels.length - 1 ? levels[idx + 1] : null;
  if (!next) {
    return { current, next: null, progressPercent: 100 };
  }
  const span = Math.max(1, next.minXp - current.minXp);
  const progressPercent = Math.min(100, Math.max(0, Math.round(((xp - current.minXp) / span) * 100)));
  return { current, next, progressPercent };
}

export function computeUnlockedAchievements(params: {
  existingUnlockedIds: string[];
  records: Record<string, ProgressRecord>;
  allExperiences: UniverseExperience[];
  streakDays: number;
  weeklyTotalMinutes: number;
  dailyGoalMinutes: number;
  languagesExplored: SupportedLanguage[];
}): { ids: string[]; newlyUnlocked: string[] } {
  const {
    existingUnlockedIds,
    records,
    allExperiences,
    streakDays,
    weeklyTotalMinutes,
    dailyGoalMinutes,
    languagesExplored,
  } = params;

  const completedTotal = Object.values(records).filter((r) => r.completed).length;
  const hasPerfectQuiz = Object.values(records).some((r) => r.quizCompleted && r.quizScore === 3);
  const nextSet = new Set(existingUnlockedIds);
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
  if (streakDays >= 7) unlock('seven-day-streak');
  if (hasPerfectQuiz) unlock('quiz-champion');
  if (languagesExplored.length >= 3) unlock('multilingual-explorer');
  if (weeklyTotalMinutes >= dailyGoalMinutes * 7) unlock('weekly-goal-achieved');
  const completedPaper = allExperiences.some(
    (exp) => exp.contentType === 'Research Paper' && records[exp.id]?.completed,
  );
  if (completedPaper) unlock('first-research-paper');

  return { ids: Array.from(nextSet), newlyUnlocked };
}
