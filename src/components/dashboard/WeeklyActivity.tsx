import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useLearning } from '../../context/LearningContext';

type MetricMode = 'minutes' | 'episodes' | 'quizzes';

const EPISODES_TEMPLATE = [2, 2, 1, 3, 2, 3, 1];
const QUIZZES_TEMPLATE = [1, 2, 1, 2, 1, 2, 1];

export function WeeklyActivity() {
  const { state, weeklyTotalMinutes } = useLearning();
  const [mode, setMode] = useState<MetricMode>('minutes');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const series = useMemo(() => {
    return state.weeklyMinutes.map((item, idx) => ({
      day: item.day,
      minutes: item.minutes,
      episodes: EPISODES_TEMPLATE[idx] + (idx === 6 && state.todayMinutes > 20 ? 1 : 0),
      quizzes: QUIZZES_TEMPLATE[idx] + (idx === 6 && state.completedQuestIds.includes('quest-quiz') ? 1 : 0),
    }));
  }, [state.weeklyMinutes, state.todayMinutes, state.completedQuestIds]);

  const maxVal = useMemo(() => {
    if (mode === 'minutes') {
      return Math.max(state.dailyGoalMinutes + 10, ...series.map((d) => d.minutes));
    }
    if (mode === 'episodes') {
      return Math.max(4, ...series.map((d) => d.episodes));
    }
    return Math.max(4, ...series.map((d) => d.quizzes));
  }, [mode, series, state.dailyGoalMinutes]);

  const weeklyGoalMinutes = state.dailyGoalMinutes * 7;
  const weeklyGoalPct = Math.min(100, Math.round((weeklyTotalMinutes / weeklyGoalMinutes) * 100));
  const bestDay = series.reduce((best, curr) => (curr.minutes > best.minutes ? curr : best));
  const totalEpisodes = series.reduce((s, d) => s + d.episodes, 0);
  const totalQuizzes = series.reduce((s, d) => s + d.quizzes, 0);

  const goalPctLine = mode === 'minutes' ? Math.min(92, Math.round((state.dailyGoalMinutes / maxVal) * 100)) : 0;

  return (
    <section className="surface-card rounded-3xl p-6 sm:p-8 soft-elevation">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1">Weekly activity</p>
          <h2 className="font-editorial text-2xl sm:text-[28px] font-semibold text-[var(--text-heading)]">
            Your learning rhythm
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[var(--text-muted)]">
            {weeklyTotalMinutes}m listened · {totalEpisodes} episodes · {totalQuizzes} quizzes · {weeklyGoalPct}% of weekly goal
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl w-fit">
          {[
            { id: 'minutes' as const, label: 'Minutes' },
            { id: 'episodes' as const, label: 'Episodes' },
            { id: 'quizzes' as const, label: 'Quizzes' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setMode(opt.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                mode === opt.id
                  ? 'bg-[var(--bg-surface)] text-[var(--text-heading)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Bar chart area */}
      <div className="relative pt-8 pb-2">
        {mode === 'minutes' && (
          <div
            className="absolute inset-x-0 border-t border-dashed border-[var(--accent-sky)]/75 flex justify-end pointer-events-none"
            style={{ bottom: `calc(${goalPctLine}% + 32px)` }}
            aria-hidden="true"
          >
            <span className="-mt-4 text-[10px] font-mono text-[var(--accent-primary)] bg-[var(--bg-surface)] px-1.5">
              {state.dailyGoalMinutes}m daily goal
            </span>
          </div>
        )}

        <div className="grid grid-cols-7 gap-2.5 sm:gap-5 items-end h-48">
          {series.map((item, idx) => {
            const rawVal = mode === 'minutes' ? item.minutes : mode === 'episodes' ? item.episodes : item.quizzes;
            const heightPct = Math.max(10, Math.round((rawVal / maxVal) * 100));
            const hitGoal = mode === 'minutes' ? item.minutes >= state.dailyGoalMinutes : rawVal >= 2;
            const isHovered = hoveredIdx === idx;
            const isToday = idx === 6;

            return (
              <div
                key={item.day}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                onFocus={() => setHoveredIdx(idx)}
                onBlur={() => setHoveredIdx(null)}
                tabIndex={0}
                className="relative h-full flex flex-col items-center justify-end gap-2 focus:outline-none rounded-lg"
              >
                {isHovered && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="absolute -top-2 z-20 px-2.5 py-1.5 rounded-xl bg-[var(--text-heading)] text-[var(--bg-canvas)] text-[10.5px] font-mono font-tabular whitespace-nowrap shadow-md pointer-events-none"
                  >
                    {item.day}: {item.minutes}m · {item.episodes} ep · {item.quizzes} quiz
                  </motion.div>
                )}

                <div className="w-full h-40 flex items-end justify-center">
                  <motion.div
                    key={`${mode}-${item.day}`}
                    initial={{ scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{ duration: 0.48, delay: idx * 0.04, ease: [0.16, 1, 0.3, 1] }}
                    style={{ height: `${heightPct}%`, originY: 1 }}
                    className={`w-full max-w-[40px] rounded-t-xl transition-opacity ${
                      hitGoal
                        ? 'bg-[var(--accent-primary)]'
                        : isToday
                          ? 'bg-[var(--accent-sky)]'
                          : 'bg-[var(--accent-highlight)]'
                    } ${isHovered ? 'opacity-90' : ''}`}
                  />
                </div>

                <span
                  className={`text-xs font-medium ${
                    isToday ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'
                  }`}
                >
                  {item.day}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Clean inline summary strip */}
      <div className="mt-5 pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--text-muted)]">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5">
          <span>
            Best day:{' '}
            <strong className="font-mono font-tabular text-[var(--text-heading)]">
              {bestDay.day} ({bestDay.minutes}m)
            </strong>
          </span>
          <span>
            Current streak:{' '}
            <strong className="font-mono font-tabular text-[var(--accent-success)]">
              {state.streakDays} days
            </strong>
          </span>
        </div>
        <span className="font-mono font-tabular text-[var(--text-heading)]">
          Weekly target: {weeklyTotalMinutes} / {weeklyGoalMinutes} min
        </span>
      </div>
    </section>
  );
}
