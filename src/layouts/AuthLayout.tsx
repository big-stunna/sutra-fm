import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { BookOpen } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { ThemeToggle } from '../components/ThemeToggle';

interface AuthLayoutProps {
  headline: string;
  subcopy: string;
  children: ReactNode;
}

export function AuthLayout({ headline, subcopy, children }: AuthLayoutProps) {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] grid grid-cols-1 lg:grid-cols-12 theme-smooth">
      <aside className="hidden lg:flex lg:col-span-5 xl:col-span-6 bg-[var(--bg-surface-secondary)] border-r border-[var(--border-hairline)] p-12 xl:p-16 flex-col justify-between paper-grid">
        <div className="flex items-center justify-between">
          <Link to="/" aria-label="Sutra.fm home">
            <BrandMark />
          </Link>
          <ThemeToggle compact />
        </div>

        <div className="max-w-lg my-10">
          <h1 className="font-editorial text-4xl xl:text-[44px] font-semibold text-[var(--text-heading)] leading-[1.12] tracking-[-0.02em]">
            {headline}
          </h1>
          <p className="mt-4 text-base text-[var(--text-muted)] leading-relaxed">{subcopy}</p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65 }}
            className="mt-10 surface-card rounded-2xl p-6 soft-elevation max-w-md"
          >
            <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pb-4 border-b border-[var(--border-hairline)]">
              <span className="inline-flex items-center gap-2 font-medium text-[var(--text-heading)]">
                <BookOpen className="w-4 h-4 text-[var(--accent-primary)]" />
                Knowledge reflection
              </span>
              <span className="font-mono font-tabular">2:14</span>
            </div>
            <div className="mt-5 flex items-end gap-1.5 h-12" aria-hidden="true">
              {[24, 48, 36, 76, 58, 90, 44, 70, 52, 84, 40, 66, 34, 58, 46, 30].map((h, idx) => (
                <span key={idx} className={`flex-1 rounded-full ${idx < 9 ? 'bg-[var(--accent-primary)]' : 'bg-[var(--accent-highlight)]'}`} style={{ height: `${h}%` }} />
              ))}
            </div>
            <div className="mt-5 pt-4 border-t border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
              English · हिन्दी · ગુજરાતી · தமிழ் · Hinglish
            </div>
          </motion.div>
        </div>

        <p className="text-xs text-[var(--text-muted)]">
          Turn anything worth learning into something worth remembering.
        </p>
      </aside>

      <main className="lg:col-span-7 xl:col-span-6 flex flex-col justify-between p-6 sm:p-10 lg:p-12">
        <div className="lg:hidden mb-8 flex items-center justify-between">
          <Link to="/" aria-label="Sutra.fm home"><BrandMark /></Link>
          <ThemeToggle compact />
        </div>

        <div className="w-full max-w-[440px] mx-auto my-auto">{children}</div>

        <div className="mt-10 text-center text-xs text-[var(--text-muted)]">
          <Link to="/" className="hover:text-[var(--text-heading)] transition-colors">← Back to Sutra.fm home</Link>
        </div>
      </main>
    </div>
  );
}
