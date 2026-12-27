import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Flag,
  FolderPlus,
  Heart,
  Loader2,
  Lock,
  MessageCircle,
  Pause,
  Play,
  Scale,
  Share2,
  Sparkles,
  UserCheck,
  UserPlus,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { Button } from '../components/Button';
import { CommentSection } from '../components/social/CommentSection';
import { ReportModal, type ReportTarget } from '../components/social/ReportModal';
import { useCommunity } from '../context/CommunityContext';
import { useDemoAuth } from '../context/DemoAuthContext';
import { useToast } from '../context/ToastContext';
import { LANGUAGE_OPTIONS, type SupportedLanguage } from '../data/demoExperiences';
import { UNIVERSE_EXPERIENCES, type UniverseExperience } from '../data/learningUniverse';
import { recordPublicationEvent } from '../lib/academic';
import { bindMediaSession, syncMediaSessionPlaybackState } from '../lib/mediaSession';
import {
  addPublicationToCollection,
  buildLessonSnapshot,
  buildPublicShareUrl,
  buildSocialShareUrls,
  createCollection,
  downloadPublishedMedia,
  fetchCollections,
  fetchPublicationBySlug,
  fetchPublicationComments,
  formatRelativeDate,
  toggleAppreciatePublication,
  toggleFollowUser,
  toggleSavePublication,
  type PublicationComment,
  type PublicationDetail,
  type SocialCollection,
} from '../lib/social';
import { buildTranscriptChapters, findActiveSegmentIndex } from '../lib/transcript';

function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
}

function loadLocalLessonsFallback(): UniverseExperience[] {
  try {
    const raw = localStorage.getItem('sutra_fm_learning_universe_v3');
    if (!raw) return UNIVERSE_EXPERIENCES;
    const parsed = JSON.parse(raw);
    const uploaded = Array.isArray(parsed?.uploadedItems) ? parsed.uploadedItems : [];
    return [...uploaded, ...UNIVERSE_EXPERIENCES];
  } catch {
    return UNIVERSE_EXPERIENCES;
  }
}

