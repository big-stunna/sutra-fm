import { test } from 'node:test';
import assert from 'node:assert/strict';
import { zipSync, strToU8 } from 'fflate';
import { extractDocxFromBytes, extractPptxFromBytes, MAX_DECOMPRESSED_BYTES } from '../src/lib/extract.js';
import { buildTranscriptChapters, findActiveSegmentIndex } from '../src/lib/transcript.js';
import {
  buildFlashcardsForExperience,
  DAY_MS,
  getBoxCounts,
  isCardDue,
  LEITNER_INTERVAL_DAYS,
  reviewFlashcard,
} from '../src/lib/flashcards.js';
import {
  computeLongestStreak,
  computeStreak,
  computeUnlockedAchievements,
  getWeeklySeries,
  type DailyActivityStat,
} from '../src/lib/progress.js';
import { buildKnowledgeMap, selectUserLessons } from '../src/lib/knowledgeMap.js';
import type { UniverseExperience } from '../src/data/learningUniverse.js';

/** Minimal XML parser for Node tests matching the DOM subset used in extract.ts. */
function parseXmlForTest(xml: string): Document {
  xml = xml.replace(/<\?[^>]*\?>/g, ''); // drop the XML declaration
  interface MiniNode {
    nodeType: number;
    localName: string;
    nodeName: string;
    textContent: string;
    childNodes: MiniNode[];
  }
  const stack: MiniNode[] = [];
  const root: MiniNode = { nodeType: 1, localName: 'root', nodeName: 'root', textContent: '', childNodes: [] };
  stack.push(root);

  const tokenRe = /<\?[\s\S]*?\?>|<![\s\S]*?>|<(\/?)([\w:-]+)([^>]*?)(\/?)>|([^<]+)/g;
  let match: RegExpExecArray | null;
  while ((match = tokenRe.exec(xml)) !== null) {
    if (match[5] !== undefined) {
      const parent = stack[stack.length - 1];
      parent.textContent += match[5];
      continue;
    }
    const isClose = match[1] === '/';
    const name = match[2];
    const selfClose = match[4] === '/';
    if (isClose) {
      if (stack.length > 1) stack.pop();
    } else {
      const localName = name.split(':').pop() ?? name;
      const node: MiniNode = { nodeType: 1, localName, nodeName: name, textContent: '', childNodes: [] };
      stack[stack.length - 1].childNodes.push(node);
      if (!selfClose) stack.push(node);
    }
  }

  const doc = {
    documentElement: root.childNodes[0] ?? root,
    getElementsByTagName(tag: string) {
      return tag === 'parsererror' ? [] : [];
    },
  };
  return doc as unknown as Document;
}

const SAMPLE_EXP: UniverseExperience = {
  id: 'up-100',
  title: 'Memory Systems',
  sourceLabel: 'notes.docx',
  description: 'Sample description',
  contentType: 'Study Notes',
  category: 'Science & Technology',
  language: 'English',
  durationSeconds: 120,
  durationLabel: '2:00',
  lastAccessed: 'Today',
  initialProgress: 0,
  coverVariant: 'notebook',
  coverAccent: '#3478F6',
  takeaways: [
    {
      id: 'tk-1',
      experienceId: 'up-100',
      text: 'Paging divides virtual memory into fixed-size frames to prevent external fragmentation.',
      sourceTitle: 'Memory Systems',
      category: 'Science & Technology',
      savedDate: 'Today',
    },
  ],
  transcripts: {
    English: 'Host A: Paging splits memory cleanly.\nHost B: That avoids fragmentation.',
    Hindi: '',
    Gujarati: '',
    Tamil: '',
    Hinglish: '',
  },
  quiz: [
    {
      id: 'q-1',
      question: 'What does paging prevent?',
      options: ['External fragmentation', 'Clock drift', 'Disk spinning'],
      correctIndex: 0,
      explanation: 'Fixed frames eliminate external gaps.',
    },
  ],
  socialPosts: { linkedin: 'li', x: 'x' },
};

test('extractDocxFromBytes extracts paragraphs from word/document.xml', () => {
  const docXml =
    '<?xml version="1.0"?><w:document><w:body>' +
    '<w:p><w:r><w:t>First paragraph.</w:t></w:r></w:p>' +
    '<w:p><w:r><w:t>Second </w:t></w:r><w:r><w:t>paragraph.</w:t></w:r></w:p>' +
    '</w:body></w:document>';
  const zip = zipSync({
    '[Content_Types].xml': strToU8('<Types/>'),
    'word/document.xml': strToU8(docXml),
  });
  const res = extractDocxFromBytes(zip, parseXmlForTest);
  assert.equal(res.text, 'First paragraph.\nSecond paragraph.');
  assert.equal(res.scanned, false);
});

