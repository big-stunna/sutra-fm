import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  GraduationCap,
  KeyRound,
  Loader2,
  LogOut,
  Plus,
  Users,
} from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { useDemoAuth } from '../../context/DemoAuthContext';
import { useToast } from '../../context/ToastContext';
import { KNOWLEDGE_CATEGORIES, type KnowledgeCategory } from '../../data/learningUniverse';
import {
  addClassroomResource,
  createClassroom,
  createClassroomAssignment,
  fetchClassroomOverview,
  fetchMyClassrooms,
  joinClassroomByCode,
  leaveClassroom,
  previewClassroomByCode,
  submitClassroomAssignment,
  type ClassroomOverview,
  type ClassroomPreview,
  type ClassroomSummary,
} from '../../lib/academic';
import { Button } from '../Button';

export function ClassroomsView({ embedded = false }: { embedded?: boolean }) {
  const { user, isSignedIn, isSupabaseEnabled } = useDemoAuth();
  const { myPublications, remotePublications } = useCommunity();
  const { showToast } = useToast();

  const canUseLive = isSupabaseEnabled && isSignedIn && !user.isDemo && Boolean(user.id);

  const [loading, setLoading] = useState(false);
  const [classrooms, setClassrooms] = useState<ClassroomSummary[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [overview, setOverview] = useState<ClassroomOverview | null>(null);
  const [loadingOverview, setLoadingOverview] = useState(false);

  // Create classroom
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [newSubject, setNewSubject] = useState<KnowledgeCategory>('Science & Technology');
  const [creating, setCreating] = useState(false);

  // Join by code
  const [joinCodeInput, setJoinCodeInput] = useState('');
  const [preview, setPreview] = useState<ClassroomPreview | null>(null);
  const [previewLoading, setPreviewLoading] = useState(false);
  const [joinConsent, setJoinConsent] = useState(false);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState('');

  // Inside classroom tabs
  const [detailTab, setDetailTab] = useState<'assignments' | 'resources' | 'progress'>('assignments');
  const [copiedCode, setCopiedCode] = useState(false);

  // Add resource form
  const [resTitle, setResTitle] = useState('');
  const [resPubId, setResPubId] = useState('');
  const [resUrl, setResUrl] = useState('');
  const [resNote, setResNote] = useState('');
  const [addingRes, setAddingRes] = useState(false);

  // Create assignment form
  const [assignTitle, setAssignTitle] = useState('');
  const [assignPubId, setAssignPubId] = useState('');
  const [assignDue, setAssignDue] = useState('');
  const [assignInstructions, setAssignInstructions] = useState('');
  const [assignHasQuiz, setAssignHasQuiz] = useState(true);
  const [addingAssign, setAddingAssign] = useState(false);

  // Student quick submission modal/inline state
  const [submittingAssignId, setSubmittingAssignId] = useState<string | null>(null);
  const [subQuizScore, setSubQuizScore] = useState('3');
  const [subNote, setSubNote] = useState('');

  const availablePubs = myPublications.length > 0 ? myPublications : remotePublications;

  const loadList = useCallback(async () => {
    if (!canUseLive || !user.id) return;
    setLoading(true);
    try {
      const list = await fetchMyClassrooms(user.id);
      setClassrooms(list);
    } finally {
      setLoading(false);
    }
  }, [canUseLive, user.id]);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const loadOverview = useCallback(async (classroomId: string) => {
    setLoadingOverview(true);
    try {
      const data = await fetchClassroomOverview(classroomId);
      setOverview(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load classroom.', 'info');
    } finally {
      setLoadingOverview(false);
    }
  }, [showToast]);

  useEffect(() => {
    if (selectedId) {
      void loadOverview(selectedId);
    } else {
      setOverview(null);
    }
  }, [selectedId, loadOverview]);

  const handleCreateClassroom = async () => {
    if (!canUseLive || !user.id || newTitle.trim().length < 2) return;
    setCreating(true);
    try {
      const created = await createClassroom(user.id, {
        title: newTitle,
        description: newDesc,
        subject: newSubject,
      });
      setNewTitle('');
      setNewDesc('');
      setCreateOpen(false);
      await loadList();
      setSelectedId(created.id);
      showToast(`Classroom “${created.title}” created.`);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not create classroom.', 'info');
    } finally {
      setCreating(false);
    }
  };

  const handleLookupCode = async () => {
    if (!joinCodeInput.trim()) return;
    setPreviewLoading(true);
    setJoinError('');
    setPreview(null);
    setJoinConsent(false);
    try {
      const found = await previewClassroomByCode(joinCodeInput);
      if (!found) {
        setJoinError('No active classroom matched that code.');
      } else {
        setPreview(found);
      }
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Could not look up code.');
    } finally {
      setPreviewLoading(false);
    }
  };

  const handleJoin = async () => {
    if (!preview || !joinConsent) return;
    setJoining(true);
    setJoinError('');
    try {
      const joined = await joinClassroomByCode(joinCodeInput, true);
      setPreview(null);
      setJoinCodeInput('');
      setJoinConsent(false);
      await loadList();
      setSelectedId(joined.classroomId);
      showToast(`Joined “${joined.title}”.`);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Could not join classroom.');
    } finally {
      setJoining(false);
    }
  };

  const handleLeave = async () => {
    if (!overview || !user.id) return;
    try {
      await leaveClassroom(overview.id, user.id);
      setSelectedId(null);
      setOverview(null);
      await loadList();
      showToast(`Left “${overview.title}”.`, 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not leave classroom.', 'info');
    }
  };

  const handleAddResource = async () => {
    if (!overview || !user.id || !resTitle.trim()) return;
    setAddingRes(true);
    try {
      await addClassroomResource({
        classroomId: overview.id,
        addedBy: user.id,
        title: resTitle,
        publicationId: resPubId || null,
        externalUrl: resUrl,
        note: resNote,
      });
      setResTitle('');
      setResPubId('');
      setResUrl('');
      setResNote('');
      await loadOverview(overview.id);
      showToast('Resource added to classroom.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not add resource.', 'info');
    } finally {
      setAddingRes(false);
    }
  };

  const handleCreateAssignment = async () => {
    if (!overview || !assignTitle.trim()) return;
    setAddingAssign(true);
    try {
      await createClassroomAssignment({
        classroomId: overview.id,
        title: assignTitle,
        publicationId: assignPubId || null,
        instructions: assignInstructions,
        dueAt: assignDue ? new Date(assignDue).toISOString() : null,
        hasQuiz: assignHasQuiz,
      });
      setAssignTitle('');
      setAssignPubId('');
      setAssignDue('');
      setAssignInstructions('');
      await loadOverview(overview.id);
      showToast('Assignment posted.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not create assignment.', 'info');
    } finally {
      setAddingAssign(false);
    }
  };

  const handleSubmitAssignment = async (assignmentId: string, hasQuiz: boolean) => {
    if (!overview || !user.id) return;
    try {
      const parsedScore = hasQuiz ? Math.max(0, Math.min(3, Number(subQuizScore) || 0)) : null;
      await submitClassroomAssignment({
        assignmentId,
        studentId: user.id,
        status: 'completed',
        listenProgress: 100,
        quizScore: parsedScore,
        quizTotal: hasQuiz ? 3 : null,
        note: subNote,
      });
      setSubmittingAssignId(null);
      setSubNote('');
      await loadOverview(overview.id);
      showToast('Assignment completion recorded.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not submit assignment.', 'info');
    }
  };

  if (!canUseLive) {
    return (
      <div className="space-y-6">
        {!embedded && (
          <div>
            <p className="text-xs font-medium text-[var(--accent-primary)] mb-1.5">Academic spaces</p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)]">Classrooms</h1>
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">
              Create study cohorts, share resources, assign lessons, and review student progress.
            </p>
          </div>
        )}
        <div className="surface-card rounded-3xl p-8 sm:p-10 text-center space-y-4">
          <GraduationCap className="w-8 h-8 text-[var(--accent-primary)] mx-auto" />
          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
            Classrooms require a signed-in account
          </h2>
          <p className="text-sm text-[var(--text-muted)] max-w-lg mx-auto leading-relaxed">
            {isSupabaseEnabled
              ? 'Sign in or create an account to create a classroom or join one with a private invite code.'
              : 'Supabase is not configured in this local preview. Connect Supabase and sign in to use live classrooms, invite codes, and assignment tracking.'}
          </p>
          {isSupabaseEnabled && (
            <div className="flex justify-center gap-2.5 pt-1">
              <Link to="/signin"><Button variant="secondary" size="sm">Sign in</Button></Link>
              <Link to="/signup"><Button size="sm">Create account</Button></Link>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (selectedId && overview) {
    return (
      <div className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedId(null)}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            All classrooms
          </button>

          {!overview.isTeacher && (
            <Button variant="secondary" size="sm" onClick={() => void handleLeave()}>
              <LogOut className="w-3.5 h-3.5" />
              Leave classroom
            </Button>
          )}
        </div>

        <header className="surface-card rounded-3xl p-6 sm:p-7 soft-elevation space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--accent-primary)] font-medium mb-1">
                <span>{overview.subject}</span>
                <span>·</span>
                <span>{overview.isTeacher ? 'Instructor view' : 'Student view'}</span>
              </div>
              <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-heading)]">
                {overview.title}
              </h2>
              {overview.description && (
                <p className="mt-1.5 text-sm text-[var(--text-muted)]">{overview.description}</p>
              )}
              <p className="mt-2 text-xs text-[var(--text-muted)]">
                Teacher:{' '}
                <span className="font-medium text-[var(--text-heading)]">{overview.teacher.fullName}</span>
                {overview.teacher.institution ? ` · ${overview.teacher.institution}` : ''}
                {overview.teacher.verified ? ' · Verified' : overview.teacher.institution ? ' · Self-reported' : ''}
              </p>
            </div>

            {overview.isTeacher && overview.joinCode && (
              <div className="surface-secondary rounded-2xl p-3.5 flex items-center gap-3 shrink-0">
                <div>
                  <p className="text-[11px] text-[var(--text-muted)]">Private join code</p>
                  <p className="font-mono font-semibold text-base tracking-wider text-[var(--text-heading)]">
                    {overview.joinCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(overview.joinCode!);
                      setCopiedCode(true);
                      showToast('Join code copied.');
                      window.setTimeout(() => setCopiedCode(false), 1800);
                    } catch {
                      showToast('Could not copy code.', 'info');
                    }
                  }}
                  aria-label="Copy join code"
                  className="p-2 rounded-xl surface-card text-[var(--text-heading)] hover:text-[var(--accent-primary)] cursor-pointer"
                >
                  {copiedCode ? <Check className="w-4 h-4 text-[var(--accent-success)]" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            )}
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 p-1 surface-secondary rounded-xl">
            {[
              { id: 'assignments' as const, label: `Assignments (${overview.assignments.length})` },
              { id: 'resources' as const, label: `Resources (${overview.resources.length})` },
              {
                id: 'progress' as const,
                label: overview.isTeacher ? `Class Progress (${overview.roster.length})` : 'My Progress',
              },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setDetailTab(t.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
                  detailTab === t.id
                    ? 'surface-card text-[var(--text-heading)]'
                    : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </header>

        {loadingOverview ? (
          <div className="surface-card rounded-3xl p-10 text-center">
            <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-primary)] mx-auto" />
          </div>
        ) : detailTab === 'assignments' ? (
          <div className="space-y-5">
            {overview.isTeacher && (
              <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-4">
                <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">
                  New assignment
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={assignTitle}
                    onChange={(e) => setAssignTitle(e.target.value)}
                    placeholder="Assignment title"
                    aria-label="Assignment title"
                    className="px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                  />
                  <select
                    value={assignPubId}
                    onChange={(e) => setAssignPubId(e.target.value)}
                    aria-label="Linked publication"
                    className="px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                  >
                    <option value="">Select a publication (optional)</option>
                    {availablePubs.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="assign-due" className="block text-[11px] text-[var(--text-muted)] mb-1">
                      Due date (optional)
                    </label>
                    <input
                      id="assign-due"
                      type="date"
                      value={assignDue}
                      onChange={(e) => setAssignDue(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                    />
                  </div>
                  <div className="flex items-end pb-1">
                    <label className="inline-flex items-center gap-2 text-xs text-[var(--text-main)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={assignHasQuiz}
                        onChange={(e) => setAssignHasQuiz(e.target.checked)}
                        className="accent-[var(--accent-primary)] rounded"
                      />
                      Includes 3-question quiz check
                    </label>
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={assignInstructions}
                  onChange={(e) => setAssignInstructions(e.target.value)}
                  placeholder="Instructions for students..."
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] resize-none"
                />
                <div className="flex justify-end">
                  <Button size="sm" disabled={addingAssign || !assignTitle.trim()} onClick={() => void handleCreateAssignment()}>
                    <Plus className="w-3.5 h-3.5" />
                    {addingAssign ? 'Posting…' : 'Post assignment'}
                  </Button>
                </div>
              </div>
            )}

            {overview.assignments.length === 0 ? (
              <div className="surface-card rounded-3xl p-10 text-center text-sm text-[var(--text-muted)]">
                No assignments posted yet.
              </div>
            ) : (
              <div className="space-y-4">
                {overview.assignments.map((a) => {
                  const mySub = overview.submissions.find((s) => s.assignmentId === a.id && s.studentId === user.id);
                  return (
                    <article key={a.id} className="surface-card rounded-3xl p-6 space-y-3 soft-elevation">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--text-muted)] mb-1">
                            {a.hasQuiz && (
                              <span className="px-2 py-0.5 rounded-full surface-secondary text-[11px] font-medium text-[var(--accent-primary)]">
                                Quiz check
                              </span>
                            )}
                            {a.dueAt && (
                              <span className="inline-flex items-center gap-1">
                                <Calendar className="w-3.5 h-3.5" />
                                Due {new Date(a.dueAt).toLocaleDateString()}
                              </span>
                            )}
                          </div>
                          <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">{a.title}</h3>
                        </div>

                        {a.publicationSlug && (
                          <Link
                            to={`/p/${encodeURIComponent(a.publicationSlug)}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--accent-primary)] hover:underline shrink-0"
                          >
                            Open lesson
                            <ExternalLink className="w-3.5 h-3.5" />
                          </Link>
                        )}
                      </div>

                      {a.instructions && (
                        <p className="text-sm text-[var(--text-muted)] leading-relaxed">{a.instructions}</p>
                      )}

                      {!overview.isTeacher && (
                        <div className="pt-3 border-t border-[var(--border-hairline)] space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            {mySub ? (
                              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--accent-success)]">
                                <CheckCircle2 className="w-4 h-4" />
                                Completed · {mySub.quizScore !== null ? `Quiz ${mySub.quizScore}/${mySub.quizTotal ?? 3}` : 'Submitted'}
                              </span>
                            ) : (
                              <span className="text-[var(--text-muted)]">Not yet submitted</span>
                            )}

                            <Button
                              size="sm"
                              variant={mySub ? 'secondary' : 'primary'}
                              onClick={() => {
                                setSubmittingAssignId(submittingAssignId === a.id ? null : a.id);
                                setSubQuizScore(mySub?.quizScore !== null && mySub?.quizScore !== undefined ? String(mySub.quizScore) : '3');
                                setSubNote(mySub?.note ?? '');
                              }}
                            >
                              {mySub ? 'Update submission' : 'Submit completion'}
                            </Button>
                          </div>

                          {submittingAssignId === a.id && (
                            <div className="surface-secondary rounded-2xl p-4 space-y-3">
                              {a.hasQuiz && (
                                <div>
                                  <label htmlFor={`score-${a.id}`} className="block text-xs font-medium text-[var(--text-heading)] mb-1">
                                    Quiz score (out of 3)
                                  </label>
                                  <select
                                    id={`score-${a.id}`}
                                    value={subQuizScore}
                                    onChange={(e) => setSubQuizScore(e.target.value)}
                                    className="px-3 py-1.5 text-xs rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                                  >
                                    <option value="0">0 / 3</option>
                                    <option value="1">1 / 3</option>
                                    <option value="2">2 / 3</option>
                                    <option value="3">3 / 3</option>
                                  </select>
                                </div>
                              )}
                              <input
                                type="text"
                                value={subNote}
                                onChange={(e) => setSubNote(e.target.value)}
                                placeholder="Short reflection or note for your teacher (optional)"
                                className="w-full px-3 py-2 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                              />
                              <div className="flex justify-end gap-2">
                                <Button variant="secondary" size="sm" onClick={() => setSubmittingAssignId(null)}>
                                  Cancel
                                </Button>
                                <Button size="sm" onClick={() => void handleSubmitAssignment(a.id, a.hasQuiz)}>
                                  Save submission
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        ) : detailTab === 'resources' ? (
          <div className="space-y-5">
            {overview.isTeacher && (
              <div className="surface-card rounded-3xl p-5 sm:p-6 space-y-3">
                <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">Add study resource</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={resTitle}
                    onChange={(e) => setResTitle(e.target.value)}
                    placeholder="Resource title"
                    className="px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                  />
                  <select
                    value={resPubId}
                    onChange={(e) => setResPubId(e.target.value)}
                    className="px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                  >
                    <option value="">Attach publication (optional)</option>
                    {availablePubs.map((p) => (
                      <option key={p.id} value={p.id}>{p.title}</option>
                    ))}
                  </select>
                </div>
                <input
                  type="url"
                  value={resUrl}
                  onChange={(e) => setResUrl(e.target.value)}
                  placeholder="External reference link (optional, saved as link only)"
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                />
                <input
                  type="text"
                  value={resNote}
                  onChange={(e) => setResNote(e.target.value)}
                  placeholder="Guidance or reading note (optional)"
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                />
                <div className="flex justify-end">
                  <Button size="sm" disabled={addingRes || !resTitle.trim()} onClick={() => void handleAddResource()}>
                    <Plus className="w-3.5 h-3.5" />
                    {addingRes ? 'Adding…' : 'Add resource'}
                  </Button>
                </div>
              </div>
            )}

            {overview.resources.length === 0 ? (
              <div className="surface-card rounded-3xl p-10 text-center text-sm text-[var(--text-muted)]">
                No classroom resources added yet.
              </div>
            ) : (
              <div className="space-y-3">
                {overview.resources.map((r) => (
                  <div key={r.id} className="surface-card rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <h4 className="font-semibold text-sm text-[var(--text-heading)]">{r.title}</h4>
                      {r.note && <p className="text-xs text-[var(--text-muted)] mt-0.5">{r.note}</p>}
                    </div>
                    <div className="flex items-center gap-3 shrink-0 text-xs">
                      {r.publicationSlug && (
                        <Link
                          to={`/p/${encodeURIComponent(r.publicationSlug)}`}
                          className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)] hover:underline"
                        >
                          Open lesson
                          <ExternalLink className="w-3.5 h-3.5" />
                        </Link>
                      )}
                      {r.externalUrl && (
                        <a
                          href={r.externalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-[var(--text-heading)] hover:text-[var(--accent-primary)]"
                        >
                          Reference link
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="surface-card rounded-3xl p-6 space-y-4">
            <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">
              {overview.isTeacher ? 'Class progress' : 'Your assignment progress'}
            </h3>
            {overview.isTeacher ? (
              overview.roster.length === 0 ? (
                <p className="text-sm text-[var(--text-muted)]">
                  No students have joined yet. Share the private join code <span className="font-mono font-semibold text-[var(--text-heading)]">{overview.joinCode}</span> with your class.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-[var(--border-hairline)] text-[var(--text-muted)]">
                        <th className="py-2.5 pr-4 font-medium">Student</th>
                        <th className="py-2.5 px-3 font-medium">Completed</th>
                        <th className="py-2.5 pl-3 font-medium">Recent scores</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-hairline)]">
                      {overview.roster.map((student) => {
                        const subs = overview.submissions.filter((s) => s.studentId === student.userId);
                        const completedCnt = subs.filter((s) => s.status === 'completed').length;
                        return (
                          <tr key={student.userId}>
                            <td className="py-3 pr-4">
                              <p className="font-medium text-[var(--text-heading)]">{student.fullName}</p>
                              {student.username && (
                                <p className="font-mono text-[11px] text-[var(--text-muted)]">@{student.username}</p>
                              )}
                            </td>
                            <td className="py-3 px-3 font-mono font-tabular text-[var(--text-heading)]">
                              {completedCnt} / {overview.assignments.length}
                            </td>
                            <td className="py-3 pl-3 text-[var(--text-muted)]">
                              {subs.length === 0
                                ? 'No submissions yet'
                                : subs
                                    .map((s) =>
                                      s.quizScore !== null ? `${s.quizScore}/${s.quizTotal ?? 3}` : 'Done',
                                    )
                                    .join(', ')}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )
            ) : (
              <div className="space-y-2.5 text-xs">
                {overview.assignments.map((a) => {
                  const sub = overview.submissions.find((s) => s.assignmentId === a.id && s.studentId === user.id);
                  return (
                    <div key={a.id} className="p-3.5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] flex items-center justify-between gap-3">
                      <span className="font-medium text-[var(--text-heading)]">{a.title}</span>
                      <span className={sub ? 'text-[var(--accent-success)] font-medium' : 'text-[var(--text-muted)]'}>
                        {sub
                          ? sub.quizScore !== null
                            ? `Completed · ${sub.quizScore}/${sub.quizTotal ?? 3}`
                            : 'Completed'
                          : 'Pending'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {!embedded && (
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
          <div>
            <p className="text-xs font-medium text-[var(--accent-primary)] mb-1.5">Academic spaces</p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)]">Classrooms</h1>
            <p className="mt-1.5 text-sm text-[var(--text-muted)]">
              Create study cohorts with private join codes, assign lessons, and track assignment completion.
            </p>
          </div>
          <Button size="sm" onClick={() => setCreateOpen((o) => !o)}>
            <Plus className="w-4 h-4" />
            Create classroom
          </Button>
        </div>
      )}

      {embedded && (
        <div className="flex justify-end">
          <Button size="sm" onClick={() => setCreateOpen((o) => !o)}>
            <Plus className="w-4 h-4" />
            Create classroom
          </Button>
        </div>
      )}

      {createOpen && (
        <div className="surface-card rounded-3xl p-6 soft-elevation space-y-4">
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">Create a classroom</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="e.g., CS 302 — Operating Systems"
              className="px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
            />
            <select
              value={newSubject}
              onChange={(e) => setNewSubject(e.target.value as KnowledgeCategory)}
              className="px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
            >
              {KNOWLEDGE_CATEGORIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <textarea
            rows={2}
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
            placeholder="Course overview or semester notes..."
            className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] resize-none"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button size="sm" disabled={creating || newTitle.trim().length < 2} onClick={() => void handleCreateClassroom()}>
              {creating ? 'Creating…' : 'Create'}
            </Button>
          </div>
        </div>
      )}

      {/* Join by invite code */}
      <section className="surface-card rounded-3xl p-6 soft-elevation space-y-4">
        <div className="flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-[var(--accent-primary)]" />
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">Join a classroom by code</h2>
        </div>
        <p className="text-xs text-[var(--text-muted)]">
          Classroom codes are private and never listed publicly. Enter the 8-character code shared by your teacher.
        </p>
        <div className="flex flex-col sm:flex-row gap-2.5 max-w-md">
          <input
            type="text"
            value={joinCodeInput}
            onChange={(e) => setJoinCodeInput(e.target.value.toUpperCase())}
            placeholder="Enter join code (e.g., K7M2P9QX)"
            aria-label="Classroom join code"
            className="flex-1 px-3.5 py-2 text-sm font-mono uppercase rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
          />
          <Button size="sm" disabled={previewLoading || !joinCodeInput.trim()} onClick={() => void handleLookupCode()}>
            {previewLoading ? 'Checking…' : 'Look up'}
          </Button>
        </div>

        {joinError && <p className="text-xs text-red-500">{joinError}</p>}

        {preview && (
          <div className="surface-secondary rounded-2xl p-5 space-y-4">
            <div>
              <p className="text-xs text-[var(--accent-primary)] font-medium">{preview.subject}</p>
              <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">{preview.title}</h3>
              <p className="text-xs text-[var(--text-muted)] mt-1">
                Teacher: {preview.teacherName}
                {preview.teacherInstitution ? ` · ${preview.teacherInstitution}` : ''}
                {preview.teacherVerified ? ' (Verified)' : preview.teacherInstitution ? ' (Self-reported)' : ''}
                {' · '}
                {preview.memberCount} {preview.memberCount === 1 ? 'member' : 'members'}
              </p>
            </div>

            {preview.alreadyMember ? (
              <Button size="sm" onClick={() => setSelectedId(preview.id)}>
                Open classroom
              </Button>
            ) : (
              <>
                <div className="p-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] space-y-2.5">
                  <p className="text-xs font-semibold text-[var(--text-heading)]">
                    Notice before joining
                  </p>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    If you join this classroom, the teacher ({preview.teacherName}) will see your assignment completion status and quiz scores for assignments in this class. You can leave at any time.
                  </p>
                  <label className="flex items-start gap-2.5 text-xs text-[var(--text-main)] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={joinConsent}
                      onChange={(e) => setJoinConsent(e.target.checked)}
                      className="mt-0.5 accent-[var(--accent-primary)] rounded cursor-pointer"
                    />
                    <span>I understand that the teacher will see my assignment completion and scores.</span>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <Button variant="secondary" size="sm" onClick={() => setPreview(null)}>
                    Cancel
                  </Button>
                  <Button size="sm" disabled={!joinConsent || joining} onClick={() => void handleJoin()}>
                    {joining ? 'Joining…' : 'Join classroom'}
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </section>

      {/* Classroom List */}
      {loading ? (
        <div className="surface-card rounded-3xl p-10 text-center">
          <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-primary)] mx-auto" />
        </div>
      ) : classrooms.length === 0 ? (
        <div className="surface-card rounded-3xl p-10 text-center space-y-2">
          <Users className="w-6 h-6 text-[var(--text-muted)] mx-auto" />
          <p className="font-editorial text-xl text-[var(--text-heading)]">No classrooms yet</p>
          <p className="text-sm text-[var(--text-muted)]">
            Create a classroom to teach with audio lessons, or enter a join code above.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {classrooms.map((cls) => (
            <button
              key={cls.id}
              type="button"
              onClick={() => setSelectedId(cls.id)}
              className="text-left surface-card hover:border-[var(--accent-primary)] rounded-3xl p-6 soft-elevation transition-colors cursor-pointer space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="font-medium text-[var(--accent-primary)]">{cls.subject}</span>
                <span className="px-2 py-0.5 rounded-full surface-secondary text-[11px] font-medium text-[var(--text-heading)]">
                  {cls.isTeacher ? 'Teacher' : 'Student'}
                </span>
              </div>
              <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">{cls.title}</h3>
              {cls.description && <p className="text-xs text-[var(--text-muted)] line-clamp-2">{cls.description}</p>}
              {cls.isTeacher && cls.joinCode && (
                <p className="pt-2 text-[11px] font-mono text-[var(--text-muted)]">
                  Invite code: <span className="text-[var(--text-heading)] font-semibold">{cls.joinCode}</span>
                </p>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
