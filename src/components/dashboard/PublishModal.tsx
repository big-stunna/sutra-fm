import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Check,
  Copy,
  ExternalLink,
  Globe,
  Info,
  Link2,
  Loader2,
  Lock,
  MessageCircle,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { useDemoAuth } from '../../context/DemoAuthContext';
import { useCommunity } from '../../context/CommunityContext';
import { useLearning } from '../../context/LearningContext';
import { useToast } from '../../context/ToastContext';
import { LANGUAGE_OPTIONS, type SupportedLanguage } from '../../data/demoExperiences';
import { KNOWLEDGE_CATEGORIES, type KnowledgeCategory } from '../../data/learningUniverse';
import type { CommunityPost, CommunityPostType, PublicationVisibility } from '../../data/communityData';
import {
  buildPublicShareUrl,
  buildSocialShareUrls,
  publishLessonToSupabase,
  unpublishFromSupabase,
  type PublicationDetail,
} from '../../lib/social';
import { Button } from '../Button';

interface PublishModalProps {
  open: boolean;
  onClose: () => void;
  defaultTitle?: string;
  defaultLinkedExperienceId?: string;
}

const PUBLISH_TYPES: { id: CommunityPostType; label: string; hint: string }[] = [
  { id: 'AI Podcast', label: 'Generated podcast', hint: 'Share your spoken briefing' },
  { id: 'Lecture Notes', label: 'Educational notes', hint: 'Annotated lecture or study notes' },
  { id: 'Research Paper', label: 'Research material', hint: 'Papers you have rights to share' },
  { id: 'Learning Milestone', label: 'Learning milestone', hint: 'Celebrate a streak or takeaway' },
  { id: 'Curated Collection', label: 'Learning experience', hint: 'Audio + takeaways + quiz' },
];

