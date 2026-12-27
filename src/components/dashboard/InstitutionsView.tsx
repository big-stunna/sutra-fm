import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  Check,
  CheckCircle2,
  ExternalLink,
  Globe,
  Loader2,
  MapPin,
  Plus,
  Users,
  X,
} from 'lucide-react';
import { useCommunity } from '../../context/CommunityContext';
import { useDemoAuth } from '../../context/DemoAuthContext';
import { useToast } from '../../context/ToastContext';
import {
  addInstitutionResource,
  createInstitution,
  fetchInstitutionDetail,
  fetchInstitutions,
  requestInstitutionMembership,
  reviewInstitutionMembership,
  type Institution,
  type InstitutionMember,
  type InstitutionResource,
} from '../../lib/academic';
import { Button } from '../Button';

export function InstitutionsView() {
  const { user, isSignedIn, isSupabaseEnabled } = useDemoAuth();
  const { myPublications, remotePublications } = useCommunity();
  const { showToast } = useToast();

  const canUseLive = isSupabaseEnabled && isSignedIn && !user.isDemo && Boolean(user.id);

  const [loading, setLoading] = useState(false);
  const [institutions, setInstitutions] = useState<Institution[]>([]);
  const [search, setSearch] = useState('');
  const [selectedSlug, setSelectedSlug] = useState<string | null>(null);
  const [detail, setDetail] = useState<{
    institution: Institution;
    members: InstitutionMember[];
    resources: InstitutionResource[];
  } | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [selectedDept, setSelectedDept] = useState<string>('All');

  // Create institution
  const [createOpen, setCreateOpen] = useState(false);
  const [instName, setInstName] = useState('');
  const [instLocation, setInstLocation] = useState('');
  const [instWebsite, setInstWebsite] = useState('');
  const [instDepts, setInstDepts] = useState('');
  const [instDesc, setInstDesc] = useState('');
  const [creating, setCreating] = useState(false);

  // Membership request
  const [joinRole, setJoinRole] = useState<'student' | 'faculty' | 'member'>('student');
  const [joinDept, setJoinDept] = useState('');
  const [joinNote, setJoinNote] = useState('');
  const [requestingJoin, setRequestingJoin] = useState(false);

  // Add resource to library
  const [addPubId, setAddPubId] = useState('');
  const [addPubDept, setAddPubDept] = useState('');
  const [addingRes, setAddingRes] = useState(false);

  const loadInstitutions = useCallback(async () => {
    if (!isSupabaseEnabled) return;
    setLoading(true);
    try {
      const list = await fetchInstitutions();
      setInstitutions(list);
    } finally {
      setLoading(false);
    }
  }, [isSupabaseEnabled]);

  useEffect(() => {
    void loadInstitutions();
  }, [loadInstitutions]);

  const loadDetail = useCallback(async (slug: string) => {
    setDetailLoading(true);
    try {
      const data = await fetchInstitutionDetail(slug);
      setDetail(data);
      setSelectedDept('All');
    } finally {
      setDetailLoading(false);
    }
  }, []);

  useEffect(() => {
    if (selectedSlug) void loadDetail(selectedSlug);
    else setDetail(null);
  }, [selectedSlug, loadDetail]);

  const filteredInstitutions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return institutions;
    return institutions.filter((i) =>
      `${i.name} ${i.location} ${i.description} ${i.departments.join(' ')}`.toLowerCase().includes(q),
    );
  }, [institutions, search]);

  const handleCreate = async () => {
    if (!canUseLive || !user.id || instName.trim().length < 2) return;
    setCreating(true);
    try {
      const created = await createInstitution(user.id, {
        name: instName,
        description: instDesc,
        location: instLocation,
        website: instWebsite,
        departments: instDepts.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setInstName('');
      setInstLocation('');
      setInstWebsite('');
      setInstDepts('');
      setInstDesc('');
      setCreateOpen(false);
      await loadInstitutions();
      setSelectedSlug(created.slug);
      showToast('Institution created. A moderator can verify it after review.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not create institution.', 'info');
    } finally {
      setCreating(false);
    }
  };

  if (!isSupabaseEnabled) {
    return (
      <div className="space-y-6">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1.5">Academic directory</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)]">Institutions</h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Department directories, member rosters with admin approval, and shared institutional resource libraries.
          </p>
        </div>
        <div className="surface-card rounded-3xl p-8 sm:p-10 text-center space-y-4">
          <Building2 className="w-8 h-8 text-[var(--accent-primary)] mx-auto" />
          <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
            Institutions require a Supabase database
          </h2>
          <p className="text-sm text-[var(--text-muted)] max-w-lg mx-auto leading-relaxed">
            Connect Supabase to register institutions, manage department membership approvals, and curate verified resource libraries.
          </p>
        </div>
      </div>
    );
  }

  if (selectedSlug && detail) {
    const inst = detail.institution;
    const myMembership = user.id ? detail.members.find((m) => m.userId === user.id) : undefined;
    const isAdmin = myMembership?.role === 'admin' && myMembership.status === 'approved';
    const isApprovedMember = myMembership?.status === 'approved';
    const approvedMembers = detail.members.filter((m) => m.status === 'approved');
    const pendingMembers = detail.members.filter((m) => m.status === 'pending');

    const visibleMembers =
      selectedDept === 'All' ? approvedMembers : approvedMembers.filter((m) => m.department === selectedDept);
    const visibleResources =
      selectedDept === 'All' ? detail.resources : detail.resources.filter((r) => r.department === selectedDept);

    const candidatePubs = (myPublications.length > 0 ? myPublications : remotePublications).filter(
      (p) => p.visibility === 'public',
    );

    return (
      <div className="space-y-6">
        <button
          type="button"
          onClick={() => setSelectedSlug(null)}
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          All institutions
        </button>

        <header className="surface-card rounded-3xl p-6 sm:p-8 soft-elevation space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-heading)]">
                  {inst.name}
                </h2>
                {inst.verified ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[var(--accent-success)]/15 border border-[var(--accent-success)]/40 text-[11px] font-semibold text-[var(--accent-success)]">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Verified institution
                  </span>
                ) : (
                  <span className="px-2.5 py-0.5 rounded-full surface-secondary border border-[var(--border-hairline)] text-[11px] text-[var(--text-muted)]">
                    Unverified · Pending moderator review
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-4 text-xs text-[var(--text-muted)]">
                {inst.location && (
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {inst.location}
                  </span>
                )}
                {inst.website && (
                  <a
                    href={inst.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[var(--accent-primary)] hover:underline"
                  >
                    <Globe className="w-3.5 h-3.5" />
                    {inst.website}
                  </a>
                )}
              </div>
              {inst.description && <p className="mt-3 text-sm text-[var(--text-main)] leading-relaxed">{inst.description}</p>}
            </div>

            {canUseLive && myMembership && (
              <span className="px-3 py-1.5 rounded-xl surface-secondary text-xs font-medium text-[var(--text-heading)] capitalize">
                {myMembership.status === 'pending'
                  ? 'Membership pending approval'
                  : myMembership.status === 'rejected'
                    ? 'Membership declined'
                    : `Member (${myMembership.role})`}
              </span>
            )}
          </div>

          {inst.departments.length > 0 && (
            <div className="pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center gap-1.5">
              <span className="text-xs text-[var(--text-muted)] mr-1">Departments:</span>
              {['All', ...inst.departments].map((dept) => (
                <button
                  key={dept}
                  type="button"
                  onClick={() => setSelectedDept(dept)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium cursor-pointer ${
                    selectedDept === dept
                      ? 'bg-[var(--accent-primary)] text-white dark:text-[#0B1220]'
                      : 'surface-secondary text-[var(--text-heading)]'
                  }`}
                >
                  {dept}
                </button>
              ))}
            </div>
          )}
        </header>

        {/* Request membership */}
        {canUseLive && !myMembership && (
          <section className="surface-card rounded-3xl p-6 space-y-4">
            <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">Request membership</h3>
            <p className="text-xs text-[var(--text-muted)]">
              Membership requests must be approved by an institution admin.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <select
                value={joinRole}
                onChange={(e) => setJoinRole(e.target.value as 'student' | 'faculty' | 'member')}
                aria-label="Membership role"
                className="px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
              >
                <option value="student">Student</option>
                <option value="faculty">Faculty / Researcher</option>
                <option value="member">Member</option>
              </select>
              <input
                type="text"
                value={joinDept}
                onChange={(e) => setJoinDept(e.target.value)}
                placeholder="Department (optional)"
                list={`depts-${inst.id}`}
                className="px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
              />
              <datalist id={`depts-${inst.id}`}>
                {inst.departments.map((d) => <option key={d} value={d} />)}
              </datalist>
            </div>
            <input
              type="text"
              value={joinNote}
              onChange={(e) => setJoinNote(e.target.value)}
              placeholder="Short note for the institution admin (e.g., course or role)"
              className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
            />
            <div className="flex justify-end">
              <Button
                size="sm"
                disabled={requestingJoin}
                onClick={async () => {
                  setRequestingJoin(true);
                  try {
                    await requestInstitutionMembership({
                      institutionId: inst.id,
                      userId: user.id!,
                      role: joinRole,
                      department: joinDept,
                      note: joinNote,
                    });
                    await loadDetail(inst.slug);
                    showToast('Membership request submitted.');
                  } catch (err) {
                    showToast(err instanceof Error ? err.message : 'Could not request membership.', 'info');
                  } finally {
                    setRequestingJoin(false);
                  }
                }}
              >
                {requestingJoin ? 'Sending…' : 'Request to join'}
              </Button>
            </div>
          </section>
        )}

        {/* Admin approval queue */}
        {isAdmin && pendingMembers.length > 0 && (
          <section className="surface-secondary rounded-3xl p-6 space-y-3">
            <h3 className="font-editorial text-lg font-semibold text-[var(--text-heading)]">
              Pending membership requests ({pendingMembers.length})
            </h3>
            <div className="space-y-2.5">
              {pendingMembers.map((m) => (
                <div key={m.userId} className="surface-card rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-heading)]">
                      {m.fullName} {m.username ? <span className="font-mono text-xs text-[var(--text-muted)]">@{m.username}</span> : null}
                    </p>
                    <p className="text-xs text-[var(--text-muted)] capitalize">
                      {m.role}{m.department ? ` · ${m.department}` : ''}
                    </p>
                    {m.note && <p className="text-xs text-[var(--text-main)] mt-1">“{m.note}”</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        await reviewInstitutionMembership({ institutionId: inst.id, userId: m.userId, status: 'rejected' });
                        await loadDetail(inst.slug);
                        showToast('Request declined.', 'info');
                      }}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs font-medium border border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-red-500 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                      Decline
                    </button>
                    <Button
                      size="sm"
                      onClick={async () => {
                        await reviewInstitutionMembership({ institutionId: inst.id, userId: m.userId, status: 'approved' });
                        await loadDetail(inst.slug);
                        showToast(`Approved ${m.fullName}.`);
                      }}
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Resource Library */}
          <section className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
                Resource Library ({visibleResources.length})
              </h3>
            </div>

            {isApprovedMember && candidatePubs.length > 0 && (
              <div className="surface-card rounded-2xl p-4 space-y-3">
                <p className="text-xs font-semibold text-[var(--text-heading)]">Add a public lesson to this library</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <select
                    value={addPubId}
                    onChange={(e) => setAddPubId(e.target.value)}
                    aria-label="Publication to add"
                    className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                  >
                    <option value="">Choose publication...</option>
                    {candidatePubs.map((p) => (
                      <option key={p.id} value={p.id}>{p.title}</option>
                    ))}
                  </select>
                  <input
                    type="text"
                    value={addPubDept}
                    onChange={(e) => setAddPubDept(e.target.value)}
                    placeholder="Department (optional)"
                    className="px-3 py-2 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                  />
                </div>
                <div className="flex justify-end">
                  <Button
                    size="sm"
                    disabled={addingRes || !addPubId}
                    onClick={async () => {
                      setAddingRes(true);
                      try {
                        await addInstitutionResource({
                          institutionId: inst.id,
                          publicationId: addPubId,
                          department: addPubDept,
                          addedBy: user.id!,
                        });
                        setAddPubId('');
                        setAddPubDept('');
                        await loadDetail(inst.slug);
                        showToast('Added to institution resource library.');
                      } catch (err) {
                        showToast(err instanceof Error ? err.message : 'Could not add resource.', 'info');
                      } finally {
                        setAddingRes(false);
                      }
                    }}
                  >
                    {addingRes ? 'Adding…' : 'Add resource'}
                  </Button>
                </div>
              </div>
            )}

            {detailLoading ? (
              <div className="surface-card rounded-2xl p-8 text-center">
                <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-primary)] mx-auto" />
              </div>
            ) : visibleResources.length === 0 ? (
              <div className="surface-card rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
                No resources linked to this institution yet.
              </div>
            ) : (
              <div className="space-y-3">
                {visibleResources.map((r) => (
                  <article key={r.id} className="surface-card rounded-2xl p-5 space-y-2">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--accent-primary)] font-medium">
                      <span>{r.publication.contentType}</span>
                      <span>·</span>
                      <span>{r.publication.category}</span>
                      {r.department && (
                        <>
                          <span>·</span>
                          <span className="text-[var(--text-muted)]">{r.department}</span>
                        </>
                      )}
                    </div>
                    <Link to={`/p/${encodeURIComponent(r.publication.slug)}`} className="block group">
                      <h4 className="font-editorial text-xl font-semibold text-[var(--text-heading)] group-hover:text-[var(--accent-primary)]">
                        {r.publication.title}
                      </h4>
                    </Link>
                    {r.publication.description && (
                      <p className="text-xs text-[var(--text-muted)] line-clamp-2">{r.publication.description}</p>
                    )}
                    <div className="pt-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
                      <span>{r.publication.authorName} · {r.publication.language}</span>
                      <Link
                        to={`/p/${encodeURIComponent(r.publication.slug)}`}
                        className="inline-flex items-center gap-1 font-semibold text-[var(--accent-primary)]"
                      >
                        Open
                        <ExternalLink className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Members */}
          <aside className="lg:col-span-5 surface-card rounded-3xl p-6 space-y-4">
            <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">
              Members ({visibleMembers.length})
            </h3>
            {visibleMembers.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No approved members in this view yet.</p>
            ) : (
              <ul className="divide-y divide-[var(--border-hairline)]">
                {visibleMembers.map((m) => (
                  <li key={m.userId} className="py-3 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      {m.username ? (
                        <Link
                          to={`/u/${encodeURIComponent(m.username)}`}
                          className="text-sm font-semibold text-[var(--text-heading)] hover:text-[var(--accent-primary)] truncate block"
                        >
                          {m.fullName}
                        </Link>
                      ) : (
                        <p className="text-sm font-semibold text-[var(--text-heading)] truncate">{m.fullName}</p>
                      )}
                      <p className="text-xs text-[var(--text-muted)] truncate capitalize">
                        {m.role}{m.department ? ` · ${m.department}` : ''}
                      </p>
                    </div>
                    {m.userVerified && (
                      <span className="text-[11px] font-medium text-[var(--accent-success)] shrink-0">Verified</span>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-7">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1.5">Academic directory</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)]">Institutions</h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Universities, labs, and learning guilds with department directories and shared resource libraries.
          </p>
        </div>

        {canUseLive && (
          <Button size="sm" onClick={() => setCreateOpen((o) => !o)}>
            <Plus className="w-4 h-4" />
            Register institution
          </Button>
        )}
      </div>

      {createOpen && canUseLive && (
        <div className="surface-card rounded-3xl p-6 soft-elevation space-y-4">
          <h2 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">Register an institution</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={instName}
              onChange={(e) => setInstName(e.target.value)}
              placeholder="Institution name"
              className="px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
            />
            <input
              type="text"
              value={instLocation}
              onChange={(e) => setInstLocation(e.target.value)}
              placeholder="City, Country"
              className="px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
            />
            <input
              type="url"
              value={instWebsite}
              onChange={(e) => setInstWebsite(e.target.value)}
              placeholder="Official website (https://...)"
              className="px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
            />
            <input
              type="text"
              value={instDepts}
              onChange={(e) => setInstDepts(e.target.value)}
              placeholder="Departments (comma-separated)"
              className="px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
            />
          </div>
          <textarea
            rows={2}
            value={instDesc}
            onChange={(e) => setInstDesc(e.target.value)}
            placeholder="About this institution..."
            className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] resize-none"
          />
          <div className="flex justify-end gap-2">
            <Button variant="secondary" size="sm" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button size="sm" disabled={creating || instName.trim().length < 2} onClick={() => void handleCreate()}>
              {creating ? 'Creating…' : 'Create institution'}
            </Button>
          </div>
        </div>
      )}

      <div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search institutions, locations, or departments..."
          aria-label="Search institutions"
          className="w-full sm:max-w-sm px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] text-[var(--text-main)]"
        />
      </div>

      {loading ? (
        <div className="surface-card rounded-3xl p-10 text-center">
          <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-primary)] mx-auto" />
        </div>
      ) : filteredInstitutions.length === 0 ? (
        <div className="surface-card rounded-3xl p-10 text-center space-y-2">
          <Users className="w-6 h-6 text-[var(--text-muted)] mx-auto" />
          <p className="font-editorial text-xl text-[var(--text-heading)]">No institutions yet</p>
          <p className="text-sm text-[var(--text-muted)]">
            Register an institution to organize departments, member approvals, and shared resources.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredInstitutions.map((inst) => (
            <button
              key={inst.id}
              type="button"
              onClick={() => setSelectedSlug(inst.slug)}
              className="text-left surface-card hover:border-[var(--accent-primary)] rounded-3xl p-6 soft-elevation transition-colors cursor-pointer space-y-3"
            >
              <div className="flex items-start justify-between gap-2">
                <h2 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">{inst.name}</h2>
                {inst.verified ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[var(--accent-success)]/15 text-[11px] font-semibold text-[var(--accent-success)] shrink-0">
                    <CheckCircle2 className="w-3 h-3" />
                    Verified
                  </span>
                ) : (
                  <span className="text-[11px] text-[var(--text-muted)] shrink-0">Unverified</span>
                )}
              </div>
              {inst.location && <p className="text-xs text-[var(--text-muted)]">{inst.location}</p>}
              {inst.description && <p className="text-xs text-[var(--text-muted)] line-clamp-2">{inst.description}</p>}
              {inst.departments.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {inst.departments.slice(0, 4).map((d) => (
                    <span key={d} className="px-2 py-0.5 rounded-full surface-secondary text-[11px] text-[var(--text-heading)]">
                      {d}
                    </span>
                  ))}
                </div>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
