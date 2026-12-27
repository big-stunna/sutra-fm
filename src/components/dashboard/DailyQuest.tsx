import { motion } from 'framer-motion';
import { ArrowRight, BookmarkCheck, Check, Headphones, Lightbulb } from 'lucide-react';
import { DAILY_QUESTS, DAILY_QUEST_BONUS_XP } from '../../data/learningUniverse';
import { useLearning } from '../../context/LearningContext';

const QUEST_ICONS = {
  'quest-listen': Headphones,
  'quest-quiz': Lightbulb,
  'quest-revisit': BookmarkCheck,
};

interface DailyQuestProps {
  onStartQuest?: (questId: 'quest-listen' | 'quest-quiz' | 'quest-revisit') => void;
}

export function DailyQuest({ onStartQuest }: DailyQuestProps) {
  const { state } = useLearning();
  const completedCount = state.completedQuestIds.length;
  const allComplete = completedCount === DAILY_QUESTS.length;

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
            <button
              key={quest.id}
              type="button"
              disabled={done || !onStartQuest}
              onClick={() => !done && onStartQuest?.(quest.id)}
              className={`relative text-left p-5 rounded-2xl border transition-colors flex flex-col justify-between min-h-[148px] ${
                done
                  ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-success)]/45 cursor-default'
                  : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] hover:border-[var(--accent-primary)] cursor-pointer'
              }`}
            >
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

              <p className={`mt-4 text-[11px] font-medium inline-flex items-center gap-1 ${done ? 'text-[var(--accent-success)]' : 'text-[var(--accent-primary)]'}`}>
                {done ? (
                  'Completed today'
                ) : (
                  <>
                    <span>{quest.id === 'quest-revisit' ? 'Review ideas or flashcards' : 'Open a lesson'}</span>
                    <ArrowRight className="w-3 h-3" aria-hidden="true" />
                  </>
                )}
              </p>
            </button>
          );
        })}
      </div>
    </section>
  );
}
