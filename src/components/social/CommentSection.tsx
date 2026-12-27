import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CornerDownRight, Flag, MessageSquare, Send, Trash2 } from 'lucide-react';
import { useDemoAuth } from '../../context/DemoAuthContext';
import { useToast } from '../../context/ToastContext';
import {
  formatRelativeDate,
  nestComments,
  postPublicationComment,
  deletePublicationComment,
  type CommentThreadNode,
  type PublicationComment,
} from '../../lib/social';
import { Button } from '../Button';
import type { ReportTarget } from './ReportModal';

interface CommentSectionProps {
  publicationId: string;
  publicationOwnerId: string;
  allowComments: boolean;
  comments: PublicationComment[];
  onRefreshComments: () => Promise<void> | void;
  onReport: (target: ReportTarget) => void;
}

export function CommentSection({
  publicationId,
  publicationOwnerId,
  allowComments,
  comments,
  onRefreshComments,
  onReport,
}: CommentSectionProps) {
  const { user, isSignedIn, isSupabaseEnabled } = useDemoAuth();
  const { showToast } = useToast();

  const [newBody, setNewBody] = useState('');
  const [replyToId, setReplyToId] = useState<string | null>(null);
  const [replyBody, setReplyBody] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const canInteract = isSupabaseEnabled && isSignedIn && !user.isDemo && Boolean(user.id);
  const threads = nestComments(comments);

  const handlePost = async (body: string, parentId: string | null) => {
    if (!canInteract || !user.id) return;
    const trimmed = body.trim();
    if (!trimmed) return;
    setSubmitting(true);
    try {
      await postPublicationComment(user.id, publicationId, trimmed, parentId);
      if (parentId) {
        setReplyToId(null);
        setReplyBody('');
      } else {
        setNewBody('');
      }
      await onRefreshComments();
      showToast(parentId ? 'Reply posted.' : 'Comment posted.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not post comment.', 'info');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string) => {
    try {
      await deletePublicationComment(commentId);
      await onRefreshComments();
      showToast('Comment removed.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Could not remove comment.', 'info');
    }
  };

  const renderNode = (node: CommentThreadNode, depth = 0) => {
    const canDelete = canInteract && (user.id === node.userId || user.id === publicationOwnerId);
    const initials =
      node.author.fullName
        .split(' ')
        .filter(Boolean)
        .map((s) => s[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'SL';

    return (
      <div
        key={node.id}
        className={`${depth > 0 ? 'ml-5 sm:ml-8 pl-4 border-l border-[var(--border-hairline)]' : ''}`}
      >
        <div className="surface-card rounded-2xl p-4 space-y-2.5">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {node.author.avatarUrl ? (
                <img
                  src={node.author.avatarUrl}
                  alt={node.author.fullName}
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover border border-[var(--border-hairline)] shrink-0"
                />
              ) : (
                <span className="w-7 h-7 rounded-full bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)] text-[10px] font-semibold flex items-center justify-center shrink-0">
                  {initials}
                </span>
              )}
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                  {node.author.username ? (
                    <Link
                      to={`/u/${encodeURIComponent(node.author.username)}`}
                      className="font-semibold text-[var(--text-heading)] hover:text-[var(--accent-primary)] truncate"
                    >
                      {node.author.fullName}
                    </Link>
                  ) : (
                    <span className="font-semibold text-[var(--text-heading)] truncate">{node.author.fullName}</span>
                  )}
                  <span className="text-[var(--text-muted)]">·</span>
                  <span className="text-[var(--text-muted)]">{formatRelativeDate(node.createdAt)}</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {canDelete && (
                <button
                  type="button"
                  onClick={() => void handleDelete(node.id)}
                  aria-label="Delete comment"
                  className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-500 hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={() =>
                  onReport({
                    type: 'comment',
                    id: node.id,
                    label: `Comment by ${node.author.fullName}`,
                  })
                }
                aria-label="Report comment"
                className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-heading)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
              >
                <Flag className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <p className="text-sm text-[var(--text-main)] leading-relaxed whitespace-pre-wrap">{node.body}</p>

          {allowComments && canInteract && (
            <div>
              <button
                type="button"
                onClick={() => {
                  setReplyToId(replyToId === node.id ? null : node.id);
                  setReplyBody('');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
              >
                <CornerDownRight className="w-3.5 h-3.5" />
                Reply
              </button>
            </div>
          )}

          {replyToId === node.id && (
            <div className="pt-2 space-y-2">
              <textarea
                rows={2}
                maxLength={2000}
                value={replyBody}
                onChange={(e) => setReplyBody(e.target.value)}
                placeholder={`Reply to ${node.author.fullName}...`}
                aria-label={`Reply to ${node.author.fullName}`}
                className="w-full px-3 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] focus:border-[var(--accent-primary)] focus:outline-none resize-none"
              />
              <div className="flex items-center justify-end gap-2">
                <Button variant="secondary" size="sm" onClick={() => setReplyToId(null)} disabled={submitting}>
                  Cancel
                </Button>
                <Button
                  size="sm"
                  disabled={submitting || !replyBody.trim()}
                  onClick={() => void handlePost(replyBody, node.id)}
                >
                  <Send className="w-3.5 h-3.5" />
                  Reply
                </Button>
              </div>
            </div>
          )}
        </div>

        {node.replies.length > 0 && (
          <div className="mt-2.5 space-y-2.5">{node.replies.map((r) => renderNode(r, Math.min(depth + 1, 3)))}</div>
        )}
      </div>
    );
  };

  if (!allowComments && user.id !== publicationOwnerId) {
    return (
      <div className="surface-card rounded-2xl p-6 text-center">
        <MessageSquare className="w-5 h-5 text-[var(--text-muted)] mx-auto mb-2" />
        <p className="text-sm text-[var(--text-muted)]">Comments are disabled for this publication.</p>
      </div>
    );
  }

  return (
    <div id="comments" className="space-y-4">
      {allowComments && (
        <div className="surface-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-[var(--text-heading)]">
              Discussion ({comments.length})
            </h3>
          </div>

          {canInteract ? (
            <>
              <textarea
                rows={3}
                maxLength={2000}
                value={newBody}
                onChange={(e) => setNewBody(e.target.value)}
                placeholder="Share a thoughtful question, takeaway, or note..."
                aria-label="Write a comment"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] focus:border-[var(--accent-primary)] focus:outline-none resize-y"
              />
              <div className="flex justify-end">
                <Button
                  size="sm"
                  disabled={submitting || !newBody.trim()}
                  onClick={() => void handlePost(newBody, null)}
                >
                  <Send className="w-3.5 h-3.5" />
                  {submitting ? 'Posting…' : 'Post comment'}
                </Button>
              </div>
            </>
          ) : (
            <div className="surface-secondary rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-xs text-[var(--text-muted)]">
                Sign in to join the discussion or reply to learners.
              </p>
              <Link to="/signin">
                <Button size="sm" variant="secondary">
                  Sign in to comment
                </Button>
              </Link>
            </div>
          )}
        </div>
      )}

      {threads.length === 0 ? (
        <div className="surface-card rounded-2xl p-8 text-center">
          <p className="text-sm text-[var(--text-muted)]">No comments yet. Start the conversation above.</p>
        </div>
      ) : (
        <div className="space-y-3">{threads.map((node) => renderNode(node, 0))}</div>
      )}
    </div>
  );
}