export function PublicPublicationPage() {
  const { slug = '' } = useParams<{ slug: string }>();
  const decodedSlug = decodeURIComponent(slug);
  const { user, isSignedIn, isSupabaseEnabled } = useDemoAuth();
  const { posts, likedPostIds, savedPostIds, toggleLikePost, toggleSavePost } = useCommunity();
  const { showToast } = useToast();

  const [publication, setPublication] = useState<PublicationDetail | null>(null);
  const [comments, setComments] = useState<PublicationComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [activeTab, setActiveTab] = useState<'transcript' | 'takeaways' | 'quiz'>('transcript');
  const [language, setLanguage] = useState<SupportedLanguage>('English');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);

  // Audio player state
  const audioRef = useRef<HTMLAudioElement>(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [audioLoading, setAudioLoading] = useState(false);
  const [audioNotice, setAudioNotice] = useState('');
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [duration, setDuration] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [volume, setVolume] = useState(80);
  const [muted, setMuted] = useState(false);

  // Social / Share / Collection / Report state
  const [copiedLink, setCopiedLink] = useState(false);
  const [reportTarget, setReportTarget] = useState<ReportTarget | null>(null);
  const [collectionsOpen, setCollectionsOpen] = useState(false);
  const [myCollections, setMyCollections] = useState<SocialCollection[]>([]);
  const [newCollectionTitle, setNewCollectionTitle] = useState('');
  const [savingToCol, setSavingToCol] = useState(false);

  const recordedEventsRef = useRef<Set<string>>(new Set());

  const loadComments = useCallback(async () => {
    if (!isSupabaseEnabled || !decodedSlug) return;
    const list = await fetchPublicationComments(decodedSlug);
    setComments(list);
  }, [isSupabaseEnabled, decodedSlug]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotFound(false);
    setAnswers({});
    setQuizSubmitted(false);
    setActiveTab('transcript');

    if (!isSupabaseEnabled) {
      const localPost = posts.find(
        (p) => p.slug === decodedSlug || p.id === decodedSlug || p.shareUrl?.endsWith(`/${decodedSlug}`),
      );
      if (!localPost) {
        setPublication(null);
        setNotFound(true);
        setLoading(false);
        return;
      }
      const localExps = loadLocalLessonsFallback();
      const linked = localPost.linkedExperienceId
        ? localExps.find((e) => e.id === localPost.linkedExperienceId)
        : undefined;
      const snapshot = linked
        ? buildLessonSnapshot(linked)
        : {
            description: localPost.description,
            contentType: 'Study Notes' as const,
            takeaways: [],
            transcripts: { English: '', Hindi: '', Gujarati: '', Tamil: '', Hinglish: '' },
            quiz: [],
            socialPosts: { linkedin: '', x: '' },
          };
      const validLang = (['English', 'Hindi', 'Gujarati', 'Tamil', 'Hinglish'].includes(localPost.language)
        ? localPost.language
        : 'English') as SupportedLanguage;
      setPublication({
        id: localPost.id,
        ownerId: localPost.creatorId,
        lessonId: linked?.id ?? localPost.id,
        slug: localPost.slug ?? localPost.id,
        title: localPost.title,
        description: localPost.description,
        sourceLabel: linked?.sourceLabel ?? localPost.creatorRole,
        contentType: linked?.contentType ?? 'Study Notes',
        category: localPost.category,
        language: validLang,
        durationSeconds: linked?.durationSeconds ?? 120,
        durationLabel: localPost.durationLabel,
        coverVariant: linked?.coverVariant ?? 'notebook',
        coverAccent: linked?.coverAccent ?? '#3478F6',
        coverImage: localPost.coverImage ?? linked?.coverImage,
        isAiGenerated: true,
        visibility: localPost.visibility ?? 'public',
        permissions: {
          allowListen: localPost.permissions?.audioAccess ?? true,
          allowDownloadOriginal: localPost.permissions?.originalFileDownload ?? false,
          allowComments: localPost.permissions?.comments ?? true,
          allowSave: localPost.permissions?.saveAccess ?? true,
        },
        likesCount: localPost.likesCount,
        savesCount: localPost.savesCount,
        commentsCount: localPost.commentsCount,
        viewerLiked: likedPostIds.includes(localPost.id),
        viewerSaved: savedPostIds.includes(localPost.id),
        viewerFollowing: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        author: {
          id: localPost.creatorId,
          username: localPost.creatorId,
          fullName: localPost.creatorName,
          avatarUrl: localPost.creatorAvatar,
        },
        snapshot,
        publishedAudioPaths: {},
        publishedOriginalPath: null,
        publishedOriginalName: null,
      });
      setLanguage(validLang);
      setLoading(false);
      return;
    }

    Promise.all([fetchPublicationBySlug(decodedSlug), fetchPublicationComments(decodedSlug)])
      .then(([pub, cmts]) => {
        if (!active) return;
        if (!pub) {
          setPublication(null);
          setNotFound(true);
        } else {
          setPublication(pub);
          setLanguage(pub.language);
          setComments(cmts);
          recordedEventsRef.current = new Set();
          void recordPublicationEvent(pub.id, 'view');
        }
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
  }, [isSupabaseEnabled, decodedSlug, posts, likedPostIds, savedPostIds]);

  // Load audio blob from published-media when language or publication changes
  useEffect(() => {
    setAudioUrl('');
    setIsPlaying(false);
    setElapsed(0);
    setDuration(0);
    setAudioNotice('');
    if (!publication || !publication.permissions.allowListen) return;

    const path = publication.publishedAudioPaths?.[language];
    if (!path) return;
    let active = true;
    setAudioLoading(true);
    downloadPublishedMedia(path)
      .then((blob) => {
        if (!active) return;
        if (blob) {
          setAudioUrl(URL.createObjectURL(blob));
        } else {
          setAudioNotice('Audio could not be loaded.');
        }
      })
      .finally(() => {
        if (active) setAudioLoading(false);
      });

    return () => {
      active = false;
    };
  }, [publication, language]);

  useEffect(() => () => {
    if (audioUrl) URL.revokeObjectURL(audioUrl);
  }, [audioUrl]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = speed;
    el.volume = volume / 100;
    el.muted = muted;
  }, [speed, volume, muted, audioUrl]);

  useEffect(() => {
    if (!publication || !publication.permissions.allowListen) return;
    return bindMediaSession(
      {
        title: publication.title,
        artist: publication.author.fullName || 'Sutra.fm',
        album: `${publication.category} · ${language}`,
        artworkUrl: publication.coverImage,
      },
      {
        onPlay: () => {
          const el = audioRef.current;
          if (el && audioUrl) void el.play().catch(() => undefined);
        },
        onPause: () => {
          audioRef.current?.pause();
        },
        onSeekBackward: (offset) => {
          const el = audioRef.current;
          if (!el) return;
          const next = Math.max(0, el.currentTime - offset);
          el.currentTime = next;
          setElapsed(next);
        },
        onSeekForward: (offset) => {
          const el = audioRef.current;
          if (!el) return;
          const maxT = duration || publication.durationSeconds || 0;
          const next = Math.min(maxT, el.currentTime + offset);
          el.currentTime = next;
          setElapsed(next);
        },
        onSeekTo: (sec) => {
          const el = audioRef.current;
          if (!el) return;
          const maxT = duration || publication.durationSeconds || 0;
          const next = Math.max(0, Math.min(maxT, sec));
          el.currentTime = next;
          setElapsed(next);
        },
      },
    );
  }, [publication, language, audioUrl, duration]);

  useEffect(() => {
    if (!publication || !publication.permissions.allowListen) return;
    syncMediaSessionPlaybackState({
      isPlaying,
      elapsed,
      duration: duration || publication.durationSeconds || 120,
      playbackRate: speed,
    });
  }, [publication, isPlaying, elapsed, duration, speed]);

  const totalSeconds = duration || publication?.durationSeconds || 120;
  const activeTranscript = publication?.snapshot.transcripts[language] ?? '';
  const chapters = useMemo(
    () => buildTranscriptChapters(activeTranscript, totalSeconds),
    [activeTranscript, totalSeconds],
  );
  const flatSegments = useMemo(() => chapters.flatMap((c) => c.segments), [chapters]);
  const progressRatio = totalSeconds > 0 ? elapsed / totalSeconds : 0;
  const activeSegIndex =
    isPlaying || elapsed > 0 ? findActiveSegmentIndex(flatSegments, progressRatio) : -1;

  const shareUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    return buildPublicShareUrl(origin, publication?.slug ?? decodedSlug);
  }, [publication?.slug, decodedSlug]);

  const shareLinks = useMemo(
    () =>
      buildSocialShareUrls({
        url: shareUrl,
        title: publication?.title ?? 'Sutra.fm lesson',
        text: `${publication?.title ?? 'Lesson'} — Listen on Sutra.fm`,
      }),
    [shareUrl, publication?.title],
  );

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el || !audioUrl) {
      setAudioNotice('No audio recording was attached for this language. Read the transcript below.');
      return;
    }
    if (el.paused) void el.play().catch(() => setAudioNotice('Could not start audio playback.'));
    else el.pause();
  };

  const seek = (seconds: number) => {
    const clamped = Math.max(0, Math.min(totalSeconds, seconds));
    setElapsed(clamped);
    if (audioRef.current && audioUrl) audioRef.current.currentTime = clamped;
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      showToast('Share link copied.');
      window.setTimeout(() => setCopiedLink(false), 1800);
      if (isSupabaseEnabled && publication) {
        void recordPublicationEvent(publication.id, 'share');
      }
    } catch {
      showToast('Could not copy link.', 'info');
    }
  };

  const handleAppreciate = async () => {
    if (!publication) return;
    if (!isSupabaseEnabled) {
      toggleLikePost(publication.id);
      return;
    }
    if (!isSignedIn || user.isDemo || !user.id) {
      showToast('Sign in to appreciate publications.', 'info');
      return;
    }
    const prevLiked = publication.viewerLiked;
    setPublication((p) =>
      p
        ? {
            ...p,
            viewerLiked: !prevLiked,
            likesCount: Math.max(0, p.likesCount + (prevLiked ? -1 : 1)),
          }
        : p,
    );
    try {
      await toggleAppreciatePublication(user.id, publication.id, prevLiked);
    } catch {
      setPublication((p) =>
        p ? { ...p, viewerLiked: prevLiked, likesCount: publication.likesCount } : p,
      );
    }
  };

  const handleSave = async () => {
    if (!publication) return;
    if (!publication.permissions.allowSave && user.id !== publication.ownerId) {
      showToast('Saving is disabled for this publication.', 'info');
      return;
    }
    if (!isSupabaseEnabled) {
      toggleSavePost(publication.id);
      showToast(publication.viewerSaved ? 'Removed from saved list.' : 'Saved in local preview.');
      return;
    }
    if (!isSignedIn || user.isDemo || !user.id) {
      showToast('Sign in to save publications.', 'info');
      return;
    }
    const prevSaved = publication.viewerSaved;
    setPublication((p) =>
      p
        ? {
            ...p,
            viewerSaved: !prevSaved,
            savesCount: Math.max(0, p.savesCount + (prevSaved ? -1 : 1)),
          }
        : p,
    );
    try {
      await toggleSavePublication(user.id, publication.id, prevSaved);
      showToast(prevSaved ? 'Removed from saved list.' : 'Saved to your library.');
    } catch {
      setPublication((p) =>
        p ? { ...p, viewerSaved: prevSaved, savesCount: publication.savesCount } : p,
      );
    }
  };

  const handleFollowAuthor = async () => {
    if (!publication) return;
    if (!isSupabaseEnabled) {
      showToast('Connect Supabase to follow authors across accounts.', 'info');
      return;
    }
    if (!isSignedIn || user.isDemo || !user.id) {
      showToast('Sign in to follow learners.', 'info');
      return;
    }
    const prev = publication.viewerFollowing;
    setPublication((p) => (p ? { ...p, viewerFollowing: !prev } : p));
    try {
      await toggleFollowUser(user.id, publication.ownerId, prev);
      showToast(prev ? `Unfollowed ${publication.author.fullName}.` : `Following ${publication.author.fullName}.`);
    } catch {
      setPublication((p) => (p ? { ...p, viewerFollowing: prev } : p));
    }
  };

  const handleDownloadOriginal = async () => {
    if (!publication?.publishedOriginalPath || !publication.permissions.allowDownloadOriginal) return;
    const blob = await downloadPublishedMedia(publication.publishedOriginalPath);
    if (!blob) {
      showToast('Could not download original document.', 'info');
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = publication.publishedOriginalName || 'document';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const openCollectionPicker = async () => {
    if (!isSupabaseEnabled || !isSignedIn || user.isDemo || !user.id) {
      showToast('Sign in to add publications to collections.', 'info');
      return;
    }
    setCollectionsOpen((o) => !o);
    if (!collectionsOpen) {
      const cols = await fetchCollections({ ownerId: user.id });
      setMyCollections(cols);
    }
  };

  const handleAddToCollection = async (collectionId: string) => {
    if (!publication) return;
    setSavingToCol(true);
    try {
      await addPublicationToCollection(collectionId, publication.id);
      const cols = await fetchCollections({ ownerId: user.id });
      setMyCollections(cols);
      showToast('Added to collection.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add to collection.', 'info');
    } finally {
      setSavingToCol(false);
    }
  };

  const handleCreateAndAddCollection = async () => {
    if (!publication || !user.id || !newCollectionTitle.trim()) return;
    setSavingToCol(true);
    try {
      const col = await createCollection(user.id, {
        title: newCollectionTitle.trim(),
        description: '',
        category: publication.category,
        isPublic: true,
      });
      await addPublicationToCollection(col.id, publication.id);
      setNewCollectionTitle('');
      const cols = await fetchCollections({ ownerId: user.id });
      setMyCollections(cols);
      showToast(`Added to “${col.title}”.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not create collection.', 'info');
    } finally {
      setSavingToCol(false);
    }
  };

  const score = publication
    ? publication.snapshot.quiz.filter((q) => answers[q.id] === q.correctIndex).length
    : 0;
  const allAnswered =
    Boolean(publication?.snapshot.quiz.length) &&
    publication!.snapshot.quiz.every((q) => answers[q.id] !== undefined);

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
              Local preview
            </span>
          )}
        </div>

        {loading ? (
          <div className="surface-card rounded-3xl p-12 text-center space-y-3">
            <Loader2 className="w-6 h-6 text-[var(--accent-primary)] animate-spin mx-auto" />
            <p className="text-sm text-[var(--text-muted)]">Loading shared lesson…</p>
          </div>
        ) : notFound || !publication ? (
          <div className="surface-card rounded-3xl p-10 sm:p-14 text-center space-y-4">
            <AlertCircle className="w-8 h-8 text-[var(--text-muted)] mx-auto" />
            <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-heading)]">
              Publication not found
            </h1>
            <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
              This lesson may have been unpublished, set to private by its author, or the link may be incorrect.
            </p>
            <div className="pt-2">
              <Link to="/community">
                <Button>Explore Community</Button>
              </Link>
            </div>
          </div>
        ) : (
          <article className="space-y-8">
            {/* Header Card */}
            <header className="surface-card rounded-3xl p-6 sm:p-8 soft-elevation space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                  <span className="font-medium text-[var(--accent-primary)]">{publication.contentType}</span>
                  <span aria-hidden="true">·</span>
                  <span>{publication.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>{publication.language}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono font-tabular">{publication.durationLabel}</span>
                </div>

                {publication.isAiGenerated && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full surface-secondary border border-[var(--border-strong)] text-[11px] font-medium text-[var(--text-heading)]">
                    <Sparkles className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
                    AI-generated lesson
                  </span>
                )}
              </div>

              <div>
                <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)] leading-tight">
                  {publication.title}
                </h1>
                {publication.description && (
                  <p className="mt-3 text-sm sm:text-base text-[var(--text-muted)] leading-relaxed">
                    {publication.description}
                  </p>
                )}
              </div>

              {/* Source + Original Download */}
              <div className="p-4 rounded-2xl surface-secondary flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                <div className="min-w-0">
                  <span className="text-[var(--text-muted)]">Source: </span>
                  <span className="font-medium text-[var(--text-heading)] break-words">
                    {publication.sourceLabel || 'Uploaded study notes'}
                  </span>
                  {publication.isAiGenerated && (
                    <p className="text-[11px] text-[var(--text-muted)] mt-0.5">
                      Summary, takeaways, and quiz are AI-generated. Verify important details against the source.
                    </p>
                  )}
                </div>
                {publication.permissions.allowDownloadOriginal && publication.publishedOriginalPath ? (
                  <Button variant="secondary" size="sm" onClick={() => void handleDownloadOriginal()}>
                    <Download className="w-3.5 h-3.5" />
                    Download original
                  </Button>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-muted)] shrink-0">
                    <Lock className="w-3.5 h-3.5" />
                    Original file private
                  </span>
                )}
              </div>

              {/* Author Row */}
              <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  {publication.author.avatarUrl ? (
                    <img
                      src={publication.author.avatarUrl}
                      alt={publication.author.fullName}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-[var(--border-hairline)] shrink-0"
                    />
                  ) : (
                    <span className="w-10 h-10 rounded-full bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)] text-xs font-semibold flex items-center justify-center shrink-0">
                      {publication.author.fullName
                        .split(' ')
                        .filter(Boolean)
                        .map((s) => s[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase() || 'SL'}
                    </span>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {publication.author.username && isSupabaseEnabled ? (
                        <Link
                          to={`/u/${encodeURIComponent(publication.author.username)}`}
                          className="text-sm font-semibold text-[var(--text-heading)] hover:text-[var(--accent-primary)] truncate"
                        >
                          {publication.author.fullName}
                        </Link>
                      ) : (
                        <p className="text-sm font-semibold text-[var(--text-heading)] truncate">
                          {publication.author.fullName}
                        </p>
                      )}
                      {publication.author.verified ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--accent-success)]/15 text-[10px] font-semibold text-[var(--accent-success)]">
                          <CheckCircle2 className="w-3 h-3" />
                          Verified
                        </span>
                      ) : publication.author.institution ? (
                        <span className="text-[11px] text-[var(--text-muted)]">
                          · {publication.author.institution} (self-reported)
                        </span>
                      ) : null}
                    </div>
                    <p className="text-xs text-[var(--text-muted)] truncate">
                      {publication.author.username ? `@${publication.author.username} · ` : ''}
                      Published {formatRelativeDate(publication.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {isSupabaseEnabled && user.id !== publication.ownerId && (
                    <button
                      type="button"
                      onClick={() => void handleFollowAuthor()}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium cursor-pointer transition-colors ${
                        publication.viewerFollowing
                          ? 'bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)]'
                          : 'bg-[var(--accent-primary)] text-white dark:text-[#0B1220]'
                      }`}
                    >
                      {publication.viewerFollowing ? (
                        <UserCheck className="w-3.5 h-3.5" />
                      ) : (
                        <UserPlus className="w-3.5 h-3.5" />
                      )}
                      {publication.viewerFollowing ? 'Following' : 'Follow'}
                    </button>
                  )}
                  <Link
                    to={`/copyright?url=${encodeURIComponent(shareUrl)}&pubId=${encodeURIComponent(publication.id)}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs text-[var(--text-muted)] hover:text-[var(--text-heading)] hover:bg-[var(--bg-surface-secondary)]"
                  >
                    <Scale className="w-3.5 h-3.5" />
                    Copyright
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      setReportTarget({
                        type: 'publication',
                        id: publication.id,
                        label: publication.title,
                      })
                    }
                    aria-label="Report publication"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs text-[var(--text-muted)] hover:text-[var(--text-heading)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
                  >
                    <Flag className="w-3.5 h-3.5" />
                    Report
                  </button>
                </div>
              </div>

              {(publication.abstract || (publication.authors && publication.authors.length > 0) || publication.sourceUrl || publication.accessNote) && (
                <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2 text-xs">
                  {publication.authors && publication.authors.length > 0 && (
                    <p className="text-[var(--text-heading)]">
                      <span className="text-[var(--text-muted)]">Authors: </span>
                      {publication.authors.join(', ')}
                      {publication.publicationYear ? ` (${publication.publicationYear})` : ''}
                      {publication.institutionName ? ` · ${publication.institutionName}` : ''}
                    </p>
                  )}
                  {publication.abstract && (
                    <p className="text-[var(--text-muted)] leading-relaxed">{publication.abstract}</p>
                  )}
                  {publication.keywords && publication.keywords.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {publication.keywords.map((kw) => (
                        <span key={kw} className="px-2 py-0.5 rounded-full surface-secondary text-[11px] text-[var(--text-heading)]">
                          #{kw}
                        </span>
                      ))}
                    </div>
                  )}
                  {(publication.sourceUrl || publication.accessNote) && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[var(--text-muted)]">
                      <span>{publication.accessNote}</span>
                      {publication.sourceUrl && (
                        <a
                          href={publication.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline"
                        >
                          Original source
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                    </div>
                  )}
                </div>
              )}
            </header>

            {/* Player if permitted */}
            {publication.permissions.allowListen ? (
              <section className="surface-card rounded-3xl p-5 sm:p-6 soft-elevation space-y-4">
                <audio
                  ref={audioRef}
                  src={audioUrl || undefined}
                  preload="metadata"
                  onLoadedMetadata={(e) => {
                    const dur = e.currentTarget.duration;
                    if (Number.isFinite(dur)) {
                      setDuration(dur);
                      try {
                        const saved = Number(localStorage.getItem(`sutra_fm_pub_resume_${publication.id}`) ?? 0);
                        if (Number.isFinite(saved) && saved > 2 && saved < dur - 2) {
                          e.currentTarget.currentTime = saved;
                          setElapsed(saved);
                        }
                      } catch {
                        // ignore
                      }
                    }
                  }}
                  onPlay={() => {
                    setIsPlaying(true);
                    if (isSupabaseEnabled && !recordedEventsRef.current.has('listen_start')) {
                      recordedEventsRef.current.add('listen_start');
                      void recordPublicationEvent(publication.id, 'listen_start');
                    }
                  }}
                  onPause={() => setIsPlaying(false)}
                  onTimeUpdate={(e) => {
                    const t = e.currentTarget.currentTime;
                    setElapsed(t);
                    try {
                      localStorage.setItem(`sutra_fm_pub_resume_${publication.id}`, String(Math.floor(t)));
                    } catch {
                      // ignore
                    }
                    if (
                      isSupabaseEnabled &&
                      totalSeconds > 0 &&
                      t / totalSeconds >= 0.9 &&
                      !recordedEventsRef.current.has('listen_complete')
                    ) {
                      recordedEventsRef.current.add('listen_complete');
                      void recordPublicationEvent(publication.id, 'listen_complete');
                    }
                  }}
                  onEnded={() => {
                    setIsPlaying(false);
                    try {
                      localStorage.removeItem(`sutra_fm_pub_resume_${publication.id}`);
                    } catch {
                      // ignore
                    }
                    if (isSupabaseEnabled && !recordedEventsRef.current.has('listen_complete')) {
                      recordedEventsRef.current.add('listen_complete');
                      void recordPublicationEvent(publication.id, 'listen_complete');
                    }
                  }}
                />

                <div className="flex items-center gap-4">
                  <button
                    type="button"
                    onClick={togglePlay}
                    disabled={audioLoading}
                    aria-label={isPlaying ? 'Pause audio' : 'Play audio'}
                    className="w-12 h-12 rounded-full bg-[var(--accent-primary)] text-white dark:text-[#0B1220] flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-60"
                  >
                    {audioLoading ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : isPlaying ? (
                      <Pause className="w-5 h-5 fill-current" />
                    ) : (
                      <Play className="w-5 h-5 fill-current ml-0.5" />
                    )}
                  </button>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span className="font-medium text-[var(--text-heading)]">Audio briefing · {language}</span>
                      <span className="font-mono font-tabular">
                        {formatTime(elapsed)} / {formatTime(totalSeconds)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={totalSeconds}
                      value={elapsed}
                      disabled={!audioUrl}
                      onChange={(e) => seek(Number(e.target.value))}
                      aria-label="Seek audio timeline"
                      className="w-full h-1.5 accent-[var(--accent-primary)] cursor-pointer"
                    />
                  </div>
                </div>

                <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1 p-1 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl">
                    {LANGUAGE_OPTIONS.filter(
                      (opt) =>
                        opt.id === publication.language ||
                        Boolean(publication.snapshot.transcripts[opt.id]) ||
                        Boolean(publication.publishedAudioPaths?.[opt.id]),
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setLanguage(opt.id)}
                        className={`px-2.5 py-1 text-xs font-medium rounded-lg cursor-pointer ${
                          language === opt.id
                            ? 'bg-[var(--bg-surface)] text-[var(--text-heading)] shadow-sm'
                            : 'text-[var(--text-muted)]'
                        }`}
                      >
                        {opt.nativeLabel}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={speed}
                      onChange={(e) => setSpeed(Number(e.target.value))}
                      aria-label="Playback speed"
                      className="font-mono font-tabular text-xs font-medium text-[var(--text-heading)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg px-2.5 py-1.5 cursor-pointer"
                    >
                      <option value={0.75}>0.75×</option>
                      <option value={1}>1.0×</option>
                      <option value={1.25}>1.25×</option>
                      <option value={1.5}>1.5×</option>
                      <option value={2}>2.0×</option>
                    </select>
                    <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg">
                      <button
                        type="button"
                        onClick={() => setMuted((m) => !m)}
                        aria-label="Toggle mute"
                        className="text-[var(--text-muted)] cursor-pointer"
                      >
                        {muted || volume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                      </button>
                      <input
                        type="range"
                        min={0}
                        max={100}
                        value={muted ? 0 : volume}
                        onChange={(e) => {
                          setMuted(false);
                          setVolume(Number(e.target.value));
                        }}
                        aria-label="Volume"
                        className="w-16 h-1 accent-[var(--accent-primary)] cursor-pointer"
                      />
                    </div>
                  </div>
                </div>

                {audioNotice && (
                  <p className="text-xs text-[var(--text-muted)]">{audioNotice}</p>
                )}
              </section>
            ) : (
              <section className="surface-secondary rounded-2xl p-4 text-xs text-[var(--text-muted)] flex items-center gap-2">
                <Lock className="w-4 h-4 shrink-0" />
                <span>Audio playback is disabled by the author for this publication.</span>
              </section>
            )}

            {/* Social Action & Share Bar */}
            <section className="surface-card rounded-2xl p-4 sm:px-6 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <button
                  type="button"
                  onClick={() => void handleAppreciate()}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border cursor-pointer transition-colors ${
                    publication.viewerLiked
                      ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)] text-[var(--accent-primary)] font-semibold'
                      : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-heading)] hover:border-[var(--accent-primary)]'
                  }`}
                >
                  <Heart className={`w-4 h-4 ${publication.viewerLiked ? 'fill-current' : ''}`} />
                  <span className="font-mono font-tabular">{publication.likesCount}</span>
                  <span>Appreciate</span>
                </button>

                {publication.permissions.allowSave && (
                  <button
                    type="button"
                    onClick={() => void handleSave()}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border cursor-pointer transition-colors ${
                      publication.viewerSaved
                        ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)] text-[var(--accent-primary)] font-semibold'
                        : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-heading)] hover:border-[var(--accent-primary)]'
                    }`}
                  >
                    <Bookmark className={`w-4 h-4 ${publication.viewerSaved ? 'fill-current' : ''}`} />
                    <span className="font-mono font-tabular">{publication.savesCount}</span>
                    <span>{publication.viewerSaved ? 'Saved' : 'Save'}</span>
                  </button>
                )}

                {isSupabaseEnabled && publication.permissions.allowSave && (
                  <div className="relative">
                    <button
                      type="button"
                      onClick={() => void openCollectionPicker()}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-heading)] hover:border-[var(--accent-primary)] cursor-pointer"
                    >
                      <FolderPlus className="w-4 h-4 text-[var(--accent-primary)]" />
                      <span>Collect</span>
                    </button>

                    {collectionsOpen && (
                      <div className="absolute left-0 mt-2 w-72 surface-card rounded-2xl p-4 soft-elevation-lg z-20 space-y-3">
                        <p className="text-xs font-semibold text-[var(--text-heading)]">Add to collection</p>
                        {myCollections.length > 0 && (
                          <div className="space-y-1.5 max-h-40 overflow-y-auto">
                            {myCollections.map((col) => {
                              const already = col.items.some((i) => i.publicationId === publication.id);
                              return (
                                <button
                                  key={col.id}
                                  type="button"
                                  disabled={savingToCol || already}
                                  onClick={() => void handleAddToCollection(col.id)}
                                  className="w-full text-left px-3 py-2 rounded-xl text-xs bg-[var(--bg-canvas)] hover:bg-[var(--bg-surface-secondary)] flex items-center justify-between gap-2 cursor-pointer disabled:opacity-60"
                                >
                                  <span className="truncate font-medium text-[var(--text-heading)]">{col.title}</span>
                                  {already && <Check className="w-3.5 h-3.5 text-[var(--accent-success)] shrink-0" />}
                                </button>
                              );
                            })}
                          </div>
                        )}
                        <div className="flex gap-1.5 pt-1 border-t border-[var(--border-hairline)]">
                          <input
                            type="text"
                            value={newCollectionTitle}
                            onChange={(e) => setNewCollectionTitle(e.target.value)}
                            placeholder="New collection title..."
                            className="flex-1 min-w-0 px-2.5 py-1.5 text-xs rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                          />
                          <Button
                            size="sm"
                            disabled={savingToCol || !newCollectionTitle.trim()}
                            onClick={() => void handleCreateAndAddCollection()}
                          >
                            Add
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Button variant="secondary" size="sm" onClick={() => void handleCopyLink()}>
                  {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  {copiedLink ? 'Copied' : 'Copy link'}
                </Button>
                <a
                  href={shareLinks.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-heading)] hover:border-[var(--accent-primary)] font-medium"
                >
                  LinkedIn
                </a>
                <a
                  href={shareLinks.x}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-heading)] hover:border-[var(--accent-primary)] font-medium"
                >
                  X
                </a>
                <a
                  href={shareLinks.whatsapp}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-[var(--text-heading)] hover:border-[var(--accent-primary)] font-medium"
                >
                  <MessageCircle className="w-3.5 h-3.5 text-[var(--accent-success)]" />
                  WhatsApp
                </a>
              </div>
            </section>

            {/* Content Tabs: Transcript, Takeaways, Quiz */}
            <div className="inline-flex flex-wrap items-center gap-1 p-1 surface-card rounded-xl">
              {[
                { id: 'transcript' as const, label: 'Transcript' },
                { id: 'takeaways' as const, label: `Takeaways (${publication.snapshot.takeaways.length})` },
                { id: 'quiz' as const, label: `Quiz (${publication.snapshot.quiz.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setActiveTab(t.id)}
                  className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap ${
                    activeTab === t.id
                      ? 'bg-[var(--bg-surface-secondary)] text-[var(--text-heading)]'
                      : 'text-[var(--text-muted)]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {activeTab === 'transcript' && (
              <section className="surface-card rounded-2xl p-5 sm:p-7 space-y-5">
                <p className="text-xs text-[var(--accent-primary)] font-medium">
                  Transcript · {language}
                </p>
                {!activeTranscript ? (
                  <p className="text-sm text-[var(--text-muted)]">No transcript available in {language}.</p>
                ) : (
                  <div className="space-y-4">
                    {chapters.map((chap) => (
                      <div key={chap.id} className="space-y-1.5">
                        {chapters.length > 1 && (
                          <button
                            type="button"
                            onClick={() => seek(chap.startRatio * totalSeconds)}
                            className="inline-flex items-center gap-2 text-[11px] font-mono text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
                          >
                            <span>Chapter 0{chap.index + 1}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-tabular">{formatTime(chap.startSeconds)}</span>
                          </button>
                        )}
                        <div className="flex flex-wrap gap-x-1.5 gap-y-1.5 text-[15px] sm:text-base leading-[1.75]">
                          {chap.segments.map((seg) => {
                            const isActive = seg.index === activeSegIndex;
                            return (
                              <button
                                key={seg.id}
                                type="button"
                                onClick={() => seek(seg.startRatio * totalSeconds)}
                                className={`text-left rounded-lg px-1.5 py-0.5 transition-colors cursor-pointer ${
                                  seg.isTurnStart ? 'w-full mt-1.5' : ''
                                } ${
                                  isActive
                                    ? 'bg-[var(--accent-highlight)] text-[var(--text-heading)] font-medium'
                                    : 'text-[var(--text-main)] hover:bg-[var(--bg-surface-secondary)]'
                                }`}
                              >
                                {seg.isTurnStart && seg.speaker !== undefined && (
                                  <span
                                    className={`inline-block mr-2 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold align-middle ${
                                      seg.speaker === 0
                                        ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]'
                                        : 'bg-[var(--accent-success)]/15 text-[var(--accent-success)]'
                                    }`}
                                  >
                                    {seg.speaker === 0 ? 'Host A' : 'Host B'}
                                  </span>
                                )}
                                <span>{seg.text}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>
            )}

            {activeTab === 'takeaways' && (
              <section className="space-y-3">
                {publication.snapshot.takeaways.length === 0 ? (
                  <div className="surface-card rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
                    No takeaways listed for this lesson.
                  </div>
                ) : (
                  publication.snapshot.takeaways.map((tk) => (
                    <div key={tk.id} className="surface-card rounded-2xl p-5">
                      <p className="font-editorial text-base sm:text-lg text-[var(--text-heading)] leading-relaxed">
                        “{tk.text}”
                      </p>
                    </div>
                  ))
                )}
              </section>
            )}

            {activeTab === 'quiz' && (
              <section className="space-y-4">
                {publication.snapshot.quiz.length === 0 ? (
                  <div className="surface-card rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
                    No quiz questions included in this snapshot.
                  </div>
                ) : (
                  <>
                    {publication.snapshot.quiz.map((q, idx) => {
                      const picked = answers[q.id];
                      return (
                        <div key={q.id} className="surface-card rounded-2xl p-5">
                          <p className="font-mono font-tabular text-xs text-[var(--accent-primary)] mb-1.5">
                            Question 0{idx + 1}
                          </p>
                          <p className="text-[15px] font-medium text-[var(--text-heading)] mb-3">{q.question}</p>
                          <div className="space-y-2">
                            {q.options.map((opt, optIdx) => {
                              const selected = picked === optIdx;
                              const isCorrect = optIdx === q.correctIndex;
                              let cls = 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-main)]';
                              if (quizSubmitted || picked !== undefined) {
                                if (selected && isCorrect) {
                                  cls = 'bg-[var(--accent-success)]/12 border-[var(--accent-success)] text-[var(--text-main)]';
                                } else if (selected && !isCorrect) {
                                  cls = 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)] text-[var(--text-main)]';
                                } else if (quizSubmitted && isCorrect) {
                                  cls = 'bg-[var(--accent-success)]/12 border-[var(--accent-success)]/60 text-[var(--text-main)]';
                                }
                              }
                              return (
                                <button
                                  key={opt}
                                  type="button"
                                  onClick={() => {
                                    if (!quizSubmitted && picked === undefined) {
                                      setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                                    }
                                  }}
                                  className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm flex items-start justify-between gap-3 cursor-pointer ${cls}`}
                                >
                                  <span>
                                    <span className="font-mono text-xs text-[var(--text-muted)] mr-2">
                                      {String.fromCharCode(65 + optIdx)}.
                                    </span>
                                    {opt}
                                  </span>
                                  {quizSubmitted && isCorrect && (
                                    <Check className="w-4 h-4 text-[var(--accent-success)] shrink-0 mt-0.5" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                          {(quizSubmitted || picked !== undefined) && (
                            <p className="mt-3 text-xs text-[var(--text-muted)] leading-relaxed">{q.explanation}</p>
                          )}
                        </div>
                      );
                    })}

                    {!quizSubmitted ? (
                      <div className="flex items-center justify-between gap-3 pt-1">
                        <span className="text-xs text-[var(--text-muted)]">
                          {Object.keys(answers).length} / {publication.snapshot.quiz.length} answered
                        </span>
                        <Button
                          disabled={!allAnswered}
                          onClick={() => {
                            setQuizSubmitted(true);
                            if (isSupabaseEnabled && publication) {
                              const pct = publication.snapshot.quiz.length > 0
                                ? Math.round((score / publication.snapshot.quiz.length) * 100)
                                : 0;
                              void recordPublicationEvent(publication.id, 'quiz_attempt', pct);
                            }
                          }}
                        >
                          Check score
                        </Button>
                      </div>
                    ) : (
                      <div className="surface-card border-[var(--accent-success)]/50 rounded-2xl p-6 text-center">
                        <CheckCircle2 className="w-8 h-8 text-[var(--accent-success)] mx-auto mb-2" />
                        <h3 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
                          You scored {score} out of {publication.snapshot.quiz.length}
                        </h3>
                      </div>
                    )}
                  </>
                )}
              </section>
            )}

            {/* Comments Section */}
            {isSupabaseEnabled ? (
              <CommentSection
                publicationId={publication.id}
                publicationOwnerId={publication.ownerId}
                allowComments={publication.permissions.allowComments}
                comments={comments}
                onRefreshComments={loadComments}
                onReport={setReportTarget}
              />
            ) : (
              <div className="surface-secondary rounded-2xl p-5 text-xs text-[var(--text-muted)] flex items-center justify-between gap-3">
                <span>Comments require Supabase. Connect Supabase to enable discussions and replies.</span>
                <Share2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0" />
              </div>
            )}
          </article>
        )}
      </main>

      <Footer />
      <ReportModal target={reportTarget} onClose={() => setReportTarget(null)} />
    </div>
  );
}
