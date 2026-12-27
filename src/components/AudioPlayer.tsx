import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { Pause, Play, RotateCcw, Volume2 } from 'lucide-react';
import {
  LANGUAGE_OPTIONS,
  type LearningExperience,
  type SupportedLanguage,
} from '../data/demoExperiences';
import { CoverArtwork } from './CoverArtwork';

interface AudioPlayerProps {
  experience: LearningExperience;
  selectedLanguage?: SupportedLanguage;
  onLanguageChange?: (language: SupportedLanguage) => void;
  compact?: boolean;
  onComplete?: () => void;
}

function formatTime(seconds: number) {
  const clamped = Math.max(0, Math.floor(seconds));
  return `${Math.floor(clamped / 60)}:${(clamped % 60).toString().padStart(2, '0')}`;
}

export function AudioPlayer({
  experience,
  selectedLanguage,
  onLanguageChange,
  compact = false,
  onComplete,
}: AudioPlayerProps) {
  const [internalLanguage, setInternalLanguage] = useState<SupportedLanguage>(
    selectedLanguage ?? experience.language
  );
  const activeLanguage = selectedLanguage ?? internalLanguage;
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(38);

  useEffect(() => {
    setIsPlaying(false);
    setElapsed(38);
  }, [experience.id]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(() => {
      setElapsed((prev) => {
        if (prev + 1 >= experience.durationSeconds) {
          setIsPlaying(false);
          onComplete?.();
          return experience.durationSeconds;
        }
        return prev + 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isPlaying, experience.durationSeconds, onComplete]);

  const progressRatio = experience.durationSeconds > 0 ? elapsed / experience.durationSeconds : 0;
  const waveHeights = useMemo(
    () => [24, 44, 32, 68, 86, 54, 36, 76, 92, 60, 42, 82, 64, 38, 72, 90, 48, 30, 62, 78, 46, 34, 70, 56, 40, 84, 58, 36, 66, 50, 28, 46],
    []
  );

  const activeLangMeta = LANGUAGE_OPTIONS.find((item) => item.id === activeLanguage) ?? LANGUAGE_OPTIONS[0];
  const transcriptLine = experience.transcriptPreview[activeLanguage];

  const handleLanguageSelect = (lang: SupportedLanguage) => {
    setInternalLanguage(lang);
    onLanguageChange?.(lang);
  };

  return (
    <div className={`surface-card rounded-3xl soft-elevation ${compact ? 'p-5' : 'p-6 sm:p-8'}`}>
      <div className="flex items-start gap-4">
        <CoverArtwork
          src={experience.coverImage}
          alt={`Artwork for ${experience.title}`}
          title={experience.title}
          className={compact ? 'w-14 h-14 rounded-xl' : 'w-16 h-16 sm:w-20 sm:h-20 rounded-xl'}
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 text-xs text-[var(--text-muted)] mb-1">
            <span>{experience.chapterLabel}</span>
            <span aria-hidden="true">·</span>
            <span>Illustration</span>
          </div>
          <h3 className={`font-editorial font-semibold text-[var(--text-heading)] leading-snug ${compact ? 'text-lg' : 'text-xl sm:text-2xl'}`}>
            {experience.title}
          </h3>
          {!compact && (
            <p className="text-sm text-[var(--text-muted)] mt-1">{activeLangMeta.speakerLabel}</p>
          )}
        </div>
      </div>

      <div className="mt-6 flex items-center gap-4">
        <motion.button
          type="button"
          whileHover={{ scale: 1.05 }}
          whileTap={{ scale: 0.94 }}
          onClick={() => setIsPlaying((prev) => !prev)}
          aria-label={isPlaying ? 'Pause audio preview' : 'Play audio preview'}
          className="w-12 h-12 rounded-full bg-[var(--accent-primary)] text-white dark:text-[#0B1220] flex items-center justify-center shrink-0 cursor-pointer shadow-[0_6px_18px_-6px_rgba(52,120,246,0.5)]"
        >
          {isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
        </motion.button>

        <div className="flex-1 min-w-0">
          <div className="flex items-end gap-[3px] sm:gap-1 h-12 px-1" aria-hidden="true">
            {waveHeights.map((baseHeight, idx) => {
              const isActive = idx / (waveHeights.length - 1) <= progressRatio;
              return (
                <motion.span
                  key={idx}
                  style={{ height: `${Math.max(18, baseHeight * (compact ? 0.85 : 1))}%` }}
                  animate={isPlaying ? { scaleY: [1, 0.55 + ((idx * 17) % 10) / 14, 1] } : { scaleY: 1 }}
                  transition={
                    isPlaying
                      ? { duration: 0.85 + (idx % 5) * 0.14, repeat: Infinity, repeatType: 'mirror', delay: (idx % 7) * 0.06 }
                      : { duration: 0.2 }
                  }
                  className={`flex-1 rounded-full origin-bottom ${
                    isActive ? 'bg-[var(--accent-primary)]' : 'bg-[var(--accent-highlight)]'
                  }`}
                />
              );
            })}
          </div>

          <div className="mt-1.5 flex items-center gap-3">
            <span className="font-mono font-tabular text-[11px] text-[var(--text-muted)] w-9">{formatTime(elapsed)}</span>
            <input
              type="range"
              min={0}
              max={experience.durationSeconds}
              value={elapsed}
              onChange={(e) => setElapsed(Number(e.target.value))}
              aria-label="Seek preview timeline"
              className="w-full h-1.5 accent-[var(--accent-primary)] cursor-pointer"
            />
            <span className="font-mono font-tabular text-[11px] text-[var(--text-muted)] w-9 text-right">
              {formatTime(experience.durationSeconds)}
            </span>
          </div>
        </div>

        {!compact && (
          <button
            type="button"
            onClick={() => {
              setElapsed(0);
              setIsPlaying(true);
            }}
            aria-label="Restart preview"
            className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-heading)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer shrink-0"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="mt-5 pt-4 border-t border-[var(--border-hairline)] flex items-start gap-2.5 text-sm leading-relaxed text-[var(--text-main)]">
        <Volume2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-1" aria-hidden="true" />
        <p>“{transcriptLine}”</p>
      </div>

      <div className="mt-5 pt-4 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-[var(--bg-surface-secondary)] border border-[var(--border-hairline)] rounded-xl w-fit">
          {LANGUAGE_OPTIONS.map((lang) => (
            <button
              key={lang.id}
              type="button"
              onClick={() => handleLanguageSelect(lang.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                lang.id === activeLanguage
                  ? 'bg-[var(--bg-surface)] text-[var(--text-heading)] shadow-sm'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
              }`}
            >
              {lang.nativeLabel}
            </button>
          ))}
        </div>

        <p className="text-xs text-[var(--text-muted)]">
          Illustration only · Real voice audio is generated in the dashboard
        </p>
      </div>
    </div>
  );
}