test('extractPptxFromBytes reads ppt/slides/slideN.xml in numeric order', () => {
  const slide = (text: string) => `<p:sld><p:cSld><p:spTree><p:sp><p:txBody><a:p><a:r><a:t>${text}</a:t></a:r></a:p></p:txBody></p:sp></p:spTree></p:cSld></p:sld>`;
  const zip = zipSync({
    'ppt/slides/slide10.xml': strToU8(slide('Slide Ten')),
    'ppt/slides/slide2.xml': strToU8(slide('Slide Two')),
    'ppt/slides/slide1.xml': strToU8(slide('Slide One')),
    'ppt/notesSlides/notesSlide1.xml': strToU8(slide('Speaker Notes Ignored')),
  });
  const res = extractPptxFromBytes(zip, parseXmlForTest);
  assert.equal(res.pages, 3);
  assert.equal(res.text, 'Slide One\n\nSlide Two\n\nSlide Ten');
});

test('DOCX extraction enforces decompressed size cap', () => {
  const oversized = new Uint8Array(MAX_DECOMPRESSED_BYTES + 1024);
  oversized.fill(65);
  const zip = zipSync({ 'word/document.xml': oversized });
  assert.throws(() => extractDocxFromBytes(zip, parseXmlForTest), /too large/);
});

test('transcript chapters & character-share highlighting locate segments cleanly', () => {
  const chapters = buildTranscriptChapters(SAMPLE_EXP.transcripts.English, 100);
  assert.ok(chapters.length >= 1);
  const segments = chapters.flatMap((c) => c.segments);
  assert.equal(segments.length, 2);
  assert.equal(segments[0].speaker, 0);
  assert.equal(segments[1].speaker, 1);
  assert.equal(segments[0].startRatio, 0);
  assert.ok(segments[1].endRatio === 1);
  assert.equal(findActiveSegmentIndex(segments, 0.1), 0);
  assert.equal(findActiveSegmentIndex(segments, 0.85), 1);
});

test('flashcards & Leitner-box spaced repetition schedule intervals correctly', () => {
  const cards = buildFlashcardsForExperience(SAMPLE_EXP);
  assert.equal(cards.length, 2);
  assert.equal(cards[0].kind, 'takeaway');
  assert.equal(cards[1].kind, 'quiz');

  const t0 = 1_700_000_000_000;
  assert.equal(isCardDue(undefined, t0), true);

  const p1 = reviewFlashcard(undefined, true, t0);
  assert.equal(p1.box, 2);
  assert.equal(p1.dueAt, t0 + LEITNER_INTERVAL_DAYS[2] * DAY_MS);
  assert.equal(isCardDue(p1, t0 + DAY_MS), false);
  assert.equal(isCardDue(p1, t0 + 2 * DAY_MS), true);

  const p2 = reviewFlashcard(p1, false, t0 + 2 * DAY_MS);
  assert.equal(p2.box, 1);

  const counts = getBoxCounts(cards, { [cards[0].id]: p1 });
  assert.equal(counts[2], 1);
  assert.equal(counts[1], 1);
});

test('progress helpers start at zero and compute streaks, weekly data, and achievements', () => {
  const empty: Record<string, DailyActivityStat> = {};
  assert.equal(computeStreak(empty, '2026-12-27'), 0);
  assert.equal(computeLongestStreak(empty), 0);
  const weeklyEmpty = getWeeklySeries(empty, '2026-12-27');
  assert.equal(weeklyEmpty.length, 7);
  assert.ok(weeklyEmpty.every((d) => d.minutes === 0 && d.episodes === 0 && d.quizzes === 0));

  const stats: Record<string, DailyActivityStat> = {
    '2026-12-25': { seconds: 120, episodes: 1, quizzes: 0, questIds: [], questBonusClaimed: false },
    '2026-12-26': { seconds: 180, episodes: 1, quizzes: 1, questIds: [], questBonusClaimed: false },
    '2026-12-27': { seconds: 60, episodes: 0, quizzes: 0, questIds: [], questBonusClaimed: false },
  };
  assert.equal(computeStreak(stats, '2026-12-27'), 3);
  assert.equal(computeLongestStreak(stats), 3);

  const ach = computeUnlockedAchievements({
    existingUnlockedIds: [],
    records: {
      'up-100': {
        progress: 100,
        completed: true,
        listenedXpAwarded: true,
        quizCompleted: true,
        quizScore: 3,
        quizXpAwarded: true,
      },
    },
    allExperiences: [SAMPLE_EXP],
    streakDays: 3,
    weeklyTotalMinutes: 6,
    dailyGoalMinutes: 30,
    languagesExplored: ['English', 'Hindi', 'Tamil'],
  });
  assert.ok(ach.ids.includes('first-listen'));
  assert.ok(ach.ids.includes('quiz-champion'));
  assert.ok(ach.ids.includes('multilingual-explorer'));
  assert.ok(!ach.ids.includes('seven-day-streak'));
});

test('knowledge map builds category -> lesson -> takeaway from user lessons', () => {
  const userLessons = selectUserLessons([SAMPLE_EXP], {}, [], []);
  assert.equal(userLessons.length, 1);

  const map = buildKnowledgeMap(userLessons, { 'up-100': { progress: 50 } }, ['tk-1']);
  assert.equal(map.groups.length, 1);
  assert.equal(map.groups[0].category, 'Science & Technology');
  assert.equal(map.nodes.length, 3); // 1 category + 1 lesson + 1 takeaway
  assert.equal(map.edges.length, 2);
});