export function PublishModal({
  open,
  onClose,
  defaultTitle = '',
  defaultLinkedExperienceId,
}: PublishModalProps) {
  const { user, isSignedIn, isSupabaseEnabled } = useDemoAuth();
  const {
    posts,
    myPublications,
    refreshCommunity,
    publishResource,
    updateLocalPost,
    unpublishLocalPost,
  } = useCommunity();
  const { allExperiences, state, unlockPublishedAchievement } = useLearning();
  const { showToast } = useToast();

  const readyUploadedLessons = useMemo(
    () => state.uploadedItems.filter((item) => (item.jobStatus ?? 'ready') === 'ready'),
    [state.uploadedItems],
  );

  const [selectedLessonId, setSelectedLessonId] = useState<string>('');
  const [title, setTitle] = useState(defaultTitle);
  const [description, setDescription] = useState('');
  const [contentType, setContentType] = useState<CommunityPostType>('AI Podcast');
  const [category, setCategory] = useState<KnowledgeCategory>('Science & Technology');
  const [language, setLanguage] = useState<string>(user.preferredLanguage);
  const [visibility, setVisibility] = useState<PublicationVisibility>('public');
  const [allowListen, setAllowListen] = useState(true);
  const [allowDownloadOriginal, setAllowDownloadOriginal] = useState(false);
  const [allowComments, setAllowComments] = useState(true);
  const [allowSave, setAllowSave] = useState(true);
  // Research metadata
  const [showResearchFields, setShowResearchFields] = useState(false);
  const [authorsText, setAuthorsText] = useState('');
  const [abstractText, setAbstractText] = useState('');
  const [pubYear, setPubYear] = useState('');
  const [researchSubject, setResearchSubject] = useState('');
  const [institutionName, setInstitutionName] = useState('');
  const [keywordsText, setKeywordsText] = useState('');
  const [sourceUrl, setSourceUrl] = useState('');
  const [accessNote, setAccessNote] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [copiedSlug, setCopiedSlug] = useState(false);
  const [publishedLocal, setPublishedLocal] = useState<CommunityPost | null>(null);
  const [publishedRemote, setPublishedRemote] = useState<PublicationDetail | null>(null);

  const selectedLesson = useMemo(() => {
    if (!selectedLessonId) return undefined;
    return allExperiences.find((e) => e.id === selectedLessonId);
  }, [allExperiences, selectedLessonId]);

  const existingRemotePub = useMemo(() => {
    if (!isSupabaseEnabled || !selectedLessonId) return undefined;
    return myPublications.find((p) => p.lessonId === selectedLessonId);
  }, [isSupabaseEnabled, myPublications, selectedLessonId]);

  const existingLocalPost = useMemo(() => {
    if (isSupabaseEnabled || !defaultLinkedExperienceId) return undefined;
    return posts.find((p) => p.isUserPublished && p.linkedExperienceId === defaultLinkedExperienceId);
  }, [isSupabaseEnabled, posts, defaultLinkedExperienceId]);

  // Initialize when modal opens
  useEffect(() => {
    if (!open) return;
    setError('');
    setSubmitting(false);
    setCopiedSlug(false);
    setPublishedLocal(null);
    setPublishedRemote(null);

    if (isSupabaseEnabled) {
      const initialId =
        (defaultLinkedExperienceId && readyUploadedLessons.some((l) => l.id === defaultLinkedExperienceId)
          ? defaultLinkedExperienceId
          : readyUploadedLessons[0]?.id) ?? '';
      setSelectedLessonId(initialId);
    } else {
      setSelectedLessonId(defaultLinkedExperienceId ?? '');
      if (existingLocalPost) {
        setTitle(existingLocalPost.title);
        setDescription(existingLocalPost.description);
        setContentType(existingLocalPost.contentType);
        setCategory(existingLocalPost.category);
        setLanguage(existingLocalPost.language);
        setVisibility(existingLocalPost.visibility ?? 'public');
        setAllowListen(existingLocalPost.permissions?.audioAccess ?? true);
        setAllowDownloadOriginal(existingLocalPost.permissions?.originalFileDownload ?? false);
        setAllowComments(existingLocalPost.permissions?.comments ?? true);
        setAllowSave(existingLocalPost.permissions?.saveAccess ?? true);
      } else {
        const exp = defaultLinkedExperienceId
          ? allExperiences.find((e) => e.id === defaultLinkedExperienceId)
          : undefined;
        setTitle(defaultTitle || exp?.title || '');
        setDescription(exp?.description || '');
        setCategory(exp?.category ?? 'Science & Technology');
        setLanguage(exp?.language ?? user.preferredLanguage);
        setVisibility('public');
        setAllowListen(true);
        setAllowDownloadOriginal(false);
        setAllowComments(true);
        setAllowSave(true);
      }
    }
  }, [open, isSupabaseEnabled, defaultLinkedExperienceId, defaultTitle, readyUploadedLessons, existingLocalPost, allExperiences, user.preferredLanguage]);

  // Sync form fields when selectedLessonId changes in Supabase mode
  useEffect(() => {
    if (!open || !isSupabaseEnabled) return;
    if (existingRemotePub) {
      setTitle(existingRemotePub.title);
      setDescription(existingRemotePub.description);
      setContentType(
        (['Lecture Notes', 'Research Paper', 'Learning Milestone', 'AI Podcast', 'Curated Collection'].includes(
          String(existingRemotePub.contentType),
        )
          ? existingRemotePub.contentType
          : 'AI Podcast') as CommunityPostType,
      );
      setCategory(existingRemotePub.category);
      setLanguage(existingRemotePub.language);
      setVisibility(existingRemotePub.visibility);
      setAllowListen(existingRemotePub.permissions.allowListen);
      setAllowDownloadOriginal(existingRemotePub.permissions.allowDownloadOriginal);
      setAllowComments(existingRemotePub.permissions.allowComments);
      setAllowSave(existingRemotePub.permissions.allowSave);
      setAuthorsText((existingRemotePub.authors ?? []).join(', '));
      setAbstractText(existingRemotePub.abstract ?? '');
      setPubYear(existingRemotePub.publicationYear ? String(existingRemotePub.publicationYear) : '');
      setResearchSubject(existingRemotePub.subject ?? '');
      setInstitutionName(existingRemotePub.institutionName ?? user.institution ?? '');
      setKeywordsText((existingRemotePub.keywords ?? []).join(', '));
      setSourceUrl(existingRemotePub.sourceUrl ?? '');
      setAccessNote(existingRemotePub.accessNote ?? '');
      setShowResearchFields(
        existingRemotePub.contentType === 'Research Paper' || Boolean(existingRemotePub.abstract),
      );
    } else if (selectedLesson) {
      setTitle(selectedLesson.title);
      setDescription(selectedLesson.description);
      setContentType(selectedLesson.contentType === 'Research Paper' ? 'Research Paper' : 'AI Podcast');
      setCategory(selectedLesson.category);
      setLanguage(selectedLesson.language);
      setVisibility('public');
      setAllowListen(true);
      setAllowDownloadOriginal(false);
      setAllowComments(true);
      setAllowSave(true);
      setAuthorsText('');
      setAbstractText('');
      setPubYear('');
      setResearchSubject(selectedLesson.category);
      setInstitutionName(user.institution ?? '');
      setKeywordsText('');
      setSourceUrl(selectedLesson.sourceUrl ?? '');
      setAccessNote('');
      setShowResearchFields(selectedLesson.contentType === 'Research Paper');
    }
  }, [open, isSupabaseEnabled, selectedLessonId, existingRemotePub, selectedLesson]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handlePublish = async () => {
    if (title.trim().length < 3) {
      setError('Please enter a clear title before publishing.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Add a short description (at least 10 characters) so learners know what this resource covers.');
      return;
    }
    setError('');

    if (isSupabaseEnabled) {
      if (!isSignedIn || user.isDemo || !user.id) {
        setError('Sign in to publish lessons to your account.');
        return;
      }
      if (!selectedLesson) {
        setError('Select one of your created lessons to publish.');
        return;
      }
      setSubmitting(true);
      try {
        const parsedYear = pubYear.trim() ? Number(pubYear.trim()) : null;
        const pub = await publishLessonToSupabase({
          ownerId: user.id,
          experience: selectedLesson,
          title,
          description,
          contentType,
          category,
          language: language as SupportedLanguage,
          visibility,
          permissions: {
            allowListen,
            allowDownloadOriginal: Boolean(selectedLesson.sourceFilePath) && allowDownloadOriginal,
            allowComments,
            allowSave,
          },
          research: {
            authors: authorsText.split(',').map((s) => s.trim()).filter(Boolean),
            abstract: abstractText,
            publicationYear: parsedYear && Number.isFinite(parsedYear) ? parsedYear : null,
            subject: researchSubject,
            institutionName,
            keywords: keywordsText.split(',').map((s) => s.trim()).filter(Boolean),
            sourceUrl,
            accessNote,
          },
          existingPublicationId: existingRemotePub?.id,
          existingSlug: existingRemotePub?.slug,
        });
        if (!existingRemotePub) {
          unlockPublishedAchievement(pub.title);
        }
        await refreshCommunity();
        setPublishedRemote(pub);
        showToast(existingRemotePub ? 'Publication updated.' : 'Lesson published!');
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not publish right now.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    // Local preview mode
    if (existingLocalPost) {
      updateLocalPost(existingLocalPost.id, {
        title: title.trim(),
        description: description.trim(),
        category,
        visibility,
        permissions: {
          audioAccess: allowListen,
          originalFileDownload: allowDownloadOriginal,
          comments: allowComments,
          saveAccess: allowSave,
        },
        includesOriginalDoc: allowDownloadOriginal,
      });
      showToast('Updated local preview publication.');
      onClose();
      return;
    }

    const created = publishResource({
      title,
      description,
      contentType,
      category,
      language,
      durationLabel: contentType === 'Learning Milestone' ? 'Milestone' : '2:15 audio',
      visibility,
      permissions: {
        audioAccess: allowListen,
        originalFileDownload: allowDownloadOriginal,
        comments: allowComments,
        saveAccess: allowSave,
      },
      includesOriginalDoc: allowDownloadOriginal,
      linkedExperienceId: defaultLinkedExperienceId ?? 'crispr-primer',
      creatorName: user.name,
      creatorAvatar: user.avatarUrl,
    });

    unlockPublishedAchievement(created.title);
    setPublishedLocal(created);
    showToast('Saved to local preview.');
  };

  const handleUnpublish = async () => {
    if (isSupabaseEnabled) {
      if (!user.id || !existingRemotePub) return;
      setSubmitting(true);
      setError('');
      try {
        await unpublishFromSupabase(user.id, existingRemotePub.id);
        await refreshCommunity();
        showToast('Lesson unpublished and removed from shared links.', 'info');
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Could not unpublish.');
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (existingLocalPost) {
      unpublishLocalPost(existingLocalPost.id);
      showToast('Removed from local preview.', 'info');
      onClose();
    }
  };

  const liveShareUrl = publishedRemote
    ? buildPublicShareUrl(typeof window !== 'undefined' ? window.location.origin : '', publishedRemote.slug)
    : existingRemotePub
      ? buildPublicShareUrl(typeof window !== 'undefined' ? window.location.origin : '', existingRemotePub.slug)
      : '';

  const copyShareUrl = async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedSlug(true);
      showToast('Share link copied.');
      window.setTimeout(() => setCopiedSlug(false), 1800);
    } catch {
      showToast('Could not copy link.', 'info');
    }
  };

  const shareUrls = publishedRemote
    ? buildSocialShareUrls({
        url: liveShareUrl,
        title: publishedRemote.title,
        text: `${publishedRemote.title} — Listen & learn on Sutra.fm`,
      })
    : null;

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label="Publish to Sutra Community"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto surface-card rounded-3xl soft-elevation-lg"
          >
            <div className="px-6 sm:px-7 py-5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[var(--accent-primary)]">
                  {isSupabaseEnabled ? 'Publish & share' : 'Local preview · Publish'}
                </p>
                <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
                  {publishedRemote
                    ? publishedRemote.visibility === 'private'
                      ? 'Saved as private'
                      : 'Your lesson is published'
                    : publishedLocal
                      ? 'Saved in local preview'
                      : existingRemotePub || existingLocalPost
                        ? 'Edit publication & visibility'
                        : 'Share knowledge with intention'}
                </h2>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close publish dialog"
                className="w-9 h-9 rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-surface-secondary)] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isSupabaseEnabled && (!isSignedIn || user.isDemo) ? (
              <div className="p-7 space-y-5">
                <div className="rounded-2xl surface-secondary p-5 space-y-2">
                  <p className="text-sm font-semibold text-[var(--text-heading)]">Sign in to publish lessons</p>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    Create an account or sign in to publish lessons with public or unlisted links, custom permissions, and comments.
                  </p>
                </div>
                <div className="flex items-center justify-end gap-2.5">
                  <Button variant="secondary" onClick={onClose}>Close</Button>
                  <Link to="/signin" onClick={onClose}>
                    <Button>Sign in</Button>
                  </Link>
                </div>
              </div>
            ) : isSupabaseEnabled && readyUploadedLessons.length === 0 && !publishedRemote ? (
              <div className="p-7 space-y-5">
                <div className="rounded-2xl surface-secondary p-5 space-y-2">
                  <p className="text-sm font-semibold text-[var(--text-heading)]">Create a lesson first</p>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    Upload a document or paste text to generate a lesson in your library before publishing a snapshot to the community.
                  </p>
                </div>
                <div className="flex justify-end">
                  <Button onClick={onClose}>Got it</Button>
                </div>
              </div>
            ) : publishedRemote ? (
              <div className="p-6 sm:p-8 space-y-6">
                <div className="rounded-2xl surface-secondary p-5 space-y-2">
                  <p className="text-xs text-[var(--accent-success)] font-medium">
                    {publishedRemote.visibility === 'public'
                      ? 'Public · Listed in Community'
                      : publishedRemote.visibility === 'unlisted'
                        ? 'Unlisted · Accessible only by link'
                        : 'Private · Visible only to you'}
                  </p>
                  <h3 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
                    {publishedRemote.title}
                  </h3>
                  <p className="text-sm text-[var(--text-muted)] leading-relaxed">{publishedRemote.description}</p>
                </div>

                {publishedRemote.visibility !== 'private' && (
                  <div className="space-y-3">
                    <label className="block text-xs font-semibold text-[var(--text-heading)]">Share link</label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        readOnly
                        value={liveShareUrl}
                        aria-label="Publication share URL"
                        className="flex-1 px-3.5 py-2 text-xs font-mono rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                      />
                      <Button variant="secondary" size="sm" onClick={() => void copyShareUrl(liveShareUrl)}>
                        {copiedSlug ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedSlug ? 'Copied' : 'Copy link'}
                      </Button>
                      <Link to={`/p/${encodeURIComponent(publishedRemote.slug)}`} onClick={onClose}>
                        <Button size="sm">
                          <ExternalLink className="w-3.5 h-3.5" />
                          View page
                        </Button>
                      </Link>
                    </div>

                    {shareUrls && (
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <span className="text-xs text-[var(--text-muted)]">Share to:</span>
                        <a
                          href={shareUrls.linkedin}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-heading)] hover:border-[var(--accent-primary)]"
                        >
                          LinkedIn
                        </a>
                        <a
                          href={shareUrls.x}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-heading)] hover:border-[var(--accent-primary)]"
                        >
                          X
                        </a>
                        <a
                          href={shareUrls.whatsapp}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-heading)] hover:border-[var(--accent-primary)]"
                        >
                          <MessageCircle className="w-3.5 h-3.5 text-[var(--accent-success)]" />
                          WhatsApp
                        </a>
                      </div>
                    )}
                  </div>
                )}

                <div className="flex justify-end">
                  <Button onClick={onClose}>Done</Button>
                </div>
              </div>
            ) : publishedLocal ? (
              <div className="p-7 sm:p-8 space-y-6">
                <div className="rounded-2xl surface-secondary p-5">
                  <p className="text-xs text-[var(--accent-success)] font-medium mb-1">Saved to local preview</p>
                  <h3 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
                    {publishedLocal.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[var(--text-muted)] leading-relaxed">
                    {publishedLocal.description}
                  </p>
                  <p className="mt-3 text-xs text-[var(--text-muted)]">
                    {publishedLocal.contentType} · {publishedLocal.category} ·{' '}
                    {publishedLocal.visibility === 'public'
                      ? 'Public'
                      : publishedLocal.visibility === 'unlisted'
                        ? 'Unlisted'
                        : 'Private'}
                  </p>
                </div>

                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Local preview mode: saved in this browser only. Connect Supabase to publish live shareable pages.
                </p>

                <div className="flex justify-end">
                  <Button onClick={onClose}>Done</Button>
                </div>
              </div>
            ) : (
              <div className="p-6 sm:p-7 space-y-6">
                {isSupabaseEnabled && (
                  <div>
                    <label htmlFor="pub-lesson-select" className="block text-xs font-semibold text-[var(--text-heading)] mb-1.5">
                      Lesson to publish
                    </label>
                    <select
                      id="pub-lesson-select"
                      value={selectedLessonId}
                      onChange={(e) => setSelectedLessonId(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] cursor-pointer"
                    >
                      {readyUploadedLessons.map((lesson) => {
                        const isPub = myPublications.some((p) => p.lessonId === lesson.id);
                        return (
                          <option key={lesson.id} value={lesson.id}>
                            {lesson.title} ({lesson.language}){isPub ? ' · Published' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                )}

                <div>
                  <label className="block text-xs font-semibold text-[var(--text-heading)] mb-2">
                    Publication type
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PUBLISH_TYPES.map((item) => {
                      const active = contentType === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            setContentType(item.id);
                            if (item.id === 'Research Paper') setShowResearchFields(true);
                          }}
                          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)]'
                              : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <p className="text-xs font-semibold text-[var(--text-heading)]">{item.label}</p>
                          <p className="text-[11px] text-[var(--text-muted)] mt-0.5">{item.hint}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {existingRemotePub && existingRemotePub.visibility !== 'private' && (
                  <div className="rounded-2xl surface-secondary p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[var(--text-heading)]">Current public link</p>
                      <p className="text-xs font-mono text-[var(--text-muted)] truncate">{liveShareUrl}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Button variant="secondary" size="sm" onClick={() => void copyShareUrl(liveShareUrl)}>
                        {copiedSlug ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        {copiedSlug ? 'Copied' : 'Copy'}
                      </Button>
                      <Link to={`/p/${encodeURIComponent(existingRemotePub.slug)}`} onClick={onClose}>
                        <Button variant="secondary" size="sm">
                          <ExternalLink className="w-3.5 h-3.5" />
                          Open
                        </Button>
                      </Link>
                    </div>
                  </div>
                )}

                {/* Title & description */}
                <div className="space-y-4">
                  <div>
                    <label htmlFor="pub-title" className="block text-xs font-semibold text-[var(--text-heading)] mb-1.5">
                      Title
                    </label>
                    <input
                      id="pub-title"
                      type="text"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                      placeholder="e.g., Consensus Algorithms — Seminar Recap"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] focus:border-[var(--accent-primary)] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="pub-desc" className="block text-xs font-semibold text-[var(--text-heading)] mb-1.5">
                      Short description
                    </label>
                    <textarea
                      id="pub-desc"
                      rows={3}
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Summarize what a learner will understand after listening or reading..."
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] focus:border-[var(--accent-primary)] focus:outline-none resize-none"
                    />
                  </div>
                </div>

                {/* Category & Language */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="pub-cat" className="block text-xs font-semibold text-[var(--text-heading)] mb-1.5">
                      Category / Subject
                    </label>
                    <select
                      id="pub-cat"
                      value={category}
                      onChange={(e) => setCategory(e.target.value as KnowledgeCategory)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] cursor-pointer"
                    >
                      {KNOWLEDGE_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pub-lang" className="block text-xs font-semibold text-[var(--text-heading)] mb-1.5">
                      Language
                    </label>
                    <select
                      id="pub-lang"
                      value={language}
                      onChange={(e) => setLanguage(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] cursor-pointer"
                    >
                      {LANGUAGE_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {opt.label} ({opt.nativeLabel})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Research & Citation Metadata */}
                {isSupabaseEnabled && (
                  <div className="rounded-2xl surface-secondary p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-[var(--text-heading)]">
                        Research & citation metadata {contentType === 'Research Paper' ? '(recommended)' : '(optional)'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowResearchFields((v) => !v)}
                        className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                      >
                        {showResearchFields ? 'Hide' : 'Edit details'}
                      </button>
                    </div>
                    {showResearchFields && (
                      <div className="space-y-3 pt-1">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="pub-authors" className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                              Authors (comma-separated)
                            </label>
                            <input
                              id="pub-authors"
                              type="text"
                              value={authorsText}
                              onChange={(e) => setAuthorsText(e.target.value)}
                              placeholder="e.g., A. Sharma, R. Patel"
                              className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                            />
                          </div>
                          <div>
                            <label htmlFor="pub-year" className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                              Year
                            </label>
                            <input
                              id="pub-year"
                              type="number"
                              min={1900}
                              max={2100}
                              value={pubYear}
                              onChange={(e) => setPubYear(e.target.value)}
                              placeholder="2026"
                              className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                            />
                          </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="pub-subject" className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                              Subject / Subfield
                            </label>
                            <input
                              id="pub-subject"
                              type="text"
                              value={researchSubject}
                              onChange={(e) => setResearchSubject(e.target.value)}
                              placeholder="e.g., Distributed Systems"
                              className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                            />
                          </div>
                          <div>
                            <label htmlFor="pub-inst" className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                              Institution
                            </label>
                            <input
                              id="pub-inst"
                              type="text"
                              value={institutionName}
                              onChange={(e) => setInstitutionName(e.target.value)}
                              placeholder="University or lab"
                              className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                            />
                          </div>
                        </div>
                        <div>
                          <label htmlFor="pub-abstract" className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                            Abstract
                          </label>
                          <textarea
                            id="pub-abstract"
                            rows={2}
                            value={abstractText}
                            onChange={(e) => setAbstractText(e.target.value)}
                            placeholder="Paper abstract or summary of findings..."
                            className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] resize-none"
                          />
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div>
                            <label htmlFor="pub-keywords" className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                              Keywords (comma-separated)
                            </label>
                            <input
                              id="pub-keywords"
                              type="text"
                              value={keywordsText}
                              onChange={(e) => setKeywordsText(e.target.value)}
                              placeholder="consensus, raft, fault tolerance"
                              className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                            />
                          </div>
                          <div>
                            <label htmlFor="pub-source-url" className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                              Source link (DOI / arXiv / URL)
                            </label>
                            <input
                              id="pub-source-url"
                              type="url"
                              value={sourceUrl}
                              onChange={(e) => setSourceUrl(e.target.value)}
                              placeholder="https://..."
                              className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                            />
                          </div>
                        </div>
                        <div>
                          <label htmlFor="pub-access-note" className="block text-[11px] font-medium text-[var(--text-muted)] mb-1">
                            Access & rights note
                          </label>
                          <input
                            id="pub-access-note"
                            type="text"
                            value={accessNote}
                            onChange={(e) => setAccessNote(e.target.value)}
                            placeholder="e.g., Open Access CC BY 4.0, or Restricted — citation only"
                            className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Visibility */}
                <div>
                  <span className="block text-xs font-semibold text-[var(--text-heading)] mb-2">Visibility</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      { id: 'private' as const, label: 'Private', desc: 'Only you can view', icon: Lock },
                      { id: 'unlisted' as const, label: 'Unlisted', desc: 'Anyone with link · not listed', icon: Link2 },
                      { id: 'public' as const, label: 'Public', desc: 'Listed in Community', icon: Globe },
                    ].map((opt) => {
                      const Icon = opt.icon;
                      const active = visibility === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => setVisibility(opt.id)}
                          className={`p-3 rounded-xl border text-left transition-colors cursor-pointer ${
                            active
                              ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)]'
                              : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)]'
                          }`}
                        >
                          <Icon className={`w-4 h-4 mb-1.5 ${active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}`} />
                          <p className="text-xs font-semibold text-[var(--text-heading)]">{opt.label}</p>
                          <p className="text-[11px] text-[var(--text-muted)]">{opt.desc}</p>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Permissions */}
                <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
                  <span className="block text-xs font-semibold text-[var(--text-heading)]">Permissions</span>
                  <label className="flex items-start gap-3 text-xs text-[var(--text-main)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowListen}
                      onChange={(e) => setAllowListen(e.target.checked)}
                      className="mt-0.5 accent-[var(--accent-primary)] w-4 h-4 rounded cursor-pointer"
                    />
                    <span className="leading-relaxed">Allow audio briefing playback</span>
                  </label>
                  <label
                    className={`flex items-start gap-3 text-xs ${
                      isSupabaseEnabled && !selectedLesson?.sourceFilePath
                        ? 'text-[var(--text-muted)] cursor-not-allowed opacity-70'
                        : 'text-[var(--text-main)] cursor-pointer'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={allowDownloadOriginal}
                      disabled={isSupabaseEnabled && !selectedLesson?.sourceFilePath}
                      onChange={(e) => setAllowDownloadOriginal(e.target.checked)}
                      className="mt-0.5 accent-[var(--accent-primary)] w-4 h-4 rounded cursor-pointer disabled:cursor-not-allowed"
                    />
                    <span className="leading-relaxed">
                      Allow original source file download (only enable if you hold sharing rights)
                      {isSupabaseEnabled && !selectedLesson?.sourceFilePath && ' — no uploaded file attached'}
                    </span>
                  </label>
                  <label className="flex items-start gap-3 text-xs text-[var(--text-main)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowComments}
                      onChange={(e) => setAllowComments(e.target.checked)}
                      className="mt-0.5 accent-[var(--accent-primary)] w-4 h-4 rounded cursor-pointer"
                    />
                    <span className="leading-relaxed">Allow thoughtful learner comments</span>
                  </label>
                  <label className="flex items-start gap-3 text-xs text-[var(--text-main)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={allowSave}
                      onChange={(e) => setAllowSave(e.target.checked)}
                      className="mt-0.5 accent-[var(--accent-primary)] w-4 h-4 rounded cursor-pointer"
                    />
                    <span className="leading-relaxed">Allow learners to save and add to collections</span>
                  </label>
                </div>

                {/* Explicit rights clarity notice */}
                <div className="rounded-2xl surface-secondary p-4 flex items-start gap-3 text-xs text-[var(--text-muted)]">
                  <Info className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="leading-relaxed">
                    Publishing an AI-generated snapshot does <strong className="text-[var(--text-heading)]">not</strong> expose your private lessons table or original file unless you explicitly enable source download above.
                  </p>
                </div>

                {error && <p className="text-xs text-red-500">{error}</p>}

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <div>
                    {(existingRemotePub || existingLocalPost) ? (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void handleUnpublish()}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-500 hover:underline cursor-pointer disabled:opacity-50"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Unpublish
                      </button>
                    ) : (
                      <span className="text-xs text-[var(--text-muted)]">
                        {isSupabaseEnabled ? 'Publishes a snapshot of this lesson' : 'Local preview · saved in browser'}
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5">
                    <Button variant="secondary" onClick={onClose} disabled={submitting}>
                      Cancel
                    </Button>
                    <Button onClick={() => void handlePublish()} disabled={submitting}>
                      {submitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Share2 className="w-4 h-4" />}
                      {submitting
                        ? 'Saving…'
                        : existingRemotePub || existingLocalPost
                          ? 'Save changes'
                          : 'Publish resource'}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
