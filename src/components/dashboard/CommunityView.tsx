import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Copy,
  Flag,
  FolderPlus,
  Globe,
  Heart,
  Info,
  Link2,
  Loader2,
  Lock,
  MessageSquare,
  Pencil,
  Plus,
  Share2,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { useDemoAuth } from '../../context/DemoAuthContext';
import { useLearning } from '../../context/LearningContext';
import { useToast } from '../../context/ToastContext';
import {
  COMMUNITY_COLLECTIONS,
  type CommunityPost,
  type CommunityPostType,
} from '../../data/communityData';
import {
  KNOWLEDGE_CATEGORIES,
  type KnowledgeCategory,
  type UniverseExperience,
} from '../../data/learningUniverse';
import {
  addPublicationToCollection,
  buildCollectionShareUrl,
  buildPublicShareUrl,
  createCollection,
  deleteCollection,
  fetchPublicationComments,
  filterAndSortFeedPublications,
  formatRelativeDate,
  removePublicationFromCollection,
  type FeedTab,
  type PublicationComment,
  type PublicationVisibility,
  type SocialPublicationSummary,
} from '../../lib/social';
import { Button } from '../Button';
import { CommentSection } from '../social/CommentSection';
import { ReportModal, type ReportTarget } from '../social/ReportModal';
import { ResearchView } from './ResearchView';

export type CommunityMode = 'feed' | 'research' | 'collections' | 'following';
type FeedSort = FeedTab;

interface CommunityViewProps {
  mode: CommunityMode;
  globalSearch: string;
  onModeChange: (mode: CommunityMode) => void;
  onOpenPublish: (title?: string, expId?: string) => void;
  onOpenExperience: (exp: UniverseExperience) => void;
}

const POST_TYPE_FILTERS: ('All' | CommunityPostType)[] = [
  'All',
  'Lecture Notes',
  'Research Paper',
  'AI Podcast',
  'Curated Collection',
  'Learning Milestone',
];

