import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  filterResearchPublications,
  findRelatedResearch,
  generateJoinCode,
  maskSmallSampleAverage,
  MIN_ANALYTICS_RESPONDENTS,
} from '../src/lib/academic';
import { buildMediaMetadataPayload } from '../src/lib/mediaSession';
import {
  buildCollectionShareUrl,
  filterAndSortFeedPublications,
  type SocialPublicationSummary,
} from '../src/lib/social';

function makePub(overrides: Partial<SocialPublicationSummary> = {}): SocialPublicationSummary {
  return {
    id: 'pub-1',
    ownerId: 'owner-1',
    lessonId: 'lesson-1',
    slug: 'pub-1',
    title: 'Sample Publication',
    description: 'Description',
    sourceLabel: 'paper.pdf',
    contentType: 'Research Paper',
    category: 'Science & Technology',
    language: 'English',
    durationSeconds: 120,
    durationLabel: '2:00',
    coverVariant: 'paper',
    coverAccent: '#3478F6',
    isAiGenerated: true,
    visibility: 'public',
    permissions: {
      allowListen: true,
      allowDownloadOriginal: false,
      allowComments: true,
      allowSave: true,
    },
    authors: ['A. Researcher'],
    abstract: 'A concise study on distributed consensus.',
    publicationYear: 2026,
    subject: 'Distributed Systems',
    institutionName: 'Test Institute',
    keywords: ['consensus', 'quorum', 'fault-tolerance'],
    sourceUrl: 'https://example.org/paper',
    accessNote: 'Open Access',
    likesCount: 0,
    savesCount: 0,
    commentsCount: 0,
    viewerLiked: false,
    viewerSaved: false,
    viewerFollowing: false,
    createdAt: '2026-12-20T10:00:00Z',
    updatedAt: '2026-12-20T10:00:00Z',
    author: { id: 'owner-1', username: 'researcher', fullName: 'A. Researcher' },
    ...overrides,
  };
}

test('maskSmallSampleAverage hides averages when fewer than 5 people participated', () => {
  assert.equal(MIN_ANALYTICS_RESPONDENTS, 5);
  assert.equal(maskSmallSampleAverage(88.5, 0), null);
  assert.equal(maskSmallSampleAverage(92, 4), null);
  assert.equal(maskSmallSampleAverage(86.44, 5), 86.4);
  assert.equal(maskSmallSampleAverage(null, 10), null);
});

test('filterResearchPublications filters by query, subject, language, year, institution, and keyword', () => {
  const p1 = makePub({
    id: 'p1',
    title: 'Quorum Consensus in Practice',
    authors: ['Rohan Mehta'],
    publicationYear: 2026,
    subject: 'Engineering',
    category: 'Engineering',
    language: 'Hinglish',
    institutionName: 'Systems Lab',
    keywords: ['consensus', 'quorum'],
  });
  const p2 = makePub({
    id: 'p2',
    title: 'Cellular Repair Pathways',
    authors: ['Kavya Nair'],
    publicationYear: 2025,
    subject: 'Biology',
    category: 'Science & Technology',
    language: 'Tamil',
    institutionName: 'Bio Commons',
    keywords: ['crispr', 'genetics'],
  });

  assert.deepEqual(filterResearchPublications([p1, p2], { query: 'rohan' }).map((p) => p.id), ['p1']);
  assert.deepEqual(filterResearchPublications([p1, p2], { language: 'Tamil' }).map((p) => p.id), ['p2']);
  assert.deepEqual(filterResearchPublications([p1, p2], { year: '2026' }).map((p) => p.id), ['p1']);
  assert.deepEqual(filterResearchPublications([p1, p2], { institution: 'Bio' }).map((p) => p.id), ['p2']);
  assert.deepEqual(filterResearchPublications([p1, p2], { keyword: 'quorum' }).map((p) => p.id), ['p1']);
  assert.deepEqual(filterResearchPublications([p1, p2], { subject: 'Biology' }).map((p) => p.id), ['p2']);
});

