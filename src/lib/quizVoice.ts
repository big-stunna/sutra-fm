export interface QuizVoiceMatch {
  matchedIndex: number | null;
  reason: 'letter' | 'number' | 'overlap' | null;
}

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'of', 'to', 'in', 'for', 'and', 'or', 'it', 'its', 'that', 'this',
  'with', 'on', 'by', 'from', 'as', 'at', 'into', 'about', 'option',
  'choice', 'answer', 'letter', 'number', 'i', 'think', 'choose', 'pick',
  'select', 'say', 'my',
]);

const NUMBER_WORDS: Record<string, number> = {
  '1': 0, one: 0, first: 0, '1st': 0, ek: 0, pehla: 0, pahla: 0,
  '2': 1, two: 1, second: 1, '2nd': 1, do: 1, doosra: 1, dusra: 1,
  '3': 2, three: 2, third: 2, '3rd': 2, teen: 2, teesra: 2, tisra: 2,
  '4': 3, four: 3, fourth: 3, '4th': 3, chaar: 3, char: 3, chautha: 3,
};

const LETTER_INDEX: Record<string, number> = { a: 0, b: 1, c: 2, d: 3 };

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenize(text: string): string[] {
  return normalize(text).match(/[\p{L}\p{N}]+/gu) ?? [];
}

function meaningfulTokens(text: string): string[] {
  const all = tokenize(text);
  const filtered = all.filter((t) => !STOP_WORDS.has(t));
  return filtered.length > 0 ? filtered : all;
}

/**
 * Matches a spoken quiz transcript against answer options by letter (A-D),
 * number (1-4 / first-fourth), or meaningful word overlap.
 */
export function matchTranscriptToOption(transcript: string, options: string[]): QuizVoiceMatch {
  const cleaned = normalize(transcript);
  if (!cleaned || options.length === 0) return { matchedIndex: null, reason: null };

  // 1. Explicit letter match ("option b", "answer c", or standalone "a"/"b"/"c"/"d")
  const explicitLetter =
    /^(?:(?:it is|its|i think|choose|pick|select|my answer is|the answer is)\s+)?(?:option|choice|answer|letter)\s+([a-d])(?:\b|$)/i.exec(
      cleaned,
    ) ?? /^(?:(?:option|choice|answer|letter)\s+)?([a-d])$/i.exec(cleaned);
  if (explicitLetter) {
    const idx = LETTER_INDEX[explicitLetter[1].toLowerCase()];
    if (idx !== undefined && idx < options.length) {
      return { matchedIndex: idx, reason: 'letter' };
    }
  }

  // 2. Number / ordinal match ("1", "option 2", "second one", "third")
  const numberPhrase =
    /^(?:(?:it is|its|i think|choose|pick|select|my answer is|the answer is|the)\s+)?(?:(?:option|choice|answer|number)\s+)?(1|2|3|4|1st|2nd|3rd|4th|one|two|three|four|first|second|third|fourth|ek|pehla|pahla|do|doosra|dusra|teen|teesra|tisra|chaar|char|chautha)(?:\s+(?:one|option|choice|answer))?$/i.exec(
      cleaned,
    ) ?? /\b(?:option|choice|answer|number)\s+(1|2|3|4|one|two|three|four|first|second|third|fourth)\b/i.exec(cleaned);
  if (numberPhrase) {
    const idx = NUMBER_WORDS[numberPhrase[1].toLowerCase()];
    if (idx !== undefined && idx < options.length) {
      return { matchedIndex: idx, reason: 'number' };
    }
  }

  // 3. Word overlap / containment match
  const transcriptTokens = new Set(meaningfulTokens(cleaned));
  if (transcriptTokens.size === 0) return { matchedIndex: null, reason: null };

  let bestIdx = -1;
  let bestScore = 0;
  let tied = false;

  options.forEach((option, idx) => {
    const optNorm = normalize(option);
    if (!optNorm) return;

    const optTokens = meaningfulTokens(optNorm);
    let overlapCount = 0;
    for (const tok of optTokens) {
      if (transcriptTokens.has(tok)) overlapCount++;
    }

    const substringBonus =
      cleaned.length >= 4 && (optNorm.includes(cleaned) || cleaned.includes(optNorm)) ? 1 : 0;

    if (overlapCount === 0 && substringBonus === 0) return;

    const recall = overlapCount / Math.max(1, optTokens.length);
    const precision = overlapCount / Math.max(1, transcriptTokens.size);
    const score = overlapCount + recall * 0.6 + precision * 0.3 + substringBonus * 2;

    if (score > bestScore + 1e-6) {
      bestScore = score;
      bestIdx = idx;
      tied = false;
    } else if (Math.abs(score - bestScore) <= 1e-6) {
      tied = true;
    }
  });

  if (bestIdx >= 0 && !tied) {
    return { matchedIndex: bestIdx, reason: 'overlap' };
  }
  return { matchedIndex: null, reason: null };
}
