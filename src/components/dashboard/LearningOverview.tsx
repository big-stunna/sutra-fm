import { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Flame } from 'lucide-react';
import { useLearning } from '../../context/LearningContext';

function useAnimatedCount(target: number) {
  const [value, setValue] = useState(0);

  useEffect(() => {
    const start = value;
    const diff = target - start;
    if (diff === 0) return;
    const duration = 620;
    const startedAt = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const progress = Math.min(1, (now - startedAt) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setValue(Math.round(start + diff * eased));
      if (progress < 1) raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);

  return value;
}

export function LearningOverview() {
  const { state, weeklyTotalMinutes, completedCount, levelInfo } = useLearning();

  const weeklyGoalMinutes = state.dailyGoalMinutes * 7;
  const weeklyGoalPct = Math.min(100, Math.round((weeklyTotalMinutes / weeklyGoalMinutes) * 100));
  const dailyGoalPct = Math.min(100, Math.round((state.todayMinutes / state.dailyGoalMinutes) * 100));

  const animatedMinutes = useAnimatedCount(weeklyTotalMinutes);
  const animatedEpisodes = useAnimatedCount(completedCount);
  const animatedStreak = useAnimatedCount(state.streakDays);
  const animatedXp = useAnimatedCount(state.xp);

  const outerRadius = 72;
  const outerCircumference = 2 * Math.PI * outerRadius;
  const outerDash = outerCircumference * (1 - weeklyGoalPct / 100);

  const innerRadius = 54;
  const innerCircumference = 2 * Math.PI * innerRadius;
  const innerDash = innerCircumference * (1 - dailyGoalPct / 100);

  return (
    <section aria-label="Learning overview" className="py-2">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Left: Dual concentric animated progress visualization */}
        <div className="lg:col-span-4 flex items-center gap-6">
          <div className="relative w-[172px] h-[172px] shrink-0">
            <svg viewBox="0 0 172 172" className="w-full h-full -rotate-90">
              {/* Weekly goal outer track */}
              <circle
                cx="86"
                cy="86"
                r={outerRadius}
                stroke="var(--border-hairline)"
                strokeWidth="10"
                fill="none"
              />
              <motion.circle
                cx="86"
                cy="86"
                r={outerRadius}
                stroke="var(--accent-primary)"
                strokeWidth="10"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={outerCircumference}
                initial={{ strokeDashoffset: outerCircumference }}
                animate={{ strokeDashoffset: outerDash }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              />

              {/* Daily goal inner track */}
              <circle
                cx="86"
                cy="86"
                r={innerRadius}
                stroke="var(--border-hairline)"
                strokeWidth="8"
                fill="none"
              />
              <motion.circle
                cx="86"
                cy="86"
                r={innerRadius}
                stroke="var(--accent-sky)"
                strokeWidth="8"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={innerCircumference}
                initial={{ strokeDashoffset: innerCircumference }}
                animate={{ strokeDashoffset: innerDash }}
                transition={{ duration: 0.85, delay: 0.1, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono font-tabular text-2xl font-semibold text-[var(--text-heading)] leading-none">
                {weeklyGoalPct}%
              </span>
              <span className="text-[11px] text-[var(--text-muted)] mt-1">weekly goal</span>
            </div>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <p className="text-[var(--text-muted)] flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent-primary)] inline-block" aria-hidden="true" />
                Weekly pace
              </p>
              <p className="font-mono font-tabular text-sm font-semibold text-[var(--text-heading)] mt-0.5 pl-[18px]">
                {weeklyTotalMinutes} / {weeklyGoalMinutes}m
              </p>
            </div>
            <div>
              <p className="text-[var(--text-muted)] flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent-sky)] inline-block" aria-hidden="true" />
                Today’s goal
              </p>
              <p className="font-mono font-tabular text-sm font-semibold text-[var(--text-heading)] mt-0.5 pl-[18px]">
                {state.todayMinutes} / {state.dailyGoalMinutes}m
              </p>
            </div>
          </div>
        </div>

        {/* Right: Single-strip editorial metrics with hairline dividers (no card boxes) */}
        <div className="lg:col-span-8">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-y-6 gap-x-6 sm:divide-x sm:divide-[var(--border-hairline)]">
            <div className="sm:pr-4">
              <p className="text-xs text-[var(--text-muted)] mb-1.5">Total minutes</p>
              <p className="font-editorial text-3xl sm:text-4xl font-semibold font-tabular text-[var(--text-heading)] leading-none">
                {animatedMinutes}
                <span className="text-base font-sans font-normal text-[var(--text-muted)] ml-1">m</span>
              </p>
              <p className="mt-2 text-xs text-[var(--text-muted)]">This week</p>
            </div>

            <div className="sm:px-5">
              <p className="text-xs text-[var(--text-muted)] mb-1.5">Episodes finished</p>
              <p className="font-editorial text-3xl sm:text-4xl font-semibold font-tabular text-[var(--text-heading)] leading-none">
                {animatedEpisodes}
              </p>
              <p className="mt-2 text-xs text-[var(--text-muted)]">Completed sessions</p>
            </div>

            <div className="sm:px-5">
              <p className="text-xs text-[var(--text-muted)] mb-1.5">Current streak</p>
              <p className="font-editorial text-3xl sm:text-4xl font-semibold font-tabular text-[var(--text-heading)] leading-none inline-flex items-center gap-1.5">
                {animatedStreak}
                <span className="text-base font-sans font-normal text-[var(--text-muted)]">d</span>
                <Flame className="w-5 h-5 text-[var(--accent-primary)]" aria-hidden="true" />
              </p>
              <p className="mt-2 text-xs text-[var(--text-muted)]">Best: {state.longestStreak} days</p>
            </div>

            <div className="sm:pl-5">
              <p className="text-xs text-[var(--text-muted)] mb-1.5">XP earned</p>
              <p className="font-editorial text-3xl sm:text-4xl font-semibold font-tabular text-[var(--accent-primary)] leading-none">
                {animatedXp}
              </p>
              <p className="mt-2 text-xs text-[var(--text-muted)]">
                {levelInfo.next ? `${levelInfo.next.minXp - state.xp} to ${levelInfo.next.name}` : 'Max level'}
              </p>
            </div>
          </div>

          {/* Seamless level progression track */}
          <div className="mt-7 pt-5 border-t border-[var(--border-hairline)]">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="font-medium text-[var(--text-heading)]">
                Level {levelInfo.current.level}: {levelInfo.current.name}
              </span>
              <span className="font-mono font-tabular text-[var(--text-muted)]">
                {levelInfo.next
                  ? `${state.xp} / ${levelInfo.next.minXp} XP · ${levelInfo.progressPercent}%`
                  : `${state.xp} XP · Top tier`}
              </span>
            </div>
            <div className="h-2 rounded-full bg-[var(--bg-surface-secondary)] overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${levelInfo.progressPercent}%` }}
                transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
                className="h-full rounded-full bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-sky)]"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
