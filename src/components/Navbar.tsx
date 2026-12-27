import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion, useScroll, useSpring } from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { BrandMark } from './BrandMark';
import { Button } from './Button';
import { ThemeToggle } from './ThemeToggle';

const NAV_LINKS = [
  { label: 'Discover', href: '#discover' },
  { label: 'How it works', href: '#how-it-works' },
  { label: 'Experience', href: '#experience' },
  { label: 'Languages', href: '#languages' },
];

export function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('');
  const location = useLocation();
  const isLanding = location.pathname === '/';

  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, { stiffness: 140, damping: 26, restDelta: 0.001 });

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!isLanding) {
      setActiveSection('');
      return;
    }
    const ids = ['discover', 'how-it-works', 'experience', 'languages'];
    const obs = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActiveSection(`#${entry.target.id}`);
        }
      },
      { rootMargin: '-30% 0px -55% 0px' }
    );
    ids.forEach((id) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, [isLanding]);

  const handleNavClick = (href: string) => {
    setMobileOpen(false);
    if (!isLanding) return;
    document.getElementById(href.replace('#', ''))?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[var(--bg-surface)]/92 backdrop-blur-md border-b border-[var(--border-hairline)]'
          : 'bg-transparent border-b border-transparent'
      }`}
    >
      <div className="max-w-7xl mx-auto px-5 sm:px-8 h-[70px] flex items-center justify-between gap-6">
        <Link to="/" aria-label="Sutra.fm home" className="shrink-0">
          <BrandMark />
        </Link>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[var(--text-muted)]" aria-label="Primary">
          {NAV_LINKS.map((link) => {
            const active = activeSection === link.href;
            return isLanding ? (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleNavClick(link.href);
                }}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[var(--text-heading)] ${
                  active ? 'text-[var(--text-heading)]' : ''
                }`}
              >
                {link.label}
                {active && (
                  <motion.span
                    layoutId="landing-nav-indicator"
                    className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] bg-[var(--accent-primary)] rounded-full"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  />
                )}
              </a>
            ) : (
              <Link
                key={link.href}
                to={`/${link.href}`}
                className="py-1 whitespace-nowrap shrink-0 transition-colors hover:text-[var(--text-heading)]"
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-3 shrink-0">
          <ThemeToggle compact />
          <Link
            to="/signin"
            className="text-sm font-medium text-[var(--text-heading)] hover:text-[var(--accent-primary)] transition-colors whitespace-nowrap shrink-0 px-2 py-1.5"
          >
            Sign in
          </Link>
          <Link to="/signup" className="shrink-0">
            <Button size="sm">Start learning</Button>
          </Link>
        </div>

        <div className="flex md:hidden items-center gap-2">
          <ThemeToggle compact />
          <button
            type="button"
            onClick={() => setMobileOpen((p) => !p)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            className="w-9 h-9 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-heading)] flex items-center justify-center cursor-pointer"
          >
            {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {isLanding && (
        <motion.div
          style={{ scaleX }}
          className="h-[2px] bg-[var(--accent-primary)]/75 origin-left"
          aria-hidden="true"
        />
      )}

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.18 }}
            className="md:hidden bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-5 pt-3 pb-5 soft-elevation"
          >
            <nav className="flex flex-col divide-y divide-[var(--border-hairline)]">
              {NAV_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => {
                    e.preventDefault();
                    handleNavClick(link.href);
                  }}
                  className="py-3 text-[15px] font-medium text-[var(--text-heading)]"
                >
                  {link.label}
                </a>
              ))}
            </nav>
            <div className="mt-4 pt-4 border-t border-[var(--border-hairline)] flex flex-col gap-2.5">
              <Link to="/signin" onClick={() => setMobileOpen(false)}>
                <Button variant="secondary" fullWidth>
                  Sign in
                </Button>
              </Link>
              <Link to="/signup" onClick={() => setMobileOpen(false)}>
                <Button fullWidth>Start learning</Button>
              </Link>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
