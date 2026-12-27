import type { SupportedLanguage } from '../data/demoExperiences';
import type { KnowledgeCategory, QuizQuestionItem, TakeawayItem, UniverseExperience } from '../data/learningUniverse';
import { loadAudio } from './audioStore';
import { supabase } from './supabase';
import { downloadOriginalDocument, downloadUserAudio } from './sync';

export type PublicationVisibility = 'private' | 'unlisted' | 'public';

export interface PublicationPermissions {
  allowListen: boolean;
  allowDownloadOriginal: boolean;
  allowComments: boolean;
  allowSave: boolean;
}

export interface PublicProfile {
  id: string;
  username: string;
  fullName: string;
  bio: string;
  interests: string[];
  avatarUrl?: string;
  createdAt?: string;
  followersCount: number;
  followingCount: number;
  publicationsCount: number;
  viewerFollowing: boolean;
}

export interface PublicationAuthorSummary {
  id: string;
  username: string;
  fullName: string;
  bio?: string;
  interests?: string[];
  avatarUrl?: string;
}

export interface LessonSnapshot {
  description: string;
  contentType: UniverseExperience['contentType'];
  takeaways: TakeawayItem[];
  transcripts: Record<SupportedLanguage, string>;
  quiz: QuizQuestionItem[];
  socialPosts: { linkedin: string; x: string };
}

export interface SocialPublicationSummary {
  id: string;
  ownerId: string;
  lessonId: string;
  slug: string;
  title: string;
  description: string;
  sourceLabel: string;
  contentType: UniverseExperience['contentType'];
  category: KnowledgeCategory;
  language: SupportedLanguage;
  durationSeconds: number;
  durationLabel: string;
  coverVariant: UniverseExperience['coverVariant'];
  coverAccent: string;
  coverImage?: string;
  isAiGenerated: boolean;
  visibility: PublicationVisibility;
  permissions: PublicationPermissions;
  likesCount: number;
  savesCount: number;
  commentsCount: number;
  viewerLiked: boolean;
  viewerSaved: boolean;
  viewerFollowing: boolean;
  createdAt: string;
  updatedAt: string;
  author: PublicationAuthorSummary;
}

export interface PublicationDetail extends SocialPublicationSummary {
  snapshot: LessonSnapshot;
  publishedAudioPaths: Partial<Record<SupportedLanguage, string>>;
  publishedOriginalPath: string | null;
  publishedOriginalName: string | null;
}

export interface PublicationComment {
  id: string;
  publicationId: string;
  userId: string;
  parentId: string | null;
  body: string;
  createdAt: string;
  updatedAt: string;
  author: PublicationAuthorSummary;
}

export interface CommentThreadNode extends PublicationComment {
  replies: CommentThreadNode[];
}

export interface SocialCollectionItem {
  publicationId: string;
  slug: string;
  title: string;
  category: KnowledgeCategory;
  language: SupportedLanguage;
  durationLabel: string;
  authorName: string;
  authorUsername: string;
}

export interface SocialCollection {
  id: string;
  ownerId: string;
  slug: string;
  title: string;
  description: string;
  category: KnowledgeCategory;
  isPublic: boolean;
  createdAt: string;
  curatorName: string;
  curatorUsername: string;
  items: SocialCollectionItem[];
}

export type ReportTargetType = 'publication' | 'comment' | 'user';
export type ReportReason = 'spam' | 'harassment' | 'copyright' | 'misinformation' | 'inappropriate' | 'other';

const PUBLISHED_BUCKET = 'published-media';
const LANGUAGES: SupportedLanguage[] = ['English', 'Hindi', 'Gujarati', 'Tamil', 'Hinglish'];

function validLanguage(val: unknown): SupportedLanguage {
  return typeof val === 'string' && LANGUAGES.includes(val as SupportedLanguage)
    ? (val as SupportedLanguage)
    : 'English';
}

export function normalizeUsername(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^[-_]+|[-_]+$/g, '')
    .slice(0, 30);
}

export function isValidUsername(username: string): boolean {
  return /^[a-z0-9][a-z0-9_-]{1,28}[a-z0-9]$/.test(username);
}

export function slugifyPublicationTitle(title: string, suffix?: string): string {
  const base =
    title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'lesson';
  const tail = (suffix ?? Math.random().toString(36).slice(2, 8)).replace(/[^a-z0-9]/gi, '').toLowerCase();
  return tail ? `${base}-${tail}` : base;
}

