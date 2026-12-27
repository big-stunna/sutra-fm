import { useEffect } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Award, CheckCircle2, Sparkles, X } from 'lucide-react';
import { useLearning } from '../../context/LearningContext';

const CONFETTI_PIECES = [
  { x: -72, y: -48, rotate: -35, color: '#3478F6' },
  { x: -42, y: -64, rotate: 28, color: '#69B8E8' },
  { x: -12, y: -74, rotate: -18, color: '#3A9D78' },
  { x: 24, y: -68, rotate: 42, color: '#6EA6FF' },
  { x: 56, y: -56, rotate: -26, color: '#8CC7F2' },
  { x: 78, y: -38, rotate: 34, color: '#B5D5FF' },
];

export function CelebrationOverlay() {
  const { celebration, dismissCelebration } = useLearning();

  useEffect(() => {
    if (!celebration) return;
    const timer = window.setTimeout(() => dismissCelebration(), 3600);
    return () => window.clearTimeout(timer);
  }, [celebration, dismissCelebration]);

  return (
    <AnimatePresence>
      {celebration && (
        <div className="fixed bottom-6 right-6 z-[60] pointer-events-none flex flex-col items-end" aria-live="polite">
          <div className="relative w-full h-0 flex justify-center">
            {CONFETTI_PIECES.map((piece, idx) => (
              <motion.span
                key={`${celebration.id}-${idx}`}
                initial={{ opacity: 1, x: 0, y: 0, scale: 0.4, rotate: 0 }}
                animate={{ opacity: [1, 1, 0], x: piece.x, y: piece.y, scale: [0.4, 1, 0.7], rotate: piece.rotate }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: idx * 0.03 }}
                style={{ backgroundColor: piece.color }}
                className="absolute w-2 h-2 rounded-[2px]"
              />
            ))}
          </div>

          <motion.div
            key={celebration.id}
            initial={{ opacity: 0, y: 20, scale: 0.94 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.28 }}
            className="pointer-events-auto w-80 sm:w-[340px] surface-card border-[var(--border-strong)] rounded-2xl p-4 soft-elevation-lg flex items-start gap-3"
          >
            <div className="w-10 h-10 rounded-xl bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)] flex items-center justify-center shrink-0">
              {celebration.kind === 'achievement' ? (
                <Award className="w-5 h-5" />
              ) : celebration.kind === 'quest' ? (
                <CheckCircle2 className="w-5 h-5 text-[var(--accent-success)]" />
              ) : (
                <Sparkles className="w-5 h-5" />
              )}
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <p className="text-sm font-semibold text-[var(--text-heading)] leading-snug">{celebration.title}</p>
                <button type="button" onClick={dismissCelebration} aria-label="Dismiss" className="text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer">
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">{celebration.subtitle}</p>
              {celebration.xp && celebration.xp > 0 && (
                <p className="mt-2 font-mono font-tabular text-xs font-semibold text-[var(--accent-success)]">
                  +{celebration.xp} XP earned
                </p>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
