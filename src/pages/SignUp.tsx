import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { AuthLayout } from '../layouts/AuthLayout';
import { Button } from '../components/Button';
import { useDemoAuth } from '../context/DemoAuthContext';

export function SignUp() {
  const navigate = useNavigate();
  const { isSupabaseEnabled, signUpDemo, signUpWithEmail } = useDemoAuth();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [awaitingEmail, setAwaitingEmail] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const next: Record<string, string> = {};
    if (fullName.trim().length < 2) next.fullName = 'Please enter your full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) next.email = 'Enter a valid email address.';
    if (password.length < 8) next.password = 'Use at least 8 characters.';
    if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';
    if (!isSupabaseEnabled && !acceptedTerms) next.terms = 'Please acknowledge the local preview notice.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    if (!isSupabaseEnabled) {
      signUpDemo(fullName, email);
      navigate('/dashboard');
      return;
    }

    setSubmitting(true);
    try {
      const res = await signUpWithEmail(fullName, email, password);
      if (res.needsEmailConfirmation) {
        setAwaitingEmail(true);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Could not create account.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      headline="Make room for more learning."
      subcopy="Create your Sutra.fm space and turn everything you read into experiences worth remembering."
    >
      <div className="surface-card rounded-3xl p-7 sm:p-8 soft-elevation">
        {!isSupabaseEnabled && (
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-2">Local preview onboarding</p>
        )}
        <h2 className="font-editorial text-3xl font-semibold text-[var(--text-heading)]">Create account</h2>
        <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">
          {isSupabaseEnabled
            ? 'Save your lessons, personal notes, flashcards, and audio across devices.'
            : 'Local browser mode — no server account is created.'}
        </p>

        {awaitingEmail ? (
          <div className="mt-6 space-y-5">
            <div className="p-4 rounded-2xl surface-secondary border border-[var(--accent-success)]/40 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-[var(--accent-success)] shrink-0 mt-0.5" />
              <div className="text-sm text-[var(--text-main)] leading-relaxed">
                <p className="font-semibold text-[var(--text-heading)]">Check your email</p>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  We sent a verification link to <strong>{email}</strong>. Confirm your email and then sign in.
                </p>
              </div>
            </div>
            <Link to="/signin">
              <Button fullWidth size="lg">Go to sign in</Button>
            </Link>
          </div>
        ) : (
          <>
            {errors.form && (
              <div className="mt-5 p-3.5 rounded-xl surface-secondary border border-red-500/40 text-xs text-red-500 flex items-start gap-2.5 leading-relaxed">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errors.form}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              <div>
                <label htmlFor="su-name" className="block text-sm font-medium text-[var(--text-heading)] mb-1.5">Full name</label>
                <input
                  id="su-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Ananya Rao"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                {errors.fullName && <p className="mt-1 text-xs text-red-500">{errors.fullName}</p>}
              </div>

              <div>
                <label htmlFor="su-email" className="block text-sm font-medium text-[var(--text-heading)] mb-1.5">Email address</label>
                <input
                  id="su-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                {errors.email && <p className="mt-1 text-xs text-red-500">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="su-pw" className="block text-sm font-medium text-[var(--text-heading)] mb-1.5">Password</label>
                <div className="relative">
                  <input
                    id="su-pw"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="At least 8 characters"
                    className="w-full pl-3.5 pr-11 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((p) => !p)}
                    aria-label="Toggle password"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[var(--text-muted)] cursor-pointer"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
                {errors.password && <p className="mt-1 text-xs text-red-500">{errors.password}</p>}
              </div>

              <div>
                <label htmlFor="su-cpw" className="block text-sm font-medium text-[var(--text-heading)] mb-1.5">Confirm password</label>
                <input
                  id="su-cpw"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                {errors.confirmPassword && <p className="mt-1 text-xs text-red-500">{errors.confirmPassword}</p>}
              </div>

              {!isSupabaseEnabled && (
                <>
                  <label className="flex items-start gap-2.5 text-xs text-[var(--text-muted)] cursor-pointer leading-relaxed">
                    <input
                      type="checkbox"
                      checked={acceptedTerms}
                      onChange={(e) => setAcceptedTerms(e.target.checked)}
                      className="w-4 h-4 rounded accent-[var(--accent-primary)] mt-0.5 shrink-0"
                    />
                    <span>I acknowledge this runs in local browser mode with no server account.</span>
                  </label>
                  {errors.terms && <p className="text-xs text-red-500">{errors.terms}</p>}
                </>
              )}

              <Button type="submit" fullWidth size="lg" disabled={submitting}>
                {submitting ? 'Creating account…' : 'Create account'}
              </Button>
            </form>

            <div className="my-5 flex items-center gap-3 text-xs text-[var(--text-muted)]">
              <span className="h-px flex-1 bg-[var(--border-hairline)]" />
              <span>or</span>
              <span className="h-px flex-1 bg-[var(--border-hairline)]" />
            </div>

            <Link to="/dashboard">
              <Button variant="secondary" fullWidth size="md">
                Try without an account
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </>
        )}

        <p className="mt-6 text-center text-sm text-[var(--text-muted)]">
          Already have an account?{' '}
          <Link to="/signin" className="font-medium text-[var(--accent-primary)]">
            Sign in
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