export function buildPublicShareUrl(origin: string, slug: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return `${cleanOrigin}/p/${encodeURIComponent(slug)}`;
}

export function buildProfileShareUrl(origin: string, username: string): string {
  const cleanOrigin = origin.replace(/\/+$/, '');
  return `${cleanOrigin}/u/${encodeURIComponent(username)}`;
}

export function buildSocialShareUrls(params: {
  url: string;
  title: string;
  text: string;
}): { linkedin: string; x: string; whatsapp: string } {
  const shareText = params.text.trim() || params.title.trim();
  return {
    linkedin: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(params.url)}`,
    x: `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(params.url)}`,
    whatsapp: `https://wa.me/?text=${encodeURIComponent(`${shareText} ${params.url}`)}`,
  };
}

export function buildLessonSnapshot(exp: UniverseExperience): LessonSnapshot {
  return {
    description: exp.description,
    contentType: exp.contentType,
    takeaways: exp.takeaways,
    transcripts: exp.transcripts,
    quiz: exp.quiz,
    socialPosts: exp.socialPosts,
  };
}

export function rankForYouPublications<T extends SocialPublicationSummary>(
  items: T[],
  opts: { interests: string[]; preferredLanguage?: string; followedIds: Set<string> },
): T[] {
  const interestSet = new Set(opts.interests.map((i) => i.toLowerCase()));
  const scored = items.map((item, idx) => {
    let score = 0;
    if (interestSet.has(item.category.toLowerCase())) score += 3;
    if (opts.preferredLanguage && item.language === opts.preferredLanguage) score += 2;
    if (opts.followedIds.has(item.ownerId)) score += 2;
    score += Math.min(3, Math.floor((item.likesCount + item.savesCount) / 3));
    return { item, score, idx };
  });
  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const tA = Date.parse(a.item.createdAt) || 0;
    const tB = Date.parse(b.item.createdAt) || 0;
    if (tB !== tA) return tB - tA;
    return a.idx - b.idx;
  });
  return scored.map((s) => s.item);
}

export function nestComments(comments: PublicationComment[]): CommentThreadNode[] {
  const byId = new Map<string, CommentThreadNode>();
  for (const c of comments) {
    byId.set(c.id, { ...c, replies: [] });
  }
  const roots: CommentThreadNode[] = [];
  for (const c of comments) {
    const node = byId.get(c.id)!;
    if (c.parentId && byId.has(c.parentId) && c.parentId !== c.id) {
      byId.get(c.parentId)!.replies.push(node);
    } else {
      roots.push(node);
    }
  }
  return roots;
}

export function formatRelativeDate(iso: string): string {
  const ts = Date.parse(iso);
  if (!Number.isFinite(ts)) return 'Recently';
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return 'Just now';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86_400) return `${Math.floor(diffSec / 3600)}h ago`;
  if (diffSec < 7 * 86_400) return `${Math.floor(diffSec / 86_400)}d ago`;
  return new Date(ts).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function mapSnapshot(raw: any, fallbackDesc = '', fallbackType: UniverseExperience['contentType'] = 'Study Notes'): LessonSnapshot {
  const obj = raw && typeof raw === 'object' ? raw : {};
  const tr = obj.transcripts && typeof obj.transcripts === 'object' ? obj.transcripts : {};
  return {
    description: String(obj.description ?? fallbackDesc ?? ''),
    contentType: obj.contentType ?? fallbackType,
    takeaways: Array.isArray(obj.takeaways) ? obj.takeaways : [],
    transcripts: {
      English: String(tr.English ?? ''),
      Hindi: String(tr.Hindi ?? ''),
      Gujarati: String(tr.Gujarati ?? ''),
      Tamil: String(tr.Tamil ?? ''),
      Hinglish: String(tr.Hinglish ?? ''),
    },
    quiz: Array.isArray(obj.quiz) ? obj.quiz : [],
    socialPosts:
      obj.socialPosts && typeof obj.socialPosts === 'object'
        ? { linkedin: String(obj.socialPosts.linkedin ?? ''), x: String(obj.socialPosts.x ?? '') }
        : { linkedin: '', x: '' },
  };
}

