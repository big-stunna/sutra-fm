import { useRef } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Plus } from 'lucide-react';
import { useDemoAuth } from '../../context/DemoAuthContext';
import { useLearning } from '../../context/LearningContext';
import { Button } from '../Button';

interface WelcomeHeroProps {
  onOpenCreate: () => void;
  onStartDailyQuest: () => void;
  onOpenPublish: () => void;
}

function getGreeting(): string {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function formatCurrentDate(): string {
  return new Date().toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  });
}

export function WelcomeHero({ onOpenCreate, onStartDailyQuest, onOpenPublish }: WelcomeHeroProps) {
  const heroRef = useRef<HTMLElement>(null);
  const { user } = useDemoAuth();
  const { state, levelInfo } = useLearning();
  const firstName = user.name.split(' ')[0] || 'Learner';
  const remainingMinutes = Math.max(0, state.dailyGoalMinutes - state.todayMinutes);

  const { scrollYProgress } = useScroll({
    target: heroRef,
    offset: ['start start', 'end start'],
  });
  const orbParallax = useTransform(scrollYProgress, [0, 1], [0, -18]);
  const arcRotate = useTransform(scrollYProgress, [0, 1], [0, 16]);

  const bars = [22, 42, 34, 62, 78, 54, 40, 84, 96, 68, 48, 72, 58, 36, 64, 46, 28];

  return (
    <motion.section
      ref={heroRef}
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="relative pb-10 border-b border-[var(--border-hairline)]"
    >
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left: Editorial Welcome Typography */}
        <div className="lg:col-span-7">
          <p className="text-xs sm:text-[13px] text-[var(--text-muted)] mb-4">
            <span>{getGreeting()}, {firstName}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span>{formatCurrentDate()}</span>
            <span className="mx-2" aria-hidden="true">·</span>
            <span className="font-mono font-tabular text-[var(--accent-primary)]">
              Level {levelInfo.current.level} ({levelInfo.current.name})
            </span>
          </p>

          <h1 className="font-editorial text-[38px] sm:text-[50px] lg:text-[56px] font-semibold text-[var(--text-heading)] leading-[1.06] tracking-[-0.028em] max-w-2xl">
            Make today a little more knowledgeable.
          </h1>

          <p className="mt-4 text-[15px] sm:text-[17px] text-[var(--text-muted)] leading-[1.6] max-w-xl">
            {remainingMinutes > 0
              ? `Just ${remainingMinutes} calm minutes left to reach your ${state.dailyGoalMinutes}-minute goal. Small daily sessions compound into deep perspective.`
              : `Daily goal met for today. Explore a research briefing from the community or share a takeaway worth passing on.`}
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            <Button onClick={onOpenCreate} size="md">
              <Plus className="w-4 h-4" aria-hidden="true" />
              Create Learning Experience
            </Button>
            <Button variant="secondary" onClick={onStartDailyQuest} size="md">
              Today’s quests
            </Button>
            <button
              type="button"
              onClick={onOpenPublish}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--accent-primary)] hover:opacity-80 px-1 py-2 cursor-pointer whitespace-nowrap"
            >
              Publish a note
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Right: Bespoke Editorial Knowledge-to-Audio Visual Illustration */}
        <motion.div
          style={{ y: orbParallax }}
          className="lg:col-span-5 flex items-center justify-center lg:justify-end"
          aria-hidden="true"
        >
          <div className="relative w-full max-w-[400px] aspect-[5/4] rounded-[28px] surface-secondary paper-grid overflow-hidden p-6 flex flex-col justify-between soft-elevation">
            {/* Editorial miniature manuscript & acoustic geometry */}
            <svg
              viewBox="0 0 360 260"
              className="absolute inset-0 w-full h-full pointer-events-none"
              fill="none"
            >
              <motion.g style={{ rotate: arcRotate, transformOrigin: '240px 130px' }}>
                <circle
                  cx="240"
                  cy="130"
                  r="98"
                  stroke="var(--border-strong)"
                  strokeWidth="1"
                  strokeDasharray="4 6"
                />
                <circle
                  cx="240"
                  cy="130"
                  r="68"
                  stroke="var(--accent-sky)"
                  strokeWidth="1"
                  strokeOpacity="0.45"
                />
              </motion.g>
              <path
                d="M28 190 C 92 140, 150 220, 224 128 C 268 74, 304 102, 336 68"
                stroke="var(--accent-primary)"
                strokeWidth="1.6"
                strokeOpacity="0.55"
              />
              <circle cx="224" cy="128" r="4" fill="var(--accent-primary)" />
              <circle cx="336" cy="68" r="3" fill="var(--accent-sky)" />
            </svg>

            <div className="relative flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
              <span>Daily study room</span>
              <span className="font-tabular text-[var(--accent-primary)]">
                {state.todayMinutes} / {state.dailyGoalMinutes} min
              </span>
            </div>

            {/* Layered open-page card + live acoustic waveform */}
            <div className="relative my-auto py-4">
              <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 shadow-sm max-w-[260px]">
                <div className="space-y-2">
                  <div className="h-1.5 w-16 rounded-full bg-[var(--accent-primary)]/70" />
                  <div className="h-2 w-full rounded-full bg-[var(--text-heading)]/15" />
                  <div className="h-2 w-4/5 rounded-full bg-[var(--text-heading)]/10" />
                  <div className="h-2 w-2/3 rounded-full bg-[var(--text-heading)]/10" />
                </div>

                <div className="mt-4 pt-3 border-t border-[var(--border-hairline)] flex items-end gap-[3px] h-9">
                  {bars.map((h, i) => (
                    <motion.span
                      key={i}
                      style={{ height: `${h}%` }}
                      animate={{ scaleY: [0.65, 1.05, 0.72] }}
                      transition={{
                        duration: 1.5 + (i % 4) * 0.28,
                        repeat: Infinity,
                        repeatType: 'mirror',
                        delay: i * 0.06,
                        ease: 'easeInOut',
                      }}
                      className={`flex-1 rounded-full origin-bottom ${
                        i < 10 ? 'bg-[var(--accent-primary)]' : 'bg-[var(--accent-sky)]/55'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            <div className="relative flex items-center justify-between text-xs text-[var(--text-muted)]">
              <span>Pages into spoken clarity</span>
              <span className="font-mono font-tabular text-[var(--text-heading)]">
                {user.preferredLanguage}
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </motion.section>
  );
}
