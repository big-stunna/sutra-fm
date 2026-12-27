import { useEffect, useRef, useState } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { Flame, Plus } from 'lucide-react';
import { useLearning } from '../../context/LearningContext';
import { Button } from '../Button';

interface WelcomeHeroProps {
  onOpenCreate: () => void;
  onStartDailyQuest: () => void;
}

function useAnimatedNumber(target: number) {
  const [value, setValue] = useState(0);
  useEffect(() => {
    const start = value;
    const diff = target - start;
    if (diff === 0) return;
    const duration = 550;
    const startTime = performance.now();
    let frame = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      setValue(Math.round(start + diff * (1 - Math.pow(1 - t, 3))));
      if (t < 1) frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target]);
  return value;
}

export function WelcomeHero({ onOpenCreate, onStartDailyQuest }: WelcomeHeroProps) {
  const heroRef = useRef<HTMLElement>(null);
  const { state, levelInfo, weeklyTotalMinutes } = useLearning();
  const goalPct = Math.min(100, Math.round((state.todayMinutes / state.dailyGoalMinutes) * 100));

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const ringRotate = useTransform(scrollYProgress, [0, 1], [0, 28]);

  const animatedToday = useAnimatedNumber(state.todayMinutes);
  const animatedXp = useAnimatedNumber(state.xp);
  const animatedStreak = useAnimatedNumber(state.streakDays);

  const radius = 64;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - goalPct / 100);

  const weeklyHours = Math.floor(weeklyTotalMinutes / 60);
  const weeklyRemainder = weeklyTotalMinutes % 60;

  return (
    <motion.section
      ref={heroRef}
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden rounded-3xl surface-secondary paper-grid p-6 sm:p-9 lg:p-10 soft-elevation"
    >
      <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[var(--text-muted)] mb-3">
            <span className="font-medium text-[var(--accent-primary)]">
              Level {levelInfo.current.level} · {levelInfo.current.name}
            </span>
            <span aria-hidden="true">·</span>
            <span className="font-mono font-tabular">{animatedXp} XP</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
              <span className="font-mono font-tabular">{animatedStreak}d streak</span>
            </span>
          </div>

          <h1 className="font-editorial text-3xl sm:text-[42px] font-semibold text-[var(--text-heading)] leading-[1.09] tracking-[-0.025em]">
            Your curiosity has no limits.
          </h1>
          <p className="mt-3 text-[15px] sm:text-base text-[var(--text-muted)] leading-relaxed max-w-xl">
            Let’s turn a little time into a lot of understanding. Listen to something new, check your recall, and keep your streak alive.
          </p>

          {/* XP level progress bar */}
          <div className="mt-6 max-w-md">
            <div className="flex items-center justify-between text-xs mb-1.5">
              <span className="font-medium text-[var(--text-heading)]">
                {levelInfo.next ? `Next: ${levelInfo.next.name}` : 'Highest tier reached'}
              </span>
              <span className="font-mono font-tabular text-[var(--text-muted)]">
                {levelInfo.next ? `${state.xp} / ${levelInfo.next.minXp} XP` : `${state.xp} XP`}
              </span>
            </div>
            <div className="h-2 rounded-full bg-[var(--bg-surface)] border border-[var(--border-hairline)] overflow-hidden">
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-[var(--accent-primary)] to-[var(--accent-sky)]"
                initial={{ width: 0 }}
                animate={{ width: `${levelInfo.progressPercent}%` }}
                transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1] }}
              />
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button onClick={onOpenCreate} size="md">
              <Plus className="w-4 h-4" aria-hidden="true" />
              Create Experience
            </Button>
            <Button variant="secondary" onClick={onStartDailyQuest} size="md">
              View today’s quest
            </Button>
          </div>
        </div>

        {/* Right: Orbital learning atmosphere infographic */}
        <div className="lg:col-span-5 flex flex-col items-center lg:items-end justify-center">
          <div className="relative w-64 h-64 flex items-center justify-center">
            {/* Orbital outer labels rotating gently with scroll */}
            <motion.div
              style={{ rotate: ringRotate }}
              className="absolute inset-0 rounded-full border border-dashed border-[var(--border-strong)] pointer-events-none"
              aria-hidden="true"
            />
            <span className="absolute -top-1 text-[10px] font-mono tracking-wider text-[var(--accent-primary)] bg-[var(--bg-surface-secondary)] px-2">
              Listen
            </span>
            <span className="absolute -bottom-1 text-[10px] font-mono tracking-wider text-[var(--text-muted)] bg-[var(--bg-surface-secondary)] px-2">
              Remember
            </span>
            <span className="absolute -left-2 text-[10px] font-mono tracking-wider text-[var(--text-muted)] bg-[var(--bg-surface-secondary)] px-1.5">
              Practise
            </span>
            <span className="absolute -right-2 text-[10px] font-mono tracking-wider text-[var(--text-muted)] bg-[var(--bg-surface-secondary)] px-1.5">
              Understand
            </span>

            {/* Center animated SVG circular ring */}
            <svg className="w-44 h-44 -rotate-90" viewBox="0 0 156 156">
              <circle
                cx="78"
                cy="78"
                r={radius}
                stroke="var(--border-hairline)"
                strokeWidth="10"
                fill="var(--bg-surface)"
              />
              <motion.circle
                cx="78"
                cy="78"
                r={radius}
                stroke="var(--accent-primary)"
                strokeWidth="10"
                strokeLinecap="round"
                fill="none"
                strokeDasharray={circumference}
                initial={{ strokeDashoffset: circumference }}
                animate={{ strokeDashoffset: dashOffset }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="font-mono font-tabular text-2xl font-semibold text-[var(--text-heading)] leading-none">
                {animatedToday}
                <span className="text-xs font-normal text-[var(--text-muted)]">/{state.dailyGoalMinutes}</span>
              </span>
              <span className="text-[11px] text-[var(--text-muted)] mt-1">min today</span>
              <span className="mt-1.5 font-mono font-tabular text-[10px] text-[var(--accent-success)] font-medium">
                {weeklyHours}h {weeklyRemainder}m this week
              </span>
            </div>
          </div>
        </div>
      </div>
    </motion.section>
  );
}
