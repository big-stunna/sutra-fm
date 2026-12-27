import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Bookmark,
  Heart,
  Share2,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { useDemoAuth } from '../../context/DemoAuthContext';
import { useLearning } from '../../context/LearningContext';
import { useToast } from '../../context/ToastContext';
import type { CommunityPost } from '../../data/communityData';
import type { UniverseExperience } from '../../data/learningUniverse';
import { buildPublicShareUrl, formatRelativeDate } from '../../lib/social';

interface CommunityPreviewProps {
  onOpenFullCommunity: (section?: 'community' | 'research' | 'collections' | 'following') => void;
  onOpenPublish: () => void;
  onOpenExperience: (exp: UniverseExperience) => void;
}

export function CommunityPreview({
  onOpenFullCommunity,
  onOpenPublish,
  onOpenExperience,
}: CommunityPreviewProps) {
  const { user, isSignedIn } = useDemoAuth();
  const {
    isLiveSocial,
    posts,
    educators,
    followedCreatorIds,
    likedPostIds,
    savedPostIds,
    remotePublications,
    remoteProfiles,
    toggleFollow,
    toggleLikePost,
    toggleSavePost,
  } = useCommunity();
  const { allExperiences } = useLearning();
  const { showToast } = useToast();

  const recentFeed = posts.slice(0, 3);
  const researchPick = posts.find((p) => p.section === 'research');
  const liveFeed = remotePublications.slice(0, 3);
  const livePeople = remoteProfiles.filter((p) => p.id !== user.id).slice(0, 3);
  const canInteractLive = isLiveSocial && isSignedIn && !user.isDemo;

  const handleShareSlug = async (slugOrId: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const url = buildPublicShareUrl(origin, slugOrId);
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // ignore clipboard restrictions
    }
    showToast('Share link copied to clipboard.');
  };

  const handleOpenLocalPost = (post: CommunityPost) => {
    const linked = post.linkedExperienceId
      ? allExperiences.find((e) => e.id === post.linkedExperienceId)
      : undefined;
    if (linked) {
      onOpenExperience(linked);
    } else {
      onOpenFullCommunity('community');
    }
  };

  return (
    <section className="pt-8 border-t border-[var(--border-hairline)]">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1">
            {isLiveSocial ? 'Sutra Community' : 'Sutra Community · Local preview'}
          </p>
          <h2 className="font-editorial text-2xl sm:text-[32px] font-semibold text-[var(--text-heading)] leading-tight">
            Shared knowledge, quietly curated.
          </h2>
          <p className="mt-1.5 text-sm text-[var(--text-muted)] max-w-xl">
            {isLiveSocial
              ? 'Published lessons, study notes, and collections shared by learners on Sutra.fm.'
              : 'Sample educators and posts in local preview. Connect Supabase for live publishing.'}
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={onOpenPublish}
            className="text-sm font-medium text-[var(--text-heading)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer whitespace-nowrap"
          >
            Publish a lesson
          </button>
          <button
            type="button"
            onClick={() => onOpenFullCommunity('community')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:opacity-80 cursor-pointer whitespace-nowrap"
          >
            Open Community
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {isLiveSocial ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-8">
            {liveFeed.length === 0 ? (
              <div className="surface-card rounded-2xl p-8 text-center space-y-2">
                <p className="font-editorial text-lg text-[var(--text-heading)]">No public lessons yet</p>
                <p className="text-xs text-[var(--text-muted)]">
                  Publish any lesson from your library to share a public or unlisted link.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[var(--border-hairline)]">
                {liveFeed.map((pub, idx) => (
                  <article key={pub.id} className={`${idx === 0 ? 'pb-6' : 'py-6'} space-y-2.5`}>
                    <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
                      {pub.author.username ? (
                        <Link
                          to={`/u/${encodeURIComponent(pub.author.username)}`}
                          className="font-medium text-[var(--text-heading)] hover:text-[var(--accent-primary)]"
                        >
                          {pub.author.fullName}
                        </Link>
                      ) : (
                        <span className="font-medium text-[var(--text-heading)]">{pub.author.fullName}</span>
                      )}
                      <span>·</span>
                      <span>{formatRelativeDate(pub.createdAt)}</span>
                    </div>
                    <Link to={`/p/${encodeURIComponent(pub.slug)}`} className="block group">
                      <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)] group-hover:text-[var(--accent-primary)] transition-colors">
                        {pub.title}
                      </h3>
                    </Link>
                    {pub.description && (
                      <p className="text-sm text-[var(--text-muted)] line-clamp-2">{pub.description}</p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-xs">
                      <p className="text-[var(--text-muted)]">
                        <span className="text-[var(--accent-primary)] font-medium">{pub.contentType}</span>
                        <span className="mx-1.5">·</span>
                        <span>{pub.category}</span>
                        <span className="mx-1.5">·</span>
                        <span>{pub.language}</span>
                      </p>
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => {
                            if (!canInteractLive) {
                              showToast('Sign in to appreciate lessons.', 'info');
                              return;
                            }
                            toggleLikePost(pub.id);
                          }}
                          className={`inline-flex items-center gap-1 cursor-pointer ${
                            pub.viewerLiked ? 'text-[var(--accent-primary)] font-medium' : 'text-[var(--text-muted)]'
                          }`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${pub.viewerLiked ? 'fill-current' : ''}`} />
                          <span className="font-mono font-tabular">{pub.likesCount}</span>
                        </button>
                        {pub.permissions.allowSave && (
                          <button
                            type="button"
                            onClick={() => {
                              if (!canInteractLive) {
                                showToast('Sign in to save lessons.', 'info');
                                return;
                              }
                              toggleSavePost(pub.id);
                            }}
                            className={`inline-flex items-center gap-1 cursor-pointer ${
                              pub.viewerSaved ? 'text-[var(--accent-primary)] font-medium' : 'text-[var(--text-muted)]'
                            }`}
                          >
                            <Bookmark className={`w-3.5 h-3.5 ${pub.viewerSaved ? 'fill-current' : ''}`} />
                            <span>{pub.viewerSaved ? 'Saved' : 'Save'}</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => void handleShareSlug(pub.slug)}
                          className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share</span>
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </div>

          <aside className="lg:col-span-4 space-y-6">
            <div className="surface-card rounded-2xl p-5 soft-elevation">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-[var(--text-heading)]">Learners to follow</h3>
                <button
                  type="button"
                  onClick={() => onOpenFullCommunity('following')}
                  className="text-xs font-medium text-[var(--accent-primary)] cursor-pointer"
                >
                  View all
                </button>
              </div>
              {livePeople.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No other public profiles yet.</p>
              ) : (
                <div className="space-y-4">
                  {livePeople.map((prof) => {
                    const following = followedCreatorIds.includes(prof.id);
                    return (
                      <div key={prof.id} className="flex items-center justify-between gap-3">
                        <Link to={`/u/${encodeURIComponent(prof.username)}`} className="min-w-0 flex-1 group">
                          <p className="text-sm font-semibold text-[var(--text-heading)] group-hover:text-[var(--accent-primary)] truncate">
                            {prof.fullName}
                          </p>
                          <p className="text-xs font-mono text-[var(--text-muted)] truncate">@{prof.username}</p>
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
                          className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer shrink-0 ${
                            following
                              ? 'bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)]'
                              : 'bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-heading)]'
                          }`}
                        >
                          {following ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                          {following ? 'Following' : 'Follow'}
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Left: Recently published sample stream */}
          <div className="lg:col-span-8 divide-y divide-[var(--border-hairline)]">
            {recentFeed.map((post, idx) => {
              const liked = likedPostIds.includes(post.id);
              const saved = savedPostIds.includes(post.id);
              return (
                <motion.article
                  key={post.id}
                  initial={{ opacity: 0, y: 12 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.35, delay: idx * 0.05 }}
                  className={`${idx === 0 ? 'pb-6' : 'py-6'} flex flex-col sm:flex-row gap-5 items-start`}
                >
                  {post.coverImage && (
                    <button
                      type="button"
                      onClick={() => handleOpenLocalPost(post)}
                      className="w-full sm:w-40 aspect-[4/3] rounded-2xl overflow-hidden bg-[var(--bg-surface-secondary)] shrink-0 cursor-pointer group"
                    >
                      <img
                        src={post.coverImage}
                        alt={post.title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                      />
                    </button>
                  )}

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2.5 mb-2.5">
                      {post.creatorAvatar ? (
                        <img
                          src={post.creatorAvatar}
                          alt={post.creatorName}
                          referrerPolicy="no-referrer"
                          className="w-6 h-6 rounded-full object-cover border border-[var(--border-hairline)] shrink-0"
                        />
                      ) : (
                        <span className="w-6 h-6 rounded-full bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)] text-[10px] font-semibold flex items-center justify-center shrink-0">
                          {post.creatorInitials}
                        </span>
                      )}
                      <span className="text-xs font-medium text-[var(--text-heading)] truncate">{post.creatorName}</span>
                      <span className="text-xs text-[var(--text-muted)]" aria-hidden="true">·</span>
                      <span className="text-xs text-[var(--text-muted)] whitespace-nowrap">{post.publishedDate}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleOpenLocalPost(post)}
                      className="text-left group cursor-pointer block"
                    >
                      <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)] group-hover:text-[var(--accent-primary)] transition-colors leading-snug">
                        {post.title}
                      </h3>
                    </button>
                    <p className="mt-1.5 text-sm text-[var(--text-muted)] leading-relaxed line-clamp-2">
                      {post.description}
                    </p>

                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3">
                      <p className="text-xs text-[var(--text-muted)]">
                        <span className="text-[var(--accent-primary)] font-medium">{post.contentType}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{post.category}</span>
                        <span className="mx-1.5" aria-hidden="true">·</span>
                        <span>{post.durationLabel}</span>
                      </p>

                      <div className="flex items-center gap-3 text-xs">
                        <button
                          type="button"
                          onClick={() => toggleLikePost(post.id)}
                          className={`inline-flex items-center gap-1 cursor-pointer transition-colors ${
                            liked ? 'text-[var(--accent-primary)] font-medium' : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
                          }`}
                          aria-label={`Appreciate ${post.title}`}
                        >
                          <Heart className={`w-3.5 h-3.5 ${liked ? 'fill-current' : ''}`} />
                          <span className="font-mono font-tabular">{post.likesCount}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            toggleSavePost(post.id);
                            showToast(saved ? 'Removed from saved resources.' : 'Saved to your community reading list.', 'info');
                          }}
                          className={`inline-flex items-center gap-1 cursor-pointer transition-colors ${
                            saved ? 'text-[var(--accent-primary)] font-medium' : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
                          }`}
                          aria-label={`Save ${post.title}`}
                        >
                          <Bookmark className={`w-3.5 h-3.5 ${saved ? 'fill-current' : ''}`} />
                          <span>{saved ? 'Saved' : 'Save'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleShareSlug(post.slug ?? post.id)}
                          className="inline-flex items-center gap-1 text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer transition-colors"
                          aria-label={`Share ${post.title}`}
                        >
                          <Share2 className="w-3.5 h-3.5" />
                          <span>Share</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.article>
              );
            })}
          </div>

          {/* Right: Sample Educators + Featured Research Pick */}
          <aside className="lg:col-span-4 space-y-6">
            <div className="surface-card rounded-2xl p-5 soft-elevation">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-sm font-semibold text-[var(--text-heading)]">Sample educators</h3>
                <button
                  type="button"
                  onClick={() => onOpenFullCommunity('following')}
                  className="text-xs font-medium text-[var(--accent-primary)] cursor-pointer"
                >
                  View all
                </button>
              </div>
              <div className="space-y-4">
                {educators.map((ed) => {
                  const following = followedCreatorIds.includes(ed.id);
                  return (
                    <div key={ed.id} className="flex items-start gap-3">
                      <img
                        src={ed.avatarUrl}
                        alt={ed.name}
                        referrerPolicy="no-referrer"
                        className="w-10 h-10 rounded-full object-cover border border-[var(--border-hairline)] shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <Link
                          to={`/u/${encodeURIComponent(ed.id)}`}
                          className="text-sm font-semibold text-[var(--text-heading)] hover:text-[var(--accent-primary)] truncate block"
                        >
                          {ed.name}
                        </Link>
                        <p className="text-xs text-[var(--text-muted)] truncate">{ed.institution}</p>
                        <p className="text-[11px] text-[var(--text-muted)] mt-0.5 font-mono font-tabular">
                          {ed.publishedCount} resources
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          toggleFollow(ed.id);
                          showToast(following ? `Unfollowed ${ed.name}.` : `Now following ${ed.name}.`, 'info');
                        }}
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer shrink-0 ${
                          following
                            ? 'bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)]'
                            : 'bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-heading)] hover:border-[var(--accent-primary)]'
                        }`}
                      >
                        {following ? <UserCheck className="w-3.5 h-3.5" /> : <UserPlus className="w-3.5 h-3.5" />}
                        {following ? 'Following' : 'Follow'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {researchPick && (
              <div className="surface-secondary rounded-2xl p-5">
                <p className="text-xs font-medium text-[var(--accent-primary)] mb-1.5">Sample research pick</p>
                <button
                  type="button"
                  onClick={() => handleOpenLocalPost(researchPick)}
                  className="text-left group cursor-pointer block"
                >
                  <h3 className="font-editorial text-lg font-semibold text-[var(--text-heading)] group-hover:text-[var(--accent-primary)] transition-colors leading-snug">
                    {researchPick.title}
                  </h3>
                </button>
                <p className="mt-1.5 text-xs text-[var(--text-muted)] leading-relaxed">
                  {researchPick.description}
                </p>
                <p className="mt-3 text-[11px] text-[var(--text-muted)]">
                  {researchPick.creatorName} · {researchPick.durationLabel}
                </p>
              </div>
            )}
          </aside>
        </div>
      )}
    </section>
  );
}
