import { useRef } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react';
import type { UniverseExperience } from '../../data/learningUniverse';
import { useLearning } from '../../context/LearningContext';
import { ExperienceCover } from './ExperienceCover';

interface ExperienceCarouselProps {
  title: string;
  subtitle?: string;
  experiences: UniverseExperience[];
  onOpenExperience: (exp: UniverseExperience) => void;
  onRetryExperience?: (exp: UniverseExperience) => void;
}

export function ExperienceCarousel({
  title,
  subtitle,
  experiences,
  onOpenExperience,
  onRetryExperience,
}: ExperienceCarouselProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { state } = useLearning();

  const slide = (dir: -1 | 1) => {
    scrollRef.current?.scrollBy({ left: dir * 340, behavior: 'smooth' });
  };

  if (experiences.length === 0) return null;

  return (
    <section>
      <div className="flex items-end justify-between gap-4 mb-5">
        <div>
          <h2 className="font-editorial text-2xl sm:text-[28px] font-semibold text-[var(--text-heading)] tracking-[-0.015em]">
            {title}
          </h2>
          {subtitle && <p className="mt-1 text-sm text-[var(--text-muted)]">{subtitle}</p>}
        </div>

        <div className="hidden sm:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => slide(-1)}
            aria-label="Scroll left"
            className="w-9 h-9 rounded-xl surface-card text-[var(--text-heading)] hover:bg-[var(--bg-surface-secondary)] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => slide(1)}
            aria-label="Scroll right"
            className="w-9 h-9 rounded-xl surface-card text-[var(--text-heading)] hover:bg-[var(--bg-surface-secondary)] flex items-center justify-center transition-colors cursor-pointer"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex gap-5 overflow-x-auto pb-3 snap-x snap-mandatory scroll-smooth"
        style={{ scrollbarWidth: 'thin' }}
      >
        {experiences.map((exp, idx) => {
          const rec = state.records[exp.id];
          const progress = rec?.progress ?? 0;
          const completed = rec?.completed ?? false;
          const isUploaded = exp.id.startsWith('up-');
          const isFailed = exp.jobStatus === 'failed';
          const openOrRetry = () => (isFailed && onRetryExperience ? onRetryExperience(exp) : onOpenExperience(exp));

          return (
            <motion.article
              key={exp.id}
              initial={{ opacity: 0, y: 14 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.4, delay: Math.min(idx * 0.05, 0.2) }}
              whileHover={{ y: -3 }}
              className="snap-start shrink-0 w-[290px] sm:w-[320px] surface-card hover:border-[var(--border-strong)] rounded-2xl p-4 flex flex-col justify-between soft-elevation"
            >
              <div>
                <button
                  type="button"
                  onClick={openOrRetry}
                  className="w-full text-left cursor-pointer block group"
                >
                  <div className="overflow-hidden rounded-xl mb-4">
                    <div className="transition-transform duration-300 group-hover:scale-[1.03]">
                      <ExperienceCover experience={exp} className="w-full h-36 rounded-xl" />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--text-muted)] mb-1.5">
                    {!isUploaded && (
                      <span className="px-1.5 py-0.5 rounded-md bg-[var(--bg-surface-secondary)] border border-[var(--border-strong)] text-[10px] font-semibold text-[var(--text-heading)]">
                        Sample
                      </span>
                    )}
                    {isFailed && (
                      <span className="px-1.5 py-0.5 rounded-md bg-red-500/15 border border-red-500/40 text-[10px] font-semibold text-red-500">
                        Failed
                      </span>
                    )}
                    <span className="font-medium text-[var(--accent-primary)]">{exp.contentType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{exp.language}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-tabular">{exp.durationLabel}</span>
                  </div>

                  <h3 className="font-editorial text-lg font-semibold text-[var(--text-heading)] leading-snug line-clamp-2 group-hover:text-[var(--accent-primary)] transition-colors">
                    {exp.title}
                  </h3>
                  <p className="mt-1.5 text-xs text-[var(--text-muted)] leading-relaxed line-clamp-2">
                    {exp.description}
                  </p>
                </button>
              </div>

              <div className="mt-4 pt-3.5 border-t border-[var(--border-hairline)]">
                <div className="flex items-center justify-between text-[11px] text-[var(--text-muted)] mb-1.5">
                  <span>{isUploaded ? exp.lastAccessed : 'Sample lesson'}</span>
                  <span className={`font-mono font-tabular font-medium ${completed ? 'text-[var(--accent-success)]' : 'text-[var(--text-heading)]'}`}>
                    {progress}%
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-[var(--bg-surface-secondary)] overflow-hidden mb-3">
                  <motion.div
                    initial={{ width: 0 }}
                    whileInView={{ width: `${progress}%` }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.65 }}
                    className={`h-full rounded-full ${completed ? 'bg-[var(--accent-success)]' : 'bg-[var(--accent-primary)]'}`}
                  />
                </div>
                <button
                  type="button"
                  onClick={openOrRetry}
                  className="w-full inline-flex items-center justify-between text-xs font-semibold text-[var(--accent-primary)] hover:opacity-85 cursor-pointer"
                >
                  <span>{isFailed ? 'Retry lesson' : completed ? 'Revisit session' : progress > 0 ? 'Continue listening' : 'Start listening'}</span>
                  {isFailed ? <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" /> : <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />}
                </button>
              </div>
            </motion.article>
          );
        })}
      </div>
    </section>
  );
}
