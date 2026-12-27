import { useState, type MouseEvent } from 'react';
import { motion, useMotionValue, useSpring, useTransform } from 'framer-motion';
import { ArrowRight, BookOpen, Pause, Play } from 'lucide-react';
import {
  DEMO_EXPERIENCES,
  LANGUAGE_OPTIONS,
  type SupportedLanguage,
} from '../data/demoExperiences';

const WAVE = [28, 56, 40, 82, 64, 94, 48, 76, 36, 86, 54, 42, 78, 60, 34, 58, 44, 68];

export function HeroComposition() {
  const [activeLang, setActiveLang] = useState<SupportedLanguage>('English');
  const [isPlaying, setIsPlaying] = useState(true);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 110, damping: 22 });
  const smoothY = useSpring(mouseY, { stiffness: 110, damping: 22 });

  const docOffsetX = useTransform(smoothX, [-1, 1], [-8, 8]);
  const docOffsetY = useTransform(smoothY, [-1, 1], [-6, 6]);
  const playerOffsetX = useTransform(smoothX, [-1, 1], [10, -10]);
  const playerOffsetY = useTransform(smoothY, [-1, 1], [8, -8]);

  const handleMouseMove = (e: MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    mouseX.set(nx);
    mouseY.set(ny);
  };

  const handleMouseLeave = () => {
    mouseX.set(0);
    mouseY.set(0);
  };

  const langObj = LANGUAGE_OPTIONS.find((item) => item.id === activeLang) ?? LANGUAGE_OPTIONS[0];
  const sampleExp = DEMO_EXPERIENCES[0];

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full max-w-[600px] mx-auto lg:ml-auto lg:mr-0 py-6 sm:py-8"
    >
      {/* Subtle architectural layered frame */}
      <div
        className="absolute inset-x-3 inset-y-10 rounded-[36px] bg-[var(--bg-surface-secondary)] border border-[var(--border-hairline)] -z-10"
        aria-hidden="true"
      />

      {/* Connected geometric SVG arcs */}
      <svg
        className="absolute -top-4 right-0 w-40 h-40 text-[var(--accent-sky)]/30 pointer-events-none -z-10"
        viewBox="0 0 160 160"
        fill="none"
        aria-hidden="true"
      >
        <circle cx="110" cy="48" r="56" stroke="currentColor" strokeWidth="1" />
        <circle cx="110" cy="48" r="82" stroke="currentColor" strokeWidth="1" strokeDasharray="3 6" />
      </svg>

      {/* Top quiet sequence line */}
      <div className="flex items-center justify-between px-4 mb-4 text-[11px] font-medium tracking-[0.06em] text-[var(--text-muted)]">
        <span className="font-tabular">01. Source</span>
        <ArrowRight className="w-3 h-3 text-[var(--accent-sky)]" aria-hidden="true" />
        <span className="font-tabular text-[var(--accent-primary)]">02. Audio stream</span>
        <ArrowRight className="w-3 h-3 text-[var(--accent-sky)]" aria-hidden="true" />
        <span className="font-tabular">03. Recall</span>
      </div>

      {/* Floating layered source document */}
      <motion.div
        style={{ x: docOffsetX, y: docOffsetY }}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1], delay: 0.14 }}
        className="relative surface-card rounded-2xl p-6 sm:p-7 soft-elevation-lg"
      >
        <div className="flex items-center justify-between gap-4 pb-4 border-b border-[var(--border-hairline)]">
          <div className="flex items-center gap-3">
            <span className="w-9 h-9 rounded-xl bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              <BookOpen className="w-4 h-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-[11px] text-[var(--text-muted)] leading-tight">
                Research PDF · Lecture Notes · Books
              </p>
              <p className="text-sm font-semibold text-[var(--text-heading)] leading-tight mt-0.5">
                {sampleExp.title}
              </p>
            </div>
          </div>
          <span className="font-mono font-tabular text-[11px] text-[var(--text-muted)]">p. 14</span>
        </div>

        {/* Highlighted line lifting into audio */}
        <div className="mt-5 space-y-2.5">
          <div className="h-2.5 w-3/4 rounded-full bg-[var(--bg-surface-secondary)]" aria-hidden="true" />
          <motion.div
            key={activeLang}
            initial={{ opacity: 0, y: 5 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25 }}
            className="p-4 rounded-xl bg-[var(--bg-surface-secondary)] border border-[var(--border-strong)]"
          >
            <p className="text-[11px] font-medium text-[var(--accent-primary)] mb-1">
              {langObj.nativeLabel} · Active fragment
            </p>
            <p className="text-[14px] leading-relaxed text-[var(--text-main)]">
              “{langObj.sampleLine}”
            </p>
          </motion.div>
          <div className="h-2.5 w-5/6 rounded-full bg-[var(--bg-surface-secondary)]" aria-hidden="true" />
        </div>

        <div className="mt-5 pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1" role="tablist" aria-label="Script preview language">
            {LANGUAGE_OPTIONS.slice(0, 4).map((lang) => {
              const active = lang.id === activeLang;
              return (
                <button
                  key={lang.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveLang(lang.id)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                    active
                      ? 'bg-[var(--accent-primary)] text-white dark:text-[#0B1220]'
                      : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-secondary)] hover:text-[var(--text-heading)]'
                  }`}
                >
                  {lang.shortCode}
                </button>
              );
            })}
          </div>
          <span className="text-[11px] text-[var(--text-muted)]">Select a language</span>
        </div>
      </motion.div>

      {/* Flowing vertical connector */}
      <div className="flex justify-center my-0.5 relative z-10" aria-hidden="true">
        <div className="flex flex-col items-center">
          <span className="w-[1.5px] h-8 bg-gradient-to-b from-[var(--accent-primary)] to-[var(--accent-sky)]" />
          <motion.span
            animate={{ y: [0, 4, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
            className="w-2 h-2 rounded-full bg-[var(--accent-primary)]"
          />
        </div>
      </div>

      {/* Floating audio stream player */}
      <motion.div
        style={{ x: playerOffsetX, y: playerOffsetY }}
        initial={{ opacity: 0, y: 24 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.75, ease: [0.16, 1, 0.3, 1], delay: 0.28 }}
        className="relative sm:ml-8 surface-card rounded-2xl p-5 soft-elevation-lg border-[var(--border-strong)]"
      >
        <div className="flex items-center gap-4">
          <motion.button
            type="button"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.94 }}
            onClick={() => setIsPlaying((p) => !p)}
            aria-label={isPlaying ? 'Pause hero waveform' : 'Play hero waveform'}
            className="w-11 h-11 rounded-full bg-[var(--accent-primary)] text-white dark:text-[#0B1220] flex items-center justify-center shrink-0 cursor-pointer"
          >
            {isPlaying ? <Pause className="w-4 h-4 fill-current" /> : <Play className="w-4 h-4 fill-current ml-0.5" />}
          </motion.button>

          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-2 mb-1.5">
              <p className="text-xs font-semibold text-[var(--text-heading)] truncate">
                Illustration · 2-min briefing ({langObj.label})
              </p>
              <span className="font-mono font-tabular text-[11px] text-[var(--text-muted)] shrink-0">
                0:48 / 2:14
              </span>
            </div>

            <div className="flex items-end gap-[3px] h-7" aria-hidden="true">
              {WAVE.map((height, idx) => (
                <motion.span
                  key={idx}
                  style={{ height: `${height}%` }}
                  animate={isPlaying ? { scaleY: [0.62, 1.06, 0.72] } : { scaleY: 0.75 }}
                  transition={
                    isPlaying
                      ? {
                          duration: 0.85 + (idx % 4) * 0.16,
                          repeat: Infinity,
                          repeatType: 'mirror',
                          ease: 'easeInOut',
                          delay: idx * 0.04,
                        }
                      : { duration: 0.2 }
                  }
                  className={`flex-1 rounded-full origin-bottom ${
                    idx < 8 ? 'bg-[var(--accent-primary)]' : 'bg-[var(--accent-highlight)]'
                  }`}
                />
              ))}
            </div>
            <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
              Visual illustration · no audio plays here
            </p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
