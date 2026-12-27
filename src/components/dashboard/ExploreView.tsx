import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Bookmark } from 'lucide-react';
import { LANGUAGE_OPTIONS, type SupportedLanguage } from '../../data/demoExperiences';
import {
  FEATURED_COLLECTIONS,
  KNOWLEDGE_CATEGORIES,
  type KnowledgeCategory,
  type UniverseExperience,
} from '../../data/learningUniverse';
import { useLearning } from '../../context/LearningContext';
import { ExperienceCover } from './ExperienceCover';

interface ExploreViewProps {
  globalSearch: string;
  onOpenExperience: (exp: UniverseExperience) => void;
}

export function ExploreView({ globalSearch, onOpenExperience }: ExploreViewProps) {
  const { allExperiences, state, toggleBookmarkExperience } = useLearning();
  const [category, setCategory] = useState<'All' | KnowledgeCategory>('All');
  const [language, setLanguage] = useState<'All' | SupportedLanguage>('All');

  const filtered = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    return allExperiences.filter((exp) => {
      const catOk = category === 'All' || exp.category === category;
      const langOk = language === 'All' || exp.language === language;
      const searchOk =
        !q ||
        exp.title.toLowerCase().includes(q) ||
        exp.description.toLowerCase().includes(q) ||
        exp.contentType.toLowerCase().includes(q) ||
        exp.category.toLowerCase().includes(q);
      return catOk && langOk && searchOk;
    });
  }, [allExperiences, category, language, globalSearch]);

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-8">
      <div>
        <p className="text-xs font-medium text-[var(--accent-primary)] mb-1.5">Discovery stage</p>
        <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)] tracking-[-0.02em]">
          Where curiosity takes you next.
        </h1>
        <p className="mt-2 text-sm sm:text-[15px] text-[var(--text-muted)] max-w-2xl">
          Browse built-in sample briefings across research papers, lecture notes, essays, academic PDFs, and presentations.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {FEATURED_COLLECTIONS.map((col) => (
          <button
            key={col.id}
            type="button"
            onClick={() => setCategory(col.category)}
            className="text-left surface-secondary hover:border-[var(--accent-primary)] rounded-2xl p-5 transition-colors cursor-pointer group"
          >
            <p className="font-mono font-tabular text-[11px] text-[var(--accent-primary)] mb-2">{col.countLabel}</p>
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-heading)] group-hover:text-[var(--accent-primary)] transition-colors">
              {col.title}
            </h2>
            <p className="mt-1.5 text-xs text-[var(--text-muted)] leading-relaxed">{col.description}</p>
          </button>
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(['All', ...KNOWLEDGE_CATEGORIES] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                category === cat
                  ? 'bg-[var(--accent-primary)] text-white dark:text-[#0B1220] border-[var(--accent-primary)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-hairline)] hover:text-[var(--text-heading)]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 surface-card rounded-xl">
            {(['All', ...LANGUAGE_OPTIONS.map((l) => l.id)] as const).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setLanguage(lang)}
                className={`px-3 py-1 text-xs font-medium rounded-lg transition-colors cursor-pointer ${
                  language === lang
                    ? 'bg-[var(--bg-surface-secondary)] text-[var(--text-heading)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>
          <span className="font-mono font-tabular text-xs text-[var(--text-muted)]">{filtered.length} sessions</span>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center">
          <p className="font-editorial text-xl text-[var(--text-heading)]">No sessions match those filters</p>
          <button type="button" onClick={() => { setCategory('All'); setLanguage('All'); }} className="mt-4 text-sm font-medium text-[var(--accent-primary)] cursor-pointer">
            Reset filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {filtered.map((exp, idx) => {
            const isSaved = state.bookmarkedExperienceIds.includes(exp.id);
            const isWide = idx === 0 && category === 'All' && language === 'All' && !globalSearch.trim();
            return (
              <motion.article
                key={exp.id}
                whileHover={{ y: -3 }}
                className={`surface-card hover:border-[var(--border-strong)] rounded-2xl p-5 flex flex-col justify-between soft-elevation ${isWide ? 'md:col-span-2' : ''}`}
              >
                <button type="button" onClick={() => onOpenExperience(exp)} className="w-full text-left cursor-pointer group block">
                  <ExperienceCover experience={exp} className={`w-full rounded-xl mb-4 ${isWide ? 'h-44' : 'h-36'}`} />
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--text-muted)] mb-1.5">
                    {!exp.id.startsWith('up-') && (
                      <span className="px-1.5 py-0.5 rounded-md bg-[var(--bg-surface-secondary)] border border-[var(--border-strong)] text-[10px] font-semibold text-[var(--text-heading)]">
                        Sample
                      </span>
                    )}
                    <span className="font-medium text-[var(--accent-primary)]">{exp.contentType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{exp.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{exp.language}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-tabular">{exp.durationLabel}</span>
                  </div>
                  <h3 className={`font-editorial font-semibold text-[var(--text-heading)] group-hover:text-[var(--accent-primary)] transition-colors leading-snug ${isWide ? 'text-2xl' : 'text-lg'}`}>
                    {exp.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[var(--text-muted)] leading-relaxed line-clamp-2">{exp.description}</p>
                </button>

                <div className="mt-4 pt-3.5 border-t border-[var(--border-hairline)] flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => toggleBookmarkExperience(exp.id)}
                    className={`inline-flex items-center gap-1.5 text-xs font-medium cursor-pointer ${isSaved ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}`}
                  >
                    <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-[var(--accent-primary)]' : ''}`} />
                    {isSaved ? 'Saved' : 'Save'}
                  </button>
                  <button type="button" onClick={() => onOpenExperience(exp)} className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] cursor-pointer">
                    Open session
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.article>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
