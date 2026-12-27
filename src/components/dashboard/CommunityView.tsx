import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Bookmark,
  Globe,
  Heart,
  Link2,
  Lock,
  Share2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { useLearning } from '../../context/LearningContext';
import { useToast } from '../../context/ToastContext';
import {
  COMMUNITY_COLLECTIONS,
  type CommunityPost,
  type CommunityPostType,
} from '../../data/communityData';
import type { UniverseExperience } from '../../data/learningUniverse';
import { Button } from '../Button';

export type CommunityMode = 'feed' | 'research' | 'collections' | 'following';

interface CommunityViewProps {
  mode: CommunityMode;
  globalSearch: string;
  onModeChange: (mode: CommunityMode) => void;
  onOpenPublish: () => void;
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
  const {
    posts,
    educators,
    followedCreatorIds,
    likedPostIds,
    savedPostIds,
    toggleFollow,
    toggleLikePost,
    toggleSavePost,
  } = useCommunity();
  const { allExperiences } = useLearning();
  const { showToast } = useToast();

  const [typeFilter, setTypeFilter] = useState<'All' | CommunityPostType>('All');

  const query = globalSearch.trim().toLowerCase();

  const visiblePosts = useMemo(() => {
    return posts.filter((post) => {
      if (mode === 'research' && post.contentType !== 'Research Paper' && post.contentType !== 'Lecture Notes') {
        return false;
      }
      if (mode === 'following' && !followedCreatorIds.includes(post.creatorId) && !post.isUserPublished) {
        return false;
      }
      if (mode === 'feed' && typeFilter !== 'All' && post.contentType !== typeFilter) {
        return false;
      }
      if (query) {
        const hay = `${post.title} ${post.description} ${post.creatorName} ${post.category} ${post.contentType}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [posts, mode, typeFilter, followedCreatorIds, query]);

  const milestones = useMemo(
    () => posts.filter((p) => p.section === 'milestone' || p.contentType === 'Learning Milestone'),
    [posts]
  );

  const handleCopyShare = async (post: CommunityPost) => {
    try {
      await navigator.clipboard.writeText(`${post.title}\n${post.description}`);
    } catch {
      // ignore
    }
    showToast(`Copied the summary of “${post.title}”.`);
  };

  const handleOpenPost = (post: CommunityPost) => {
    const linked = post.linkedExperienceId
      ? allExperiences.find((e) => e.id === post.linkedExperienceId)
      : undefined;
    if (linked) {
      onOpenExperience(linked);
    } else {
      showToast('Preview audio player connects with backend publishing.', 'info');
    }
  };

  const visibilityLabel = (vis?: CommunityPost['visibility']) => {
    if (vis === 'private') return { label: 'Private', icon: Lock };
    if (vis === 'link') return { label: 'Link only', icon: Link2 };
    return { label: 'Public', icon: Globe };
  };

  const headingByMode = {
    feed: {
      kicker: 'Sutra Community',
      title: 'Disciplined learning, shared in the open.',
      subtitle: 'A preview with sample people and posts. What you publish stays in this browser.',
    },
    research: {
      kicker: 'Research & Resources',
      title: 'Papers and lectures worth hearing.',
      subtitle: 'Open-access academic material and professor lecture notes prepared for calm audio study.',
    },
    collections: {
      kicker: 'Curated Collections',
      title: 'Structured pathways by topic.',
      subtitle: 'Multi-session playlists compiled by researchers, professors, and active learners.',
    },
    following: {
      kicker: 'Following',
      title: 'Educators and voices you follow.',
      subtitle: 'Stay current with new notes, research briefings, and learning reflections from your circle.',
    },
  }[mode];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1.5">{headingByMode.kicker}</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)] leading-tight">
            {headingByMode.title}
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)] max-w-2xl">{headingByMode.subtitle}</p>
        </div>

        <Button onClick={onOpenPublish} size="md">
          <Share2 className="w-4 h-4" aria-hidden="true" />
          Publish resource
        </Button>
      </div>

      {/* Mode segmented tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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

        {mode === 'feed' && (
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
      </div>

      {/* Collections View */}
      {mode === 'collections' ? (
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
                    {col.category} · {col.itemCount} sessions · {col.totalDuration}
                  </p>
                  <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)] leading-snug">
                    {col.title}
                  </h2>
                  <p className="mt-2.5 text-sm text-[var(--text-muted)] leading-relaxed">
                    {col.description}
                  </p>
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
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Main feed column */}
          <div className="lg:col-span-8 space-y-5">
            {visiblePosts.length === 0 ? (
              <div className="surface-card rounded-3xl p-10 text-center">
                <p className="font-editorial text-xl text-[var(--text-heading)]">No matching resources yet</p>
                <p className="text-sm text-[var(--text-muted)] mt-1.5">
                  {mode === 'following'
                    ? 'Follow an educator on the right to see their latest briefings here.'
                    : 'Try clearing your search or selecting another resource type.'}
                </p>
              </div>
            ) : (
              visiblePosts.map((post, idx) => {
                const liked = likedPostIds.includes(post.id);
                const saved = savedPostIds.includes(post.id);
                const vis = visibilityLabel(post.visibility);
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
                          <p className="text-sm font-semibold text-[var(--text-heading)] truncate">{post.creatorName}</p>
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
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{post.category}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{post.language}</span>
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          <span>{post.durationLabel}</span>
                        </p>

                        <button
                          type="button"
                          onClick={() => handleOpenPost(post)}
                          className="text-left group cursor-pointer block"
                        >
                          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)] group-hover:text-[var(--accent-primary)] transition-colors leading-snug">
                            {post.title}
                          </h2>
                        </button>
                        <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">
                          {post.description}
                        </p>

                        {post.isUserPublished && (
                          <p className="mt-3 text-xs text-[var(--accent-success)]">
                            {post.includesOriginalDoc
                              ? 'Published with original document download enabled.'
                              : 'Audio explanation shared · original source document kept private.'}
                          </p>
                        )}
                      </div>

                      {post.coverImage && (
                        <button
                          type="button"
                          onClick={() => handleOpenPost(post)}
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
                      <div className="flex items-center gap-4 text-xs">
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
                          onClick={() => handleCopyShare(post)}
                          className="inline-flex items-center gap-1.5 text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer transition-colors"
                        >
                          <Share2 className="w-4 h-4" />
                          <span>Copy summary</span>
                        </button>
                      </div>

                      {post.linkedExperienceId && (
                        <button
                          type="button"
                          onClick={() => handleOpenPost(post)}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:opacity-80 cursor-pointer whitespace-nowrap"
                        >
                          Listen briefing
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </motion.article>
                );
              })
            )}
          </div>

          {/* Right rail: Recommended educators & Milestones */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="surface-card rounded-3xl p-6 soft-elevation">
              <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)] mb-4">
                Recommended educators
              </h3>
              <div className="space-y-5">
                {educators.map((ed) => {
                  const following = followedCreatorIds.includes(ed.id);
                  return (
                    <div key={ed.id} className="pb-4 border-b border-[var(--border-hairline)] last:border-b-0 last:pb-0">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <img
                            src={ed.avatarUrl}
                            alt={ed.name}
                            referrerPolicy="no-referrer"
                            className="w-11 h-11 rounded-full object-cover border border-[var(--border-hairline)] shrink-0"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[var(--text-heading)] truncate">{ed.name}</p>
                            <p className="text-xs text-[var(--text-muted)] truncate">{ed.institution}</p>
                          </div>
                        </div>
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
                Community milestones
              </h3>
              <div className="space-y-4">
                {milestones.slice(0, 3).map((m) => (
                  <div key={m.id} className="pb-3.5 border-b border-[var(--border-hairline)] last:border-b-0 last:pb-0">
                    <p className="text-xs text-[var(--text-muted)]">
                      <span className="font-medium text-[var(--text-heading)]">{m.creatorName}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{m.durationLabel}</span>
                    </p>
                    <p className="text-sm font-medium text-[var(--text-heading)] mt-1 leading-snug">{m.title}</p>
                  </div>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
