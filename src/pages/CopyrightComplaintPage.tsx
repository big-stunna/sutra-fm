import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Scale } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { Button } from '../components/Button';
import { useDemoAuth } from '../context/DemoAuthContext';
import { useToast } from '../context/ToastContext';
import { submitCopyrightComplaint } from '../lib/academic';

export function CopyrightComplaintPage() {
  const [searchParams] = useSearchParams();
  const { user, isSignedIn, isSupabaseEnabled } = useDemoAuth();
  const { showToast } = useToast();

  const [claimantName, setClaimantName] = useState(isSignedIn && !user.isDemo ? user.name : '');
  const [claimantEmail, setClaimantEmail] = useState(isSignedIn && !user.isDemo ? user.email : '');
  const [organization, setOrganization] = useState('');
  const [targetUrl, setTargetUrl] = useState(searchParams.get('url') ?? '');
  const [publicationId] = useState(searchParams.get('pubId') ?? '');
  const [workDesc, setWorkDesc] = useState('');
  const [goodFaith, setGoodFaith] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (claimantName.trim().length < 2) return setError('Enter your full name.');
    if (!claimantEmail.includes('@')) return setError('Enter a valid contact email.');
    if (workDesc.trim().length < 10) {
      return setError('Describe the copyrighted work and where it appears (at least 10 characters).');
    }
    if (!goodFaith) return setError('Confirm the good-faith statement before submitting.');

    setError('');
    if (!isSupabaseEnabled) {
      setSubmitted(true);
      showToast('Recorded in local preview. Connect Supabase to submit complaints to moderators.', 'info');
      return;
    }

    setSubmitting(true);
    try {
      await submitCopyrightComplaint({
        reporterId: isSignedIn && !user.isDemo && user.id ? user.id : null,
        claimantName,
        claimantEmail,
        organization,
        targetUrl,
        publicationId: publicationId || null,
        originalWorkDescription: workDesc,
        goodFaithConfirmed: true,
      });
      setSubmitted(true);
      showToast('Copyright complaint submitted to the moderation queue.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-main)] flex flex-col theme-smooth">
      <Navbar />

      <main className="flex-1 w-full max-w-2xl mx-auto px-4 sm:px-8 py-10 sm:py-14">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-heading)] mb-6"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Sutra.fm
        </Link>

        {submitted ? (
          <div className="surface-card rounded-3xl p-8 sm:p-10 text-center space-y-4 soft-elevation">
            <CheckCircle2 className="w-10 h-10 text-[var(--accent-success)] mx-auto" />
            <h1 className="font-editorial text-3xl font-semibold text-[var(--text-heading)]">
              Complaint received
            </h1>
            <p className="text-sm text-[var(--text-muted)] max-w-md mx-auto leading-relaxed">
              {isSupabaseEnabled
                ? 'Your copyright notice has been added to the moderator queue for review. We will use your contact email only regarding this notice.'
                : 'Local preview mode: your form was validated locally. Connect Supabase to submit complaints to a live moderator queue.'}
            </p>
            <div className="pt-2">
              <Link to="/">
                <Button>Return home</Button>
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={(e) => void handleSubmit(e)} className="surface-card rounded-3xl p-6 sm:p-8 space-y-5 soft-elevation">
            <div className="flex items-start gap-3">
              <Scale className="w-6 h-6 text-[var(--accent-primary)] shrink-0 mt-1" />
              <div>
                <p className="text-xs font-medium text-[var(--accent-primary)]">Rights & takedown notice</p>
                <h1 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-heading)]">
                  Copyright Complaint Form
                </h1>
                <p className="mt-1.5 text-xs sm:text-sm text-[var(--text-muted)] leading-relaxed">
                  You do not need an account to submit a copyright notice. Your contact email is visible only to moderators.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cc-name" className="block text-xs font-semibold text-[var(--text-heading)] mb-1">
                  Your full name *
                </label>
                <input
                  id="cc-name"
                  type="text"
                  required
                  value={claimantName}
                  onChange={(e) => setClaimantName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                />
              </div>
              <div>
                <label htmlFor="cc-email" className="block text-xs font-semibold text-[var(--text-heading)] mb-1">
                  Contact email *
                </label>
                <input
                  id="cc-email"
                  type="email"
                  required
                  value={claimantEmail}
                  onChange={(e) => setClaimantEmail(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="cc-org" className="block text-xs font-semibold text-[var(--text-heading)] mb-1">
                  Publisher or organization (optional)
                </label>
                <input
                  id="cc-org"
                  type="text"
                  value={organization}
                  onChange={(e) => setOrganization(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                />
              </div>
              <div>
                <label htmlFor="cc-url" className="block text-xs font-semibold text-[var(--text-heading)] mb-1">
                  Reported Sutra.fm URL or slug
                </label>
                <input
                  id="cc-url"
                  type="text"
                  value={targetUrl}
                  onChange={(e) => setTargetUrl(e.target.value)}
                  placeholder="https://.../p/lesson-slug"
                  className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="cc-desc" className="block text-xs font-semibold text-[var(--text-heading)] mb-1">
                Description of copyrighted work & location *
              </label>
              <textarea
                id="cc-desc"
                rows={4}
                required
                maxLength={2000}
                value={workDesc}
                onChange={(e) => setWorkDesc(e.target.value)}
                placeholder="Identify the original work, rights holder, and what material should be removed..."
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] resize-y"
              />
            </div>

            <label className="flex items-start gap-2.5 p-3.5 rounded-xl surface-secondary text-xs text-[var(--text-main)] cursor-pointer">
              <input
                type="checkbox"
                checked={goodFaith}
                onChange={(e) => setGoodFaith(e.target.checked)}
                className="mt-0.5 accent-[var(--accent-primary)] rounded cursor-pointer shrink-0"
              />
              <span>
                I state in good faith that the use of the material complained of is not authorized by the copyright owner, its agent, or the law, and that the information in this notice is accurate.
              </span>
            </label>

            {error && (
              <div className="p-3 rounded-xl surface-secondary border border-red-500/40 text-xs text-red-500 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div className="flex justify-end">
              <Button type="submit" disabled={submitting}>
                {submitting ? 'Submitting…' : 'Submit copyright complaint'}
              </Button>
            </div>
          </form>
        )}
      </main>

      <Footer />
    </div>
  );
}
