import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  buildLessonSnapshot,
  buildProfileShareUrl,
  buildPublicShareUrl,
  buildSocialShareUrls,
  isValidUsername,
  nestComments,
  normalizeUsername,
  rankForYouPublications,
  slugifyPublicationTitle,
  type PublicationComment,
  type SocialPublicationSummary,
} from '../src/lib/social';
import { buildMilestoneCaption } from '../src/lib/milestoneCanvas';
import type { UniverseExperience } from '../src/data/learningUniverse';

test('normalizeUsername and isValidUsername enforce clean handles', () => {
  assert.equal(normalizeUsername('  Dr. Ananya Rao! '), 'dr-ananya-rao');
  assert.equal(isValidUsername('ananya_rao-1'), true);
  assert.equal(isValidUsername('ab'), false);
  assert.equal(isValidUsername('-bad'), false);
  assert.equal(isValidUsername('Upper'), false);
});

test('slugifyPublicationTitle builds URL-safe slugs', () => {
  const slug = slugifyPublicationTitle('Consensus & Quorum: Lecture 06!', 'a1b2');
  assert.equal(slug, 'consensus-quorum-lecture-06-a1b2');
  assert.equal(slugifyPublicationTitle('!!!', 'z9'), 'lesson-z9');
});

test('share URLs use the provided origin without hardcoded domains', () => {
  const pubUrl = buildPublicShareUrl('https://learn.example.org/', 'my-lesson-12');
  assert.equal(pubUrl, 'https://learn.example.org/p/my-lesson-12');

  const profUrl = buildProfileShareUrl('http://localhost:3000', 'ananya_rao');
  assert.equal(profUrl, 'http://localhost:3000/u/ananya_rao');

  const social = buildSocialShareUrls({
    url: pubUrl,
    title: 'My Lesson',
    text: 'Check out this lesson',
  });
  assert.match(social.linkedin, /^https:\/\/www\.linkedin\.com\/sharing\/share-offsite\/\?url=/);
  assert.match(social.x, /^https:\/\/twitter\.com\/intent\/tweet\?/);
  assert.match(social.whatsapp, /^https:\/\/wa\.me\/\?text=/);
  assert.ok(social.linkedin.includes(encodeURIComponent(pubUrl)));
});

test('buildLessonSnapshot excludes private sourceText and sourceFilePath', () => {
  const lesson: UniverseExperience = {
    id: 'up-123',
    title: 'Distributed Systems',
    sourceLabel: 'lecture.pdf',
    description: 'Overview of consensus.',
    contentType: 'Lecture Notes',
    category: 'Engineering',
    language: 'English',
    durationSeconds: 120,
    durationLabel: '2:00',
    lastAccessed: 'Today',
    initialProgress: 50,
    coverVariant: 'notebook',
    coverAccent: '#3478F6',
    takeaways: [],
    transcripts: { English: 'Transcript', Hindi: '', Gujarati: '', Tamil: '', Hinglish: '' },
    quiz: [],
    socialPosts: { linkedin: 'li', x: 'x' },
    sourceText: 'SECRET_RAW_SOURCE_TEXT',
    sourceFilePath: 'uid/uploads/up-123/secret.pdf',
  };

  const snap = buildLessonSnapshot(lesson) as unknown as Record<string, unknown>;
  assert.equal(snap.description, 'Overview of consensus.');
  assert.equal('sourceText' in snap, false);
  assert.equal('sourceFilePath' in snap, false);
});

test('rankForYouPublications prioritizes interests, language, and followed authors', () => {
  const base = (overrides: Partial<SocialPublicationSummary>): SocialPublicationSummary => ({
    id: 'id',
    ownerId: 'owner',
    lessonId: 'l1',
    slug: 'slug',
    title: 'Title',
    description: '',
    sourceLabel: '',
    contentType: 'Study Notes',
    category: 'General Knowledge',
    language: 'English',
    durationSeconds: 120,
    durationLabel: '2:00',
    coverVariant: 'notebook',
    coverAccent: '#3478F6',
    isAiGenerated: true,
    visibility: 'public',
    permissions: { allowListen: true, allowDownloadOriginal: false, allowComments: true, allowSave: true },
    likesCount: 0,
    savesCount: 0,
    commentsCount: 0,
    viewerLiked: false,
    viewerSaved: false,
    viewerFollowing: false,
    createdAt: '2026-12-20T10:00:00Z',
    updatedAt: '2026-12-20T10:00:00Z',
    author: { id: 'owner', username: 'u', fullName: 'User' },
    ...overrides,
  });

  const pOther = base({ id: 'other', ownerId: 'u1', category: 'History', language: 'English' });
  const pMatch = base({
    id: 'match',
    ownerId: 'u2',
    category: 'Engineering',
    language: 'Hindi',
  });
  const pFollowed = base({
    id: 'followed',
    ownerId: 'u3',
    category: 'Design',
    language: 'English',
  });

  const ranked = rankForYouPublications([pOther, pFollowed, pMatch], {
    interests: ['Engineering'],
    preferredLanguage: 'Hindi',
    followedIds: new Set(['u3']),
  });

  assert.deepEqual(
    ranked.map((p) => p.id),
    ['match', 'followed', 'other'],
  );
});

test('nestComments groups replies under parent comments and preserves orphans', () => {
  const make = (id: string, parentId: string | null): PublicationComment => ({
    id,
    publicationId: 'pub-1',
    userId: 'user-1',
    parentId,
    body: `Body ${id}`,
    createdAt: '2026-12-25T00:00:00Z',
    updatedAt: '2026-12-25T00:00:00Z',
    author: { id: 'user-1', username: 'learner', fullName: 'Learner' },
  });

  const tree = nestComments([
    make('c1', null),
    make('c2', 'c1'),
    make('c3', 'c2'),
    make('c4', 'missing-parent'),
  ]);

  assert.equal(tree.length, 2);
  assert.equal(tree[0].id, 'c1');
  assert.equal(tree[0].replies.length, 1);
  assert.equal(tree[0].replies[0].id, 'c2');
  assert.equal(tree[0].replies[0].replies[0].id, 'c3');
  assert.equal(tree[1].id, 'c4');
});

test('buildMilestoneCaption omits private stats unless explicit consent is given', () => {
  const privateOff = buildMilestoneCaption({
    title: '7-Day Learning Streak',
    description: 'Showed up every day.',
    includePrivateStats: false,
    streakDays: 9,
    xp: 450,
  });
  assert.doesNotMatch(privateOff, /450\s*XP/);
  assert.doesNotMatch(privateOff, /9-day/);

  const privateOn = buildMilestoneCaption({
    title: '7-Day Learning Streak',
    description: 'Showed up every day.',
    includePrivateStats: true,
    streakDays: 9,
    xp: 450,
  });
  assert.match(privateOn, /9-day learning streak/);
  assert.match(privateOn, /450 XP/);
});
