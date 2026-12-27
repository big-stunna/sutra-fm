import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Flag,
  FolderKanban,
  GraduationCap,
  Heart,
  Loader2,
  Lock,
  MessageSquare,
  ShieldAlert,
  UserCheck,
  UserPlus,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { Button } from '../components/Button';
import { ReportModal, type ReportTarget } from '../components/social/ReportModal';
import { useCommunity } from '../context/CommunityContext';
import { useDemoAuth } from '../context/DemoAuthContext';
import { useToast } from '../context/ToastContext';
import { USER_ROLE_LABELS } from '../lib/academic';
import {
  buildCollectionShareUrl,
  buildProfileShareUrl,
  fetchCollections,
  fetchPublicProfile,
  fetchUserPublicPublications,
  formatRelativeDate,
  toggleFollowUser,
  type PublicProfile,
  type SocialCollection,
  type SocialPublicationSummary,
} from '../lib/social';

export function PublicProfilePage() {
  const { username = '' } = useParams<{ username: string }>();
  const decodedUsername = decodeURIComponent(username).trim().toLowerCase();
  const { user, isSignedIn, isSupabaseEnabled } = useDemoAuth();
  const { educators, posts, followedCreatorIds, toggleFollow } = useCommunity();
  const { showToast } = useToast();

  const [profile, setProfile] = useState<PublicProfile | null>(null);
  const [publications, setPublications] = useState<SocialPublicationSummary[]>([]);
  const [collections, setCollections] = useState<SocialCollection[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [activeTab, setActiveTab] = useState<'publications' | 'courses' | 'profile'>('publications');
  const [copiedLink, setCopiedLink] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);

  const viewerId = isSupabaseEnabled && isSignedIn && !user.isDemo ? user.id : undefined;

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);

    if (!isSupabaseEnabled) {
      const sampleEd = educators.find((e) => e.id.toLowerCase() === decodedUsername);
      if (!sampleEd) {
        setProfile(null);
        setNotFound(true);
        setLoading(false);
        return;
      }
      const edPosts = posts.filter((p) => p.creatorId === sampleEd.id && p.visibility !== 'private');
      setProfile({
        id: sampleEd.id,
        username: sampleEd.id,
        fullName: sampleEd.name,
        bio: sampleEd.bio,
        interests: sampleEd.subjects,
        avatarUrl: sampleEd.avatarUrl,
        role: sampleEd.id === 'ed-ananya' ? 'professor' : sampleEd.id === 'ed-kavya' ? 'researcher' : 'learner',
        designation: sampleEd.role,
        institution: sampleEd.institution,
        department: '',
        specialisation: sampleEd.subjects.join(', '),
        verified: false, // Never claim moderator verification in local sample preview
        profileVisibility: 'public',
        activityVisibility: 'public',
        followersCount: sampleEd.followersCount,
        followingCount: 0,
        publicationsCount: edPosts.length,
        viewerFollowing: followedCreatorIds.includes(sampleEd.id),
      });
      setPublications(
        edPosts.map((p) => ({
          id: p.id,
          ownerId: p.creatorId,
          lessonId: p.linkedExperienceId ?? p.id,
          slug: p.slug ?? p.id,
          title: p.title,
          description: p.description,
          sourceLabel: p.creatorRole,
          contentType: p.contentType,
          category: p.category,
          language: 'English',
          durationSeconds: 120,
          durationLabel: p.durationLabel,
          coverVariant: 'notebook',
          coverAccent: '#3478F6',
          coverImage: p.coverImage,
          isAiGenerated: true,
          visibility: 'public',
          permissions: {
            allowListen: true,
            allowDownloadOriginal: false,
            allowComments: true,
            allowSave: true,
          },
          likesCount: p.likesCount,
          savesCount: p.savesCount,
          commentsCount: p.commentsCount,
          viewerLiked: false,
          viewerSaved: false,
          viewerFollowing: followedCreatorIds.includes(sampleEd.id),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          author: {
            id: sampleEd.id,
            username: sampleEd.id,
            fullName: sampleEd.name,
            avatarUrl: sampleEd.avatarUrl,
          },
        })),
      );
      setCollections([]);
      setLoading(false);
      return;
    }

    fetchPublicProfile(decodedUsername)
      .then(async (prof) => {
        if (!active) return;
        if (!prof) {
          setProfile(null);
          setNotFound(true);
          return;
        }
        setProfile(prof);
        if (prof.restricted || prof.isSuspended) {
          setPublications([]);
          setCollections([]);
          return;
        }
        const [pubs, cols] = await Promise.all([
          fetchUserPublicPublications(prof.id, viewerId),
          fetchCollections({ ownerId: prof.id }),
        ]);
        if (!active) return;
        setPublications(pubs);
        setCollections(cols.filter((c) => c.isPublic || c.ownerId === viewerId));
      })
      .catch(() => {
        if (active) setNotFound(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [isSupabaseEnabled, decodedUsername, viewerId, educators, posts, followedCreatorIds]);

  const handleToggleFollow = async () => {
    if (!profile) return;
    if (!isSupabaseEnabled) {
      toggleFollow(profile.id);
      return;
    }
    if (!isSignedIn || user.isDemo || !user.id) {
      showToast('Sign in to follow learners.', 'info');
      return;
    }
    const prev = profile.viewerFollowing;
    setProfile((p) =>
      p
        ? {
            ...p,
            viewerFollowing: !prev,
            followersCount:
              p.followersCount !== null ? Math.max(0, p.followersCount + (prev ? -1 : 1)) : null,
          }
        : p,
    );
    try {
      await toggleFollowUser(user.id, profile.id, prev);
      showToast(prev ? `Unfollowed ${profile.fullName}.` : `Following ${profile.fullName}.`);
    } catch {
      setProfile((p) =>
        p
          ? {
              ...p,
              viewerFollowing: prev,
              followersCount: profile.followersCount,
            }
          : p,
      );
    }
  };

  const handleCopyProfileLink = async () => {
    const url = buildProfileShareUrl(
      typeof window !== 'undefined' ? window.location.origin : '',
      profile?.username ?? decodedUsername,
    );
    try {
      await navigator.clipboard.writeText(url);
      setCopiedLink(true);
      showToast('Profile link copied.');
      window.setTimeout(() => setCopiedLink(false), 1800);
    } catch {
      showToast('Could not copy link.', 'info');
    }
  };

  const isOwnProfile = Boolean(viewerId && profile && viewerId === profile.id);
  const hasAffiliation = Boolean(
    profile?.designation || profile?.institution || profile?.department || profile?.specialisation,
  );
  const initials =
    profile?.fullName
      ?.split(' ')
      .filter(Boolean)
      .map((s) => s[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'SL';

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-main)] flex flex-col theme-smooth">
      <Navbar />

      <main className="flex-1 w-full max-w-4xl mx-auto px-4 sm:px-8 py-8 sm:py-12">
        <div className="mb-6 flex items-center justify-between gap-3">
          <Link
            to="/community"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-heading)]"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Community
          </Link>
          {!isSupabaseEnabled && (
            <span className="px-2.5 py-1 rounded-full surface-secondary border border-[var(--border-strong)] text-[11px] font-medium text-[var(--text-heading)]">
              Local preview · Sample profile
            </span>
          )}
        </div>

        {loading ? (
          <div className="surface-card rounded-3xl p-12 text-center space-y-3">
            <Loader2 className="w-6 h-6 text-[var(--accent-primary)] animate-spin mx-auto" />
            <p className="text-sm text-[var(--text-muted)]">Loading profile…</p>
          </div>
        ) : notFound || !profile ? (
          <div className="surface-card rounded-3xl p-10 sm:p-14 text-center space-y-4">
            <AlertCircle className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-heading)]">
              Profile not found
            </h1>
            <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
              We could not find a learner with username @{decodedUsername}.
            </p>
            <div className="pt-2">
              <Link to="/community">
                <Button>Explore Community</Button>
              </Link>
            </div>
          </div>
        ) : profile.isSuspended && !isOwnProfile ? (
          <div className="surface-card rounded-3xl p-10 sm:p-14 text-center space-y-4">
            <ShieldAlert className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-heading)]">
              Account suspended
            </h1>
            <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
              @{profile.username} is currently suspended and hidden from public view.
            </p>
          </div>
        ) : profile.restricted && !isOwnProfile ? (
          <div className="surface-card rounded-3xl p-10 sm:p-14 text-center space-y-4">
            <Lock className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-heading)]">
              {profile.profileVisibility === 'members' ? 'Members-only profile' : 'Private profile'}
            </h1>
            <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
              {profile.profileVisibility === 'members'
                ? 'Sign in to view this member’s profile and academic details.'
                : `@${profile.username} has set their profile visibility to private.`}
            </p>
            {profile.profileVisibility === 'members' && (
              <div className="pt-2">
                <Link to="/signin">
                  <Button>Sign in</Button>
                </Link>
              </div>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            <header className="surface-card rounded-3xl p-6 sm:p-8 soft-elevation space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-5">
                <div className="flex items-start gap-4 min-w-0">
                  {profile.avatarUrl ? (
                    <img
                      src={profile.avatarUrl}
                      alt={profile.fullName}
                      referrerPolicy="no-referrer"
                      className="w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover border border-[var(--border-strong)] shrink-0"
                    />
                  ) : (
                    <span className="w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)] text-xl font-semibold flex items-center justify-center shrink-0">
                      {initials}
                    </span>
                  )}

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-heading)] truncate">
                        {profile.fullName}
                      </h1>
                      <span className="px-2 py-0.5 rounded-full surface-secondary border border-[var(--border-hairline)] text-[11px] font-medium text-[var(--text-heading)]">
                        {USER_ROLE_LABELS[profile.role] ?? 'Learner'}
                      </span>
                      {profile.verified ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--accent-success)]/15 border border-[var(--accent-success)]/40 text-[11px] font-semibold text-[var(--accent-success)]">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          Verified
                        </span>
                      ) : hasAffiliation ? (
                        <span className="px-2.5 py-0.5 rounded-full surface-secondary border border-[var(--border-hairline)] text-[11px] text-[var(--text-muted)]">
                          Self-reported affiliation
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs font-mono text-[var(--text-muted)] mt-0.5">@{profile.username}</p>

                    {(profile.designation || profile.institution) && (
                      <p className="mt-2 text-xs sm:text-sm font-medium text-[var(--text-heading)] flex flex-wrap items-center gap-x-2 gap-y-1">
                        {profile.designation && <span>{profile.designation}</span>}
                        {profile.designation && profile.institution && <span aria-hidden="true">·</span>}
                        {profile.institution && (
                          <span className="inline-flex items-center gap-1 text-[var(--text-muted)] font-normal">
                            <Building2 className="w-3.5 h-3.5 shrink-0" />
                            {profile.institution}
                            {profile.department ? `, ${profile.department}` : ''}
                          </span>
                        )}
                      </p>
                    )}

                    {profile.specialisation && (
                      <p className="mt-1 text-xs text-[var(--text-muted)] inline-flex items-center gap-1.5">
                        <GraduationCap className="w-3.5 h-3.5 text-[var(--accent-primary)] shrink-0" />
                        Specialisation: <span className="text-[var(--text-main)]">{profile.specialisation}</span>
                      </p>
                    )}

                    {profile.bio && (
                      <p className="mt-2.5 text-sm text-[var(--text-main)] leading-relaxed max-w-xl">
                        {profile.bio}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {!isOwnProfile ? (
                    <Button
                      size="sm"
                      variant={profile.viewerFollowing ? 'secondary' : 'primary'}
                      onClick={() => void handleToggleFollow()}
                    >
                      {profile.viewerFollowing ? (
                        <UserCheck className="w-3.5 h-3.5" />
                      ) : (
                        <UserPlus className="w-3.5 h-3.5" />
                      )}
                      {profile.viewerFollowing ? 'Following' : 'Follow'}
                    </Button>
                  ) : (
                    <Link to="/dashboard">
                      <Button size="sm" variant="secondary">
                        Edit profile in Studio
                      </Button>
                    </Link>
                  )}

                  <Button variant="secondary" size="sm" onClick={() => void handleCopyProfileLink()}>
                    {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedLink ? 'Copied' : 'Share'}
                  </Button>

                  {!isOwnProfile && (
                    <button
                      type="button"
                      onClick={() =>
                        setReportTarget({
                          type: 'user',
                          id: profile.id,
                          label: `${profile.fullName} (@${profile.username})`,
                        })
                      }
                      aria-label={`Report ${profile.fullName}`}
                      className="p-2 rounded-xl text-[var(--text-muted)] hover:text-[var(--text-heading)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
                    >
                      <Flag className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {profile.interests.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  {profile.interests.map((interest) => (
                    <span
                      key={interest}
                      className="px-2.5 py-1 rounded-full surface-secondary border border-[var(--border-hairline)] text-xs text-[var(--text-heading)]"
                    >
                      {interest}
                    </span>
                  ))}
                </div>
              )}

              <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center gap-6 text-xs">
                <div>
                  <span className="font-mono font-tabular font-semibold text-sm text-[var(--text-heading)]">
                    {profile.publicationsCount}
                  </span>{' '}
                  <span className="text-[var(--text-muted)]">publications</span>
                </div>
                {!profile.activityHidden && profile.followersCount !== null && (
                  <div>
                    <span className="font-mono font-tabular font-semibold text-sm text-[var(--text-heading)]">
                      {profile.followersCount}
                    </span>{' '}
                    <span className="text-[var(--text-muted)]">followers</span>
                  </div>
                )}
                {!profile.activityHidden && profile.followingCount !== null && (
                  <div>
                    <span className="font-mono font-tabular font-semibold text-sm text-[var(--text-heading)]">
                      {profile.followingCount}
                    </span>{' '}
                    <span className="text-[var(--text-muted)]">following</span>
                  </div>
                )}
                {profile.activityHidden && (
                  <span className="text-[var(--text-muted)]">Activity visibility restricted by user</span>
                )}
              </div>
            </header>

            <div className="inline-flex flex-wrap items-center gap-1 p-1 surface-card rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTab('publications')}
                className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg cursor-pointer ${
                  activeTab === 'publications'
                    ? 'bg-[var(--bg-surface-secondary)] text-[var(--text-heading)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                Publications ({publications.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('courses')}
                className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg cursor-pointer ${
                  activeTab === 'courses'
                    ? 'bg-[var(--bg-surface-secondary)] text-[var(--text-heading)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                Courses & Collections ({collections.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('profile')}
                className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg cursor-pointer ${
                  activeTab === 'profile'
                    ? 'bg-[var(--bg-surface-secondary)] text-[var(--text-heading)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                Academic Details
              </button>
            </div>

            {activeTab === 'publications' ? (
              publications.length === 0 ? (
                <div className="surface-card rounded-3xl p-10 text-center">
                  <p className="font-editorial text-xl text-[var(--text-heading)]">No public lessons yet</p>
                  <p className="text-sm text-[var(--text-muted)] mt-1">
                    Public lessons published by @{profile.username} will appear here.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {publications.map((pub) => (
                    <article key={pub.id} className="surface-card rounded-3xl p-6 soft-elevation space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-medium text-[var(--accent-primary)]">{pub.contentType}</span>
                          <span>·</span>
                          <span>{pub.category}</span>
                          <span>·</span>
                          <span>{pub.language}</span>
                          <span>·</span>
                          <span className="font-mono font-tabular">{pub.durationLabel}</span>
                        </div>
                        <span>{formatRelativeDate(pub.createdAt)}</span>
                      </div>

                      <Link to={`/p/${encodeURIComponent(pub.slug)}`} className="block group">
                        <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)] group-hover:text-[var(--accent-primary)] transition-colors">
                          {pub.title}
                        </h2>
                      </Link>
                      {pub.description && (
                        <p className="text-sm text-[var(--text-muted)] leading-relaxed">{pub.description}</p>
                      )}

                      <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
                        <div className="flex items-center gap-4">
                          <span className="inline-flex items-center gap-1">
                            <Heart className="w-3.5 h-3.5" />
                            <span className="font-mono font-tabular">{pub.likesCount}</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MessageSquare className="w-3.5 h-3.5" />
                            <span className="font-mono font-tabular">{pub.commentsCount}</span>
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <Bookmark className="w-3.5 h-3.5" />
                            <span className="font-mono font-tabular">{pub.savesCount}</span>
                          </span>
                        </div>

                        <Link
                          to={`/p/${encodeURIComponent(pub.slug)}`}
                          className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:opacity-80"
                        >
                          Open lesson
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </article>
                  ))}
                </div>
              )
            ) : activeTab === 'courses' ? (
              collections.length === 0 ? (
                <div className="surface-card rounded-3xl p-10 text-center">
                  <FolderKanban className="w-6 h-6 text-[var(--text-muted)] mx-auto mb-2" />
                  <p className="font-editorial text-xl text-[var(--text-heading)]">No public courses yet</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {collections.map((col) => (
                    <article key={col.id} className="surface-card rounded-3xl p-6 soft-elevation space-y-3">
                      <div className="h-2 w-16 rounded-full" style={{ backgroundColor: col.coverAccent }} />
                      <p className="text-xs font-medium text-[var(--accent-primary)]">
                        {col.category} · {col.items.length} {col.items.length === 1 ? 'lesson' : 'lessons'}
                      </p>
                      <Link to={`/c/${encodeURIComponent(col.slug)}`} className="block group">
                        <h2 className="font-editorial text-xl font-semibold text-[var(--text-heading)] group-hover:text-[var(--accent-primary)]">
                          {col.title}
                        </h2>
                      </Link>
                      {col.description && <p className="text-xs text-[var(--text-muted)]">{col.description}</p>}
                      {col.items.length > 0 && (
                        <ol className="pt-3 border-t border-[var(--border-hairline)] space-y-1.5 list-decimal list-inside">
                          {col.items.map((item) => (
                            <li key={item.publicationId} className="text-xs text-[var(--text-muted)]">
                              <Link
                                to={`/p/${encodeURIComponent(item.slug)}`}
                                className="font-medium text-[var(--text-heading)] hover:text-[var(--accent-primary)]"
                              >
                                {item.title}
                              </Link>
                            </li>
                          ))}
                        </ol>
                      )}
                      <div className="pt-2 flex justify-end">
                        <button
                          type="button"
                          onClick={async () => {
                            const url = buildCollectionShareUrl(window.location.origin, col.slug);
                            try {
                              await navigator.clipboard.writeText(url);
                              showToast('Course link copied.');
                            } catch {
                              showToast('Could not copy link.', 'info');
                            }
                          }}
                          className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                        >
                          Copy course link
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )
            ) : (
              <div className="surface-card rounded-3xl p-6 sm:p-8 space-y-4">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">
                    Academic & Professional Profile
                  </h2>
                  {profile.verified ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--accent-success)]/15 text-[11px] font-semibold text-[var(--accent-success)]">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Moderator-verified
                    </span>
                  ) : (
                    <span className="text-xs text-[var(--text-muted)]">Self-reported</span>
                  )}
                </div>
                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Role</dt>
                    <dd className="font-medium text-[var(--text-heading)] mt-0.5">
                      {USER_ROLE_LABELS[profile.role] ?? 'Learner'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Designation</dt>
                    <dd className="font-medium text-[var(--text-heading)] mt-0.5">
                      {profile.designation || 'Not specified'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Institution</dt>
                    <dd className="font-medium text-[var(--text-heading)] mt-0.5">
                      {profile.institution || 'Not specified'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-[var(--text-muted)]">Department</dt>
                    <dd className="font-medium text-[var(--text-heading)] mt-0.5">
                      {profile.department || 'Not specified'}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-[var(--text-muted)]">Specialisation</dt>
                    <dd className="font-medium text-[var(--text-heading)] mt-0.5">
                      {profile.specialisation || 'Not specified'}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>
        )}
      </main>

      <Footer />
      <ReportModal target={reportTarget} onClose={() => setReportTarget(null)} />
    </div>
  );
}
