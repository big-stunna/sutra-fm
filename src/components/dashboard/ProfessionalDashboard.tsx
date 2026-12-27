import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  FolderKanban,
  Globe,
  GraduationCap,
  Link2,
  Loader2,
  Lock,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { useDemoAuth } from '../../context/DemoAuthContext';
import { useToast } from '../../context/ToastContext';
import { KNOWLEDGE_CATEGORIES, type KnowledgeCategory } from '../../data/learningUniverse';
import {
  fetchMyAppeals,
  fetchMyVerificationRequests,
  fetchPublicationAnalytics,
  MIN_ANALYTICS_RESPONDENTS,
  submitModerationAppeal,
  submitVerificationRequest,
  USER_ROLE_LABELS,
  type ActivityVisibility,
  type AnalyticsSummary,
  type ModerationAppeal,
  type ProfileVisibility,
  type UserRole,
  type VerificationRequest,
} from '../../lib/academic';
import {
  addPublicationToCollection,
  buildCollectionShareUrl,
  createCollection,
  deleteCollection,
  removePublicationFromCollection,
  reorderCollectionItems,
  updateCollection,
  type PublicationVisibility,
  type SocialCollection,
} from '../../lib/social';
import { Button } from '../Button';
import { ClassroomsView } from './ClassroomsView';
import { ResearchView } from './ResearchView';

type StudioTab = 'overview' | 'publications' | 'research' | 'courses' | 'classrooms' | 'analytics' | 'profile';

interface ProfessionalDashboardProps {
  onOpenPublish: (title?: string, expId?: string) => void;
  onOpenCreate: () => void;
}

const COVER_ACCENTS = ['#3478F6', '#3A9D78', '#6B5CE7', '#D97706', '#17345F'];

