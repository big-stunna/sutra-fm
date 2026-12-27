import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { BookmarkCheck, Check, Headphones, Lightbulb } from 'lucide-react';
import { DAILY_QUESTS, DAILY_QUEST_BONUS_XP } from '../../data/learningUniverse';
import { useLearning } from '../../context/LearningContext';

const QUEST_ICONS = {
  'quest-listen': Headphones,
  'quest-quiz': Lightbulb,
  'quest-revisit': BookmarkCheck,
};

export function DailyQuest() {
  const { state, completeQuestManually } = useLearning();
  const [recentFloat, setRecentFloat] = useState<{ id: string; xp: number } | null>(null);

  const completedCount = state.completedQuestIds.length;
  const allComplete = completedCount === DAILY_QUESTS.length;

  const handleToggle = (questId: 'quest-listen' | 'quest-quiz' | 'quest-revisit', xp: number) => {
    if (state.completedQuestIds.includes(questId)) return;
    setRecentFloat({ id: questId, xp });
    completeQuestManually(questId);
    window.setTimeout(() => setRecentFloat(null), 1100);
  };

  return (
    <section
      id="daily-quest"
      className="surface-card rounded-3xl p-6 sm:p-7 soft-elevation scroll-mt-24"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-5 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1">Daily rhythm</p>
          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
            Your next little win.
          </h2>
        </div>

        <div className="flex items-center gap-3 text-xs text-[var(--text-muted)]">
          <span className="font-mono font-tabular font-medium text-[var(--text-heading)]">
            {completedCount} / {DAILY_QUESTS.length} done
          </span>
          <span aria-hidden="true">·</span>
          <span>Bonus: +{DAILY_QUEST_BONUS_XP} XP</span>
        </div>
      </div>

      <div className="h-1.5 w-full rounded-full bg-[var(--bg-surface-secondary)] overflow-hidden mt-4 mb-5">
        <motion.div
          className={`h-full rounded-full ${allComplete ? 'bg-[var(--accent-success)]' : 'bg-[var(--accent-primary)]'}`}
          initial={{ width: 0 }}
          animate={{ width: `${Math.round((completedCount / DAILY_QUESTS.length) * 100)}%` }}
          transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {DAILY_QUESTS.map((quest) => {
          const Icon = QUEST_ICONS[quest.id];
          const done = state.completedQuestIds.includes(quest.id);

          return (
            <motion.button
              key={quest.id}
              type="button"
              onClick={() => handleToggle(quest.id, quest.xpReward)}
              whileHover={done ? undefined : { y: -2 }}
              whileTap={done ? undefined : { scale: 0.99 }}
              className={`relative text-left p-5 rounded-2xl border transition-colors flex flex-col justify-between min-h-[148px] ${
                done
                  ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-success)]/45 cursor-default'
                  : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] hover:border-[var(--accent-primary)] cursor-pointer'
              }`}
            >
              <AnimatePresence>
                {recentFloat?.id === quest.id && (
                  <motion.span
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: -22 }}
                    exit={{ opacity: 0, y: -38 }}
                    transition={{ duration: 0.85 }}
                    className="absolute right-4 top-3 font-mono font-tabular text-xs font-semibold text-[var(--accent-success)] pointer-events-none"
                  >
                    +{recentFloat.xp} XP
                  </motion.span>
                )}
              </AnimatePresence>

              <div>
                <div className="flex items-center justify-between gap-2 mb-3">
                  <span
                    className={`w-9 h-9 rounded-xl flex items-center justify-center ${
                      done
                        ? 'bg-[var(--accent-success)] text-white dark:text-[#0B1220]'
                        : 'bg-[var(--bg-surface)] border border-[var(--border-strong)] text-[var(--accent-primary)]'
                    }`}
                  >
                    {done ? <Check className="w-4 h-4" /> : <Icon className="w-4 h-4" />}
                  </span>

                  <span
                    className={`font-mono font-tabular text-xs font-medium ${
                      done ? 'text-[var(--accent-success)]' : 'text-[var(--text-muted)]'
                    }`}
                  >
                    {done ? 'Claimed' : `+${quest.xpReward} XP`}
                  </span>
                </div>

                <h3
                  className={`text-sm font-semibold leading-snug ${
                    done ? 'text-[var(--text-muted)] line-through decoration-[var(--accent-success)]/60' : 'text-[var(--text-heading)]'
                  }`}
                >
                  {quest.title}
                </h3>
                <p className="mt-1.5 text-xs text-[var(--text-muted)] leading-relaxed">
                  {quest.description}
                </p>
              </div>

              <p className={`mt-4 text-[11px] font-medium ${done ? 'text-[var(--accent-success)]' : 'text-[var(--accent-primary)]'}`}>
                {done ? 'Completed today' : 'Tap to check off (demo)'}
              </p>
            </motion.button>
          );
        })}
      </div>
    </section>
  );
}
