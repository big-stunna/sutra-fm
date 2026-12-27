import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight, Bookmark, BookmarkMinus } from 'lucide-react';
import { useLearning } from '../../context/LearningContext';
import { useToast } from '../../context/ToastContext';
import type { UniverseExperience } from '../../data/learningUniverse';

interface KnowledgeCollectionProps {
  onRevisit: (experience: UniverseExperience) => void;
  compact?: boolean;
}

export function KnowledgeCollection({ onRevisit, compact = false }: KnowledgeCollectionProps) {
  const { allExperiences, state, toggleSaveTakeaway, markIdeaRevisited } = useLearning();
  const { showToast } = useToast();
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  const allTakeaways = allExperiences.flatMap((exp) => exp.takeaways);
  const savedItems = allTakeaways.filter((tk) => state.savedTakeawayIds.includes(tk.id));

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(savedItems.map((item) => item.category)))],
    [savedItems]
  );

  const filtered = savedItems.filter(
    (item) => selectedCategory === 'All' || item.category === selectedCategory
  );
  const displayed = compact ? filtered.slice(0, 4) : filtered;

  return (
    <section>
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-5">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1">Saved ideas</p>
          <h2 className="font-editorial text-2xl sm:text-[28px] font-semibold text-[var(--text-heading)]">
            Little ideas. Lasting impact.
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {categories.length > 2 && (
            <div className="flex flex-wrap items-center gap-1">
              {categories.slice(0, compact ? 4 : 8).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    selectedCategory === cat
                      ? 'bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          )}
          <span className="font-mono font-tabular text-xs text-[var(--text-muted)] ml-1">
            {savedItems.length} saved
          </span>
        </div>
      </div>

      {displayed.length === 0 ? (
        <div className="surface-card rounded-2xl p-8 text-center">
          <Bookmark className="w-6 h-6 text-[var(--accent-sky)] mx-auto mb-2.5" />
          <p className="font-editorial text-lg text-[var(--text-heading)]">No saved ideas yet</p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Bookmark key takeaways inside any session to organize them here.
          </p>
        </div>
      ) : (
        <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-2' : 'md:grid-cols-2 xl:grid-cols-3'} gap-4`}>
          {displayed.map((idea, idx) => {
            const parentExp = allExperiences.find((e) => e.id === idea.experienceId);
            return (
              <motion.article
                key={idea.id}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.35, delay: idx * 0.04 }}
                className="surface-card hover:border-[var(--border-strong)] rounded-2xl p-5 flex flex-col justify-between"
              >
                <div>
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--text-muted)] mb-3">
                    <span>{idea.category} · {idea.savedDate}</span>
                    <button
                      type="button"
                      onClick={() => {
                        toggleSaveTakeaway(idea.id, idea.text);
                        showToast('Removed idea from saved collection.', 'info');
                      }}
                      aria-label="Remove saved idea"
                      className="text-[var(--text-muted)] hover:text-[var(--text-heading)] p-1 rounded-lg hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
                    >
                      <BookmarkMinus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p className="font-editorial text-[17px] leading-[1.52] text-[var(--text-heading)]">
                    “{idea.text}”
                  </p>
                </div>

                <div className="mt-4 pt-3.5 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
                  <span className="text-xs text-[var(--text-muted)] truncate">{idea.sourceTitle}</span>
                  {parentExp && (
                    <button
                      type="button"
                      onClick={() => {
                        markIdeaRevisited(`Revisited idea from “${idea.sourceTitle}”`);
                        onRevisit(parentExp);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:opacity-80 shrink-0 cursor-pointer"
                    >
                      Revisit
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </section>
  );
}