function mapPublicationRow(row: any, author?: PublicationAuthorSummary, counts?: { likes: number; saves: number; comments: number; viewerLiked: boolean; viewerSaved: boolean; viewerFollowing: boolean }): SocialPublicationSummary {
  const authObj = author ?? (row.author && typeof row.author === 'object'
    ? {
        id: String(row.author.id ?? row.owner_id),
        username: String(row.author.username ?? ''),
        fullName: String(row.author.full_name ?? 'Sutra.fm Learner'),
        bio: typeof row.author.bio === 'string' ? row.author.bio : '',
        interests: Array.isArray(row.author.interests) ? row.author.interests.map(String) : [],
        avatarUrl: typeof row.author.avatar_url === 'string' ? row.author.avatar_url : undefined,
      }
    : {
        id: String(row.owner_id),
        username: '',
        fullName: 'Sutra.fm Learner',
      });

  return {
    id: String(row.id),
    ownerId: String(row.owner_id),
    lessonId: String(row.lesson_id ?? ''),
    slug: String(row.slug),
    title: String(row.title ?? 'Untitled'),
    description: String(row.description ?? ''),
    sourceLabel: String(row.source_label ?? ''),
    contentType: row.content_type ?? 'Study Notes',
    category: (row.category ?? 'General Knowledge') as KnowledgeCategory,
    language: validLanguage(row.language),
    durationSeconds: Number(row.duration_seconds ?? 120) || 120,
    durationLabel: String(row.duration_label ?? '2:00'),
    coverVariant: row.cover_variant ?? 'notebook',
    coverAccent: String(row.cover_accent ?? '#3478F6'),
    coverImage: typeof row.cover_image === 'string' ? row.cover_image : undefined,
    isAiGenerated: row.is_ai_generated !== false,
    visibility: (row.visibility ?? 'private') as PublicationVisibility,
    permissions: {
      allowListen: row.allow_listen !== false,
      allowDownloadOriginal: Boolean(row.allow_download_original),
      allowComments: row.allow_comments !== false,
      allowSave: row.allow_save !== false,
    },
    likesCount: counts?.likes ?? Number(row.likes_count ?? 0) ?? 0,
    savesCount: counts?.saves ?? Number(row.saves_count ?? 0) ?? 0,
    commentsCount: counts?.comments ?? Number(row.comments_count ?? 0) ?? 0,
    viewerLiked: counts?.viewerLiked ?? Boolean(row.viewer_liked),
    viewerSaved: counts?.viewerSaved ?? Boolean(row.viewer_saved),
    viewerFollowing: counts?.viewerFollowing ?? Boolean(row.viewer_following),
    createdAt: String(row.created_at ?? new Date().toISOString()),
    updatedAt: String(row.updated_at ?? row.created_at ?? new Date().toISOString()),
    author: authObj,
  };
}

export async function fetchMyPublicationForLesson(
  ownerId: string,
  lessonId: string,
): Promise<PublicationDetail | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('publications')
    .select('*')
    .eq('owner_id', ownerId)
    .eq('lesson_id', lessonId)
    .maybeSingle();
  if (error || !data) return null;
  const summary = mapPublicationRow(data);
  return {
    ...summary,
    snapshot: mapSnapshot(data.snapshot, summary.description, summary.contentType),
    publishedAudioPaths:
      data.published_audio_paths && typeof data.published_audio_paths === 'object'
        ? data.published_audio_paths
        : {},
    publishedOriginalPath: typeof data.published_original_path === 'string' ? data.published_original_path : null,
    publishedOriginalName: typeof data.published_original_name === 'string' ? data.published_original_name : null,
  };
}

export async function fetchMyPublications(ownerId: string): Promise<SocialPublicationSummary[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('publications')
    .select('*')
    .eq('owner_id', ownerId)
    .order('updated_at', { ascending: false });
  if (error || !data) return [];
  return data.map((row: any) => mapPublicationRow(row));
}

async function removePublishedMediaFolder(ownerId: string, publicationId: string, subfolder?: 'audio' | 'original') {
  if (!supabase) return;
  const prefix = subfolder
    ? `${ownerId}/${publicationId}/${subfolder}`
    : `${ownerId}/${publicationId}`;

  const collect = async (dir: string): Promise<string[]> => {
    const { data } = await supabase!.storage.from(PUBLISHED_BUCKET).list(dir, { limit: 100 });
    if (!data) return [];
    const paths: string[] = [];
    for (const entry of data) {
      const full = `${dir}/${entry.name}`;
      if (entry.id) paths.push(full);
      else paths.push(...(await collect(full)));
    }
    return paths;
  };

  const paths = await collect(prefix);
  if (paths.length > 0) {
    await supabase.storage.from(PUBLISHED_BUCKET).remove(paths);
  }
}

