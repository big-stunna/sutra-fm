import { AnimatePresence, motion } from 'framer-motion';
import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

interface ThemeToggleProps {
  compact?: boolean;
}

export function ThemeToggle({ compact = false }: ThemeToggleProps) {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === 'dark';

  return (
    <motion.button
      type="button"
      onClick={toggleTheme}
      whileHover={{ scale: 1.04 }}
      whileTap={{ scale: 0.94 }}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className={`inline-flex items-center justify-center rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-secondary)] text-[var(--text-heading)] transition-colors cursor-pointer shrink-0 ${
        compact ? 'w-9 h-9' : 'h-9 px-3 gap-2 text-xs font-medium'
      }`}
    >
      <AnimatePresence mode="wait" initial={false}>
        <motion.span
          key={theme}
          initial={{ opacity: 0, rotate: -35, scale: 0.7 }}
          animate={{ opacity: 1, rotate: 0, scale: 1 }}
          exit={{ opacity: 0, rotate: 35, scale: 0.7 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="inline-flex items-center justify-center"
        >
          {isDark ? (
            <Sun className="w-4 h-4 text-[var(--accent-sky)]" aria-hidden="true" />
          ) : (
            <Moon className="w-4 h-4 text-[var(--accent-primary)]" aria-hidden="true" />
          )}
        </motion.span>
      </AnimatePresence>
      {!compact && <span className="whitespace-nowrap">{isDark ? 'Light' : 'Dark'}</span>}
    </motion.button>
  );
}
