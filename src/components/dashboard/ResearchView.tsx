import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  Bookmark,
  BookOpen,
  ExternalLink,
  FileText,
  Info,
  Lock,
  Sparkles,
} from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { useDemoAuth } from '../../context/DemoAuthContext';
import { useLearning } from '../../context/LearningContext';
import { useToast } from '../../context/ToastContext';
import { LANGUAGE_OPTIONS } from '../../data/demoExperiences';
import { KNOWLEDGE_CATEGORIES } from '../../data/learningUniverse';
import {
  filterResearchPublications,
  findRelatedResearch,
  isResearchPublication,
} from '../../lib/academic';
import type { SocialPublicationSummary } from '../../lib/social';
import { Button } from '../Button';

interface ResearchViewProps {
  globalSearch?: string;
  onOpenCreateWithText?: () => void;
  embedded?: boolean;
}

export function ResearchView({ globalSearch = '', onOpenCreateWithText, embedded = false }: ResearchViewProps) {
  const { user, isSignedIn } = useDemoAuth();
  const { isLiveSocial, remotePublications, posts, toggleSavePost } = useCommunity();
  const { toggleBookmarkExperience, state } = useLearning();
  const { showToast } = useToast();

  const [query, setQuery] = useState('');
  const [subject, setSubject] = useState('All');
  const [language, setLanguage] = useState('All');
  const [year, setYear] = useState('All');
  const [institution, setInstitution] = useState('All');
  const [keyword, setKeyword] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const researchItems: SocialPublicationSummary[] = useMemo(() => {
    if (isLiveSocial) {
      return remotePublications.filter(isResearchPublication);
    }
    return posts
      .filter((p) => p.contentType === 'Research Paper' || p.contentType === 'Lecture Notes')
      .map((p) => ({
        id: p.id,
        ownerId: p.creatorId,
        lessonId: p.linkedExperienceId ?? p.id,
        slug: p.slug ?? p.id,
        title: p.title,
        description: p.description,
        sourceLabel: p.creatorRole,
        contentType: p.contentType,
        category: p.category,
        language: (['English', 'Hindi', 'Gujarati', 'Tamil', 'Hinglish'].includes(p.language)
          ? p.language
          : 'English') as SocialPublicationSummary['language'],
        durationSeconds: 120,
        durationLabel: p.durationLabel,
        coverVariant: 'paper',
        coverAccent: '#3478F6',
        coverImage: p.coverImage,
        isAiGenerated: true,
        visibility: p.visibility ?? 'public',
        permissions: {
          allowListen: p.permissions?.audioAccess ?? true,
          allowDownloadOriginal: p.permissions?.originalFileDownload ?? false,
          allowComments: p.permissions?.comments ?? true,
          allowSave: p.permissions?.saveAccess ?? true,
        },
        authors: [p.creatorName],
        abstract: p.description,
        publicationYear: 2026,
        subject: p.category,
        institutionName: 'Sample Commons',
        keywords: [p.category.toLowerCase()],
        sourceUrl: '',
        accessNote: p.includesOriginalDoc
          ? 'Sample preview · Download enabled'
          : 'Sample preview · Citation & briefing only',
        likesCount: p.likesCount,
        savesCount: p.savesCount,
        commentsCount: p.commentsCount,
        viewerLiked: false,
        viewerSaved: false,
        viewerFollowing: false,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        author: {
          id: p.creatorId,
          username: p.creatorId,
          fullName: p.creatorName,
          avatarUrl: p.creatorAvatar,
        },
      }));
  }, [isLiveSocial, remotePublications, posts]);

  const years = useMemo(() => {
    const set = new Set<string>();
    for (const r of researchItems) {
      if (r.publicationYear) set.add(String(r.publicationYear));
    }
    return ['All', ...Array.from(set).sort((a, b) => Number(b) - Number(a))];
  }, [researchItems]);

  const institutions = useMemo(() => {
    const set = new Set<string>();
    for (const r of researchItems) {
      const inst = (r.institutionName || r.author.institution || '').trim();
      if (inst) set.add(inst);
    }
    return ['All', ...Array.from(set).sort()];
  }, [researchItems]);

  const filtered = useMemo(
    () =>
      filterResearchPublications(researchItems, {
        query: (query || globalSearch).trim(),
        subject,
        language,
        year,
        institution,
        keyword,
      }),
    [researchItems, query, globalSearch, subject, language, year, institution, keyword],
  );

  const selectedItem = useMemo(
    () => filtered.find((r) => r.id === selectedId) ?? filtered[0] ?? null,
    [filtered, selectedId],
  );

  const relatedItems = useMemo(
    () => (selectedItem ? findRelatedResearch(selectedItem, researchItems, 4) : []),
    [selectedItem, researchItems],
  );

  const handleAddToMyLearning = (item: SocialPublicationSummary) => {
    if (isLiveSocial) {
      if (!isSignedIn || user.isDemo) {
        showToast('Sign in to save research references to your learning.', 'info');
        return;
      }
      if (!item.viewerSaved) {
        toggleSavePost(item.id);
      }
      showToast('Reference saved to your learning list.');
    } else {
      if (!state.bookmarkedExperienceIds.includes(item.lessonId)) {
        toggleBookmarkExperience(item.lessonId);
      }
      showToast('Reference saved in local preview.');
    }
  };

  return (
    <div className="space-y-6">
      {!isLiveSocial && (
        <div className="rounded-2xl surface-secondary border border-[var(--border-strong)] px-4 py-3 flex items-start gap-3 text-xs text-[var(--text-muted)]">
          <Info className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
          <p>
            <strong className="text-[var(--text-heading)]">Local preview mode:</strong> Connect Supabase to search and filter published research papers across accounts.
          </p>
        </div>
      )}

      {!embedded && (
        <div className="pb-5 border-b border-[var(--border-hairline)]">
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1.5">Academic library</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)]">
            Research & Resources
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)] max-w-2xl">
            Search published research briefings by author, abstract, subject, year, institution, language, or keywords.
          </p>
        </div>
      )}

      {/* Search & Filters */}
      <div className="surface-card rounded-3xl p-5 space-y-3 soft-elevation">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search title, authors, abstract, keywords..."
            aria-label="Search research papers"
            className="px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
          />
          <input
            type="text"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="Filter by keyword (e.g., quorum)"
            aria-label="Filter by keyword"
            className="px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
          />
          <select
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
            aria-label="Filter by subject"
            className="px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
          >
            <option value="All">All subjects</option>
            {KNOWLEDGE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            aria-label="Filter by language"
            className="px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
          >
            <option value="All">All languages</option>
            {LANGUAGE_OPTIONS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
          <select
            value={year}
            onChange={(e) => setYear(e.target.value)}
            aria-label="Filter by year"
            className="px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
          >
            {years.map((y) => <option key={y} value={y}>{y === 'All' ? 'All years' : y}</option>)}
          </select>
          <select
            value={institution}
            onChange={(e) => setInstitution(e.target.value)}
            aria-label="Filter by institution"
            className="px-3.5 py-2 text-xs sm:text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
          >
            {institutions.map((i) => <option key={i} value={i}>{i === 'All' ? 'All institutions' : i}</option>)}
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="surface-card rounded-3xl p-10 text-center space-y-2">
          <FileText className="w-6 h-6 text-[var(--text-muted)] mx-auto" />
          <p className="font-editorial text-xl text-[var(--text-heading)]">No matching research publications</p>
          <p className="text-sm text-[var(--text-muted)]">
            Try clearing one of the filters or publish a lesson with type “Research Paper”.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* List */}
          <div className="lg:col-span-6 space-y-3">
            {filtered.map((item) => {
              const active = selectedItem?.id === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`w-full text-left surface-card rounded-2xl p-5 transition-colors cursor-pointer space-y-2 ${
                    active ? 'border-[var(--accent-primary)] soft-elevation' : 'hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                    <span className="font-medium text-[var(--accent-primary)]">{item.subject || item.category}</span>
                    {item.publicationYear && (
                      <>
                        <span>·</span>
                        <span className="font-mono">{item.publicationYear}</span>
                      </>
                    )}
                    <span>·</span>
                    <span>{item.language}</span>
                  </div>
                  <h2 className="font-editorial text-lg font-semibold text-[var(--text-heading)] leading-snug">
                    {item.title}
                  </h2>
                  {item.authors && item.authors.length > 0 && (
                    <p className="text-xs text-[var(--text-muted)] truncate">{item.authors.join(', ')}</p>
                  )}
                </button>
              );
            })}
          </div>

          {/* Citation & Detail Inspector */}
          {selectedItem && (
            <aside className="lg:col-span-6 space-y-5">
              <div className="surface-card rounded-3xl p-6 soft-elevation space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                  <span className="font-medium text-[var(--accent-primary)]">
                    {selectedItem.contentType} · {selectedItem.subject || selectedItem.category}
                  </span>
                  {selectedItem.publicationYear && (
                    <span className="font-mono">{selectedItem.publicationYear}</span>
                  )}
                </div>

                <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)] leading-snug">
                  {selectedItem.title}
                </h2>

                {selectedItem.authors && selectedItem.authors.length > 0 && (
                  <p className="text-xs text-[var(--text-heading)]">
                    <span className="text-[var(--text-muted)]">Authors: </span>
                    {selectedItem.authors.join(', ')}
                  </p>
                )}

                {(selectedItem.institutionName || selectedItem.author.institution) && (
                  <p className="text-xs text-[var(--text-muted)]">
                    Institution: {selectedItem.institutionName || selectedItem.author.institution}
                  </p>
                )}

                {(selectedItem.abstract || selectedItem.description) && (
                  <div className="p-4 rounded-2xl surface-secondary space-y-1">
                    <p className="text-[11px] font-semibold text-[var(--text-heading)]">Abstract</p>
                    <p className="text-xs text-[var(--text-main)] leading-relaxed">
                      {selectedItem.abstract || selectedItem.description}
                    </p>
                  </div>
                )}

                {selectedItem.keywords && selectedItem.keywords.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {selectedItem.keywords.map((kw) => (
                      <button
                        key={kw}
                        type="button"
                        onClick={() => setKeyword(kw)}
                        className="px-2.5 py-0.5 rounded-full surface-secondary text-[11px] text-[var(--text-heading)] hover:border-[var(--accent-primary)] border border-transparent cursor-pointer"
                      >
                        #{kw}
                      </button>
                    ))}
                  </div>
                )}

                <div className="p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-xs space-y-1.5">
                  <div className="flex items-center gap-1.5 font-medium text-[var(--text-heading)]">
                    {!selectedItem.permissions.allowDownloadOriginal && (
                      <Lock className="w-3.5 h-3.5 text-[var(--text-muted)] shrink-0" />
                    )}
                    <span>
                      {selectedItem.accessNote ||
                        (selectedItem.permissions.allowDownloadOriginal
                          ? 'Author permitted original file download.'
                          : 'Restricted paper: citation and source link only.')}
                    </span>
                  </div>
                  {selectedItem.sourceUrl && (
                    <a
                      href={selectedItem.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline break-all"
                    >
                      Source link: {selectedItem.sourceUrl}
                      <ExternalLink className="w-3 h-3 shrink-0" />
                    </a>
                  )}
                </div>

                <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center gap-2.5">
                  <Button size="sm" variant="secondary" onClick={() => handleAddToMyLearning(selectedItem)}>
                    <Bookmark className="w-3.5 h-3.5" />
                    Add to my learning
                  </Button>

                  <Link to={`/p/${encodeURIComponent(selectedItem.slug)}`}>
                    <Button size="sm">
                      Open briefing
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Button>
                  </Link>

                  {onOpenCreateWithText && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={() => {
                        if (!selectedItem.permissions.allowDownloadOriginal) {
                          showToast(
                            'Restricted paper: paste text you have permission to study to generate a lesson.',
                            'info',
                          );
                        }
                        onOpenCreateWithText();
                      }}
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {selectedItem.permissions.allowDownloadOriginal
                        ? 'Generate lesson'
                        : 'Generate from your text'}
                    </Button>
                  )}
                </div>
              </div>

              {/* Related Items */}
              {relatedItems.length > 0 && (
                <div className="surface-card rounded-3xl p-5 space-y-3">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-[var(--accent-primary)]" />
                    <h3 className="text-sm font-semibold text-[var(--text-heading)]">
                      Related by subject & keywords
                    </h3>
                  </div>
                  <div className="divide-y divide-[var(--border-hairline)]">
                    {relatedItems.map((rel) => (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => setSelectedId(rel.id)}
                        className="w-full text-left py-2.5 flex items-center justify-between gap-3 hover:text-[var(--accent-primary)] cursor-pointer"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-[var(--text-heading)] truncate">{rel.title}</p>
                          <p className="text-[11px] text-[var(--text-muted)] truncate">
                            {rel.subject || rel.category}
                            {rel.publicationYear ? ` · ${rel.publicationYear}` : ''}
                          </p>
                        </div>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0 text-[var(--accent-primary)]" />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          )}
        </div>
      )}
    </div>
  );
}
