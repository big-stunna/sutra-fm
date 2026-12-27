import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Check, Layers, RotateCcw, Sparkles } from 'lucide-react';
import { useLearning } from '../../context/LearningContext';
import type { UniverseExperience } from '../../data/learningUniverse';
import {
  buildFlashcardDeck,
  getBoxCounts,
  isCardDue,
  LEITNER_INTERVAL_DAYS,
  type LeitnerBox,
} from '../../lib/flashcards';
import { Button } from '../Button';

interface FlashcardsViewProps {
  onOpenCreate: () => void;
  onOpenExplore: () => void;
  onOpenExperience: (exp: UniverseExperience) => void;
}

export function FlashcardsView({ onOpenCreate, onOpenExplore, onOpenExperience }: FlashcardsViewProps) {
  const { state, userExperiences, allExperiences, reviewCard } = useLearning();
  const [includeSamples, setIncludeSamples] = useState(false);
  const [mode, setMode] = useState<'due' | 'all'>('due');
  const [flipped, setFlipped] = useState(false);
  const [cursorIndex, setCursorIndex] = useState(0);

  const sourceExperiences = useMemo(
    () => (includeSamples && userExperiences.length === 0 ? allExperiences : userExperiences),
    [includeSamples, userExperiences, allExperiences],
  );

  const allCards = useMemo(() => buildFlashcardDeck(sourceExperiences), [sourceExperiences]);
  const boxCounts = useMemo(() => getBoxCounts(allCards, state.flashcards), [allCards, state.flashcards]);

  const dueCards = useMemo(
    () => allCards.filter((c) => isCardDue(state.flashcards[c.id])),
    [allCards, state.flashcards],
  );

  const activeDeck = mode === 'due' ? dueCards : allCards;
  const currentCard = activeDeck.length > 0 ? activeDeck[cursorIndex % activeDeck.length] : null;
  const currentBox: LeitnerBox = currentCard ? (state.flashcards[currentCard.id]?.box ?? 1) : 1;

  const handleAnswer = (remembered: boolean) => {
    if (!currentCard) return;
    reviewCard(currentCard.id, remembered);
    setFlipped(false);
    setCursorIndex((idx) => (mode === 'due' ? 0 : idx + 1));
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1.5">Spaced repetition</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)]">
            Flashcards
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Generated locally from your lesson takeaways and quizzes using 5-box Leitner scheduling.
          </p>
        </div>

        <div className="inline-flex items-center gap-1 p-1 surface-card rounded-xl w-fit">
          <button
            type="button"
            onClick={() => { setMode('due'); setCursorIndex(0); setFlipped(false); }}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap ${
              mode === 'due' ? 'bg-[var(--bg-surface-secondary)] text-[var(--text-heading)]' : 'text-[var(--text-muted)]'
            }`}
          >
            Due today ({dueCards.length})
          </button>
          <button
            type="button"
            onClick={() => { setMode('all'); setCursorIndex(0); setFlipped(false); }}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap ${
              mode === 'all' ? 'bg-[var(--bg-surface-secondary)] text-[var(--text-heading)]' : 'text-[var(--text-muted)]'
            }`}
          >
            All cards ({allCards.length})
          </button>
        </div>
      </div>

      {/* Leitner boxes strip */}
      <div className="grid grid-cols-5 gap-2 sm:gap-3">
        {([1, 2, 3, 4, 5] as LeitnerBox[]).map((box) => (
          <div key={box} className="surface-card rounded-2xl p-3 sm:p-4 text-center">
            <p className="font-mono font-tabular text-[11px] text-[var(--text-muted)]">
              Box {box} · {LEITNER_INTERVAL_DAYS[box]}d
            </p>
            <p className="mt-1 font-editorial text-xl sm:text-2xl font-semibold font-tabular text-[var(--text-heading)]">
              {boxCounts[box]}
            </p>
          </div>
        ))}
      </div>

      {allCards.length === 0 ? (
        <div className="surface-card rounded-3xl p-10 sm:p-12 text-center space-y-4">
          <Layers className="w-8 h-8 text-[var(--accent-primary)] mx-auto" />
          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
            No flashcards yet
          </h2>
          <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
            Upload a document or start a sample lesson to turn its takeaways and quiz questions into spaced-repetition flashcards.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Button size="sm" onClick={onOpenCreate}>Upload document</Button>
            <Button variant="secondary" size="sm" onClick={onOpenExplore}>Browse Sample Library</Button>
            <button
              type="button"
              onClick={() => setIncludeSamples(true)}
              className="text-xs font-medium text-[var(--accent-primary)] hover:underline px-2 py-1 cursor-pointer"
            >
              Preview with Sample cards
            </button>
          </div>
        </div>
      ) : !currentCard ? (
        <div className="surface-card rounded-3xl p-10 text-center space-y-4">
          <Sparkles className="w-8 h-8 text-[var(--accent-success)] mx-auto" />
          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
            All caught up for today
          </h2>
          <p className="text-sm text-[var(--text-muted)]">
            You have reviewed every due card. Switch to “All cards” anytime to practice ahead.
          </p>
          <Button variant="secondary" size="sm" onClick={() => { setMode('all'); setCursorIndex(0); setFlipped(false); }}>
            Practice all {allCards.length} cards
          </Button>
        </div>
      ) : (
        <div className="max-w-2xl mx-auto space-y-4">
          {includeSamples && userExperiences.length === 0 && (
            <div className="surface-secondary rounded-2xl px-4 py-2.5 flex items-center justify-between text-xs">
              <span className="text-[var(--text-muted)]">Previewing flashcards from the Sample library</span>
              <button
                type="button"
                onClick={() => setIncludeSamples(false)}
                className="font-medium text-[var(--accent-primary)] cursor-pointer"
              >
                Hide sample cards
              </button>
            </div>
          )}

          <div className="surface-card rounded-3xl p-6 sm:p-8 soft-elevation space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <span className="inline-flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-md bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)] font-medium">
                  {currentCard.kind === 'quiz' ? 'Quiz recall' : 'Key takeaway'}
                </span>
                <span>{currentCard.category}</span>
              </span>
              <span className="font-mono font-tabular">
                Box {currentBox} · Card {(cursorIndex % activeDeck.length) + 1} / {activeDeck.length}
              </span>
            </div>

            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              aria-label={flipped ? 'Show prompt' : 'Reveal answer'}
              className="w-full text-left rounded-2xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] p-6 sm:p-8 min-h-[200px] flex flex-col justify-between transition-colors cursor-pointer"
            >
              <div>
                <p className="text-[11px] font-mono uppercase tracking-wider text-[var(--text-muted)] mb-3">
                  {flipped ? 'Answer' : 'Prompt — tap or press Enter to flip'}
                </p>
                <p className="font-editorial text-xl sm:text-2xl font-semibold text-[var(--text-heading)] leading-snug">
                  {flipped ? currentCard.back : currentCard.front}
                </p>
                {flipped && currentCard.detail && (
                  <p className="mt-4 text-sm text-[var(--text-muted)] leading-relaxed">
                    {currentCard.detail}
                  </p>
                )}
              </div>

              <div className="mt-6 pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs text-[var(--text-muted)]">
                <span className="truncate pr-2">From: {currentCard.experienceTitle}</span>
                <span className="font-medium text-[var(--accent-primary)] shrink-0">
                  {flipped ? 'Flip back' : 'Show answer'}
                </span>
              </div>
            </button>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => {
                  const exp = allExperiences.find((e) => e.id === currentCard.experienceId);
                  if (exp) onOpenExperience(exp);
                }}
                className="inline-flex items-center justify-center sm:justify-start gap-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
              >
                Open lesson
                <ArrowRight className="w-3.5 h-3.5" />
              </button>

              {flipped ? (
                <div className="flex items-center gap-2.5">
                  <Button variant="secondary" size="sm" onClick={() => handleAnswer(false)} className="flex-1 sm:flex-initial">
                    <RotateCcw className="w-3.5 h-3.5" />
                    Need practice (Box 1)
                  </Button>
                  <Button size="sm" onClick={() => handleAnswer(true)} className="flex-1 sm:flex-initial">
                    <Check className="w-3.5 h-3.5" />
                    Got it (Box {Math.min(5, currentBox + 1)})
                  </Button>
                </div>
              ) : (
                <Button size="sm" onClick={() => setFlipped(true)}>
                  Reveal answer
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
}