export function CommunityView({
  mode,
  globalSearch,
  onModeChange,
  onOpenPublish,
  onOpenExperience,
}: CommunityViewProps) {
  const { user, isSignedIn } = useDemoAuth();
  const {
    isLiveSocial,
    socialLoading,
    posts,
    educators,
    followedCreatorIds,
    likedPostIds,
    savedPostIds,
    remotePublications,
    myPublications,
    remoteProfiles,
    remoteCollections,
    refreshCommunity,
    toggleFollow,
    toggleLikePost,
    toggleSavePost,
  } = useCommunity();
  const { allExperiences } = useLearning();
  const { showToast } = useToast();

  const [typeFilter, setTypeFilter] = useState<'All' | CommunityPostType>('All');
  const [feedSort, setFeedSort] = useState<FeedSort>('for-you');
  const [localSearch, setLocalSearch] = useState('');
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Inline comments drawer per publication
  const [expandedCommentsPubId, setExpandedCommentsPubId] = useState<string | null>(null);
  const [commentsByPub, setCommentsByPub] = useState<Record<string, PublicationComment[]>>({});
  const [loadingCommentsId, setLoadingCommentsId] = useState<string | null>(null);

  // Collection creation & item picker in Supabase mode
  const [newColOpen, setNewColOpen] = useState(false);
  const [newColTitle, setNewColTitle] = useState('');
  const [newColDesc, setNewColDesc] = useState('');
  const [newColCat, setNewColCat] = useState<KnowledgeCategory>('Science & Technology');
  const [newColVisibility, setNewColVisibility] = useState<PublicationVisibility>('public');
  const [newColAccent, setNewColAccent] = useState('#3478F6');
  const [creatingCol, setCreatingCol] = useState(false);
  const [pickerPubId, setPickerPubId] = useState<string | null>(null);

  const effectiveQuery = (localSearch || globalSearch).trim().toLowerCase();
  const canInteractLive = isLiveSocial && isSignedIn && !user.isDemo && Boolean(user.id);

  // --- LIVE SUPABASE DATA ---
  const visibleRemotePublications = useMemo(() => {
    if (!isLiveSocial) return [];
    let list = [...remotePublications];

    if (mode === 'research') {
      list = list.filter((p) => p.contentType === 'Research Paper' || p.contentType === 'Lecture Notes');
    } else if (mode === 'following') {
      list = list.filter((p) => followedCreatorIds.includes(p.ownerId) || p.ownerId === user.id);
    } else if (mode === 'feed') {
      list = filterAndSortFeedPublications(list, {
        tab: feedSort,
        interests: user.interests ?? [],
        preferredLanguage: user.preferredLanguage,
        followedIds: new Set(followedCreatorIds),
        viewerId: user.id,
      });
    }

    if (effectiveQuery) {
      list = list.filter((p) => {
        const hay = `${p.title} ${p.description} ${p.author.fullName} ${p.author.username} ${p.category} ${p.language} ${p.contentType}`.toLowerCase();
        return hay.includes(effectiveQuery);
      });
    }

    return list;
  }, [
    isLiveSocial,
    remotePublications,
    mode,
    feedSort,
    followedCreatorIds,
    user.id,
    user.interests,
    user.preferredLanguage,
    effectiveQuery,
  ]);

  const visibleRemoteCollections = useMemo(() => {
    if (!isLiveSocial) return [];
    if (!effectiveQuery) return remoteCollections;
    return remoteCollections.filter((c) => {
      const hay = `${c.title} ${c.description} ${c.category} ${c.curatorName} ${c.items.map((i) => i.title).join(' ')}`.toLowerCase();
      return hay.includes(effectiveQuery);
    });
  }, [isLiveSocial, remoteCollections, effectiveQuery]);

  const recommendedRemoteProfiles = useMemo(
    () => remoteProfiles.filter((p) => p.id !== user.id).slice(0, 6),
    [remoteProfiles, user.id],
  );

  // --- LOCAL PREVIEW DATA ---
  const visibleLocalPosts = useMemo(() => {
    if (isLiveSocial) return [];
    let list = posts.filter((post) => {
      if (mode === 'research' && post.contentType !== 'Research Paper' && post.contentType !== 'Lecture Notes') {
        return false;
      }
      if (mode === 'following' && !followedCreatorIds.includes(post.creatorId) && !post.isUserPublished) {
        return false;
      }
      if (mode === 'feed') {
        if (feedSort === 'following' && !followedCreatorIds.includes(post.creatorId) && !post.isUserPublished) {
          return false;
        }
        if (feedSort === 'research' && post.contentType !== 'Research Paper') return false;
        if (feedSort === 'study-notes' && post.contentType !== 'Lecture Notes') return false;
        if (feedSort === 'podcasts' && post.contentType !== 'AI Podcast') return false;
        if (feedSort === 'milestones' && post.contentType !== 'Learning Milestone') return false;
      }
      if (mode === 'feed' && typeFilter !== 'All' && post.contentType !== typeFilter) {
        return false;
      }
      if (effectiveQuery) {
        const hay = `${post.title} ${post.description} ${post.creatorName} ${post.category} ${post.contentType}`.toLowerCase();
        if (!hay.includes(effectiveQuery)) return false;
      }
      return true;
    });

    if (mode === 'feed' && feedSort === 'for-you') {
      list = [...list].sort((a, b) => {
        const aMatch = a.language === user.preferredLanguage ? 1 : 0;
        const bMatch = b.language === user.preferredLanguage ? 1 : 0;
        return bMatch - aMatch || b.likesCount - a.likesCount;
      });
    } else if (mode === 'feed' && feedSort === 'trending') {
      list = [...list].sort(
        (a, b) =>
          b.likesCount + b.savesCount * 2 + b.commentsCount -
          (a.likesCount + a.savesCount * 2 + a.commentsCount),
      );
    }
    return list;
  }, [isLiveSocial, posts, mode, feedSort, typeFilter, followedCreatorIds, effectiveQuery, user.preferredLanguage]);

  const localMilestones = useMemo(
    () => posts.filter((p) => p.section === 'milestone' || p.contentType === 'Learning Milestone'),
    [posts],
  );

  const handleToggleComments = async (pub: SocialPublicationSummary) => {
    if (expandedCommentsPubId === pub.id) {
      setExpandedCommentsPubId(null);
      return;
    }
    setExpandedCommentsPubId(pub.id);
    if (!commentsByPub[pub.id]) {
      setLoadingCommentsId(pub.id);
      try {
        const list = await fetchPublicationComments(pub.slug);
        setCommentsByPub((prev) => ({ ...prev, [pub.id]: list }));
      } finally {
        setLoadingCommentsId(null);
      }
    }
  };

  const handleRefreshPubComments = async (pub: SocialPublicationSummary) => {
    const list = await fetchPublicationComments(pub.slug);
    setCommentsByPub((prev) => ({ ...prev, [pub.id]: list }));
    await refreshCommunity();
  };

  const handleCopyShareUrl = async (id: string, slugOrId: string, title: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const url = buildPublicShareUrl(origin, slugOrId);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // ignore
    }
    setCopiedId(id);
    showToast(`Share link copied for “${title}”.`);
    window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
  };

  const handleOpenLocalPost = (post: CommunityPost) => {
    const linked = post.linkedExperienceId
      ? allExperiences.find((e) => e.id === post.linkedExperienceId)
      : undefined;
    if (linked) {
      onOpenExperience(linked);
    } else {
      showToast('Open the public preview link to inspect this resource.', 'info');
    }
  };

  const handleCreateCollection = async () => {
    if (!canInteractLive || !user.id || !newColTitle.trim()) return;
    setCreatingCol(true);
    try {
      await createCollection(user.id, {
        title: newColTitle.trim(),
        description: newColDesc.trim(),
        category: newColCat,
        visibility: newColVisibility,
        coverAccent: newColAccent,
      });
      setNewColTitle('');
      setNewColDesc('');
      setNewColOpen(false);
      await refreshCommunity();
      showToast('Collection created.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not create collection.', 'info');
    } finally {
      setCreatingCol(false);
    }
  };

  const handleDeleteCollection = async (colId: string, title: string) => {
    if (!user.id) return;
    try {
      await deleteCollection(user.id, colId);
      await refreshCommunity();
      showToast(`Deleted collection “${title}”.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not delete collection.', 'info');
    }
  };

  const handleAddToCollection = async (collectionId: string, publicationId: string) => {
    try {
      await addPublicationToCollection(collectionId, publicationId);
      setPickerPubId(null);
      await refreshCommunity();
      showToast('Added to collection.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add to collection.', 'info');
    }
  };

  const handleRemoveFromCollection = async (collectionId: string, publicationId: string) => {
    try {
      await removePublicationFromCollection(collectionId, publicationId);
      await refreshCommunity();
      showToast('Removed from collection.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not remove item.', 'info');
    }
  };

  const visibilityBadge = (vis?: string) => {
    if (vis === 'private') return { label: 'Private', icon: Lock };
    if (vis === 'unlisted' || vis === 'link') return { label: 'Unlisted', icon: Link2 };
    return { label: 'Public', icon: Globe };
  };

  const headingByMode = {
    feed: {
      kicker: 'Sutra Community',
      title: 'Disciplined learning, shared in the open.',
      subtitle: isLiveSocial
        ? 'Published audio lessons, study notes, and discussions from learners across Sutra.fm.'
        : 'Local preview with sample people and posts. What you publish stays in this browser.',
    },
    research: {
      kicker: 'Research & Resources',
      title: 'Papers and lectures worth hearing.',
      subtitle: 'Academic material and study briefings prepared for calm audio study.',
    },
    collections: {
      kicker: 'Curated Collections',
      title: 'Structured pathways by topic.',
      subtitle: 'Multi-session playlists compiled by learners and educators.',
    },
    following: {
      kicker: 'Following',
      title: 'Voices you follow.',
      subtitle: 'Stay current with new publications and notes from learners you follow.',
    },
  }[mode];

  const myRemoteCollections = useMemo(
    () => remoteCollections.filter((c) => c.ownerId === user.id),
    [remoteCollections, user.id],
  );

  return (
    <div className="space-y-7">
      {!isLiveSocial && (
        <div className="rounded-2xl surface-secondary border border-[var(--border-strong)] px-4 py-3 flex items-start gap-3 text-xs text-[var(--text-muted)]">
          <Info className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="leading-relaxed">
            <strong className="text-[var(--text-heading)]">Local preview mode:</strong> Sample educators and posts are shown for demonstration. Publishing stays in this browser until Supabase is configured.
          </p>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1.5">{headingByMode.kicker}</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)] leading-tight">
            {headingByMode.title}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)] max-w-2xl">{headingByMode.subtitle}</p>
        </div>

        <Button onClick={() => onOpenPublish()} size="md">
          <Share2 className="w-4 h-4" aria-hidden="true" />
          Publish lesson
        </Button>
      </div>

      {/* Mode segmented tabs + Search */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 surface-card rounded-xl w-fit">
          {[
            { id: 'feed' as const, label: 'Community Feed' },
            { id: 'research' as const, label: 'Research & Resources' },
            { id: 'collections' as const, label: 'Collections' },
            { id: 'following' as const, label: 'Following' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onModeChange(tab.id)}
              className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                mode === tab.id
                  ? 'bg-[var(--bg-surface-secondary)] text-[var(--text-heading)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            value={localSearch}
            onChange={(e) => setLocalSearch(e.target.value)}
            placeholder="Filter community…"
            aria-label="Filter community posts and collections"
            className="w-full sm:w-56 px-3.5 py-1.5 text-xs sm:text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-main)] focus:border-[var(--accent-primary)] focus:outline-none"
          />

          {mode === 'feed' && (
            <div className="inline-flex flex-wrap items-center gap-1 p-1 surface-card rounded-xl">
              {[
                { id: 'for-you' as const, label: 'For you' },
                { id: 'following' as const, label: 'Following' },
                { id: 'research' as const, label: 'Research' },
                { id: 'study-notes' as const, label: 'Study Notes' },
                { id: 'podcasts' as const, label: 'Podcasts' },
                { id: 'milestones' as const, label: 'Milestones' },
                { id: 'trending' as const, label: 'Trending' },
                { id: 'recent' as const, label: 'Recent' },
              ].map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setFeedSort(s.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer whitespace-nowrap ${
                    feedSort === s.id
                      ? 'bg-[var(--accent-primary)] text-white dark:text-[#0B1220]'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {mode === 'research' ? (
        <ResearchView globalSearch={effectiveQuery} embedded />
      ) : null}

      {mode === 'feed' && !isLiveSocial && (
        <div className="flex flex-wrap items-center gap-1.5">
          {POST_TYPE_FILTERS.map((tf) => (
            <button
              key={tf}
              type="button"
              onClick={() => setTypeFilter(tf)}
              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                typeFilter === tf
                  ? 'bg-[var(--accent-primary)] text-white dark:text-[#0B1220] border-[var(--accent-primary)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-hairline)] hover:text-[var(--text-heading)]'
              }`}
            >
              {tf}
            </button>
          ))}
        </div>
      )}

      {/* COLLECTIONS VIEW */}
      {mode === 'research' ? null : mode === 'collections' ? (
        isLiveSocial ? (
          <div className="space-y-6">
            {canInteractLive && (
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-[var(--text-muted)]">
                  Create public or private playlists from published lessons.
                </p>
                <Button size="sm" onClick={() => setNewColOpen((o) => !o)}>
                  <Plus className="w-3.5 h-3.5" />
                  New collection
                </Button>
              </div>
            )}

            {newColOpen && canInteractLive && (
              <div className="surface-card rounded-3xl p-6 soft-elevation space-y-4">
                <h2 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">
                  Create collection
                </h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="col-title" className="block text-xs font-semibold text-[var(--text-heading)] mb-1">
                      Title
                    </label>
                    <input
                      id="col-title"
                      type="text"
                      value={newColTitle}
                      onChange={(e) => setNewColTitle(e.target.value)}
                      placeholder="e.g., Distributed Systems Primer"
                      className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                    />
                  </div>
                  <div>
                    <label htmlFor="col-cat" className="block text-xs font-semibold text-[var(--text-heading)] mb-1">
                      Subject
                    </label>
                    <select
                      id="col-cat"
                      value={newColCat}
                      onChange={(e) => setNewColCat(e.target.value as KnowledgeCategory)}
                      className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                    >
                      {KNOWLEDGE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="col-desc" className="block text-xs font-semibold text-[var(--text-heading)] mb-1">
                    Description
                  </label>
                  <textarea
                    id="col-desc"
                    rows={2}
                    value={newColDesc}
                    onChange={(e) => setNewColDesc(e.target.value)}
                    placeholder="What connects the lessons in this collection?"
                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] resize-none"
                  />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <select
                      value={newColVisibility}
                      onChange={(e) => setNewColVisibility(e.target.value as PublicationVisibility)}
                      aria-label="Collection visibility"
                      className="px-3 py-1.5 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                    >
                      <option value="public">Public</option>
                      <option value="unlisted">Unlisted (link only)</option>
                      <option value="private">Private</option>
                    </select>
                    <div className="flex items-center gap-1.5">
                      {['#3478F6', '#3A9D78', '#6B5CE7', '#D97706'].map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setNewColAccent(hex)}
                          aria-label={`Color ${hex}`}
                          className={`w-5 h-5 rounded-full cursor-pointer border-2 ${newColAccent === hex ? 'border-[var(--text-heading)]' : 'border-transparent'}`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setNewColOpen(false)}>
                      Cancel
                    </Button>
                    <Button
                      size="sm"
                      disabled={creatingCol || newColTitle.trim().length < 2}
                      onClick={() => void handleCreateCollection()}
                    >
                      {creatingCol ? 'Creating…' : 'Create'}
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {socialLoading ? (
              <div className="surface-card rounded-3xl p-10 text-center">
                <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-primary)] mx-auto" />
              </div>
            ) : visibleRemoteCollections.length === 0 ? (
              <div className="surface-card rounded-3xl p-10 text-center space-y-2">
                <p className="font-editorial text-xl text-[var(--text-heading)]">No collections yet</p>
                <p className="text-sm text-[var(--text-muted)]">
                  Create a collection or save lessons from the Community Feed to organize them by topic.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {visibleRemoteCollections.map((col) => {
                  const isOwner = user.id === col.ownerId;
                  return (
                    <article
                      key={col.id}
                      className="surface-card rounded-3xl p-6 flex flex-col justify-between soft-elevation space-y-4"
                    >
                      <div>
                        <div className="h-1.5 w-14 rounded-full mb-3" style={{ backgroundColor: col.coverAccent }} />
                        <div className="flex items-center justify-between gap-2 text-xs text-[var(--accent-primary)] font-medium mb-2">
                          <span>
                            {col.category} · {col.items.length} {col.items.length === 1 ? 'lesson' : 'lessons'}
                          </span>
                          {col.visibility !== 'public' && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] capitalize">
                              {col.visibility === 'unlisted' ? <Link2 className="w-3 h-3" /> : <Lock className="w-3 h-3" />}
                              {col.visibility}
                            </span>
                          )}
                        </div>
                        <Link to={`/c/${encodeURIComponent(col.slug)}`} className="block group">
                          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)] group-hover:text-[var(--accent-primary)] leading-snug">
                            {col.title}
                          </h2>
                        </Link>
                        {col.description && (
                          <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">{col.description}</p>
                        )}

                        {col.items.length > 0 && (
                          <ul className="mt-4 pt-3 border-t border-[var(--border-hairline)] space-y-2">
                            {col.items.map((item) => (
                              <li key={item.publicationId} className="flex items-center justify-between gap-2 text-xs">
                                <Link
                                  to={`/p/${encodeURIComponent(item.slug)}`}
                                  className="font-medium text-[var(--text-heading)] hover:text-[var(--accent-primary)] truncate"
                                >
                                  {item.title}
                                </Link>
                                {isOwner && (
                                  <button
                                    type="button"
                                    onClick={() => void handleRemoveFromCollection(col.id, item.publicationId)}
                                    aria-label={`Remove ${item.title} from collection`}
                                    className="text-[var(--text-muted)] hover:text-red-500 p-1 cursor-pointer shrink-0"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                )}
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>

                      <div className="pt-4 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3 text-xs">
                        {col.curatorUsername ? (
                          <Link
                            to={`/u/${encodeURIComponent(col.curatorUsername)}`}
                            className="font-medium text-[var(--text-heading)] hover:text-[var(--accent-primary)] truncate"
                          >
                            {col.curatorName}
                          </Link>
                        ) : (
                          <span className="font-medium text-[var(--text-heading)] truncate">{col.curatorName}</span>
                        )}
                        <div className="flex items-center gap-3 shrink-0">
                          <button
                            type="button"
                            onClick={async () => {
                              const url = buildCollectionShareUrl(window.location.origin, col.slug);
                              try {
                                await navigator.clipboard.writeText(url);
                                showToast('Collection share link copied.');
                              } catch {
                                showToast('Could not copy link.', 'info');
                              }
                            }}
                            className="text-xs text-[var(--accent-primary)] hover:underline cursor-pointer"
                          >
                            Share
                          </button>
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => void handleDeleteCollection(col.id, col.title)}
                              className="text-xs text-red-500 hover:underline cursor-pointer"
                            >
                              Delete
                            </button>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {COMMUNITY_COLLECTIONS.map((col, idx) => {
              const firstExp = allExperiences.find((e) => e.id === col.linkedExperienceIds[0]);
              return (
                <motion.article
                  key={col.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                  className="surface-card rounded-3xl p-6 flex flex-col justify-between soft-elevation"
                >
                  <div>
                    <p className="text-xs text-[var(--accent-primary)] font-medium mb-2">
                      Sample · {col.category} · {col.itemCount} sessions · {col.totalDuration}
                    </p>
                    <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)] leading-snug">
                      {col.title}
                    </h2>
                    <p className="mt-2.5 text-sm text-[var(--text-muted)] leading-relaxed">{col.description}</p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-[var(--border-hairline)] flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-medium text-[var(--text-heading)]">{col.curatorName}</p>
                      <p className="text-[11px] text-[var(--text-muted)]">{col.curatorRole}</p>
                    </div>
                    {firstExp && (
                      <button
                        type="button"
                        onClick={() => onOpenExperience(firstExp)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-80 cursor-pointer whitespace-nowrap"
                      >
                        Start
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </div>
        )
      ) : (
        /* MAIN FEED + RIGHT RAIL */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8 space-y-5">
            {isLiveSocial ? (
              socialLoading ? (
                <div className="surface-card rounded-3xl p-10 text-center space-y-2">
                  <Loader2 className="w-6 h-6 animate-spin text-[var(--accent-primary)] mx-auto" />
                  <p className="text-xs text-[var(--text-muted)]">Loading community publications…</p>
                </div>
              ) : visibleRemotePublications.length === 0 ? (
                <div className="surface-card rounded-3xl p-10 text-center space-y-3">
                  <p className="font-editorial text-xl text-[var(--text-heading)]">
                    {mode === 'following' || feedSort === 'following'
                      ? 'No posts from people you follow yet'
                      : effectiveQuery
                        ? 'No matching publications'
                        : 'No public publications yet'}
                  </p>
                  <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
                    {mode === 'following' || feedSort === 'following'
                      ? 'Follow learners from the sidebar or feed to see their published lessons here.'
                      : 'Be the first to publish a lesson from your library.'}
                  </p>
                  <div className="pt-1">
                    <Button size="sm" onClick={() => onOpenPublish()}>
                      Publish a lesson
                    </Button>
                  </div>
                </div>
              ) : (
                visibleRemotePublications.map((pub) => {
                  const isOwner = user.id === pub.ownerId;
                  const vis = visibilityBadge(pub.visibility);
                  const VisIcon = vis.icon;
                  const initials =
                    pub.author.fullName
                      .split(' ')
                      .filter(Boolean)
                      .map((s) => s[0])
                      .join('')
                      .slice(0, 2)
                      .toUpperCase() || 'SL';
                  const commentsExpanded = expandedCommentsPubId === pub.id;

                  return (
                    <article
                      key={pub.id}
                      className="surface-card rounded-3xl p-6 soft-elevation hover:border-[var(--border-strong)] transition-colors space-y-4"
                    >
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-center gap-3 min-w-0">
                          {pub.author.avatarUrl ? (
                            <img
                              src={pub.author.avatarUrl}
                              alt={pub.author.fullName}
                              referrerPolicy="no-referrer"
                              className="w-10 h-10 rounded-full object-cover border border-[var(--border-hairline)] shrink-0"
                            />
                          ) : (
                            <span className="w-10 h-10 rounded-full bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)] text-xs font-semibold flex items-center justify-center shrink-0">
                              {initials}
                            </span>
                          )}
                          <div className="min-w-0">
                            {pub.author.username ? (
                              <Link
                                to={`/u/${encodeURIComponent(pub.author.username)}`}
                                className="text-sm font-semibold text-[var(--text-heading)] hover:text-[var(--accent-primary)] truncate block"
                              >
                                {pub.author.fullName}
                              </Link>
                            ) : (
                              <p className="text-sm font-semibold text-[var(--text-heading)] truncate">
                                {pub.author.fullName}
                              </p>
                            )}
                            <p className="text-xs text-[var(--text-muted)] truncate">
                              {pub.author.username ? `@${pub.author.username} · ` : ''}
                              {formatRelativeDate(pub.createdAt)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {pub.isAiGenerated && (
                            <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full surface-secondary text-[11px] text-[var(--text-heading)]">
                              <Sparkles className="w-3 h-3 text-[var(--accent-primary)]" />
                              AI-generated
                            </span>
                          )}
                          <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)]">
                            <VisIcon className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>{vis.label}</span>
                          </span>
                        </div>
                      </div>

                      <div>
                        <p className="text-xs text-[var(--text-muted)] mb-1.5">
                          <span className="font-medium text-[var(--accent-primary)]">{pub.contentType}</span>
                          <span className="mx-1.5">·</span>
                          <span>{pub.category}</span>
                          <span className="mx-1.5">·</span>
                          <span>{pub.language}</span>
                          <span className="mx-1.5">·</span>
                          <span className="font-mono font-tabular">{pub.durationLabel}</span>
                        </p>

                        <Link to={`/p/${encodeURIComponent(pub.slug)}`} className="block group">
                          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)] group-hover:text-[var(--accent-primary)] transition-colors leading-snug">
                            {pub.title}
                          </h2>
                        </Link>
                        {pub.description && (
                          <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">{pub.description}</p>
                        )}
                      </div>

                      <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              if (!canInteractLive) {
                                showToast('Sign in to appreciate publications.', 'info');
                                return;
                              }
                              toggleLikePost(pub.id);
                            }}
                            className={`inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                              pub.viewerLiked
                                ? 'text-[var(--accent-primary)] font-semibold'
                                : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
                            }`}
                          >
                            <Heart className={`w-4 h-4 ${pub.viewerLiked ? 'fill-current' : ''}`} />
                            <span className="font-mono font-tabular">{pub.likesCount}</span>
                            <span>Appreciate</span>
                          </button>

                          {pub.permissions.allowSave && (
                            <button
                              type="button"
                              onClick={() => {
                                if (!canInteractLive) {
                                  showToast('Sign in to save publications.', 'info');
                                  return;
                                }
                                toggleSavePost(pub.id);
                                showToast(pub.viewerSaved ? 'Removed from saved list.' : 'Saved to your list.', 'info');
                              }}
                              className={`inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                                pub.viewerSaved
                                  ? 'text-[var(--accent-primary)] font-semibold'
                                  : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
                              }`}
                            >
                              <Bookmark className={`w-4 h-4 ${pub.viewerSaved ? 'fill-current' : ''}`} />
                              <span className="font-mono font-tabular">{pub.savesCount}</span>
                              <span>{pub.viewerSaved ? 'Saved' : 'Save'}</span>
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => void handleToggleComments(pub)}
                            className="inline-flex items-center gap-1.5 text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer transition-colors"
                          >
                            <MessageSquare className="w-4 h-4" />
                            <span className="font-mono font-tabular">{pub.commentsCount}</span>
                            <span>Comments</span>
                          </button>

                          {canInteractLive && pub.permissions.allowSave && (
                            <div className="relative">
                              <button
                                type="button"
                                onClick={() => setPickerPubId(pickerPubId === pub.id ? null : pub.id)}
                                className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                              >
                                <FolderPlus className="w-4 h-4" />
                                <span>Collect</span>
                              </button>
                              {pickerPubId === pub.id && (
                                <div className="absolute left-0 mt-2 w-60 surface-card rounded-2xl p-3 soft-elevation-lg z-20 space-y-2">
                                  <p className="text-[11px] font-semibold text-[var(--text-heading)]">Add to collection</p>
                                  {myRemoteCollections.length === 0 ? (
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setPickerPubId(null);
                                        onModeChange('collections');
                                        setNewColOpen(true);
                                      }}
                                      className="text-xs text-[var(--accent-primary)] hover:underline cursor-pointer"
                                    >
                                      + Create your first collection
                                    </button>
                                  ) : (
                                    myRemoteCollections.map((col) => (
                                      <button
                                        key={col.id}
                                        type="button"
                                        onClick={() => void handleAddToCollection(col.id, pub.id)}
                                        className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs hover:bg-[var(--bg-surface-secondary)] text-[var(--text-heading)] truncate cursor-pointer"
                                      >
                                        {col.title}
                                      </button>
                                    ))
                                  )}
                                </div>
                              )}
                            </div>
                          )}

                          <button
                            type="button"
                            onClick={() => void handleCopyShareUrl(pub.id, pub.slug, pub.title)}
                            className="inline-flex items-center gap-1.5 text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer transition-colors"
                          >
                            {copiedId === pub.id ? <Check className="w-4 h-4 text-[var(--accent-success)]" /> : <Copy className="w-4 h-4" />}
                            <span>{copiedId === pub.id ? 'Copied' : 'Share'}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setReportTarget({
                                type: 'publication',
                                id: pub.id,
                                label: pub.title,
                              })
                            }
                            aria-label={`Report ${pub.title}`}
                            className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                          >
                            <Flag className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          {isOwner && (
                            <button
                              type="button"
                              onClick={() => onOpenPublish(pub.title, pub.lessonId)}
                              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-heading)] hover:text-[var(--accent-primary)] cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              Edit
                            </button>
                          )}
                          <Link
                            to={`/p/${encodeURIComponent(pub.slug)}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-80 whitespace-nowrap"
                          >
                            Open page
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </Link>
                        </div>
                      </div>

                      {commentsExpanded && (
                        <div className="pt-3 border-t border-[var(--border-hairline)]">
                          {loadingCommentsId === pub.id ? (
                            <div className="py-4 text-center">
                              <Loader2 className="w-4 h-4 animate-spin text-[var(--accent-primary)] mx-auto" />
                            </div>
                          ) : (
                            <CommentSection
                              publicationId={pub.id}
                              publicationOwnerId={pub.ownerId}
                              allowComments={pub.permissions.allowComments}
                              comments={commentsByPub[pub.id] ?? []}
                              onRefreshComments={() => handleRefreshPubComments(pub)}
                              onReport={setReportTarget}
                            />
                          )}
                        </div>
                      )}
                    </article>
                  );
                })
              )
            ) : visibleLocalPosts.length === 0 ? (
              <div className="surface-card rounded-3xl p-10 text-center">
                <p className="font-editorial text-xl text-[var(--text-heading)]">No matching resources yet</p>
                <p className="text-sm text-[var(--text-muted)] mt-1.5">
                  {mode === 'following' || feedSort === 'following'
                    ? 'Follow an educator on the right to see their sample briefings here.'
                    : 'Try clearing your search or selecting another resource type.'}
                </p>
              </div>
            ) : (
              visibleLocalPosts.map((post, idx) => {
                const liked = likedPostIds.includes(post.id);
                const saved = savedPostIds.includes(post.id);
                const vis = visibilityBadge(post.visibility);
                const VisIcon = vis.icon;

                return (
                  <motion.article
                    key={post.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: Math.min(idx * 0.04, 0.2) }}
                    className="surface-card rounded-3xl p-6 soft-elevation hover:border-[var(--border-strong)] transition-colors"
                  >
                    <div className="flex items-start justify-between gap-4 mb-4">
                      <div className="flex items-center gap-3 min-w-0">
                        {post.creatorAvatar ? (
                          <img
                            src={post.creatorAvatar}
                            alt={post.creatorName}
                            referrerPolicy="no-referrer"
                            className="w-10 h-10 rounded-full object-cover border border-[var(--border-hairline)] shrink-0"
                          />
                        ) : (
                          <span className="w-10 h-10 rounded-full bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)] text-xs font-semibold flex items-center justify-center shrink-0">
                            {post.creatorInitials}
                          </span>
                        )}
                        <div className="min-w-0">
                          {post.creatorId.startsWith('ed-') ? (
                            <Link
                              to={`/u/${encodeURIComponent(post.creatorId)}`}
                              className="text-sm font-semibold text-[var(--text-heading)] hover:text-[var(--accent-primary)] truncate block"
                            >
                              {post.creatorName}
                            </Link>
                          ) : (
                            <p className="text-sm font-semibold text-[var(--text-heading)] truncate">{post.creatorName}</p>
                          )}
                          <p className="text-xs text-[var(--text-muted)] truncate">
                            {post.creatorRole} · {post.publishedDate}
                          </p>
                        </div>
                      </div>

                      <div className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] shrink-0">
                        <VisIcon className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{vis.label}</span>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-5 items-start">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs text-[var(--text-muted)] mb-1.5">
                          <span className="font-medium text-[var(--accent-primary)]">{post.contentType}</span>
                          <span className="mx-1.5">·</span>
                          <span>{post.category}</span>
                          <span className="mx-1.5">·</span>
                          <span>{post.language}</span>
                          <span className="mx-1.5">·</span>
                          <span>{post.durationLabel}</span>
                        </p>

                        <Link
                          to={`/p/${encodeURIComponent(post.slug ?? post.id)}`}
                          className="text-left group block"
                        >
                          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)] group-hover:text-[var(--accent-primary)] transition-colors leading-snug">
                            {post.title}
                          </h2>
                        </Link>
                        <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">
                          {post.description}
                        </p>
                      </div>

                      {post.coverImage && (
                        <button
                          type="button"
                          onClick={() => handleOpenLocalPost(post)}
                          className="w-full sm:w-44 aspect-[4/3] rounded-2xl overflow-hidden bg-[var(--bg-surface-secondary)] shrink-0 cursor-pointer group"
                        >
                          <img
                            src={post.coverImage}
                            alt={post.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                          />
                        </button>
                      )}
                    </div>

                    <div className="mt-5 pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-4 text-xs">
                        <button
                          type="button"
                          onClick={() => toggleLikePost(post.id)}
                          className={`inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                            liked ? 'text-[var(--accent-primary)] font-semibold' : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
                          }`}
                        >
                          <Heart className={`w-4 h-4 ${liked ? 'fill-current' : ''}`} />
                          <span className="font-mono font-tabular">{post.likesCount}</span>
                          <span>Appreciate</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            toggleSavePost(post.id);
                            showToast(saved ? 'Removed from saved list.' : 'Saved to your reading list.', 'info');
                          }}
                          className={`inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                            saved ? 'text-[var(--accent-primary)] font-semibold' : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
                          }`}
                        >
                          <Bookmark className={`w-4 h-4 ${saved ? 'fill-current' : ''}`} />
                          <span>{saved ? 'Saved' : 'Save'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void handleCopyShareUrl(post.id, post.slug ?? post.id, post.title)}
                          className="inline-flex items-center gap-1.5 text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer transition-colors"
                        >
                          <Share2 className="w-4 h-4" />
                          <span>Share</span>
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            setReportTarget({
                              type: 'publication',
                              id: post.id,
                              label: post.title,
                            })
                          }
                          aria-label={`Report ${post.title}`}
                          className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                        >
                          <Flag className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="flex items-center gap-3">
                        {post.isUserPublished && post.linkedExperienceId && (
                          <button
                            type="button"
                            onClick={() => onOpenPublish(post.title, post.linkedExperienceId)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--text-heading)] hover:text-[var(--accent-primary)] cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </button>
                        )}
                        <Link
                          to={`/p/${encodeURIComponent(post.slug ?? post.id)}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-80 whitespace-nowrap"
                        >
                          Open page
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </div>
                  </motion.article>
                );
              })
            )}
          </div>

          {/* Right rail */}
          <aside className="lg:col-span-4 space-y-6">
            {isLiveSocial ? (
              <>
                <div className="surface-card rounded-3xl p-6 soft-elevation">
                  <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)] mb-4">
                    Learners to follow
                  </h3>
                  {recommendedRemoteProfiles.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)]">
                      Other public learner profiles will appear here as people join.
                    </p>
                  ) : (
                    <div className="space-y-4">
                      {recommendedRemoteProfiles.map((prof) => {
                        const following = followedCreatorIds.includes(prof.id);
                        const initials =
                          prof.fullName
                            .split(' ')
                            .filter(Boolean)
                            .map((s) => s[0])
                            .join('')
                            .slice(0, 2)
                            .toUpperCase() || 'SL';
                        return (
                          <div key={prof.id} className="pb-4 border-b border-[var(--border-hairline)] last:border-b-0 last:pb-0">
                            <div className="flex items-start justify-between gap-3">
                              <Link
                                to={`/u/${encodeURIComponent(prof.username)}`}
                                className="flex items-center gap-3 min-w-0 group"
                              >
                                <span className="w-10 h-10 rounded-full bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)] text-xs font-semibold flex items-center justify-center shrink-0">
                                  {initials}
                                </span>
                                <div className="min-w-0">
                                  <p className="text-sm font-semibold text-[var(--text-heading)] group-hover:text-[var(--accent-primary)] truncate">
                                    {prof.fullName}
                                  </p>
                                  <p className="text-xs font-mono text-[var(--text-muted)] truncate">
                                    @{prof.username}
                                  </p>
                                </div>
                              </Link>
                              <button
                                type="button"
                                onClick={() => {
                                  if (!canInteractLive) {
                                    showToast('Sign in to follow learners.', 'info');
                                    return;
                                  }
                                  toggleFollow(prof.id);
                                }}
                                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer shrink-0 transition-colors ${
                                  following
                                    ? 'bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)]'
                                    : 'bg-[var(--accent-primary)] text-white dark:text-[#0B1220]'
                                }`}
                              >
                                {following ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                                {following ? 'Following' : 'Follow'}
                              </button>
                            </div>
                            {prof.bio && (
                              <p className="mt-2 text-xs text-[var(--text-muted)] leading-relaxed line-clamp-2">
                                {prof.bio}
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                {canInteractLive && myPublications.length > 0 && (
                  <div className="surface-secondary rounded-3xl p-6 space-y-3">
                    <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">
                      Your publications
                    </h3>
                    <div className="space-y-3">
                      {myPublications.slice(0, 5).map((pub) => (
                        <div key={pub.id} className="pb-3 border-b border-[var(--border-hairline)] last:border-b-0 last:pb-0 flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link
                              to={`/p/${encodeURIComponent(pub.slug)}`}
                              className="text-sm font-medium text-[var(--text-heading)] hover:text-[var(--accent-primary)] truncate block"
                            >
                              {pub.title}
                            </Link>
                            <p className="text-[11px] text-[var(--text-muted)] capitalize">{pub.visibility}</p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onOpenPublish(pub.title, pub.lessonId)}
                            className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer shrink-0"
                          >
                            Edit
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="surface-card rounded-3xl p-6 soft-elevation">
                  <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)] mb-4">
                    Sample educators (preview)
                  </h3>
                  <div className="space-y-5">
                    {educators.map((ed) => {
                      const following = followedCreatorIds.includes(ed.id);
                      return (
                        <div key={ed.id} className="pb-4 border-b border-[var(--border-hairline)] last:border-b-0 last:pb-0">
                          <div className="flex items-start justify-between gap-3">
                            <Link to={`/u/${encodeURIComponent(ed.id)}`} className="flex items-center gap-3 min-w-0 group">
                              <img
                                src={ed.avatarUrl}
                                alt={ed.name}
                                referrerPolicy="no-referrer"
                                className="w-11 h-11 rounded-full object-cover border border-[var(--border-hairline)] shrink-0"
                              />
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-[var(--text-heading)] group-hover:text-[var(--accent-primary)] truncate">
                                  {ed.name}
                                </p>
                                <p className="text-xs text-[var(--text-muted)] truncate">{ed.institution}</p>
                              </div>
                            </Link>
                            <button
                              type="button"
                              onClick={() => {
                                toggleFollow(ed.id);
                                showToast(following ? `Unfollowed ${ed.name}.` : `Following ${ed.name}.`, 'info');
                              }}
                              className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer shrink-0 transition-colors ${
                                following
                                  ? 'bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)]'
                                  : 'bg-[var(--accent-primary)] text-white dark:text-[#0B1220]'
                              }`}
                            >
                              {following ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                              {following ? 'Following' : 'Follow'}
                            </button>
                          </div>
                          <p className="mt-2 text-xs text-[var(--text-muted)] leading-relaxed">{ed.bio}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="surface-secondary rounded-3xl p-6">
                  <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)] mb-4">
                    Sample milestones
                  </h3>
                  <div className="space-y-4">
                    {localMilestones.slice(0, 3).map((m) => (
                      <div key={m.id} className="pb-3.5 border-b border-[var(--border-hairline)] last:border-b-0 last:pb-0">
                        <p className="text-xs text-[var(--text-muted)]">
                          <span className="font-medium text-[var(--text-heading)]">{m.creatorName}</span>
                          <span className="mx-1.5">·</span>
                          <span>{m.durationLabel}</span>
                        </p>
                        <p className="text-sm font-medium text-[var(--text-heading)] mt-1 leading-snug">{m.title}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </>
            )}
          </aside>
        </div>
      )}

      <ReportModal target={reportTarget} onClose={() => setReportTarget(null)} />
    </div>
  );
}
