import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';
import { AuthLayout } from '../layouts/AuthLayout';
import { Button } from '../components/Button';
import { useDemoAuth } from '../context/DemoAuthContext';

export function SignIn() {
  const navigate = useNavigate();
  const { signInDemo } = useDemoAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [notice, setNotice] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: { email?: string; password?: string } = {};
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    if (!password || password.length < 6) {
      nextErrors.password = 'Use at least 6 characters for this demo sign-in.';
    }
    setErrors(nextErrors);
    setNotice('');
    if (Object.keys(nextErrors).length > 0) return;

    signInDemo(email);
    navigate('/dashboard');
  };

  return (
    <AuthLayout
      headline="Welcome back to your learning universe."
      subcopy="Pick up where your last audio session left off, in the language that feels like home."
    >
      <div className="surface-card rounded-3xl p-7 sm:p-8 soft-elevation">
        <p className="text-xs font-medium text-[var(--accent-primary)] mb-2">Demo preview sign-in</p>
        <h2 className="font-editorial text-3xl font-semibold text-[var(--text-heading)]">Sign in</h2>
        <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">
          Frontend-only flow. Credentials are not authenticated or saved to a server.
        </p>

        {notice && (
          <div className="mt-5 p-3.5 rounded-xl surface-secondary text-xs text-[var(--text-main)] flex items-start gap-2.5 leading-relaxed">
            <AlertCircle className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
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
                if (errors.email) setErrors((p) => ({ ...p, email: undefined }));
              }}
              placeholder="you@example.com"
              className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:outline-none"
            />
            {errors.email && <p className="mt-1.5 text-xs text-red-500">{errors.email}</p>}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="signin-password" className="block text-sm font-medium text-[var(--text-heading)]">
                Password
              </label>
              <button
                type="button"
                onClick={() =>
                  setNotice('Password reset is unavailable in this frontend preview. Enter any valid email and 6+ character password to explore.')
                }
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
                  if (errors.password) setErrors((p) => ({ ...p, password: undefined }));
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

          <label className="flex items-center gap-2.5 text-xs text-[var(--text-muted)] cursor-pointer select-none pt-1">
            <input type="checkbox" checked={rememberMe} onChange={(e) => setRememberMe(e.target.checked)} className="w-4 h-4 rounded accent-[var(--accent-primary)]" />
            Remember my demo profile for this session
          </label>

          <Button type="submit" fullWidth size="lg">Sign in to demo dashboard</Button>
        </form>

        <div className="my-5 flex items-center gap-3 text-xs text-[var(--text-muted)]">
          <span className="h-px flex-1 bg-[var(--border-hairline)]" />
          <span>or</span>
          <span className="h-px flex-1 bg-[var(--border-hairline)]" />
        </div>

        <button
          type="button"
          onClick={() => setNotice('Google OAuth is not connected in this frontend preview. Submit the form above to enter the dashboard.')}
          className="w-full py-2.5 px-4 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] hover:bg-[var(--bg-surface-secondary)] text-sm font-medium text-[var(--text-heading)] transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
        >
          <span className="w-4 h-4 rounded-full bg-[var(--bg-surface-secondary)] border border-[var(--border-strong)] text-[var(--accent-primary)] text-[10px] font-bold flex items-center justify-center">G</span>
          Continue with Google (preview)
        </button>

        <p className="mt-6 text-center text-sm text-[var(--text-muted)]">
          New to Sutra.fm?{' '}
          <Link to="/signup" className="font-medium text-[var(--accent-primary)]">Create an account</Link>
        </p>
      </div>
    </AuthLayout>
  );
}
