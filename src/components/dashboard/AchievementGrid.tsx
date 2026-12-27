import { useState } from 'react';
import { motion } from 'framer-motion';
import { Award, Compass, Flame, Globe, Headphones, Layers, Lock } from 'lucide-react';
import { ACHIEVEMENTS, type AchievementDefinition } from '../../data/learningUniverse';
import { useLearning } from '../../context/LearningContext';

const ICON_MAP = {
  headphones: Headphones,
  compass: Compass,
  layers: Layers,
  flame: Flame,
  award: Award,
  globe: Globe,
};

interface AchievementGridProps {
  compact?: boolean;
}

export function AchievementGrid({ compact = false }: AchievementGridProps) {
  const { state, completedCount } = useLearning();
  const [selected, setSelected] = useState<AchievementDefinition | null>(null);
  const list = compact ? ACHIEVEMENTS.slice(0, 6) : ACHIEVEMENTS;

  const getProgressLabel = (id: string) => {
    switch (id) {
      case 'first-listen': return `${Math.min(1, completedCount)} / 1`;
      case 'curious-mind': return `${Math.min(5, completedCount)} / 5`;
      case 'knowledge-seeker': return `${Math.min(10, completedCount)} / 10`;
      case 'seven-day-streak': return `${Math.min(7, state.streakDays)} / 7d`;
      case 'quiz-champion': return Object.values(state.records).some((r) => r.quizScore === 3) ? '3 / 3' : 'In progress';
      case 'multilingual-explorer': return `${Math.min(3, state.languagesExplored.length)} / 3`;
      default: return '';
    }
  };

  return (
    <section>
      <div className="flex items-end justify-between gap-4 mb-5">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1">Milestones</p>
          <h2 className="font-editorial text-2xl sm:text-[28px] font-semibold text-[var(--text-heading)]">
            Look how far you’ve come.
          </h2>
        </div>
        <span className="font-mono font-tabular text-xs text-[var(--text-muted)]">
          {state.unlockedAchievementIds.length} / {ACHIEVEMENTS.length} unlocked
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {list.map((badge, idx) => {
          const Icon = ICON_MAP[badge.iconKey];
          const unlocked = state.unlockedAchievementIds.includes(badge.id);

          return (
            <motion.button
              key={badge.id}
              type="button"
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.35, delay: idx * 0.04 }}
              whileHover={{ y: -2 }}
              onClick={() => setSelected(badge)}
              className={`text-left p-5 rounded-2xl border transition-colors cursor-pointer flex items-start gap-4 ${
                unlocked
                  ? 'surface-card border-[var(--border-strong)] soft-elevation'
                  : 'bg-[var(--bg-surface-secondary)]/55 border-[var(--border-hairline)] opacity-75 hover:opacity-100'
              }`}
            >
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${
                  unlocked
                    ? 'bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)]'
                    : 'bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-muted)]'
                }`}
              >
                {unlocked ? <Icon className="w-5 h-5" /> : <Lock className="w-4 h-4" />}
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className={`text-sm font-semibold ${unlocked ? 'text-[var(--text-heading)]' : 'text-[var(--text-muted)]'}`}>
                    {badge.title}
                  </h3>
                  <span className={`font-mono font-tabular text-[11px] shrink-0 ${unlocked ? 'text-[var(--accent-success)] font-medium' : 'text-[var(--text-muted)]'}`}>
                    {unlocked ? 'Unlocked' : getProgressLabel(badge.id)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)] leading-relaxed line-clamp-2">
                  {badge.description}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>

      {selected && (
        <div className="mt-4 surface-secondary rounded-2xl p-4 flex items-center justify-between gap-4 text-xs">
          <div>
            <p className="font-semibold text-[var(--text-heading)]">
              {selected.title} · <span className="font-normal text-[var(--text-muted)]">{selected.criteriaLabel}</span>
            </p>
            <p className="text-[var(--text-main)]/85 mt-0.5">{selected.description}</p>
          </div>
          <button type="button" onClick={() => setSelected(null)} className="text-[var(--accent-primary)] font-medium shrink-0 cursor-pointer">
            Close
          </button>
        </div>
      )}
    </section>
  );
}
