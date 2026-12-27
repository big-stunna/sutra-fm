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
import { useLearning } from '../../context/LearningContext';
import { useToast } from '../../context/ToastContext';
import type { CommunityPost } from '../../data/communityData';
import type { UniverseExperience } from '../../data/learningUniverse';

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

  const recentFeed = posts.slice(0, 3);
  const researchPick = posts.find((p) => p.section === 'research');

  const handleShare = async (post: CommunityPost) => {
    const url = post.shareUrl ?? `https://sutra.fm/shared/${post.id}`;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // ignore clipboard restrictions
    }
    showToast('Share link copied to clipboard.');
  };

  const handleOpenPost = (post: CommunityPost) => {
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
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1">Sutra Community</p>
          <h2 className="font-editorial text-2xl sm:text-[32px] font-semibold text-[var(--text-heading)] leading-tight">
            Shared knowledge, quietly curated.
          </h2>
          <p className="mt-1.5 text-sm text-[var(--text-muted)] max-w-xl">
            Lecture notes, open research briefings, and study milestones shared by educators and thoughtful learners.
          </p>
        </div>

        <div className="flex items-center gap-4 shrink-0">
          <button
            type="button"
            onClick={onOpenPublish}
            className="text-sm font-medium text-[var(--text-heading)] hover:text-[var(--accent-primary)] transition-colors cursor-pointer whitespace-nowrap"
          >
            Publish a resource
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Recently published editorial stream */}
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
                    onClick={() => handleOpenPost(post)}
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
                    onClick={() => handleOpenPost(post)}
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
                        onClick={() => handleShare(post)}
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

        {/* Right: Recommended Educators + Featured Research Pick */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="surface-card rounded-2xl p-5 soft-elevation">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-semibold text-[var(--text-heading)]">Recommended educators</h3>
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
                      <p className="text-sm font-semibold text-[var(--text-heading)] truncate">{ed.name}</p>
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
              <p className="text-xs font-medium text-[var(--accent-primary)] mb-1.5">Research worth exploring</p>
              <button
                type="button"
                onClick={() => handleOpenPost(researchPick)}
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
    </section>
  );
}
