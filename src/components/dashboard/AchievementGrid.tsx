import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Award,
  Check,
  Compass,
  Copy,
  FileText,
  Flame,
  Globe,
  Headphones,
  Layers,
  Lock,
  Share2,
  Target,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS, UNIVERSE_EXPERIENCES, type AchievementDefinition } from '../../data/learningUniverse';
import { useLearning } from '../../context/LearningContext';
import { useCommunity } from '../../context/CommunityContext';
import { useDemoAuth } from '../../context/DemoAuthContext';
import { useToast } from '../../context/ToastContext';
import { BrandMark } from '../BrandMark';
import { Button } from '../Button';

const ICON_MAP = {
  headphones: Headphones,
  compass: Compass,
  layers: Layers,
  flame: Flame,
  award: Award,
  globe: Globe,
  share: Share2,
  file: FileText,
  target: Target,
};

interface AchievementGridProps {
  compact?: boolean;
}

export function AchievementGrid({ compact = false }: AchievementGridProps) {
  const { user } = useDemoAuth();
  const { state, completedCount, weeklyTotalMinutes } = useLearning();
  const { publishedCount } = useCommunity();
  const { showToast } = useToast();
  const [selected, setSelected] = useState<AchievementDefinition | null>(null);
  const [copiedKey, setCopiedKey] = useState<'caption' | 'link' | null>(null);

  const list = compact ? ACHIEVEMENTS.slice(0, 6) : ACHIEVEMENTS;
  const completedPapers = UNIVERSE_EXPERIENCES.filter(
    (e) => e.contentType === 'Research Paper' && state.records[e.id]?.completed
  ).length;
  const weeklyTarget = state.dailyGoalMinutes * 7;

  const getProgressLabel = (id: string) => {
    switch (id) {
      case 'first-listen': return `${Math.min(1, completedCount)} / 1`;
      case 'curious-mind': return `${Math.min(5, completedCount)} / 5`;
      case 'knowledge-seeker': return `${Math.min(10, completedCount)} / 10`;
      case 'seven-day-streak': return `${Math.min(7, state.streakDays)} / 7d`;
      case 'first-published': return `${Math.min(1, publishedCount)} / 1`;
      case 'first-research-paper': return `${Math.min(1, completedPapers)} / 1`;
      case 'weekly-goal-achieved': return `${Math.min(weeklyTarget, weeklyTotalMinutes)} / ${weeklyTarget}m`;
      case 'quiz-champion': return Object.values(state.records).some((r) => r.quizScore === 3) ? '3 / 3' : 'In progress';
      case 'multilingual-explorer': return `${Math.min(3, state.languagesExplored.length)} / 3`;
      default: return '';
    }
  };

  const getShareCaption = (badge: AchievementDefinition) =>
    `Milestone reached on Sutra.fm: ${badge.title} — ${badge.description} (${state.streakDays}-day learning streak, ${state.xp} XP).`;

  const getShareUrl = (badge: AchievementDefinition) =>
    `https://sutra.fm/milestones/${badge.id}?learner=${encodeURIComponent(user.name.split(' ')[0].toLowerCase())}`;

  const handleCopy = async (kind: 'caption' | 'link', badge: AchievementDefinition) => {
    const text = kind === 'caption' ? getShareCaption(badge) : getShareUrl(badge);
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore
    }
    setCopiedKey(kind);
    showToast(kind === 'caption' ? 'Milestone caption copied.' : 'Milestone link copied.');
    window.setTimeout(() => setCopiedKey(null), 1800);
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
              transition={{ duration: 0.32, delay: idx * 0.035 }}
              whileHover={{ y: -2 }}
              onClick={() => setSelected(badge)}
              className={`text-left p-5 rounded-2xl border transition-colors cursor-pointer flex items-start gap-4 ${
                unlocked
                  ? 'surface-card border-[var(--border-strong)] soft-elevation'
                  : 'bg-[var(--bg-surface-secondary)]/55 border-[var(--border-hairline)] opacity-78 hover:opacity-100'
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
                <div className="flex items-start justify-between gap-2">
                  <h3 className={`text-sm font-semibold leading-snug ${unlocked ? 'text-[var(--text-heading)]' : 'text-[var(--text-muted)]'}`}>
                    {badge.title}
                  </h3>
                  <span className={`font-mono font-tabular text-[11px] shrink-0 ${unlocked ? 'text-[var(--accent-success)] font-medium' : 'text-[var(--text-muted)]'}`}>
                    {unlocked ? 'Unlocked' : getProgressLabel(badge.id)}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[var(--text-muted)] leading-relaxed line-clamp-2">
                  {badge.description}
                </p>
                <p className="mt-2.5 text-[11px] font-medium text-[var(--accent-primary)]">
                  {unlocked ? 'Preview share card' : `Goal: ${badge.criteriaLabel}`}
                </p>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Shareable Milestone Card Modal */}
      <AnimatePresence>
        {selected && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
            role="dialog"
            aria-modal="true"
            aria-label={`Milestone card: ${selected.title}`}
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setSelected(null)}
              className="absolute inset-0 bg-black/50 backdrop-blur-[2px]"
            />

            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.97 }}
              transition={{ duration: 0.22 }}
              className="relative z-10 w-full max-w-lg surface-card rounded-3xl p-6 soft-elevation-lg space-y-5"
            >
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[var(--accent-primary)]">Shareable milestone card</p>
                <button
                  type="button"
                  onClick={() => setSelected(null)}
                  aria-label="Close milestone preview"
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Art-directed milestone card preview */}
              <div className="relative overflow-hidden rounded-2xl bg-[#17345F] text-white p-7 paper-grid">
                <div className="flex items-center justify-between mb-8">
                  <BrandMark tone="light" />
                  <span className="font-mono font-tabular text-xs text-[#B5D5FF]">
                    {state.unlockedAchievementIds.includes(selected.id) ? 'Milestone achieved' : 'In progress'}
                  </span>
                </div>

                <div className="w-12 h-12 rounded-2xl bg-white/12 border border-white/20 flex items-center justify-center text-[#8CC7F2] mb-5">
                  {(() => {
                    const SelectedIcon = ICON_MAP[selected.iconKey];
                    return <SelectedIcon className="w-6 h-6" />;
                  })()}
                </div>

                <h3 className="font-editorial text-3xl font-semibold text-white leading-tight">
                  {selected.title}
                </h3>
                <p className="mt-2.5 text-sm text-[#D8E7FF] leading-relaxed">
                  {selected.description}
                </p>

                <div className="mt-7 pt-4 border-t border-white/15 flex items-center justify-between text-xs text-[#B5D5FF]">
                  <span>{user.name}</span>
                  <span className="font-mono font-tabular">
                    {state.streakDays}d streak · {state.xp} XP
                  </span>
                </div>
              </div>

              {/* Copy / share actions */}
              <div className="flex flex-wrap items-center justify-between gap-2.5">
                <Button variant="secondary" size="sm" onClick={() => handleCopy('link', selected)}>
                  {copiedKey === 'link' ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedKey === 'link' ? 'Link copied' : 'Copy link'}
                </Button>
                <Button size="sm" onClick={() => handleCopy('caption', selected)}>
                  {copiedKey === 'caption' ? <Check className="w-3.5 h-3.5" /> : <Share2 className="w-3.5 h-3.5" />}
                  {copiedKey === 'caption' ? 'Caption copied' : 'Copy share caption'}
                </Button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
}
