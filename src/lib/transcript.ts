export interface TranscriptSegment {
  id: string;
  index: number;
  text: string;
  speaker?: 0 | 1;
  isTurnStart?: boolean;
  startRatio: number;
  endRatio: number;
  startSeconds: number;
}

export interface TranscriptChapter {
  id: string;
  index: number;
  title: string;
  startRatio: number;
  startSeconds: number;
  segments: TranscriptSegment[];
}

const HOST_A_RE = /^(?:Host\s*A|Speaker\s*1)\s*:\s*/i;
const HOST_B_RE = /^(?:Host\s*B|Speaker\s*2)\s*:\s*/i;

function splitSentences(text: string): string[] {
  const parts = text
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : [text.trim()].filter(Boolean);
}

function summarizeTitle(text: string, fallbackIndex: number): string {
  const words = text.replace(/[^\p{L}\p{N}\s'-]/gu, '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return `Part ${fallbackIndex + 1}`;
  const snippet = words.slice(0, 5).join(' ');
  return words.length > 5 ? `${snippet}…` : snippet;
}

/** Splits a transcript into chapters and sentence segments with character-share timestamps. */
export function buildTranscriptChapters(transcript: string, durationSeconds: number): TranscriptChapter[] {
  const clean = transcript.trim();
  if (!clean) return [];

  const rawLines = clean.split(/\r?\n+/).map((l) => l.trim()).filter(Boolean);
  const isDialogue =
    rawLines.length >= 2 &&
    rawLines.filter((l) => HOST_A_RE.test(l) || HOST_B_RE.test(l)).length >= 2;

  const rawSegments: { text: string; speaker?: 0 | 1; isTurnStart?: boolean }[] = [];

  if (isDialogue) {
    rawLines.forEach((line, idx) => {
      let speaker: 0 | 1 = (idx % 2) as 0 | 1;
      let body = line;
      if (HOST_A_RE.test(line)) {
        speaker = 0;
        body = line.replace(HOST_A_RE, '').trim();
      } else if (HOST_B_RE.test(line)) {
        speaker = 1;
        body = line.replace(HOST_B_RE, '').trim();
      }
      const sentences = splitSentences(body);
      sentences.forEach((sentence, sIdx) => {
        rawSegments.push({ text: sentence, speaker, isTurnStart: sIdx === 0 });
      });
    });
  } else {
    for (const line of rawLines) {
      for (const sentence of splitSentences(line)) {
        rawSegments.push({ text: sentence });
      }
    }
  }

  if (rawSegments.length === 0) return [];

  const totalChars = rawSegments.reduce((sum, s) => sum + Math.max(1, s.text.length), 0);
  let cursor = 0;
  const segments: TranscriptSegment[] = rawSegments.map((seg, index) => {
    const len = Math.max(1, seg.text.length);
    const startRatio = cursor / totalChars;
    cursor += len;
    const endRatio = cursor / totalChars;
    return {
      id: `seg-${index}`,
      index,
      text: seg.text,
      speaker: seg.speaker,
      isTurnStart: seg.isTurnStart,
      startRatio,
      endRatio,
      startSeconds: Math.round(startRatio * Math.max(0, durationSeconds)),
    };
  });

  const targetChapters = segments.length <= 2 ? 1 : segments.length <= 5 ? 2 : Math.min(5, Math.ceil(segments.length / 3));
  const perChapter = Math.ceil(segments.length / targetChapters);
  const chapters: TranscriptChapter[] = [];

  for (let i = 0; i < segments.length; i += perChapter) {
    const slice = segments.slice(i, i + perChapter);
    const first = slice[0];
    const chIdx = chapters.length;
    chapters.push({
      id: `chap-${chIdx}`,
      index: chIdx,
      title: summarizeTitle(first.text, chIdx),
      startRatio: first.startRatio,
      startSeconds: first.startSeconds,
      segments: slice,
    });
  }

  return chapters;
}

export function findActiveSegmentIndex(segments: TranscriptSegment[], progressRatio: number): number {
  if (segments.length === 0) return -1;
  const clamped = Math.max(0, Math.min(1, progressRatio));
  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    if (clamped < seg.endRatio || i === segments.length - 1) {
      return seg.index;
    }
  }
  return segments[segments.length - 1].index;
}
