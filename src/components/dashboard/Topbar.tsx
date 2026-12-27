import { useState } from 'react';
import { Bell, Flame, Globe, Menu, Search, X } from 'lucide-react';
import { useDemoAuth } from '../../context/DemoAuthContext';
import { useLearning } from '../../context/LearningContext';
import { LANGUAGE_OPTIONS, type SupportedLanguage } from '../../data/demoExperiences';
import { ThemeToggle } from '../ThemeToggle';
import type { UniverseTab } from './Sidebar';

interface TopbarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenMobileMenu: () => void;
  onNavigateTab: (tab: UniverseTab) => void;
}

export function Topbar({
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  onNavigateTab,
}: TopbarProps) {
  const { user, updatePreferredLanguage } = useDemoAuth();
  const { state, markLanguageExplored } = useLearning();
  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 h-[68px] bg-[var(--bg-surface)]/92 backdrop-blur-md border-b border-[var(--border-hairline)] px-4 sm:px-8 flex items-center justify-between gap-4 theme-smooth">
      <div className="flex items-center gap-3 flex-1 max-w-xl min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 -ml-1 rounded-lg text-[var(--text-heading)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="relative flex-1 min-w-0">
          <Search
            className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search papers, notes, ideas, topics..."
            aria-label="Search knowledge and experiences"
            className="w-full pl-10 pr-9 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] placeholder:text-[var(--text-muted)] focus:bg-[var(--bg-surface)] focus:border-[var(--accent-primary)] focus:outline-none transition-colors"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        <button
          type="button"
          onClick={() => onNavigateTab('learning')}
          className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-surface-secondary)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-heading)] cursor-pointer whitespace-nowrap"
        >
          <Flame className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
          <span className="font-mono font-tabular">{state.streakDays}d</span>
        </button>

        <div className="relative hidden md:flex items-center">
          <Globe className="w-3.5 h-3.5 text-[var(--text-muted)] absolute left-3 pointer-events-none" />
          <select
            value={user.preferredLanguage}
            onChange={(e) => {
              const lang = e.target.value as SupportedLanguage;
              updatePreferredLanguage(lang);
              markLanguageExplored(lang);
            }}
            aria-label="Select learning language"
            className="pl-8 pr-7 py-1.5 text-xs font-medium text-[var(--text-heading)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl cursor-pointer focus:border-[var(--accent-primary)] focus:outline-none"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.nativeLabel}
              </option>
            ))}
          </select>
        </div>

        <ThemeToggle compact />

        <div className="relative">
          <button
            type="button"
            onClick={() => setNotifOpen((p) => !p)}
            aria-label="Recent activity"
            className="w-9 h-9 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-heading)] hover:bg-[var(--bg-surface-secondary)] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" />
          </button>

          {notifOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} aria-hidden="true" />
              <div className="absolute right-0 mt-2 w-80 surface-card rounded-2xl soft-elevation-lg z-20 p-4">
                <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)]">
                  <p className="text-sm font-semibold text-[var(--text-heading)]">Recent activity</p>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onNavigateTab('learning');
                    }}
                    className="text-xs font-medium text-[var(--accent-primary)] cursor-pointer"
                  >
                    See all
                  </button>
                </div>
                <ul className="divide-y divide-[var(--border-hairline)] mt-1 max-h-64 overflow-y-auto">
                  {state.activityLog.slice(0, 5).map((entry) => (
                    <li key={entry.id} className="py-2.5 flex items-start justify-between gap-3 text-xs">
                      <span className="text-[var(--text-main)] leading-relaxed">{entry.label}</span>
                      {entry.xp > 0 && (
                        <span className="font-mono font-tabular font-medium text-[var(--accent-success)] shrink-0">
                          +{entry.xp} XP
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => onNavigateTab('settings')}
          aria-label="Open profile settings"
          className="rounded-full ring-2 ring-transparent hover:ring-[var(--accent-primary)]/40 transition-all cursor-pointer shrink-0"
        >
          <img
            src={user.avatarUrl}
            alt={user.name}
            referrerPolicy="no-referrer"
            className="w-8 h-8 rounded-full object-cover border border-[var(--border-strong)]"
          />
        </button>
      </div>
    </header>
  );
}