export async function publishLessonToSupabase(params: {
  ownerId: string;
  experience: UniverseExperience;
  title: string;
  description: string;
  category: KnowledgeCategory;
  visibility: PublicationVisibility;
  permissions: PublicationPermissions;
  existingPublicationId?: string;
  existingSlug?: string;
}): Promise<PublicationDetail> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { ownerId, experience, title, description, category, visibility, permissions } = params;
  let pubId = params.existingPublicationId;
  let slug = params.existingSlug;

  if (!pubId || !slug) {
    const { data: existing } = await supabase
      .from('publications')
      .select('id, slug')
      .eq('owner_id', ownerId)
      .eq('lesson_id', experience.id)
      .maybeSingle();
    if (existing) {
      pubId = pubId ?? String(existing.id);
      slug = slug ?? String(existing.slug);
    }
  }

  pubId = pubId ?? crypto.randomUUID();
  slug = slug ?? slugifyPublicationTitle(title);

  // Sync audio files to published-media if permitted; otherwise remove any published audio.
  const publishedAudioPaths: Partial<Record<SupportedLanguage, string>> = {};
  if (permissions.allowListen && visibility !== 'private') {
    await removePublishedMediaFolder(ownerId, pubId, 'audio');
    for (const lang of LANGUAGES) {
      let blob: Blob | null | undefined = await loadAudio(`${experience.id}:${lang}`);
      if (!blob && experience.audioPaths?.[lang]) {
        blob = await downloadUserAudio(experience.audioPaths[lang]!);
      }
      if (blob) {
        const ext = blob.type.includes('wav') ? 'wav' : 'mp3';
        const dest = `${ownerId}/${pubId}/audio/${lang}-${crypto.randomUUID()}.${ext}`;
        const { error } = await supabase.storage.from(PUBLISHED_BUCKET).upload(dest, blob, {
          upsert: true,
          contentType: blob.type || 'audio/mpeg',
        });
        if (!error) publishedAudioPaths[lang] = dest;
      }
    }
  } else {
    await removePublishedMediaFolder(ownerId, pubId, 'audio');
  }

  // Sync original source document to published-media ONLY when explicitly permitted.
  let publishedOriginalPath: string | null = null;
  let publishedOriginalName: string | null = null;
  if (permissions.allowDownloadOriginal && visibility !== 'private' && experience.sourceFilePath) {
    const origBlob = await downloadOriginalDocument(experience.sourceFilePath);
    if (origBlob) {
      await removePublishedMediaFolder(ownerId, pubId, 'original');
      const fileName =
        experience.sourceFilePath.split('/').pop() ||
        experience.sourceLabel.replace(/[^a-zA-Z0-9._-]+/g, '_') ||
        'document';
      const dest = `${ownerId}/${pubId}/original/${crypto.randomUUID()}-${fileName}`;
      const { error } = await supabase.storage.from(PUBLISHED_BUCKET).upload(dest, origBlob, {
        upsert: true,
        contentType: origBlob.type || 'application/octet-stream',
      });
      if (!error) {
        publishedOriginalPath = dest;
        publishedOriginalName = experience.sourceLabel || fileName;
      }
    }
  } else {
    await removePublishedMediaFolder(ownerId, pubId, 'original');
  }

  const snapshot: LessonSnapshot = {
    ...buildLessonSnapshot(experience),
    description: description.trim(),
  };

  const payload = {
    id: pubId,
    owner_id: ownerId,
    lesson_id: experience.id,
    slug,
    title: title.trim(),
    description: description.trim(),
    source_label: experience.sourceLabel,
    content_type: experience.contentType,
    category,
    language: experience.language,
    duration_seconds: experience.durationSeconds,
    duration_label: experience.durationLabel,
    cover_variant: experience.coverVariant,
    cover_accent: experience.coverAccent,
    cover_image: experience.coverImage ?? null,
    is_ai_generated: true,
    visibility,
    allow_listen: permissions.allowListen,
    allow_download_original: permissions.allowDownloadOriginal,
    allow_comments: permissions.allowComments,
    allow_save: permissions.allowSave,
    snapshot,
    published_audio_paths: publishedAudioPaths,
    published_original_path: publishedOriginalPath,
    published_original_name: publishedOriginalName,
    updated_at: new Date().toISOString(),
  };

  const { data, error } = await supabase
    .from('publications')
    .upsert(payload, { onConflict: 'owner_id,lesson_id' })
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  const summary = mapPublicationRow(data);
  return {
    ...summary,
    snapshot,
    publishedAudioPaths,
    publishedOriginalPath,
    publishedOriginalName,
  };
}

