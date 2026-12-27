import { Link } from 'react-router-dom';
import { BrandMark } from './BrandMark';

export function Footer() {
  return (
    <footer className="bg-[var(--bg-surface)] border-t border-[var(--border-hairline)] theme-smooth">
      <div className="max-w-7xl mx-auto px-5 sm:px-8 py-14">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
          <div className="md:col-span-5">
            <Link to="/" aria-label="Sutra.fm home">
              <BrandMark />
            </Link>
            <p className="mt-4 text-sm text-[var(--text-muted)] leading-relaxed max-w-sm">
              Turn anything worth learning — books, lecture notes, research papers, articles, and PDFs — into calm audio learning experiences in Indian languages.
            </p>
            <p className="mt-4 text-xs text-[var(--text-muted)]">
              Turn anything worth learning into something worth remembering.
            </p>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-sm font-semibold text-[var(--text-heading)] mb-3.5">Explore</h3>
            <ul className="space-y-2.5 text-sm text-[var(--text-muted)]">
              <li><a href="/#discover" className="hover:text-[var(--text-heading)] transition-colors">Discover</a></li>
              <li><a href="/#how-it-works" className="hover:text-[var(--text-heading)] transition-colors">How it works</a></li>
              <li><a href="/#experience" className="hover:text-[var(--text-heading)] transition-colors">Experience</a></li>
              <li><a href="/#languages" className="hover:text-[var(--text-heading)] transition-colors">Languages</a></li>
            </ul>
          </div>

          <div className="md:col-span-2">
            <h3 className="text-sm font-semibold text-[var(--text-heading)] mb-3.5">Account</h3>
            <ul className="space-y-2.5 text-sm text-[var(--text-muted)]">
              <li><Link to="/signin" className="hover:text-[var(--text-heading)] transition-colors">Sign in</Link></li>
              <li><Link to="/signup" className="hover:text-[var(--text-heading)] transition-colors">Start learning</Link></li>
              <li><Link to="/dashboard" className="hover:text-[var(--text-heading)] transition-colors">Open dashboard</Link></li>
            </ul>
          </div>

          <div className="md:col-span-3">
            <h3 className="text-sm font-semibold text-[var(--text-heading)] mb-3.5">Languages</h3>
            <p className="text-sm text-[var(--text-muted)] leading-relaxed">
              English · हिन्दी · ગુજરાતી · தமிழ் · Hinglish
            </p>
            <p className="mt-4 text-xs text-[var(--text-muted)] leading-relaxed">
              Interactive frontend preview. Live AI extraction and voice synthesis connect in the next phase.
            </p>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[var(--text-muted)]">
          <p>© {new Date().getFullYear()} Sutra.fm. All rights reserved.</p>
          <p>Made for students, researchers, readers & curious minds</p>
        </div>
      </div>
    </footer>
  );
}
