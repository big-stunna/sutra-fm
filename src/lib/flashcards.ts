import type { KnowledgeCategory, UniverseExperience } from '../data/learningUniverse';

export type LeitnerBox = 1 | 2 | 3 | 4 | 5;

export const LEITNER_INTERVAL_DAYS: Record<LeitnerBox, number> = {
  1: 1,
  2: 2,
  3: 4,
  4: 7,
  5: 14,
};

export const DAY_MS = 24 * 60 * 60 * 1000;

export interface Flashcard {
  id: string;
  experienceId: string;
  experienceTitle: string;
  category: KnowledgeCategory;
  kind: 'takeaway' | 'quiz';
  front: string;
  back: string;
  detail?: string;
}

export interface FlashcardProgress {
  box: LeitnerBox;
  dueAt: number;
  lastReviewedAt: number;
  reviewCount: number;
}

function takeawayCue(text: string, index: number, title: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 6) {
    return `Complete this key idea from “${title}”: “${words.slice(0, 4).join(' ')}…”`;
  }
  return `Recall takeaway #${index + 1} from “${title}”`;
}

export function buildFlashcardsForExperience(exp: UniverseExperience): Flashcard[] {
  const takeawayCards: Flashcard[] = exp.takeaways.map((tk, idx) => ({
    id: `fc-${exp.id}-tk-${tk.id}`,
    experienceId: exp.id,
    experienceTitle: exp.title,
    category: exp.category,
    kind: 'takeaway',
    front: takeawayCue(tk.text, idx, exp.title),
    back: tk.text,
  }));

  const quizCards: Flashcard[] = exp.quiz.map((q) => ({
    id: `fc-${exp.id}-q-${q.id}`,
    experienceId: exp.id,
    experienceTitle: exp.title,
    category: exp.category,
    kind: 'quiz',
    front: q.question,
    back: q.options[q.correctIndex] ?? '',
    detail: q.explanation,
  }));

  return [...takeawayCards, ...quizCards];
}

export function buildFlashcardDeck(experiences: UniverseExperience[]): Flashcard[] {
  return experiences.flatMap(buildFlashcardsForExperience);
}

export function isCardDue(progress: FlashcardProgress | undefined, now = Date.now()): boolean {
  if (!progress) return true;
  return progress.dueAt <= now;
}

export function reviewFlashcard(
  current: FlashcardProgress | undefined,
  remembered: boolean,
  now = Date.now(),
): FlashcardProgress {
  const prevBox: LeitnerBox = current?.box ?? 1;
  const nextBox: LeitnerBox = remembered ? (Math.min(5, prevBox + 1) as LeitnerBox) : 1;
  return {
    box: nextBox,
    dueAt: now + LEITNER_INTERVAL_DAYS[nextBox] * DAY_MS,
    lastReviewedAt: now,
    reviewCount: (current?.reviewCount ?? 0) + 1,
  };
}

export function getBoxCounts(
  cards: Flashcard[],
  progressMap: Record<string, FlashcardProgress>,
): Record<LeitnerBox, number> {
  const counts: Record<LeitnerBox, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  for (const card of cards) {
    const box = progressMap[card.id]?.box ?? 1;
    counts[box] = (counts[box] ?? 0) + 1;
  }
  return counts;
}
