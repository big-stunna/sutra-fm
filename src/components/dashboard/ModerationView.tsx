import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  Check,
  CheckCircle2,
  ExternalLink,
  Flag,
  Loader2,
  Scale,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useDemoAuth } from '../../context/DemoAuthContext';
import { useToast } from '../../context/ToastContext';
import {
  fetchModerationQueue,
  moderatorResolveAppeal,
  moderatorResolveComplaint,
  moderatorResolveReport,
  moderatorReviewVerification,
  moderatorVerifyInstitution,
  type ModerationQueue,
} from '../../lib/academic';
import { Button } from '../Button';

export function ModerationView() {
  const { user, isSignedIn, isSupabaseEnabled } = useDemoAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'reports' | 'complaints' | 'verifications' | 'institutions' | 'appeals'>('reports');
  const [queue, setQueue] = useState<ModerationQueue | null>(null);
  const [loading, setLoading] = useState(false);
  const [noteById, setNoteById] = useState<Record<string, string>>({});

  const loadQueue = useCallback(async () => {
    if (!isSupabaseEnabled || !isSignedIn || user.isDemo || !user.isModerator) return;
    setLoading(true);
    try {
      const data = await fetchModerationQueue();
      setQueue(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not load moderation queue.', 'info');
    } finally {
      setLoading(false);
    }
  }, [isSupabaseEnabled, isSignedIn, user.isDemo, user.isModerator, showToast]);

  useEffect(() => {
    void loadQueue();
  }, [loadQueue]);

  if (!isSupabaseEnabled || !isSignedIn || user.isDemo) {
    return (
      <div className="surface-card rounded-3xl p-8 sm:p-10 text-center space-y-3">
        <ShieldCheck className="w-8 h-8 text-[var(--accent-primary)] mx-auto" />
        <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
          Moderation requires a moderator account
        </h2>
        <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto">
          Sign in with a Supabase staff account to review reports, copyright complaints, verifications, and appeals.
        </p>
      </div>
    );
  }

  if (!user.isModerator) {
    return (
      <div className="surface-card rounded-3xl p-8 space-y-4">
        <div className="flex items-start gap-3">
          <ShieldAlert className="w-6 h-6 text-[var(--accent-primary)] shrink-0 mt-0.5" />
          <div className="space-y-2">
            <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
              Moderator access required
            </h2>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              Moderator status can only be granted in the database by the project owner (there is no user-editable moderator setting).
            </p>
            <div className="p-3.5 rounded-xl surface-secondary font-mono text-xs text-[var(--text-heading)] overflow-x-auto">
              insert into public.staff (user_id, role) values (&apos;{user.id}&apos;, &apos;moderator&apos;) on conflict (user_id) do update set role = &apos;moderator&apos;;
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--border-hairline)]">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1.5">Staff queue</p>
          <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)]">
            Moderation & Verification
          </h1>
          <p className="mt-1.5 text-sm text-[var(--text-muted)]">
            Review reports, copyright takedowns, academic verification requests, institutions, and user appeals.
          </p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => void loadQueue()} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh queue'}
        </Button>
      </div>

      <div className="inline-flex flex-wrap items-center gap-1 p-1 surface-card rounded-xl">
        {[
          { id: 'reports' as const, label: `Reports (${queue?.reports.length ?? 0})` },
          { id: 'complaints' as const, label: `Copyright (${queue?.complaints.length ?? 0})` },
          { id: 'verifications' as const, label: `Verifications (${queue?.verifications.length ?? 0})` },
          { id: 'institutions' as const, label: `Institutions (${queue?.institutions.length ?? 0})` },
          { id: 'appeals' as const, label: `Appeals (${queue?.appeals.length ?? 0})` },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-lg cursor-pointer ${
              tab === t.id
                ? 'bg-[var(--bg-surface-secondary)] text-[var(--text-heading)]'
                : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {loading && !queue ? (
        <div className="surface-card rounded-3xl p-10 text-center">
          <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-primary)] mx-auto" />
        </div>
      ) : tab === 'reports' ? (
        <div className="space-y-3">
          {(queue?.reports.length ?? 0) === 0 ? (
            <div className="surface-card rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
              No reports in the queue.
            </div>
          ) : (
            queue!.reports.map((rep) => (
              <article key={rep.id} className="surface-card rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-heading)] capitalize">
                    <Flag className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    {rep.targetType} · {rep.reason}
                  </span>
                  <span className="px-2 py-0.5 rounded-full surface-secondary capitalize font-medium text-[var(--accent-primary)]">
                    {rep.status}
                  </span>
                </div>
                <p className="text-xs font-mono text-[var(--text-muted)] break-all">Target ID: {rep.targetId}</p>
                {rep.details && <p className="text-sm text-[var(--text-main)]">{rep.details}</p>}
                <input
                  type="text"
                  value={noteById[rep.id] ?? ''}
                  onChange={(e) => setNoteById((p) => ({ ...p, [rep.id]: e.target.value }))}
                  placeholder="Moderator note / reason..."
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await moderatorResolveReport({ reportId: rep.id, status: 'resolved', note: noteById[rep.id] });
                      await loadQueue();
                      showToast('Report marked resolved.');
                    }}
                  >
                    Mark resolved
                  </Button>
                  {(rep.targetType === 'publication' || rep.targetType === 'comment') && (
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={async () => {
                        await moderatorResolveReport({
                          reportId: rep.id,
                          status: 'resolved',
                          removeContent: true,
                          note: noteById[rep.id],
                        });
                        await loadQueue();
                        showToast('Content removed and report resolved.');
                      }}
                    >
                      Remove content
                    </Button>
                  )}
                  <button
                    type="button"
                    onClick={async () => {
                      await moderatorResolveReport({
                        reportId: rep.id,
                        status: 'resolved',
                        removeContent: rep.targetType !== 'user',
                        suspendUser: true,
                        note: noteById[rep.id],
                      });
                      await loadQueue();
                      showToast('Account suspended and report resolved.');
                    }}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                  >
                    Suspend account
                  </button>
                </div>
              </article>
            ))
          )}
        </div>
      ) : tab === 'complaints' ? (
        <div className="space-y-3">
          {(queue?.complaints.length ?? 0) === 0 ? (
            <div className="surface-card rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
              No copyright complaints in the queue.
            </div>
          ) : (
            queue!.complaints.map((c) => (
              <article key={c.id} className="surface-card rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--text-heading)]">
                    <Scale className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                    {c.claimantName} ({c.claimantEmail}){c.organization ? ` · ${c.organization}` : ''}
                  </span>
                  <span className="px-2 py-0.5 rounded-full surface-secondary capitalize font-medium text-[var(--accent-primary)]">
                    {c.status}
                  </span>
                </div>
                {c.targetUrl && <p className="text-xs font-mono text-[var(--text-muted)] break-all">Target: {c.targetUrl}</p>}
                <p className="text-sm text-[var(--text-main)]">{c.originalWorkDescription}</p>
                <input
                  type="text"
                  value={noteById[c.id] ?? ''}
                  onChange={(e) => setNoteById((p) => ({ ...p, [c.id]: e.target.value }))}
                  placeholder="Moderator resolution note..."
                  className="w-full px-3 py-1.5 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                />
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    onClick={async () => {
                      await moderatorResolveComplaint({ complaintId: c.id, status: 'dismissed', note: noteById[c.id] });
                      await loadQueue();
                      showToast('Complaint dismissed.');
                    }}
                  >
                    Dismiss
                  </Button>
                  {c.publicationId && (
                    <button
                      type="button"
                      onClick={async () => {
                        await moderatorResolveComplaint({
                          complaintId: c.id,
                          status: 'resolved',
                          removePublication: true,
                          note: noteById[c.id],
                        });
                        await loadQueue();
                        showToast('Publication removed and complaint resolved.');
                      }}
                      className="px-3 py-1.5 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                    >
                      Remove publication & resolve
                    </button>
                  )}
                </div>
              </article>
            ))
          )}
        </div>
      ) : tab === 'verifications' ? (
        <div className="space-y-3">
          {(queue?.verifications.length ?? 0) === 0 ? (
            <div className="surface-card rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
              No verification requests yet.
            </div>
          ) : (
            queue!.verifications.map((v) => (
              <article key={v.id} className="surface-card rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div>
                    <Link
                      to={`/u/${encodeURIComponent(v.userUsername || '')}`}
                      className="font-semibold text-sm text-[var(--text-heading)] hover:text-[var(--accent-primary)]"
                    >
                      {v.userName} {v.userUsername ? `(@${v.userUsername})` : ''}
                    </Link>
                    <p className="text-[var(--text-muted)] capitalize">
                      {v.requestedRole} · {v.designation} · {v.institution} {v.department ? `(${v.department})` : ''}
                    </p>
                  </div>
                  <span className="px-2 py-0.5 rounded-full surface-secondary capitalize font-medium text-[var(--accent-primary)]">
                    {v.status}
                  </span>
                </div>
                {v.evidenceUrl && (
                  <a
                    href={v.evidenceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-[var(--accent-primary)] hover:underline break-all"
                  >
                    Evidence: {v.evidenceUrl}
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>
                )}
                {v.note && <p className="text-xs text-[var(--text-main)]">{v.note}</p>}
                {v.status === 'pending' && (
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <input
                      type="text"
                      value={noteById[v.id] ?? ''}
                      onChange={(e) => setNoteById((p) => ({ ...p, [v.id]: e.target.value }))}
                      placeholder="Reviewer note (optional)"
                      className="flex-1 min-w-[180px] px-3 py-1.5 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={async () => {
                        await moderatorReviewVerification({ requestId: v.id, decision: 'rejected', note: noteById[v.id] });
                        await loadQueue();
                        showToast('Request rejected.');
                      }}
                    >
                      <X className="w-3.5 h-3.5" />
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      onClick={async () => {
                        await moderatorReviewVerification({ requestId: v.id, decision: 'approved', note: noteById[v.id] });
                        await loadQueue();
                        showToast('User verified.');
                      }}
                    >
                      <Check className="w-3.5 h-3.5" />
                      Approve & verify
                    </Button>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      ) : tab === 'institutions' ? (
        <div className="space-y-3">
          {(queue?.institutions.length ?? 0) === 0 ? (
            <div className="surface-card rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
              No institutions registered yet.
            </div>
          ) : (
            queue!.institutions.map((inst) => (
              <div key={inst.id} className="surface-card rounded-2xl p-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-semibold text-sm text-[var(--text-heading)] flex items-center gap-2">
                    <Building2 className="w-4 h-4 text-[var(--accent-primary)]" />
                    {inst.name}
                    {inst.verified && (
                      <span className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-success)]">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Verified
                      </span>
                    )}
                  </p>
                  <p className="text-xs text-[var(--text-muted)]">
                    {inst.location || 'Location not set'}{inst.website ? ` · ${inst.website}` : ''}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant={inst.verified ? 'secondary' : 'primary'}
                  onClick={async () => {
                    await moderatorVerifyInstitution(inst.id, !inst.verified);
                    await loadQueue();
                    showToast(inst.verified ? 'Institution verification removed.' : 'Institution verified.');
                  }}
                >
                  {inst.verified ? 'Revoke verification' : 'Verify institution'}
                </Button>
              </div>
            ))
          )}
        </div>
      ) : (
        <div className="space-y-3">
          {(queue?.appeals.length ?? 0) === 0 ? (
            <div className="surface-card rounded-2xl p-8 text-center text-sm text-[var(--text-muted)]">
              No appeals submitted.
            </div>
          ) : (
            queue!.appeals.map((ap) => (
              <article key={ap.id} className="surface-card rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--text-heading)]">
                    {ap.userName} ({ap.userUsername ? `@${ap.userUsername}` : ap.userId}) ·{' '}
                    {ap.targetType === 'account_suspension' ? 'Account suspension' : 'Publication removal'}
                  </span>
                  <span className="px-2 py-0.5 rounded-full surface-secondary capitalize font-medium text-[var(--accent-primary)]">
                    {ap.status}
                  </span>
                </div>
                <p className="text-sm text-[var(--text-main)]">{ap.reason}</p>
                {ap.status === 'pending' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={noteById[ap.id] ?? ''}
                      onChange={(e) => setNoteById((p) => ({ ...p, [ap.id]: e.target.value }))}
                      placeholder="Decision note..."
                      className="flex-1 min-w-[180px] px-3 py-1.5 text-xs rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                    />
                    <Button
                      size="sm"
                      variant="secondary"
                      onClick={async () => {
                        await moderatorResolveAppeal({ appealId: ap.id, decision: 'rejected', note: noteById[ap.id] });
                        await loadQueue();
                        showToast('Appeal rejected.');
                      }}
                    >
                      Reject
                    </Button>
                    <Button
                      size="sm"
                      onClick={async () => {
                        await moderatorResolveAppeal({ appealId: ap.id, decision: 'approved', note: noteById[ap.id] });
                        await loadQueue();
                        showToast('Appeal approved and action reversed.');
                      }}
                    >
                      Approve & restore
                    </Button>
                  </div>
                )}
              </article>
            ))
          )}
        </div>
      )}
    </div>
  );
}