export async function unpublishFromSupabase(ownerId: string, publicationId: string): Promise<void> {
  if (!supabase) return;
  await removePublishedMediaFolder(ownerId, publicationId);
  const { error } = await supabase
    .from('publications')
    .delete()
    .eq('id', publicationId)
    .eq('owner_id', ownerId);
  if (error) throw new Error(error.message);
}

export async function fetchPublicationBySlug(slug: string): Promise<PublicationDetail | null> {
  if (!supabase || !slug) return null;
  const { data, error } = await supabase.rpc('get_publication_by_slug', { p_slug: slug });
  if (error) throw new Error(error.message);
  if (!data) return null;
  const summary = mapPublicationRow(data);
  return {
    ...summary,
    snapshot: mapSnapshot(data.snapshot, summary.description, summary.contentType),
    publishedAudioPaths:
      data.published_audio_paths && typeof data.published_audio_paths === 'object'
        ? data.published_audio_paths
        : {},
    publishedOriginalPath: typeof data.published_original_path === 'string' ? data.published_original_path : null,
    publishedOriginalName: typeof data.published_original_name === 'string' ? data.published_original_name : null,
  };
}

export async function fetchPublicationComments(slug: string): Promise<PublicationComment[]> {
  if (!supabase || !slug) return [];
  const { data, error } = await supabase.rpc('get_publication_comments', { p_slug: slug });
  if (error || !Array.isArray(data)) return [];
  return data.map((row: any) => ({
    id: String(row.id),
    publicationId: String(row.publication_id),
    userId: String(row.user_id),
    parentId: typeof row.parent_id === 'string' ? row.parent_id : null,
    body: String(row.body ?? ''),
    createdAt: String(row.created_at ?? ''),
    updatedAt: String(row.updated_at ?? ''),
    author: {
      id: String(row.author?.id ?? row.user_id),
      username: String(row.author?.username ?? ''),
      fullName: String(row.author?.full_name ?? 'Sutra.fm Learner'),
      avatarUrl: typeof row.author?.avatar_url === 'string' ? row.author.avatar_url : undefined,
    },
  }));
}

export async function downloadPublishedMedia(path: string): Promise<Blob | null> {
  if (!supabase || !path) return null;
  const { data } = supabase.storage.from(PUBLISHED_BUCKET).getPublicUrl(path);
  const res = await fetch(data.publicUrl);
  return res.ok ? res.blob() : null;
}

export async function fetchPublicProfile(username: string): Promise<PublicProfile | null> {
  if (!supabase || !username) return null;
  const { data, error } = await supabase.rpc('get_public_profile', { p_username: username });
  if (error) throw new Error(error.message);
  if (!data) return null;
  return {
    id: String(data.id),
    username: String(data.username ?? ''),
    fullName: String(data.full_name ?? 'Sutra.fm Learner'),
    bio: String(data.bio ?? ''),
    interests: Array.isArray(data.interests) ? data.interests.map(String) : [],
    avatarUrl: typeof data.avatar_url === 'string' ? data.avatar_url : undefined,
    createdAt: typeof data.created_at === 'string' ? data.created_at : undefined,
    followersCount: Number(data.followers_count ?? 0) || 0,
    followingCount: Number(data.following_count ?? 0) || 0,
    publicationsCount: Number(data.publications_count ?? 0) || 0,
    viewerFollowing: Boolean(data.viewer_following),
  };
}

export async function fetchUserPublicPublications(
  ownerId: string,
  viewerId?: string,
): Promise<SocialPublicationSummary[]> {
  if (!supabase) return [];
  const { data: pubs, error } = await supabase
    .from('publications')
    .select('*')
    .eq('owner_id', ownerId)
    .eq('visibility', 'public')
    .order('created_at', { ascending: false });
  if (error || !pubs || pubs.length === 0) return [];
  return hydratePublicationSummaries(pubs, viewerId);
}

