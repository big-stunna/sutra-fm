import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2, Grid, List, Plus, RotateCcw, Share2, Star, Trash2 } from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { useLearning } from '../../context/LearningContext';
import { useToast } from '../../context/ToastContext';
import type { UniverseExperience } from '../../data/learningUniverse';
import { ExperienceCover } from './ExperienceCover';
import { KnowledgeCollection } from './KnowledgeCollection';
import { Button } from '../Button';

interface LibraryViewProps {
  globalSearch: string;
  onOpenExperience: (exp: UniverseExperience) => void;
  onOpenCreate: () => void;
  onRetryExperience?: (exp: UniverseExperience) => void;
  onPublishExperience?: (exp: UniverseExperience) => void;
}

type LibraryFilter = 'all' | 'uploaded' | 'saved' | 'favourites' | 'completed' | 'takeaways';

export function LibraryView({ globalSearch, onOpenExperience, onOpenCreate, onRetryExperience, onPublishExperience }: LibraryViewProps) {
  const { isLiveSocial, myPublications, posts } = useCommunity();
  const { allExperiences, state, deleteUploadedExperience, toggleFavouriteExperience } = useLearning();
  const { showToast } = useToast();
  const [filter, setFilter] = useState<LibraryFilter>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [sortBy, setSortBy] = useState<'recent' | 'title' | 'duration'>('recent');
  const [pendingDelete, setPendingDelete] = useState<UniverseExperience | null>(null);

  const items = useMemo(() => {
    const q = globalSearch.trim().toLowerCase();
    let list = [...allExperiences];
    if (filter === 'uploaded') list = list.filter((e) => e.id.startsWith('up-'));
    else if (filter === 'saved') list = list.filter((e) => state.bookmarkedExperienceIds.includes(e.id));
    else if (filter === 'favourites') list = list.filter((e) => state.favouriteExperienceIds.includes(e.id));
    else if (filter === 'completed') list = list.filter((e) => Boolean(state.records[e.id]?.completed));
    if (q) {
      list = list.filter(
        (e) =>
          e.title.toLowerCase().includes(q) ||
          e.contentType.toLowerCase().includes(q) ||
          e.category.toLowerCase().includes(q),
      );
    }
    if (sortBy === 'title') list.sort((a, b) => a.title.localeCompare(b.title));
    if (sortBy === 'duration') list.sort((a, b) => a.durationSeconds - b.durationSeconds);
    return list;
  }, [allExperiences, filter, globalSearch, sortBy, state.bookmarkedExperienceIds, state.favouriteExperienceIds, state.records]);

  const confirmDelete = () => {
    if (!pendingDelete) return;
    deleteUploadedExperience(pendingDelete.id);
    showToast(`Deleted “${pendingDelete.title}” along with its audio and notes.`, 'info');
    setPendingDelete(null);
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1.5">Your collection</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)]">My Library</h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">Organize uploaded documents, sample lessons, and saved takeaways.</p>
        </div>
        <Button onClick={onOpenCreate} size="sm">
          <Plus className="w-4 h-4" />
          Upload document
        </Button>
      </div>

      {pendingDelete && (
        <div
          role="alertdialog"
          aria-label="Confirm delete lesson"
          className="surface-card border-red-500/45 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 soft-elevation"
        >
          <p className="text-xs sm:text-sm text-[var(--text-heading)]">
            Delete <strong>{pendingDelete.title}</strong>, including its cached audio and personal notes?
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="secondary" size="sm" onClick={() => setPendingDelete(null)}>
              Cancel
            </Button>
            <button
              type="button"
              onClick={confirmDelete}
              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 cursor-pointer"
            >
              Delete lesson
            </button>
          </div>
        </div>
      )}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1 p-1 surface-card rounded-xl w-fit">
          {[
            { id: 'all', label: 'All content' },
            { id: 'uploaded', label: `Uploaded (${state.uploadedItems.length})` },
            { id: 'saved', label: `Saved (${state.bookmarkedExperienceIds.length})` },
            { id: 'favourites', label: `Favourites (${state.favouriteExperienceIds.length})` },
            { id: 'completed', label: `Completed (${allExperiences.filter((e) => state.records[e.id]?.completed).length})` },
            { id: 'takeaways', label: `Takeaways (${state.savedTakeawayIds.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id as LibraryFilter)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                filter === tab.id ? 'bg-[var(--bg-surface-secondary)] text-[var(--text-heading)]' : 'text-[var(--text-muted)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {filter !== 'takeaways' && (
          <div className="flex items-center gap-2">
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              aria-label="Sort library"
              className="text-xs font-medium text-[var(--text-heading)] surface-card rounded-xl px-3 py-2 cursor-pointer"
            >
              <option value="recent">Sort: Recent</option>
              <option value="title">Sort: Title A–Z</option>
              <option value="duration">Sort: Shortest first</option>
            </select>

            <div className="inline-flex items-center p-1 surface-card rounded-xl">
              <button type="button" onClick={() => setViewMode('grid')} aria-label="Grid view" className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'grid' ? 'bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}`}>
                <Grid className="w-4 h-4" />
              </button>
              <button type="button" onClick={() => setViewMode('list')} aria-label="List view" className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'list' ? 'bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}`}>
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {filter === 'takeaways' ? (
        <KnowledgeCollection onRevisit={onOpenExperience} />
      ) : items.length === 0 ? (
        <div className="surface-card rounded-2xl p-12 text-center space-y-3">
          <p className="font-editorial text-xl text-[var(--text-heading)]">
            {filter === 'uploaded'
              ? 'No uploaded lessons yet'
              : filter === 'saved'
                ? 'No bookmarked lessons yet'
                : filter === 'favourites'
                  ? 'No favourite lessons yet'
                  : filter === 'completed'
                    ? 'No completed lessons yet'
                    : 'Nothing matches your search'}
          </p>
          <p className="text-xs text-[var(--text-muted)]">
            {filter === 'uploaded'
              ? 'Upload a PDF, DOCX, PPTX, TXT or MD file to create your first lesson.'
              : 'Bookmark any sample or uploaded lesson to keep it handy here.'}
          </p>
          <Button onClick={onOpenCreate} size="sm" className="mt-2">Create Experience</Button>
        </div>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((exp) => {
            const pct = state.records[exp.id]?.progress ?? 0;
            const isCompleted = Boolean(state.records[exp.id]?.completed);
            const isFav = state.favouriteExperienceIds.includes(exp.id);
            const isUploaded = exp.id.startsWith('up-');
            const isFailed = exp.jobStatus === 'failed';
            const isInJob = exp.jobStatus && exp.jobStatus !== 'ready' && exp.jobStatus !== 'failed';
            const pub = isLiveSocial
              ? myPublications.find((p) => p.lessonId === exp.id)
              : posts.find((p) => p.isUserPublished && p.linkedExperienceId === exp.id);
            const openOrRetry = () => (isFailed && onRetryExperience ? onRetryExperience(exp) : onOpenExperience(exp));
            return (
              <article key={exp.id} className="surface-card hover:border-[var(--border-strong)] rounded-2xl p-5 flex flex-col justify-between soft-elevation">
                <button type="button" onClick={openOrRetry} className="w-full text-left cursor-pointer group">
                  <ExperienceCover experience={exp} className="w-full h-32 rounded-xl mb-4" />
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--text-muted)] mb-1">
                    {!isUploaded && (
                      <span className="px-1.5 py-0.5 rounded-md bg-[var(--bg-surface-secondary)] border border-[var(--border-strong)] text-[10px] font-semibold text-[var(--text-heading)]">
                        Sample
                      </span>
                    )}
                    {exp.isReferenceOnly && (
                      <span className="px-1.5 py-0.5 rounded-md bg-[var(--bg-surface-secondary)] border border-[var(--border-hairline)] text-[10px] font-semibold text-[var(--text-heading)]">
                        Reference
                      </span>
                    )}
                    {isCompleted && (
                      <span className="inline-flex items-center gap-0.5 text-[10px] font-semibold text-[var(--accent-success)]">
                        <CheckCircle2 className="w-3 h-3" />
                        Done
                      </span>
                    )}
                    {pub && (
                      <span className="px-1.5 py-0.5 rounded-md bg-[var(--accent-success)]/12 border border-[var(--accent-success)]/35 text-[10px] font-semibold text-[var(--accent-success)] capitalize">
                        {pub.visibility}
                      </span>
                    )}
                    {isFailed && (
                      <span className="px-1.5 py-0.5 rounded-md bg-red-500/15 border border-red-500/40 text-[10px] font-semibold text-red-500">
                        Failed
                      </span>
                    )}
                    {isInJob && (
                      <span className="px-1.5 py-0.5 rounded-md bg-[var(--bg-surface-secondary)] border border-[var(--accent-primary)]/40 text-[10px] font-semibold text-[var(--accent-primary)] capitalize">
                        {exp.jobStatus}
                      </span>
                    )}
                    <span className="text-[var(--accent-primary)] font-medium">{exp.contentType}</span>
                    <span aria-hidden="true">·</span>
                    <span>{exp.language}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono font-tabular">{exp.durationLabel}</span>
                  </div>
                  <h3 className="font-editorial text-lg font-semibold text-[var(--text-heading)] group-hover:text-[var(--accent-primary)] transition-colors line-clamp-2">{exp.title}</h3>
                  {isFailed && exp.jobError && (
                    <p className="mt-1 text-xs text-red-500 line-clamp-2">{exp.jobError}</p>
                  )}
                </button>
                <div className="mt-4 pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs">
                  <span className="font-mono font-tabular text-[var(--text-muted)]">
                    {isFailed ? 'Ready to retry' : exp.isReferenceOnly ? 'External link' : `${pct}% complete`}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => toggleFavouriteExperience(exp.id)}
                      aria-label={isFav ? `Remove ${exp.title} from favourites` : `Add ${exp.title} to favourites`}
                      title={isFav ? 'Remove from favourites' : 'Add to favourites'}
                      className={`p-1 rounded cursor-pointer ${isFav ? 'text-amber-500' : 'text-[var(--text-muted)] hover:text-amber-500'}`}
                    >
                      <Star className={`w-3.5 h-3.5 ${isFav ? 'fill-current' : ''}`} />
                    </button>
                    {isUploaded && !isFailed && !isInJob && onPublishExperience && (
                      <button
                        type="button"
                        onClick={() => onPublishExperience(exp)}
                        aria-label={`${pub ? 'Edit publication for' : 'Publish'} ${exp.title}`}
                        title={pub ? 'Edit visibility or unpublish' : 'Publish lesson'}
                        className="text-[var(--text-muted)] hover:text-[var(--accent-primary)] p-1 rounded cursor-pointer"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {isUploaded && (
                      <button
                        type="button"
                        onClick={() => setPendingDelete(exp)}
                        aria-label={`Delete ${exp.title}`}
                        className="text-[var(--text-muted)] hover:text-red-500 p-1 rounded cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {isFailed && onRetryExperience ? (
                      <button type="button" onClick={() => onRetryExperience(exp)} className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] cursor-pointer">
                        <RotateCcw className="w-3.5 h-3.5" />
                        Retry
                      </button>
                    ) : (
                      <button type="button" onClick={() => onOpenExperience(exp)} className="inline-flex items-center gap-1 font-medium text-[var(--accent-primary)] cursor-pointer">
                        Open
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="surface-card rounded-2xl divide-y divide-[var(--border-hairline)] soft-elevation">
          {items.map((exp) => {
            const pct = state.records[exp.id]?.progress ?? 0;
            const isUploaded = exp.id.startsWith('up-');
            const isFailed = exp.jobStatus === 'failed';
            const pub = isLiveSocial
              ? myPublications.find((p) => p.lessonId === exp.id)
              : posts.find((p) => p.isUserPublished && p.linkedExperienceId === exp.id);
            return (
              <div key={exp.id} className="p-4 sm:px-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[var(--bg-surface-secondary)]/55 transition-colors">
                <div className="flex items-center gap-4 min-w-0">
                  <ExperienceCover experience={exp} className="w-14 h-14 rounded-xl shrink-0" />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {!isUploaded && (
                        <span className="px-1.5 py-0.5 rounded-md bg-[var(--bg-surface-secondary)] border border-[var(--border-strong)] text-[10px] font-semibold text-[var(--text-heading)] shrink-0">
                          Sample
                        </span>
                      )}
                      {isFailed && (
                        <span className="px-1.5 py-0.5 rounded-md bg-red-500/15 border border-red-500/40 text-[10px] font-semibold text-red-500 shrink-0">
                          Failed
                        </span>
                      )}
                      <h3 className="font-editorial text-base font-semibold text-[var(--text-heading)] truncate">{exp.title}</h3>
                    </div>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      {exp.contentType} · {exp.category} · {exp.language} · <span className="font-mono font-tabular">{exp.durationLabel}</span>
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-mono font-tabular text-xs font-medium text-[var(--text-heading)]">{pct}%</span>
                  <button
                    type="button"
                    onClick={() => toggleFavouriteExperience(exp.id)}
                    aria-label={state.favouriteExperienceIds.includes(exp.id) ? `Remove ${exp.title} from favourites` : `Add ${exp.title} to favourites`}
                    className={`p-1 rounded cursor-pointer ${state.favouriteExperienceIds.includes(exp.id) ? 'text-amber-500' : 'text-[var(--text-muted)] hover:text-amber-500'}`}
                  >
                    <Star className={`w-4 h-4 ${state.favouriteExperienceIds.includes(exp.id) ? 'fill-current' : ''}`} />
                  </button>
                  {isUploaded && !isFailed && onPublishExperience && (
                    <button
                      type="button"
                      onClick={() => onPublishExperience(exp)}
                      aria-label={`${pub ? 'Edit publication for' : 'Publish'} ${exp.title}`}
                      className="text-[var(--text-muted)] hover:text-[var(--accent-primary)] p-1 rounded cursor-pointer"
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                  )}
                  {isUploaded && (
                    <button
                      type="button"
                      onClick={() => setPendingDelete(exp)}
                      aria-label={`Delete ${exp.title}`}
                      className="text-[var(--text-muted)] hover:text-red-500 p-1 rounded cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                  {isFailed && onRetryExperience ? (
                    <button type="button" onClick={() => onRetryExperience(exp)} className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] cursor-pointer whitespace-nowrap">
                      <RotateCcw className="w-3.5 h-3.5" />
                      Retry
                    </button>
                  ) : (
                    <button type="button" onClick={() => onOpenExperience(exp)} className="text-xs font-semibold text-[var(--accent-primary)] cursor-pointer whitespace-nowrap">
                      Open session
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.div>
  );
}
