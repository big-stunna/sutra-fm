import { useState } from 'react';
import { Bell, CheckCheck, Globe, Menu, Search, Share2, X } from 'lucide-react';
import { useDemoAuth } from '../../context/DemoAuthContext';
import { useLearning } from '../../context/LearningContext';
import { useCommunity } from '../../context/CommunityContext';
import { LANGUAGE_OPTIONS, type SupportedLanguage } from '../../data/demoExperiences';
import { ThemeToggle } from '../ThemeToggle';
import type { UniverseTab } from './Sidebar';

interface TopbarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenMobileMenu: () => void;
  onOpenPublish: () => void;
  onNavigateTab: (tab: UniverseTab) => void;
}

export function Topbar({
  searchQuery,
  onSearchChange,
  onOpenMobileMenu,
  onOpenPublish,
  onNavigateTab,
}: TopbarProps) {
  const { user, updatePreferredLanguage } = useDemoAuth();
  const { markLanguageExplored } = useLearning();
  const { notifications, unreadCount, markNotificationRead, markAllNotificationsRead } = useCommunity();
  const [notifOpen, setNotifOpen] = useState(false);

  return (
    <header className="sticky top-0 z-30 h-[64px] bg-[var(--bg-surface)]/92 backdrop-blur-md border-b border-[var(--border-hairline)] px-4 sm:px-8 flex items-center justify-between gap-4 theme-smooth">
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
            placeholder="Search notes, papers, ideas, educators..."
            aria-label="Search knowledge, community, and experiences"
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
          onClick={onOpenPublish}
          className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--bg-surface-secondary)] hover:bg-[var(--bg-surface-hover)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--text-heading)] transition-colors cursor-pointer whitespace-nowrap"
        >
          <Share2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" aria-hidden="true" />
          Publish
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
            className="pl-8 pr-6 py-2 text-xs font-medium text-[var(--text-heading)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl cursor-pointer focus:border-[var(--accent-primary)] focus:outline-none"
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
            aria-label={`Notifications (${unreadCount} unread)`}
            className="relative w-9 h-9 rounded-xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] text-[var(--text-muted)] hover:text-[var(--text-heading)] hover:bg-[var(--bg-surface-secondary)] flex items-center justify-center transition-colors cursor-pointer"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[var(--accent-primary)] text-white dark:text-[#0B1220] text-[10px] font-mono font-tabular font-semibold flex items-center justify-center leading-none">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setNotifOpen(false)} aria-hidden="true" />
              <div className="absolute right-0 mt-2 w-80 sm:w-96 surface-card rounded-2xl soft-elevation-lg z-20 p-4">
                <div className="flex items-center justify-between pb-3 border-b border-[var(--border-hairline)]">
                  <p className="text-sm font-semibold text-[var(--text-heading)]">Notifications</p>
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:opacity-80 cursor-pointer"
                  >
                    <CheckCheck className="w-3.5 h-3.5" />
                    Mark all read
                  </button>
                </div>
                <ul className="divide-y divide-[var(--border-hairline)] mt-1 max-h-72 overflow-y-auto">
                  {notifications.map((item) => (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          markNotificationRead(item.id);
                          setNotifOpen(false);
                          if (item.targetTab) onNavigateTab(item.targetTab);
                        }}
                        className="w-full text-left py-3 px-1.5 rounded-lg hover:bg-[var(--bg-surface-secondary)]/60 transition-colors cursor-pointer"
                      >
                        <div className="flex items-baseline justify-between gap-2">
                          <p className="text-[13px] font-medium text-[var(--text-heading)] leading-snug">
                            {item.title}
                          </p>
                          <span className="text-[11px] text-[var(--text-muted)] whitespace-nowrap shrink-0">
                            {item.timestamp}
                          </span>
                        </div>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5 leading-relaxed">
                          {item.description}
                        </p>
                      </button>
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
