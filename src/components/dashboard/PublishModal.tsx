import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Globe, Info, Link2, Lock, Share2, X } from 'lucide-react';
import { useDemoAuth } from '../../context/DemoAuthContext';
import { useCommunity } from '../../context/CommunityContext';
import { useLearning } from '../../context/LearningContext';
import { useToast } from '../../context/ToastContext';
import { LANGUAGE_OPTIONS } from '../../data/demoExperiences';
import { KNOWLEDGE_CATEGORIES, type KnowledgeCategory } from '../../data/learningUniverse';
import type {
  CommunityPost,
  CommunityPostType,
  PublicationVisibility,
} from '../../data/communityData';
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
  const { user } = useDemoAuth();
  const { publishResource } = useCommunity();
  const { unlockPublishedAchievement } = useLearning();
  const { showToast } = useToast();

  const [title, setTitle] = useState(defaultTitle);
  const [description, setDescription] = useState('');
  const [contentType, setContentType] = useState<CommunityPostType>('AI Podcast');
  const [category, setCategory] = useState<KnowledgeCategory>('Science & Technology');
  const [language, setLanguage] = useState<string>(user.preferredLanguage);
  const [visibility, setVisibility] = useState<PublicationVisibility>('public');
  const [audioAccess, setAudioAccess] = useState(true);
  const [originalFileDownload, setOriginalFileDownload] = useState(false);
  const [comments, setComments] = useState(true);
  const [error, setError] = useState('');
  const [publishedPost, setPublishedPost] = useState<CommunityPost | null>(null);

  useEffect(() => {
    if (open) {
      setTitle(defaultTitle);
      setDescription('');
      setLanguage(user.preferredLanguage);
      setError('');
      setPublishedPost(null);
    }
  }, [open, defaultTitle, user.preferredLanguage]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const handlePublish = () => {
    if (title.trim().length < 3) {
      setError('Please enter a clear title before publishing.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Add a short description so learners know what this resource covers.');
      return;
    }
    setError('');

    const created = publishResource({
      title,
      description,
      contentType,
      category,
      language,
      durationLabel: contentType === 'Learning Milestone' ? 'Milestone' : '2:15 audio',
      visibility,
      permissions: { audioAccess, originalFileDownload, comments },
      includesOriginalDoc: originalFileDownload,
      linkedExperienceId: defaultLinkedExperienceId ?? 'crispr-primer',
      creatorName: user.name,
      creatorAvatar: user.avatarUrl,
    });

    unlockPublishedAchievement(created.title);
    setPublishedPost(created);
    showToast('Published to demo workspace.');
  };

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
                <p className="text-xs font-medium text-[var(--accent-primary)]">Publish & share</p>
                <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
                  {publishedPost ? 'Your resource is live (demo)' : 'Share knowledge with intention'}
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

            {!publishedPost ? (
              <div className="p-6 sm:p-7 space-y-6">
                {/* Resource type */}
                <div>
                  <label className="block text-xs font-semibold text-[var(--text-heading)] mb-2">
                    What are you publishing?
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {PUBLISH_TYPES.map((item) => {
                      const active = contentType === item.id;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => setContentType(item.id)}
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
                      Subject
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
                        <option key={opt.id} value={opt.id}>{opt.label} ({opt.nativeLabel})</option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Visibility */}
                <div>
                  <span className="block text-xs font-semibold text-[var(--text-heading)] mb-2">Visibility</span>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      { id: 'private' as const, label: 'Private', desc: 'Only you can view', icon: Lock },
                      { id: 'link' as const, label: 'Anyone with link', desc: 'Unlisted share link', icon: Link2 },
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
                  {[
                    {
                      label: 'Allow audio briefing playback',
                      checked: audioAccess,
                      onChange: setAudioAccess,
                    },
                    {
                      label: 'Allow original source file download (only enable if you hold sharing rights)',
                      checked: originalFileDownload,
                      onChange: setOriginalFileDownload,
                    },
                    {
                      label: 'Allow thoughtful learner comments',
                      checked: comments,
                      onChange: setComments,
                    },
                  ].map((perm) => (
                    <label key={perm.label} className="flex items-start gap-3 text-xs text-[var(--text-main)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={perm.checked}
                        onChange={(e) => perm.onChange(e.target.checked)}
                        className="mt-0.5 accent-[var(--accent-primary)] w-4 h-4 rounded cursor-pointer"
                      />
                      <span className="leading-relaxed">{perm.label}</span>
                    </label>
                  ))}
                </div>

                {/* Explicit rights clarity notice */}
                <div className="rounded-2xl surface-secondary p-4 flex items-start gap-3 text-xs text-[var(--text-muted)]">
                  <Info className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" aria-hidden="true" />
                  <p className="leading-relaxed">
                    Publishing an AI-generated explanation or audio briefing does <strong className="text-[var(--text-heading)]">not</strong> automatically publish the original source document. Source downloads stay off unless you explicitly opt in.
                  </p>
                </div>

                {error && <p className="text-xs text-red-500">{error}</p>}

                <div className="flex items-center justify-between gap-3 pt-2">
                  <span className="text-xs text-[var(--text-muted)]">Frontend demo state · saved locally</span>
                  <div className="flex items-center gap-2.5">
                    <Button variant="secondary" onClick={onClose}>Cancel</Button>
                    <Button onClick={handlePublish}>
                      <Share2 className="w-4 h-4" />
                      Publish resource
                    </Button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="p-7 sm:p-8 space-y-6">
                <div className="rounded-2xl surface-secondary p-5">
                  <p className="text-xs text-[var(--accent-success)] font-medium mb-1">Saved to demo workspace</p>
                  <h3 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
                    {publishedPost.title}
                  </h3>
                  <p className="mt-1.5 text-sm text-[var(--text-muted)] leading-relaxed">
                    {publishedPost.description}
                  </p>
                  <p className="mt-3 text-xs text-[var(--text-muted)]">
                    {publishedPost.contentType} · {publishedPost.category} · {publishedPost.visibility === 'public' ? 'Public' : publishedPost.visibility === 'link' ? 'Anyone with the link' : 'Private'}
                  </p>
                </div>

                <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                  Saved in this browser only. Other people cannot see it yet, so there is no share link.
                </p>

                <div className="flex justify-end">
                  <Button onClick={onClose}>Done</Button>
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
