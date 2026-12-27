import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { AuthLayout } from '../layouts/AuthLayout';
import { Button } from '../components/Button';
import { useDemoAuth } from '../context/DemoAuthContext';

type SignInMode = 'signin' | 'forgot' | 'recovery';

export function SignIn() {
  const navigate = useNavigate();
  const { isSupabaseEnabled, isRecoveryMode, signInDemo, signInWithEmail, sendPasswordReset, updatePassword } =
    useDemoAuth();

  const [mode, setMode] = useState<SignInMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isRecoveryMode) {
      setMode('recovery');
      setNotice('Enter a new password for your account.');
    }
  }, [isRecoveryMode]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setNotice('');

    if (mode === 'forgot') {
      if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setErrors({ email: 'Enter a valid email address.' });
        return;
      }
      setErrors({});
      setSubmitting(true);
      try {
        await sendPasswordReset(email);
        setNotice('Check your inbox for a password reset link.');
      } catch (err) {
        setErrors({ form: err instanceof Error ? err.message : 'Could not send reset email.' });
      } finally {
        setSubmitting(false);
      }
      return;
    }

    if (mode === 'recovery') {
      const next: Record<string, string> = {};
      if (newPassword.length < 8) next.newPassword = 'Use at least 8 characters.';
      if (confirmPassword !== newPassword) next.confirmPassword = 'Passwords do not match.';
      setErrors(next);
      if (Object.keys(next).length > 0) return;
      setSubmitting(true);
      try {
        await updatePassword(newPassword);
        navigate('/dashboard');
      } catch (err) {
        setErrors({ form: err instanceof Error ? err.message : 'Could not update password.' });
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const nextErrors: Record<string, string> = {};
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!password || password.length < 6) {
      nextErrors.password = isSupabaseEnabled
        ? 'Enter your password (at least 6 characters).'
        : 'Use at least 6 characters for this demo sign-in.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (!isSupabaseEnabled) {
      signInDemo(email);
      navigate('/dashboard');
      return;
    }

    setSubmitting(true);
    try {
      await signInWithEmail(email, password);
      navigate('/dashboard');
    } catch (err) {
      setErrors({ form: err instanceof Error ? err.message : 'Sign-in failed. Check your credentials.' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      headline="Welcome back to your learning universe."
      subcopy="Pick up where your last audio session left off, in the language that feels like home."
    >
      <div className="surface-card rounded-3xl p-7 sm:p-8 soft-elevation">
        {!isSupabaseEnabled && (
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-2">Local demo sign-in</p>
        )}
        <h2 className="font-editorial text-3xl font-semibold text-[var(--text-heading)]">
          {mode === 'forgot' ? 'Reset password' : mode === 'recovery' ? 'Set new password' : 'Sign in'}
        </h2>
        <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">
          {mode === 'forgot'
            ? 'Enter the email address on your account and we will send you a reset link.'
            : mode === 'recovery'
              ? 'Choose a new password of at least 8 characters.'
              : isSupabaseEnabled
                ? 'Sign in with your email and password to sync your lessons across devices.'
                : 'Local browser mode — credentials are not sent to a server.'}
        </p>

        {notice && (
          <div className="mt-5 p-3.5 rounded-xl surface-secondary text-xs text-[var(--text-main)] flex items-start gap-2.5 leading-relaxed">
            <CheckCircle2 className="w-4 h-4 text-[var(--accent-success)] shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        {errors.form && (
          <div className="mt-5 p-3.5 rounded-xl surface-secondary border border-red-500/40 text-xs text-red-500 flex items-start gap-2.5 leading-relaxed">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{errors.form}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          {mode !== 'recovery' && (
            <div>
              <label htmlFor="signin-email" className="block text-sm font-medium text-[var(--text-heading)] mb-1.5">
                Email address
              </label>
              <input
                id="signin-email"
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (errors.email) setErrors((p) => ({ ...p, email: '' }));
                }}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:outline-none"
              />
              {errors.email && <p className="mt-1.5 text-xs text-red-500">{errors.email}</p>}
            </div>
          )}

          {mode === 'signin' && (
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="signin-password" className="block text-sm font-medium text-[var(--text-heading)]">
                  Password
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setErrors({});
                    if (isSupabaseEnabled) {
                      setMode('forgot');
                      setNotice('');
                    } else {
                      setNotice('Password reset is unavailable in local demo mode. Enter any valid email and 6+ character password to explore.');
                    }
                  }}
                  className="text-xs font-medium text-[var(--accent-primary)] cursor-pointer"
                >
                  Forgot password?
                </button>
              </div>
              <div className="relative">
                <input
                  id="signin-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) setErrors((p) => ({ ...p, password: '' }));
                  }}
                  placeholder="Enter your password"
                  className="w-full pl-3.5 pr-11 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[var(--text-muted)] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="mt-1.5 text-xs text-red-500">{errors.password}</p>}
            </div>
          )}

          {mode === 'recovery' && (
            <>
              <div>
                <label htmlFor="rec-pw" className="block text-sm font-medium text-[var(--text-heading)] mb-1.5">
                  New password
                </label>
                <input
                  id="rec-pw"
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="At least 8 characters"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                {errors.newPassword && <p className="mt-1.5 text-xs text-red-500">{errors.newPassword}</p>}
              </div>
              <div>
                <label htmlFor="rec-cpw" className="block text-sm font-medium text-[var(--text-heading)] mb-1.5">
                  Confirm new password
                </label>
                <input
                  id="rec-cpw"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:outline-none"
                />
                {errors.confirmPassword && <p className="mt-1.5 text-xs text-red-500">{errors.confirmPassword}</p>}
              </div>
            </>
          )}

          {!isSupabaseEnabled && mode === 'signin' && (
            <label className="flex items-center gap-2.5 text-xs text-[var(--text-muted)] cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="w-4 h-4 rounded accent-[var(--accent-primary)]"
              />
              Remember my demo profile for this session
            </label>
          )}

          <Button type="submit" fullWidth size="lg" disabled={submitting}>
            {mode === 'forgot'
              ? submitting ? 'Sending link…' : 'Send reset link'
              : mode === 'recovery'
                ? submitting ? 'Updating…' : 'Save new password'
                : isSupabaseEnabled
                  ? submitting ? 'Signing in…' : 'Sign in'
                  : 'Sign in to demo dashboard'}
          </Button>

          {mode !== 'signin' && (
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setErrors({});
                setNotice('');
              }}
              className="w-full text-center text-xs font-medium text-[var(--accent-primary)] cursor-pointer pt-1"
            >
              Back to sign in
            </button>
          )}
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

        <p className="mt-6 text-center text-sm text-[var(--text-muted)]">
          New to Sutra.fm?{' '}
          <Link to="/signup" className="font-medium text-[var(--accent-primary)]">
            Create an account
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
}
