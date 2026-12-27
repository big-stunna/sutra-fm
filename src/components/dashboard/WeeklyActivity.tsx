import { useState } from 'react';
import { motion } from 'framer-motion';
import { useLearning } from '../../context/LearningContext';

export function WeeklyActivity() {
  const { state, weeklyTotalMinutes } = useLearning();
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const maxMinutes = Math.max(state.dailyGoalMinutes + 10, ...state.weeklyMinutes.map((d) => d.minutes));
  const goalPctLine = Math.min(95, Math.round((state.dailyGoalMinutes / maxMinutes) * 100));
  const bestDay = state.weeklyMinutes.reduce((best, curr) => (curr.minutes > best.minutes ? curr : best));

  return (
    <section className="surface-card rounded-3xl p-6 sm:p-7 soft-elevation">
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1">Weekly rhythm</p>
          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
            Weekly learning journey
          </h2>
        </div>

        <div className="flex items-center gap-5 text-xs">
          <div>
            <p className="text-[var(--text-muted)]">Total</p>
            <p className="font-mono font-tabular font-semibold text-sm text-[var(--text-heading)] mt-0.5">
              {Math.floor(weeklyTotalMinutes / 60)}h {weeklyTotalMinutes % 60}m
            </p>
          </div>
          <div className="h-7 w-px bg-[var(--border-hairline)]" />
          <div>
            <p className="text-[var(--text-muted)]">Best day</p>
            <p className="font-mono font-tabular font-semibold text-sm text-[var(--text-heading)] mt-0.5">
              {bestDay.day} · {bestDay.minutes}m
            </p>
          </div>
          <div className="h-7 w-px bg-[var(--border-hairline)]" />
          <div>
            <p className="text-[var(--text-muted)]">Streak</p>
            <p className="font-mono font-tabular font-semibold text-sm text-[var(--accent-success)] mt-0.5">
              {state.streakDays} days
            </p>
          </div>
        </div>
      </div>

      <div className="relative pt-6 pb-1">
        <div
          className="absolute inset-x-0 border-t border-dashed border-[var(--accent-sky)]/75 flex justify-end pointer-events-none"
          style={{ bottom: `calc(${goalPctLine}% + 28px)` }}
          aria-hidden="true"
        >
          <span className="-mt-4 text-[10px] font-mono text-[var(--accent-primary)] bg-[var(--bg-surface)] px-1.5">
            {state.dailyGoalMinutes}m goal
          </span>
        </div>

        <div className="grid grid-cols-7 gap-3 sm:gap-5 items-end h-44">
          {state.weeklyMinutes.map((item, idx) => {
            const heightPct = Math.max(8, Math.round((item.minutes / maxMinutes) * 100));
            const hitGoal = item.minutes >= state.dailyGoalMinutes;
            const isHovered = hoveredIdx === idx;
            const isToday = idx === 6;

            return (
              <div
                key={item.day}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="relative h-full flex flex-col items-center justify-end gap-2"
              >
                {isHovered && (
                  <div className="absolute -top-3 px-2 py-1 rounded-lg bg-[var(--text-heading)] text-[var(--bg-canvas)] font-mono font-tabular text-[10px] whitespace-nowrap z-10 shadow-sm">
                    {item.minutes} min{hitGoal ? ' · goal' : ''}
                  </div>
                )}

                <div className="w-full h-36 flex items-end justify-center">
                  <motion.div
                    initial={{ scaleY: 0 }}
                    whileInView={{ scaleY: 1 }}
                    viewport={{ once: true, amount: 0.25 }}
                    transition={{ duration: 0.55, delay: idx * 0.05 }}
                    style={{ height: `${heightPct}%`, originY: 1 }}
                    className={`w-full max-w-[36px] rounded-t-xl transition-opacity ${
                      hitGoal
                        ? 'bg-[var(--accent-primary)]'
                        : isToday
                          ? 'bg-[var(--accent-sky)]'
                          : 'bg-[var(--accent-highlight)]'
                    } ${isHovered ? 'opacity-90' : ''}`}
                  />
                </div>

                <span className={`text-xs font-medium ${isToday ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}`}>
                  {item.day}
                </span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