export async function fetchCommunityFeedData(viewerId?: string): Promise<{
  publications: SocialPublicationSummary[];
  profiles: PublicProfile[];
  followedIds: string[];
}> {
  if (!supabase) return { publications: [], profiles: [], followedIds: [] };

  const [pubsRes, profsRes, followsRes] = await Promise.all([
    supabase
      .from('publications')
      .select('*')
      .eq('visibility', 'public')
      .order('created_at', { ascending: false })
      .limit(60),
    supabase
      .from('public_profiles')
      .select('id, username, full_name, bio, interests, avatar_url, created_at')
      .order('updated_at', { ascending: false })
      .limit(30),
    viewerId
      ? supabase.from('follows').select('following_id').eq('follower_id', viewerId)
      : Promise.resolve({ data: [] as any[], error: null }),
  ]);

  const followedIds = (followsRes.data ?? []).map((f: any) => String(f.following_id));
  const followedSet = new Set(followedIds);

  const publications = await hydratePublicationSummaries(pubsRes.data ?? [], viewerId, profsRes.data ?? [], followedSet);

  const pubCountByOwner = new Map<string, number>();
  for (const p of publications) {
    pubCountByOwner.set(p.ownerId, (pubCountByOwner.get(p.ownerId) ?? 0) + 1);
  }

  const profiles: PublicProfile[] = (profsRes.data ?? []).map((row: any) => ({
    id: String(row.id),
    username: String(row.username ?? ''),
    fullName: String(row.full_name ?? 'Sutra.fm Learner'),
    bio: String(row.bio ?? ''),
    interests: Array.isArray(row.interests) ? row.interests.map(String) : [],
    avatarUrl: typeof row.avatar_url === 'string' ? row.avatar_url : undefined,
    createdAt: typeof row.created_at === 'string' ? row.created_at : undefined,
    followersCount: 0,
    followingCount: 0,
    publicationsCount: pubCountByOwner.get(String(row.id)) ?? 0,
    viewerFollowing: followedSet.has(String(row.id)),
  }));

  return { publications, profiles, followedIds };
}

async function hydratePublicationSummaries(
  pubs: any[],
  viewerId?: string,
  preloadedProfiles?: any[],
  preloadedFollows?: Set<string>,
): Promise<SocialPublicationSummary[]> {
  if (!supabase || pubs.length === 0) return [];
  const pubIds = pubs.map((p) => String(p.id));
  const ownerIds = Array.from(new Set(pubs.map((p) => String(p.owner_id))));

  const profileMap = new Map<string, PublicationAuthorSummary>();
  for (const row of preloadedProfiles ?? []) {
    profileMap.set(String(row.id), {
      id: String(row.id),
      username: String(row.username ?? ''),
      fullName: String(row.full_name ?? 'Sutra.fm Learner'),
      bio: String(row.bio ?? ''),
      interests: Array.isArray(row.interests) ? row.interests.map(String) : [],
      avatarUrl: typeof row.avatar_url === 'string' ? row.avatar_url : undefined,
    });
  }

  const missingOwnerIds = ownerIds.filter((id) => !profileMap.has(id));
  const [missingProfsRes, reactionsRes, savesRes, commentsRes, followsRes, countsRes] = await Promise.all([
    missingOwnerIds.length > 0
      ? supabase
          .from('public_profiles')
          .select('id, username, full_name, bio, interests, avatar_url')
          .in('id', missingOwnerIds)
      : Promise.resolve({ data: [] as any[] }),
    supabase.from('publication_reactions').select('publication_id, user_id').in('publication_id', pubIds),
    supabase.from('publication_saves').select('publication_id, user_id').in('publication_id', pubIds),
    supabase.from('publication_comments').select('publication_id').in('publication_id', pubIds),
    !preloadedFollows && viewerId
      ? supabase.from('follows').select('following_id').eq('follower_id', viewerId)
      : Promise.resolve({ data: [] as any[] }),
    supabase.rpc('get_publication_counts', { p_ids: pubIds }),
  ]);

  for (const row of missingProfsRes.data ?? []) {
    profileMap.set(String(row.id), {
      id: String(row.id),
      username: String(row.username ?? ''),
      fullName: String(row.full_name ?? 'Sutra.fm Learner'),
      bio: String(row.bio ?? ''),
      interests: Array.isArray(row.interests) ? row.interests.map(String) : [],
      avatarUrl: typeof row.avatar_url === 'string' ? row.avatar_url : undefined,
    });
  }

  const followedSet =
    preloadedFollows ?? new Set((followsRes.data ?? []).map((f: any) => String(f.following_id)));

  const likesByPub = new Map<string, number>();
  const viewerLikedSet = new Set<string>();
  for (const r of reactionsRes.data ?? []) {
    const pid = String(r.publication_id);
    likesByPub.set(pid, (likesByPub.get(pid) ?? 0) + 1);
    if (viewerId && String(r.user_id) === viewerId) viewerLikedSet.add(pid);
  }

  // Other people's saves are not readable; totals come from the counts function.
  const savesByPub = new Map<string, number>(
    ((countsRes.data ?? []) as any[]).map((c) => [String(c.publication_id), Number(c.saves)])
  );
  const viewerSavedSet = new Set<string>();
  for (const s of savesRes.data ?? []) {
    const pid = String(s.publication_id);
    if (viewerId && String(s.user_id) === viewerId) viewerSavedSet.add(pid);
  }

  const commentsByPub = new Map<string, number>();
  for (const c of commentsRes.data ?? []) {
    const pid = String(c.publication_id);
    commentsByPub.set(pid, (commentsByPub.get(pid) ?? 0) + 1);
  }

  return pubs.map((row) => {
    const pid = String(row.id);
    const oid = String(row.owner_id);
    return mapPublicationRow(row, profileMap.get(oid), {
      likes: likesByPub.get(pid) ?? 0,
      saves: savesByPub.get(pid) ?? 0,
      comments: commentsByPub.get(pid) ?? 0,
      viewerLiked: viewerLikedSet.has(pid),
      viewerSaved: viewerSavedSet.has(pid),
      viewerFollowing: followedSet.has(oid),
    });
  });
}