export function ProfessionalDashboard({ onOpenPublish, onOpenCreate }: ProfessionalDashboardProps) {
  const { user, isSignedIn, isSupabaseEnabled, updateProfile } = useDemoAuth();
  const { myPublications, remoteCollections, refreshCommunity } = useCommunity();
  const { showToast } = useToast();

  const [tab, setTab] = useState<StudioTab>('overview');
  const canUseLive = isSupabaseEnabled && isSignedIn && !user.isDemo && Boolean(user.id);

  // Analytics
  const [analytics, setAnalytics] = useState<AnalyticsSummary | null>(null);
  const [analyticsLoading, setAnalyticsLoading] = useState(false);

  // Courses (ordered collections)
  const myCourses = remoteCollections.filter((c) => c.ownerId === user.id);
  const [courseOpen, setCourseOpen] = useState(false);
  const [cTitle, setCTitle] = useState('');
  const [cDesc, setCDesc] = useState('');
  const [cCat, setCCat] = useState<KnowledgeCategory>('Science & Technology');
  const [cVis, setCVis] = useState<PublicationVisibility>('public');
  const [cVariant, setCVariant] = useState<SocialCollection['coverVariant']>('editorial');
  const [cAccent, setCAccent] = useState(COVER_ACCENTS[0]);
  const [savingCourse, setSavingCourse] = useState(false);
  const [copiedCourseId, setCopiedCourseId] = useState<string | null>(null);

  // Profile + Verification + Appeals
  const [role, setRole] = useState<UserRole>(user.role ?? 'learner');
  const [designation, setDesignation] = useState(user.designation ?? '');
  const [institution, setInstitution] = useState(user.institution ?? '');
  const [department, setDepartment] = useState(user.department ?? '');
  const [specialisation, setSpecialisation] = useState(user.specialisation ?? '');
  const [profileVis, setProfileVis] = useState<ProfileVisibility>(user.profileVisibility ?? 'public');
  const [activityVis, setActivityVis] = useState<ActivityVisibility>(user.activityVisibility ?? 'public');
  const [savingProf, setSavingProf] = useState(false);

  const [verifRequests, setVerifRequests] = useState<VerificationRequest[]>([]);
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [verifNote, setVerifNote] = useState('');
  const [submittingVerif, setSubmittingVerif] = useState(false);

  const [appeals, setAppeals] = useState<ModerationAppeal[]>([]);
  const [appealTarget, setAppealTarget] = useState<{ type: 'account_suspension' | 'publication_removal'; id: string; label: string } | null>(null);
  const [appealReason, setAppealReason] = useState('');
  const [submittingAppeal, setSubmittingAppeal] = useState(false);

  useEffect(() => {
    setRole(user.role ?? 'learner');
    setDesignation(user.designation ?? '');
    setInstitution(user.institution ?? '');
    setDepartment(user.department ?? '');
    setSpecialisation(user.specialisation ?? '');
    setProfileVis(user.profileVisibility ?? 'public');
    setActivityVis(user.activityVisibility ?? 'public');
  }, [user]);

  const loadAnalytics = useCallback(async () => {
    if (!canUseLive) return;
    setAnalyticsLoading(true);
    try {
      const data = await fetchPublicationAnalytics();
      setAnalytics(data);
    } catch {
      setAnalytics(null);
    } finally {
      setAnalyticsLoading(false);
    }
  }, [canUseLive]);

  const loadVerifAndAppeals = useCallback(async () => {
    if (!canUseLive || !user.id) return;
    const [reqs, aps] = await Promise.all([
      fetchMyVerificationRequests(user.id),
      fetchMyAppeals(user.id),
    ]);
    setVerifRequests(reqs);
    setAppeals(aps);
  }, [canUseLive, user.id]);

  useEffect(() => {
    if (tab === 'analytics' || tab === 'overview') void loadAnalytics();
    if (tab === 'profile' || tab === 'publications' || tab === 'overview') void loadVerifAndAppeals();
  }, [tab, loadAnalytics, loadVerifAndAppeals]);

  const handleSaveProf = async () => {
    setSavingProf(true);
    try {
      await updateProfile({
        role,
        designation,
        institution,
        department,
        specialisation,
        profileVisibility: profileVis,
        activityVisibility: activityVis,
      });
      showToast('Professional profile saved.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not save profile.', 'info');
    } finally {
      setSavingProf(false);
    }
  };

  const handleSubmitVerification = async () => {
    if (!canUseLive || !user.id) return;
    if (!evidenceUrl.trim() && !verifNote.trim()) {
      showToast('Provide an institutional profile link or verification note.', 'info');
      return;
    }
    setSubmittingVerif(true);
    try {
      await submitVerificationRequest({
        userId: user.id,
        requestedRole: role,
        designation,
        institution,
        department,
        evidenceUrl,
        note: verifNote,
      });
      setEvidenceUrl('');
      setVerifNote('');
      await loadVerifAndAppeals();
      showToast('Verification request submitted for moderator review.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not submit verification request.', 'info');
    } finally {
      setSubmittingVerif(false);
    }
  };

  const handleCreateCourse = async () => {
    if (!canUseLive || !user.id || cTitle.trim().length < 2) return;
    setSavingCourse(true);
    try {
      await createCollection(user.id, {
        title: cTitle,
        description: cDesc,
        category: cCat,
        visibility: cVis,
        coverVariant: cVariant,
        coverAccent: cAccent,
      });
      setCTitle('');
      setCDesc('');
      setCourseOpen(false);
      await refreshCommunity();
      showToast('Course collection created.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not create course.', 'info');
    } finally {
      setSavingCourse(false);
    }
  };

  const handleMoveItem = async (course: SocialCollection, idx: number, dir: -1 | 1) => {
    const targetIdx = idx + dir;
    if (targetIdx < 0 || targetIdx >= course.items.length) return;
    const ids = course.items.map((i) => i.publicationId);
    const [moved] = ids.splice(idx, 1);
    ids.splice(targetIdx, 0, moved);
    try {
      await reorderCollectionItems(course.id, ids);
      await refreshCommunity();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not reorder items.', 'info');
    }
  };

  const handleSubmitAppeal = async () => {
    if (!canUseLive || !user.id || !appealTarget || appealReason.trim().length < 10) return;
    setSubmittingAppeal(true);
    try {
      await submitModerationAppeal({
        userId: user.id,
        targetType: appealTarget.type,
        targetId: appealTarget.id,
        reason: appealReason,
      });
      setAppealTarget(null);
      setAppealReason('');
      await loadVerifAndAppeals();
      showToast('Appeal submitted to moderators.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not submit appeal.', 'info');
    } finally {
      setSubmittingAppeal(false);
    }
  };

  const researchPubs = myPublications.filter((p) => p.contentType === 'Research Paper');

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1.5">Professional studio</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)]">
            Academic & Creator Studio
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Manage your publications, research briefings, ordered courses, classrooms, analytics, and academic profile.
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {user.username && isSupabaseEnabled && (
            <Link to={`/u/${encodeURIComponent(user.username)}`}>
              <Button variant="secondary" size="sm">
                <ExternalLink className="w-3.5 h-3.5" />
                Public profile
              </Button>
            </Link>
          )}
          <Button size="sm" onClick={() => onOpenPublish()}>
            Publish lesson
          </Button>
        </div>
      </div>

      {user.suspendedAt && (
        <div className="rounded-2xl surface-secondary border border-red-500/45 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-red-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-sm font-semibold text-[var(--text-heading)]">Your account is currently suspended</p>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                {user.suspendedReason || 'Publishing, commenting, and classroom actions are paused.'}
              </p>
            </div>
          </div>
          {canUseLive && (
            <Button
              size="sm"
              variant="secondary"
              onClick={() =>
                setAppealTarget({
                  type: 'account_suspension',
                  id: user.id!,
                  label: 'Account suspension appeal',
                })
              }
            >
              Submit appeal
            </Button>
          )}
        </div>
      )}

      {/* Sub-navigation */}
      <div className="inline-flex flex-wrap items-center gap-1 p-1 surface-card rounded-xl">
        {[
          { id: 'overview' as const, label: 'Overview' },
          { id: 'publications' as const, label: `Publications (${myPublications.length})` },
          { id: 'research' as const, label: `Research (${researchPubs.length})` },
          { id: 'courses' as const, label: `Courses (${myCourses.length})` },
          { id: 'classrooms' as const, label: 'Classrooms' },
          { id: 'analytics' as const, label: 'Analytics' },
          { id: 'profile' as const, label: 'Profile & Verification' },
        ].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setTab(item.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
              tab === item.id
                ? 'bg-[var(--bg-surface-secondary)] text-[var(--text-heading)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="surface-card rounded-2xl p-5 soft-elevation">
              <p className="text-xs text-[var(--text-muted)]">Role & status</p>
              <p className="mt-1 font-editorial text-xl font-semibold text-[var(--text-heading)]">
                {USER_ROLE_LABELS[user.role ?? 'learner']}
              </p>
              <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                {user.verified ? 'Moderator-verified' : user.institution ? 'Self-reported affiliation' : 'Unverified'}
              </p>
            </div>
            <div className="surface-card rounded-2xl p-5 soft-elevation">
              <p className="text-xs text-[var(--text-muted)]">Publications</p>
              <p className="mt-1 font-mono font-tabular text-2xl font-semibold text-[var(--text-heading)]">
                {myPublications.length}
              </p>
            </div>
            <div className="surface-card rounded-2xl p-5 soft-elevation">
              <p className="text-xs text-[var(--text-muted)]">Courses</p>
              <p className="mt-1 font-mono font-tabular text-2xl font-semibold text-[var(--text-heading)]">
                {myCourses.length}
              </p>
            </div>
            <div className="surface-card rounded-2xl p-5 soft-elevation">
              <p className="text-xs text-[var(--text-muted)]">Total views</p>
              <p className="mt-1 font-mono font-tabular text-2xl font-semibold text-[var(--text-heading)]">
                {canUseLive ? (analytics?.totals.views ?? 0) : '—'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => setTab('courses')}
              className="text-left surface-card hover:border-[var(--accent-primary)] rounded-2xl p-5 cursor-pointer space-y-1.5"
            >
              <FolderKanban className="w-5 h-5 text-[var(--accent-primary)]" />
              <p className="font-semibold text-sm text-[var(--text-heading)]">Build an ordered course</p>
              <p className="text-xs text-[var(--text-muted)]">Group lessons into a sequenced syllabus with a share URL.</p>
            </button>
            <button
              type="button"
              onClick={() => setTab('classrooms')}
              className="text-left surface-card hover:border-[var(--accent-primary)] rounded-2xl p-5 cursor-pointer space-y-1.5"
            >
              <GraduationCap className="w-5 h-5 text-[var(--accent-primary)]" />
              <p className="font-semibold text-sm text-[var(--text-heading)]">Manage classrooms</p>
              <p className="text-xs text-[var(--text-muted)]">Post assignments and review student quiz completion.</p>
            </button>
            <button
              type="button"
              onClick={() => setTab('profile')}
              className="text-left surface-card hover:border-[var(--accent-primary)] rounded-2xl p-5 cursor-pointer space-y-1.5"
            >
              <ShieldCheck className="w-5 h-5 text-[var(--accent-primary)]" />
              <p className="font-semibold text-sm text-[var(--text-heading)]">Academic profile & badge</p>
              <p className="text-xs text-[var(--text-muted)]">Set your designation, institution, and request verification.</p>
            </button>
          </div>
        </div>
      )}

      {/* PUBLICATIONS */}
      {tab === 'publications' && (
        <div className="space-y-4">
          {!canUseLive ? (
            <div className="surface-card rounded-3xl p-8 text-center text-sm text-[var(--text-muted)]">
              Sign in with a synced Supabase account to manage your published lessons.
            </div>
          ) : myPublications.length === 0 ? (
            <div className="surface-card rounded-3xl p-10 text-center space-y-3">
              <BookOpen className="w-6 h-6 text-[var(--text-muted)] mx-auto" />
              <p className="font-editorial text-xl text-[var(--text-heading)]">No publications yet</p>
              <Button size="sm" onClick={() => onOpenPublish()}>Publish a lesson</Button>
            </div>
          ) : (
            myPublications.map((pub) => (
              <article key={pub.id} className="surface-card rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                      <span className="font-medium text-[var(--accent-primary)]">{pub.contentType}</span>
                      <span>·</span>
                      <span>{pub.category}</span>
                      <span>·</span>
                      <span>{pub.language}</span>
                      <span>·</span>
                      <span className="capitalize">{pub.visibility}</span>
                    </div>
                    <Link to={`/p/${encodeURIComponent(pub.slug)}`} className="block mt-1">
                      <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)] hover:text-[var(--accent-primary)]">
                        {pub.title}
                      </h3>
                    </Link>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="secondary" size="sm" onClick={() => onOpenPublish(pub.title, pub.lessonId)}>
                      Edit
                    </Button>
                    <Link to={`/p/${encodeURIComponent(pub.slug)}`}>
                      <Button size="sm">Open</Button>
                    </Link>
                  </div>
                </div>

                {pub.removedAt && (
                  <div className="p-3 rounded-xl surface-secondary border border-red-500/40 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="text-red-500 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                      Removed by moderator: {pub.removedReason || 'Policy review'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setAppealTarget({
                          type: 'publication_removal',
                          id: pub.id,
                          label: `Appeal removal of “${pub.title}”`,
                        })
                      }
                      className="font-semibold text-[var(--accent-primary)] hover:underline cursor-pointer"
                    >
                      Appeal removal
                    </button>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      )}

      {/* RESEARCH */}
      {tab === 'research' && (
        <ResearchView onOpenCreateWithText={onOpenCreate} embedded />
      )}

      {/* COURSES (ORDERED COLLECTIONS) */}
      {tab === 'courses' && (
        <div className="space-y-5">
          {!canUseLive ? (
            <div className="surface-card rounded-3xl p-8 text-center text-sm text-[var(--text-muted)]">
              Sign in with a synced Supabase account to create and share ordered course collections.
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between gap-3">
                <p className="text-xs text-[var(--text-muted)]">
                  Courses are ordered collections with customizable cover, subject, visibility, and a share URL.
                </p>
                <Button size="sm" onClick={() => setCourseOpen((o) => !o)}>
                  <Plus className="w-3.5 h-3.5" />
                  New course
                </Button>
              </div>

              {courseOpen && (
                <div className="surface-card rounded-3xl p-6 soft-elevation space-y-4">
                  <h2 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">Create ordered course</h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={cTitle}
                      onChange={(e) => setCTitle(e.target.value)}
                      placeholder="Course title"
                      className="px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                    />
                    <select
                      value={cCat}
                      onChange={(e) => setCCat(e.target.value as KnowledgeCategory)}
                      className="px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                    >
                      {KNOWLEDGE_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                  <textarea
                    rows={2}
                    value={cDesc}
                    onChange={(e) => setCDesc(e.target.value)}
                    placeholder="Course syllabus summary..."
                    className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] resize-none"
                  />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <select
                      value={cVis}
                      onChange={(e) => setCVis(e.target.value as PublicationVisibility)}
                      aria-label="Course visibility"
                      className="px-3.5 py-2 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                    >
                      <option value="public">Public (listed)</option>
                      <option value="unlisted">Unlisted (link only)</option>
                      <option value="private">Private (only you)</option>
                    </select>
                    <select
                      value={cVariant}
                      onChange={(e) => setCVariant(e.target.value as SocialCollection['coverVariant'])}
                      aria-label="Cover style"
                      className="px-3.5 py-2 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                    >
                      <option value="editorial">Editorial cover</option>
                      <option value="paper">Research paper cover</option>
                      <option value="blueprint">Blueprint cover</option>
                    </select>
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-[var(--text-muted)]">Accent:</span>
                      {COVER_ACCENTS.map((hex) => (
                        <button
                          key={hex}
                          type="button"
                          onClick={() => setCAccent(hex)}
                          aria-label={`Accent ${hex}`}
                          className={`w-6 h-6 rounded-full cursor-pointer border-2 ${cAccent === hex ? 'border-[var(--text-heading)] scale-110' : 'border-transparent'}`}
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <div className="flex justify-end gap-2">
                    <Button variant="secondary" size="sm" onClick={() => setCourseOpen(false)}>Cancel</Button>
                    <Button size="sm" disabled={savingCourse || cTitle.trim().length < 2} onClick={() => void handleCreateCourse()}>
                      {savingCourse ? 'Creating…' : 'Create course'}
                    </Button>
                  </div>
                </div>
              )}

              {myCourses.length === 0 ? (
                <div className="surface-card rounded-3xl p-10 text-center text-sm text-[var(--text-muted)]">
                  No courses created yet.
                </div>
              ) : (
                <div className="space-y-4">
                  {myCourses.map((course) => {
                    const shareUrl = buildCollectionShareUrl(
                      typeof window !== 'undefined' ? window.location.origin : '',
                      course.slug,
                    );
                    return (
                      <article key={course.id} className="surface-card rounded-3xl p-6 soft-elevation space-y-4">
                        <div className="h-2 w-20 rounded-full" style={{ backgroundColor: course.coverAccent }} />
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)]">
                              <span className="font-medium text-[var(--accent-primary)]">{course.category}</span>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1 capitalize">
                                {course.visibility === 'private' ? <Lock className="w-3 h-3" /> : course.visibility === 'unlisted' ? <Link2 className="w-3 h-3" /> : <Globe className="w-3 h-3" />}
                                {course.visibility}
                              </span>
                            </div>
                            <Link to={`/c/${encodeURIComponent(course.slug)}`} className="block mt-1">
                              <h3 className="font-editorial text-2xl font-semibold text-[var(--text-heading)] hover:text-[var(--accent-primary)]">
                                {course.title}
                              </h3>
                            </Link>
                            {course.description && <p className="text-xs text-[var(--text-muted)] mt-1">{course.description}</p>}
                          </div>

                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              value={course.visibility}
                              aria-label={`Change visibility for ${course.title}`}
                              onChange={async (e) => {
                                await updateCollection(user.id!, course.id, {
                                  visibility: e.target.value as PublicationVisibility,
                                });
                                await refreshCommunity();
                                showToast('Course visibility updated.');
                              }}
                              className="px-2.5 py-1.5 text-xs rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                            >
                              <option value="public">Public</option>
                              <option value="unlisted">Unlisted</option>
                              <option value="private">Private</option>
                            </select>
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={async () => {
                                try {
                                  await navigator.clipboard.writeText(shareUrl);
                                  setCopiedCourseId(course.id);
                                  showToast('Course share link copied.');
                                  window.setTimeout(() => setCopiedCourseId(null), 1800);
                                } catch {
                                  showToast('Could not copy link.', 'info');
                                }
                              }}
                            >
                              {copiedCourseId === course.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                              Share
                            </Button>
                            <button
                              type="button"
                              onClick={async () => {
                                await deleteCollection(user.id!, course.id);
                                await refreshCommunity();
                                showToast('Course deleted.', 'info');
                              }}
                              aria-label={`Delete ${course.title}`}
                              className="p-2 rounded-lg text-[var(--text-muted)] hover:text-red-500 cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>

                        {myPublications.length > 0 && (
                          <div className="flex flex-wrap items-center gap-2">
                            <select
                              defaultValue=""
                              aria-label={`Add lesson to ${course.title}`}
                              onChange={async (e) => {
                                const pid = e.target.value;
                                if (!pid) return;
                                await addPublicationToCollection(course.id, pid, course.items.length);
                                e.target.value = '';
                                await refreshCommunity();
                                showToast('Lesson added to course.');
                              }}
                              className="px-3 py-1.5 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                            >
                              <option value="">+ Add one of your publications...</option>
                              {myPublications.map((p) => (
                                <option key={p.id} value={p.id}>{p.title}</option>
                              ))}
                            </select>
                          </div>
                        )}

                        {course.items.length > 0 && (
                          <ol className="divide-y divide-[var(--border-hairline)] border-t border-[var(--border-hairline)] pt-2">
                            {course.items.map((item, idx) => (
                              <li key={item.publicationId} className="py-2.5 flex items-center justify-between gap-3 text-xs">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <span className="font-mono text-[var(--text-muted)] w-5 shrink-0">0{idx + 1}</span>
                                  <Link
                                    to={`/p/${encodeURIComponent(item.slug)}`}
                                    className="font-medium text-[var(--text-heading)] hover:text-[var(--accent-primary)] truncate"
                                  >
                                    {item.title}
                                  </Link>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    disabled={idx === 0}
                                    onClick={() => void handleMoveItem(course, idx, -1)}
                                    aria-label={`Move ${item.title} up`}
                                    className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-heading)] disabled:opacity-35 cursor-pointer"
                                  >
                                    <ArrowUp className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    disabled={idx === course.items.length - 1}
                                    onClick={() => void handleMoveItem(course, idx, 1)}
                                    aria-label={`Move ${item.title} down`}
                                    className="p-1 rounded text-[var(--text-muted)] hover:text-[var(--text-heading)] disabled:opacity-35 cursor-pointer"
                                  >
                                    <ArrowDown className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await removePublicationFromCollection(course.id, item.publicationId);
                                      await refreshCommunity();
                                    }}
                                    aria-label={`Remove ${item.title}`}
                                    className="p-1 rounded text-[var(--text-muted)] hover:text-red-500 cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </li>
                            ))}
                          </ol>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* CLASSROOMS */}
      {tab === 'classrooms' && <ClassroomsView embedded />}

      {/* ANALYTICS */}
      {tab === 'analytics' && (
        <div className="space-y-5">
          {!canUseLive ? (
            <div className="surface-card rounded-3xl p-8 text-center space-y-2">
              <BarChart3 className="w-7 h-7 text-[var(--accent-primary)] mx-auto" />
              <p className="font-editorial text-xl text-[var(--text-heading)]">Analytics require a signed-in account</p>
              <p className="text-xs text-[var(--text-muted)]">
                Aggregate publication analytics are available when connected to Supabase.
              </p>
            </div>
          ) : analyticsLoading ? (
            <div className="surface-card rounded-3xl p-10 text-center">
              <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-primary)] mx-auto" />
            </div>
          ) : (
            <>
              <div className="rounded-2xl surface-secondary px-4 py-3 text-xs text-[var(--text-muted)]">
                Aggregates only — individual listener and quiz identities are never shown. Averages (completion rate and average quiz score) are hidden whenever fewer than {MIN_ANALYTICS_RESPONDENTS} people participated.
              </div>

              <div className="surface-card rounded-3xl p-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5 soft-elevation">
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Views</p>
                  <p className="mt-1 font-mono font-tabular text-2xl font-semibold text-[var(--text-heading)]">
                    {analytics?.totals.views ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Unique listeners</p>
                  <p className="mt-1 font-mono font-tabular text-2xl font-semibold text-[var(--text-heading)]">
                    {analytics?.totals.uniqueListeners ?? 0}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Completions</p>
                  <p className="mt-1 font-mono font-tabular text-2xl font-semibold text-[var(--text-heading)]">
                    {analytics?.totals.completions ?? 0}
                    {analytics?.totals.completionRate !== null && analytics?.totals.completionRate !== undefined
                      ? ` (${analytics.totals.completionRate}%)`
                      : ''}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Quiz attempts</p>
                  <p className="mt-1 font-mono font-tabular text-2xl font-semibold text-[var(--text-heading)]">
                    {analytics?.totals.quizAttempts ?? 0}
                  </p>
                </div>
                {analytics?.totals.averageScore !== null && analytics?.totals.averageScore !== undefined && (
                  <div>
                    <p className="text-xs text-[var(--text-muted)]">Avg quiz score</p>
                    <p className="mt-1 font-mono font-tabular text-2xl font-semibold text-[var(--accent-success)]">
                      {analytics.totals.averageScore}%
                    </p>
                  </div>
                )}
                <div>
                  <p className="text-xs text-[var(--text-muted)]">Saves · Shares</p>
                  <p className="mt-1 font-mono font-tabular text-2xl font-semibold text-[var(--text-heading)]">
                    {analytics?.totals.saves ?? 0} · {analytics?.totals.shares ?? 0}
                  </p>
                </div>
              </div>

              {(analytics?.publications.length ?? 0) > 0 && (
                <div className="surface-card rounded-3xl p-6 overflow-x-auto soft-elevation">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                        <th className="py-2.5 pr-4 font-medium">Publication</th>
                        <th className="py-2.5 px-2 font-medium">Views</th>
                        <th className="py-2.5 px-2 font-medium">Listeners</th>
                        <th className="py-2.5 px-2 font-medium">Completion</th>
                        <th className="py-2.5 px-2 font-medium">Quizzes</th>
                        <th className="py-2.5 px-2 font-medium">Avg Score</th>
                        <th className="py-2.5 px-2 font-medium">Saves</th>
                        <th className="py-2.5 pl-2 font-medium">Shares</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {analytics!.publications.map((row) => (
                        <tr key={row.publicationId}>
                          <td className="py-3 pr-4 font-medium text-[var(--text-heading)]">
                            <Link to={`/p/${encodeURIComponent(row.slug)}`} className="hover:text-[var(--accent-primary)]">
                              {row.title}
                            </Link>
                          </td>
                          <td className="py-3 px-2 font-mono font-tabular">{row.views}</td>
                          <td className="py-3 px-2 font-mono font-tabular">{row.uniqueListeners}</td>
                          <td className="py-3 px-2 font-mono font-tabular">
                            {row.completions}
                            {row.completionRate !== null ? ` (${row.completionRate}%)` : ''}
                          </td>
                          <td className="py-3 px-2 font-mono font-tabular">{row.quizAttempts}</td>
                          <td className="py-3 px-2 font-mono font-tabular">
                            {row.averageScore !== null ? `${row.averageScore}%` : ''}
                          </td>
                          <td className="py-3 px-2 font-mono font-tabular">{row.saves}</td>
                          <td className="py-3 pl-2 font-mono font-tabular">{row.shares}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </>
          )}
        </div>
      )}

      {/* PROFILE & VERIFICATION */}
      {tab === 'profile' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 surface-card rounded-3xl p-6 space-y-5 soft-elevation">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">
                Academic & Professional Details
              </h2>
              {user.verified ? (
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--accent-success)]/15 text-[11px] font-semibold text-[var(--accent-success)]">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Verified
                </span>
              ) : (
                <span className="text-xs text-[var(--text-muted)]">Self-reported until verified</span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="studio-role" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                  Role
                </label>
                <select
                  id="studio-role"
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRole)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                >
                  <option value="student">Student</option>
                  <option value="learner">Learner</option>
                  <option value="professor">Professor</option>
                  <option value="researcher">Researcher</option>
                </select>
              </div>
              <div>
                <label htmlFor="studio-desig" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                  Designation
                </label>
                <input
                  id="studio-desig"
                  type="text"
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="e.g., Assistant Professor"
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                />
              </div>
              <div>
                <label htmlFor="studio-inst" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                  Institution
                </label>
                <input
                  id="studio-inst"
                  type="text"
                  value={institution}
                  onChange={(e) => setInstitution(e.target.value)}
                  placeholder="University or institute"
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                />
              </div>
              <div>
                <label htmlFor="studio-dept" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                  Department
                </label>
                <input
                  id="studio-dept"
                  type="text"
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g., Computer Science"
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="studio-spec" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                Specialisation
              </label>
              <input
                id="studio-spec"
                type="text"
                value={specialisation}
                onChange={(e) => setSpecialisation(e.target.value)}
                placeholder="e.g., Distributed Systems, Cognitive Memory"
                className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-hairline)]">
              <div>
                <label htmlFor="studio-prof-vis" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                  Profile visibility
                </label>
                <select
                  id="studio-prof-vis"
                  value={profileVis}
                  onChange={(e) => setProfileVis(e.target.value as ProfileVisibility)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                >
                  <option value="public">Public (anyone)</option>
                  <option value="members">Signed-in members only</option>
                  <option value="private">Private (only you)</option>
                </select>
              </div>
              <div>
                <label htmlFor="studio-act-vis" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                  Learning-activity visibility
                </label>
                <select
                  id="studio-act-vis"
                  value={activityVis}
                  onChange={(e) => setActivityVis(e.target.value as ActivityVisibility)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                >
                  <option value="public">Public</option>
                  <option value="followers">Followers only</option>
                  <option value="private">Private</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <Button size="sm" disabled={savingProf} onClick={() => void handleSaveProf()}>
                {savingProf ? 'Saving…' : 'Save profile'}
              </Button>
            </div>
          </div>

          {/* Verification Request */}
          <aside className="lg:col-span-5 surface-card rounded-3xl p-6 space-y-4 soft-elevation">
            <h2 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">
              Request Educator / Researcher Verification
            </h2>
            <p className="text-xs text-[var(--text-muted)] leading-relaxed">
              Verified badges are granted only after a moderator reviews your academic or institutional evidence.
            </p>

            {!canUseLive ? (
              <p className="text-xs text-[var(--text-muted)]">
                Sign in with Supabase to submit a verification request.
              </p>
            ) : user.verified ? (
              <div className="p-4 rounded-2xl surface-secondary flex items-center gap-2.5 text-xs font-medium text-[var(--accent-success)]">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                Your profile is verified.
              </div>
            ) : (
              <>
                <input
                  type="url"
                  value={evidenceUrl}
                  onChange={(e) => setEvidenceUrl(e.target.value)}
                  placeholder="Faculty page, ORCID, or institutional link (https://...)"
                  aria-label="Evidence link"
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                />
                <textarea
                  rows={3}
                  value={verifNote}
                  onChange={(e) => setVerifNote(e.target.value)}
                  placeholder="Add context for the moderator (department email domain, position, courses taught)..."
                  aria-label="Verification note"
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] resize-none"
                />
                <div className="flex justify-end">
                  <Button size="sm" disabled={submittingVerif} onClick={() => void handleSubmitVerification()}>
                    {submittingVerif ? 'Submitting…' : 'Submit request'}
                  </Button>
                </div>

                {verifRequests.length > 0 && (
                  <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
                    <p className="text-xs font-semibold text-[var(--text-heading)]">Your requests</p>
                    {verifRequests.map((req) => (
                      <div key={req.id} className="p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-xs space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-[var(--text-heading)] capitalize">{req.requestedRole}</span>
                          <span className="capitalize font-medium text-[var(--accent-primary)]">{req.status}</span>
                        </div>
                        {req.reviewerNote && <p className="text-[var(--text-muted)]">Note: {req.reviewerNote}</p>}
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}

            {appeals.length > 0 && (
              <div className="pt-3 border-t border-[var(--border-hairline)] space-y-2">
                <p className="text-xs font-semibold text-[var(--text-heading)]">Your appeals</p>
                {appeals.map((ap) => (
                  <div key={ap.id} className="p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-medium text-[var(--text-heading)]">
                        {ap.targetType === 'account_suspension' ? 'Account suspension' : 'Publication removal'}
                      </span>
                      <span className="capitalize text-[var(--accent-primary)] font-medium">{ap.status}</span>
                    </div>
                    {ap.moderatorNote && <p className="text-[var(--text-muted)]">Moderator: {ap.moderatorNote}</p>}
                  </div>
                ))}
              </div>
            )}
          </aside>
        </div>
      )}

      {/* Appeal modal */}
      {appealTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-[2px]" role="dialog" aria-modal="true">
          <div className="w-full max-w-md surface-card rounded-3xl p-6 soft-elevation-lg space-y-4">
            <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">{appealTarget.label}</h3>
            <textarea
              rows={4}
              value={appealReason}
              onChange={(e) => setAppealReason(e.target.value)}
              placeholder="Explain clearly why this action should be reviewed or reversed (at least 10 characters)..."
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] resize-none"
            />
            <div className="flex justify-end gap-2">
              <Button variant="secondary" size="sm" onClick={() => setAppealTarget(null)}>Cancel</Button>
              <Button
                size="sm"
                disabled={submittingAppeal || appealReason.trim().length < 10}
                onClick={() => void handleSubmitAppeal()}
              >
                {submittingAppeal ? 'Submitting…' : 'Submit appeal'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