test('findRelatedResearch ranks related items by shared subject and keywords and excludes target', () => {
  const target = makePub({
    id: 'target',
    subject: 'Distributed Systems',
    category: 'Engineering',
    keywords: ['consensus', 'quorum', 'raft'],
  });
  const close = makePub({
    id: 'close',
    subject: 'Distributed Systems',
    category: 'Engineering',
    keywords: ['consensus', 'raft'],
  });
  const partial = makePub({
    id: 'partial',
    subject: 'Databases',
    category: 'Engineering',
    keywords: ['storage'],
  });
  const unrelated = makePub({
    id: 'unrelated',
    subject: 'Art History',
    category: 'History',
    keywords: ['sculpture'],
  });

  const related = findRelatedResearch(target, [target, unrelated, partial, close]);
  assert.deepEqual(related.map((r) => r.id), ['close', 'partial']);
});

test('generateJoinCode creates unambiguous 8-char uppercase codes', () => {
  const code = generateJoinCode();
  assert.equal(code.length, 8);
  assert.match(code, /^[A-Z2-9]{8}$/);
});

test('filterAndSortFeedPublications handles all 8 feed tabs cleanly', () => {
  const research = makePub({ id: 'r1', contentType: 'Research Paper', likesCount: 2, createdAt: '2026-12-21T00:00:00Z' });
  const notes = makePub({ id: 'n1', contentType: 'Lecture Notes', likesCount: 10, createdAt: '2026-12-20T00:00:00Z' });
  const podcast = makePub({ id: 'po1', contentType: 'AI Podcast', ownerId: 'followed', likesCount: 1, createdAt: '2026-12-22T00:00:00Z' });
  const milestone = makePub({ id: 'm1', contentType: 'Learning Milestone', likesCount: 5, createdAt: '2026-12-19T00:00:00Z' });
  const all = [research, notes, podcast, milestone];

  assert.deepEqual(
    filterAndSortFeedPublications(all, { tab: 'research', interests: [], followedIds: new Set() }).map((p) => p.id),
    ['r1'],
  );
  assert.deepEqual(
    filterAndSortFeedPublications(all, { tab: 'study-notes', interests: [], followedIds: new Set() }).map((p) => p.id),
    ['n1'],
  );
  assert.deepEqual(
    filterAndSortFeedPublications(all, { tab: 'podcasts', interests: [], followedIds: new Set() }).map((p) => p.id),
    ['po1'],
  );
  assert.deepEqual(
    filterAndSortFeedPublications(all, { tab: 'milestones', interests: [], followedIds: new Set() }).map((p) => p.id),
    ['m1'],
  );
  assert.deepEqual(
    filterAndSortFeedPublications(all, { tab: 'following', interests: [], followedIds: new Set(['followed']) }).map((p) => p.id),
    ['po1'],
  );
  assert.deepEqual(
    filterAndSortFeedPublications(all, { tab: 'trending', interests: [], followedIds: new Set() }).map((p) => p.id),
    ['n1', 'm1', 'r1', 'po1'],
  );
  assert.deepEqual(
    filterAndSortFeedPublications(all, { tab: 'recent', interests: [], followedIds: new Set() }).map((p) => p.id),
    ['po1', 'r1', 'n1', 'm1'],
  );
});

test('buildCollectionShareUrl builds clean /c/:slug links', () => {
  assert.equal(
    buildCollectionShareUrl('https://sutra.example/', 'systems-101'),
    'https://sutra.example/c/systems-101',
  );
});

test('buildMediaMetadataPayload populates safe defaults for Media Session API', () => {
  const meta = buildMediaMetadataPayload({ title: 'Paging Basics', artist: 'Dr. Rao', album: 'OS' });
  assert.equal(meta.title, 'Paging Basics');
  assert.equal(meta.artist, 'Dr. Rao');
  assert.equal(meta.album, 'OS');

  const fallback = buildMediaMetadataPayload({ title: '   ' });
  assert.equal(fallback.title, 'Sutra.fm Audio Lesson');
  assert.equal(fallback.artist, 'Sutra.fm');
});