export async function toggleFollowUser(
  followerId: string,
  followingId: string,
  currentlyFollowing: boolean,
): Promise<boolean> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (currentlyFollowing) {
    const { error } = await supabase
      .from('follows')
      .delete()
      .eq('follower_id', followerId)
      .eq('following_id', followingId);
    if (error) throw new Error(error.message);
    return false;
  }
  const { error } = await supabase
    .from('follows')
    .insert({ follower_id: followerId, following_id: followingId });
  if (error) throw new Error(error.message);
  return true;
}

export async function toggleAppreciatePublication(
  userId: string,
  publicationId: string,
  currentlyLiked: boolean,
): Promise<boolean> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (currentlyLiked) {
    const { error } = await supabase
      .from('publication_reactions')
      .delete()
      .eq('publication_id', publicationId)
      .eq('user_id', userId)
      .eq('kind', 'appreciate');
    if (error) throw new Error(error.message);
    return false;
  }
  const { error } = await supabase
    .from('publication_reactions')
    .insert({ publication_id: publicationId, user_id: userId, kind: 'appreciate' });
  if (error) throw new Error(error.message);
  return true;
}

export async function toggleSavePublication(
  userId: string,
  publicationId: string,
  currentlySaved: boolean,
): Promise<boolean> {
  if (!supabase) throw new Error('Supabase is not configured.');
  if (currentlySaved) {
    const { error } = await supabase
      .from('publication_saves')
      .delete()
      .eq('publication_id', publicationId)
      .eq('user_id', userId);
    if (error) throw new Error(error.message);
    return false;
  }
  const { error } = await supabase
    .from('publication_saves')
    .insert({ publication_id: publicationId, user_id: userId });
  if (error) throw new Error(error.message);
  return true;
}

export async function postPublicationComment(
  userId: string,
  publicationId: string,
  body: string,
  parentId?: string | null,
): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const trimmed = body.trim();
  if (!trimmed) throw new Error('Comment cannot be empty.');
  const { error } = await supabase.from('publication_comments').insert({
    publication_id: publicationId,
    user_id: userId,
    parent_id: parentId ?? null,
    body: trimmed,
  });
  if (error) throw new Error(error.message);
}

export async function deletePublicationComment(commentId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('publication_comments').delete().eq('id', commentId);
  if (error) throw new Error(error.message);
}

