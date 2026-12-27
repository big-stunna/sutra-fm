import { motion } from 'framer-motion';
import type { LanguageOption } from '../data/demoExperiences';

interface LanguageCardProps {
  language: LanguageOption;
  isSelected: boolean;
  onSelect: () => void;
}

export function LanguageCard({ language, isSelected, onSelect }: LanguageCardProps) {
  return (
    <motion.button
      type="button"
      onClick={onSelect}
      whileHover={{ y: -3 }}
      whileTap={{ scale: 0.99 }}
      className={`text-left w-full p-5 sm:p-6 rounded-2xl border transition-colors cursor-pointer flex flex-col justify-between min-h-[178px] ${
        isSelected
          ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)] soft-elevation'
          : 'bg-[var(--bg-surface)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
          <span className="font-mono font-tabular tracking-wide">{language.shortCode}</span>
          <span className={isSelected ? 'text-[var(--accent-primary)] font-medium' : 'text-[var(--text-muted)]'}>
            {isSelected ? 'Selected' : language.label}
          </span>
        </div>

        <p className="mt-4 text-2xl sm:text-[26px] font-semibold text-[var(--text-heading)] leading-snug">
          {language.nativeLabel}
        </p>
        <p className="mt-1.5 text-xs text-[var(--text-muted)]">{language.scriptNote}</p>
      </div>

      <p className="mt-4 pt-3 border-t border-[var(--border-hairline)] text-xs leading-relaxed text-[var(--text-main)]/85 line-clamp-2">
        “{language.sampleLine}”
      </p>
    </motion.button>
  );
}
