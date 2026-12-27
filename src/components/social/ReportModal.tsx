import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Flag, X } from 'lucide-react';
import { useDemoAuth } from '../../context/DemoAuthContext';
import { useToast } from '../../context/ToastContext';
import { submitReport, type ReportReason, type ReportTargetType } from '../../lib/social';
import { Button } from '../Button';

export interface ReportTarget {
  type: ReportTargetType;
  id: string;
  label: string;
}

interface ReportModalProps {
  target: ReportTarget | null;
  onClose: () => void;
}

const REASONS: { id: ReportReason; label: string; hint: string }[] = [
  { id: 'spam', label: 'Spam or misleading', hint: 'Promotional clutter or deceptive links' },
  { id: 'copyright', label: 'Copyright concern', hint: 'Shared source material without permission' },
  { id: 'harassment', label: 'Harassment or abuse', hint: 'Hostile, disrespectful, or targeted behavior' },
  { id: 'misinformation', label: 'Harmful inaccuracy', hint: 'Dangerous or seriously misleading claims' },
  { id: 'inappropriate', label: 'Inappropriate content', hint: 'Content that does not belong in a learning space' },
  { id: 'other', label: 'Other', hint: 'Something else that needs review' },
];

export function ReportModal({ target, onClose }: ReportModalProps) {
  const { user, isSignedIn, isSupabaseEnabled } = useDemoAuth();
  const { showToast } = useToast();

  const [reason, setReason] = useState<ReportReason>('spam');
  const [details, setDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (target) {
      setReason('spam');
      setDetails('');
      setError('');
      setSubmitting(false);
    }
  }, [target]);

  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [target, onClose]);

  const handleSubmit = async () => {
    if (!target) return;
    if (isSupabaseEnabled && (!isSignedIn || user.isDemo || !user.id)) {
      setError('Please sign in to submit a report.');
      return;
    }

    if (!isSupabaseEnabled) {
      showToast('Recorded in local preview. Connect Supabase to submit reports for review.', 'info');
      onClose();
      return;
    }

    setSubmitting(true);
    setError('');
    try {
      await submitReport({
        reporterId: user.id!,
        targetType: target.type,
        targetId: target.id,
        reason,
        details,
      });
      showToast('Report submitted. Thank you for helping keep Sutra.fm respectful.');
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit report.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AnimatePresence>
      {target && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={`Report ${target.type}`}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="relative z-10 w-full max-w-md max-h-[90vh] overflow-y-auto surface-card rounded-3xl soft-elevation-lg"
          >
            <div className="px-6 py-4 border-b border-[var(--border-hairline)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <Flag className="w-4 h-4 text-[var(--accent-primary)] shrink-0" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--accent-primary)] capitalize">
                    Report {target.type}
                  </p>
                  <h2 className="font-editorial text-xl font-semibold text-[var(--text-heading)] truncate">
                    {target.label}
                  </h2>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close report dialog"
                className="w-8 h-8 rounded-lg text-[var(--text-muted)] hover:bg-[var(--bg-surface-secondary)] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              {isSupabaseEnabled && (!isSignedIn || user.isDemo) ? (
                <div className="surface-secondary rounded-2xl p-4 space-y-3">
                  <p className="text-sm text-[var(--text-heading)] font-medium">
                    Sign in to report this {target.type}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] leading-relaxed">
                    Reports are tied to an authenticated account so moderation stays trustworthy.
                  </p>
                  <div className="flex items-center gap-2">
                    <Link to="/signin" onClick={onClose}>
                      <Button size="sm">Sign in</Button>
                    </Link>
                    <Button variant="secondary" size="sm" onClick={onClose}>
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <>
                  <fieldset className="space-y-2">
                    <legend className="text-xs font-semibold text-[var(--text-heading)] mb-1.5">
                      Why are you reporting this?
                    </legend>
                    {REASONS.map((r) => {
                      const active = reason === r.id;
                      return (
                        <label
                          key={r.id}
                          className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-colors ${
                            active
                              ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)]'
                              : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                          }`}
                        >
                          <input
                            type="radio"
                            name="report-reason"
                            value={r.id}
                            checked={active}
                            onChange={() => setReason(r.id)}
                            className="mt-0.5 accent-[var(--accent-primary)] cursor-pointer"
                          />
                          <div>
                            <p className="text-xs font-semibold text-[var(--text-heading)]">{r.label}</p>
                            <p className="text-[11px] text-[var(--text-muted)]">{r.hint}</p>
                          </div>
                        </label>
                      );
                    })}
                  </fieldset>

                  <div>
                    <label
                      htmlFor="report-details"
                      className="block text-xs font-semibold text-[var(--text-heading)] mb-1.5"
                    >
                      Additional details (optional)
                    </label>
                    <textarea
                      id="report-details"
                      rows={3}
                      maxLength={500}
                      value={details}
                      onChange={(e) => setDetails(e.target.value)}
                      placeholder="Share any context that helps us review this..."
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] focus:border-[var(--accent-primary)] focus:outline-none resize-none"
                    />
                  </div>

                  {error && (
                    <div className="p-3 rounded-xl surface-secondary border border-red-500/40 text-xs text-red-500 flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>{error}</span>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2.5 pt-1">
                    <Button variant="secondary" size="sm" onClick={onClose} disabled={submitting}>
                      Cancel
                    </Button>
                    <Button size="sm" onClick={() => void handleSubmit()} disabled={submitting}>
                      {submitting ? 'Submitting…' : 'Submit report'}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