export async function fetchCollections(opts: { ownerId?: string } = {}): Promise<SocialCollection[]> {
  if (!supabase) return [];
  let query = supabase.from('collections').select('*').order('updated_at', { ascending: false }).limit(40);
  if (opts.ownerId) {
    query = query.eq('owner_id', opts.ownerId);
  }
  const { data: cols, error } = await query;
  if (error || !cols || cols.length === 0) return [];

  const colIds = cols.map((c: any) => String(c.id));
  const ownerIds = Array.from(new Set(cols.map((c: any) => String(c.owner_id))));

  const [itemsRes, profsRes] = await Promise.all([
    supabase.from('collection_items').select('collection_id, publication_id, position').in('collection_id', colIds).order('position', { ascending: true }),
    supabase.from('public_profiles').select('id, username, full_name').in('id', ownerIds),
  ]);

  const pubIds = Array.from(new Set((itemsRes.data ?? []).map((i: any) => String(i.publication_id))));
  const pubsRes = pubIds.length > 0
    ? await supabase
        .from('publications')
        .select('id, owner_id, slug, title, category, language, duration_label')
        .in('id', pubIds)
    : { data: [] as any[] };

  const pubOwnerIds = Array.from(new Set((pubsRes.data ?? []).map((p: any) => String(p.owner_id))));
  const missingAuthors = pubOwnerIds.filter((id) => !ownerIds.includes(id));
  const extraProfsRes = missingAuthors.length > 0
    ? await supabase.from('public_profiles').select('id, username, full_name').in('id', missingAuthors)
    : { data: [] as any[] };

  const profMap = new Map<string, { name: string; username: string }>();
  for (const p of [...(profsRes.data ?? []), ...(extraProfsRes.data ?? [])]) {
    profMap.set(String(p.id), {
      name: String(p.full_name ?? 'Learner'),
      username: String(p.username ?? ''),
    });
  }

  const pubMap = new Map<string, SocialCollectionItem>();
  for (const p of pubsRes.data ?? []) {
    const auth = profMap.get(String(p.owner_id));
    pubMap.set(String(p.id), {
      publicationId: String(p.id),
      slug: String(p.slug),
      title: String(p.title ?? 'Untitled'),
      category: (p.category ?? 'General Knowledge') as KnowledgeCategory,
      language: validLanguage(p.language),
      durationLabel: String(p.duration_label ?? '2:00'),
      authorName: auth?.name ?? 'Sutra.fm Learner',
      authorUsername: auth?.username ?? '',
    });
  }

  const itemsByCol = new Map<string, SocialCollectionItem[]>();
  for (const item of itemsRes.data ?? []) {
    const pubItem = pubMap.get(String(item.publication_id));
    if (!pubItem) continue;
    const cid = String(item.collection_id);
    const list = itemsByCol.get(cid) ?? [];
    list.push(pubItem);
    itemsByCol.set(cid, list);
  }

  return cols.map((c: any) => {
    const curator = profMap.get(String(c.owner_id));
    return {
      id: String(c.id),
      ownerId: String(c.owner_id),
      slug: String(c.slug),
      title: String(c.title ?? 'Untitled collection'),
      description: String(c.description ?? ''),
      category: (c.category ?? 'General Knowledge') as KnowledgeCategory,
      isPublic: c.is_public !== false,
      createdAt: String(c.created_at ?? ''),
      curatorName: curator?.name ?? 'Sutra.fm Learner',
      curatorUsername: curator?.username ?? '',
      items: itemsByCol.get(String(c.id)) ?? [],
    };
  });
}

export async function createCollection(
  ownerId: string,
  params: { title: string; description: string; category: KnowledgeCategory; isPublic: boolean },
): Promise<SocialCollection> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const slug = slugifyPublicationTitle(params.title);
  const { data, error } = await supabase
    .from('collections')
    .insert({
      owner_id: ownerId,
      slug,
      title: params.title.trim(),
      description: params.description.trim(),
      category: params.category,
      is_public: params.isPublic,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return {
    id: String(data.id),
    ownerId,
    slug: String(data.slug),
    title: String(data.title),
    description: String(data.description ?? ''),
    category: (data.category ?? 'General Knowledge') as KnowledgeCategory,
    isPublic: data.is_public !== false,
    createdAt: String(data.created_at ?? ''),
    curatorName: 'You',
    curatorUsername: '',
    items: [],
  };
}

export async function deleteCollection(ownerId: string, collectionId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('collections')
    .delete()
    .eq('id', collectionId)
    .eq('owner_id', ownerId);
  if (error) throw new Error(error.message);
}

export async function addPublicationToCollection(collectionId: string, publicationId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('collection_items')
    .upsert({ collection_id: collectionId, publication_id: publicationId }, { onConflict: 'collection_id,publication_id' });
  if (error) throw new Error(error.message);
}

export async function removePublicationFromCollection(collectionId: string, publicationId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('collection_items')
    .delete()
    .eq('collection_id', collectionId)
    .eq('publication_id', publicationId);
  if (error) throw new Error(error.message);
}

export async function submitReport(params: {
  reporterId: string;
  targetType: ReportTargetType;
  targetId: string;
  reason: ReportReason;
  details: string;
}): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('reports').insert({
    reporter_id: params.reporterId,
    target_type: params.targetType,
    target_id: params.targetId,
    reason: params.reason,
    details: params.details.trim().slice(0, 500),
  });
  if (error) throw new Error(error.message);
}
