import { motion } from 'framer-motion';
import { Link, useNavigate } from 'react-router-dom';
import {
  Award,
  BookMarked,
  Briefcase,
  Building2,
  Compass,
  FileText,
  FolderKanban,
  GraduationCap,
  HelpCircle,
  Home,
  Layers,
  LineChart,
  LogIn,
  LogOut,
  Network,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Settings,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { BrandMark } from '../BrandMark';
import { useDemoAuth } from '../../context/DemoAuthContext';

export type UniverseTab =
  | 'home'
  | 'explore'
  | 'library'
  | 'learning'
  | 'community'
  | 'research'
  | 'collections'
  | 'following'
  | 'studio'
  | 'classrooms'
  | 'institutions'
  | 'moderation'
  | 'achievements'
  | 'knowledge-map'
  | 'flashcards'
  | 'progress'
  | 'settings'
  | 'help';

interface SidebarProps {
  activeTab: UniverseTab;
  onTabChange: (tab: UniverseTab) => void;
  onOpenCreate: () => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_GROUPS: {
  label: string;
  items: { id: UniverseTab; label: string; icon: typeof Home }[];
}[] = [
  {
    label: 'Learn',
    items: [
      { id: 'home', label: 'Home', icon: Home },
      { id: 'explore', label: 'Explore', icon: Compass },
      { id: 'library', label: 'My Library', icon: BookMarked },
      { id: 'learning', label: 'My Learning', icon: LineChart },
    ],
  },
  {
    label: 'Community',
    items: [
      { id: 'community', label: 'Community Feed', icon: Users },
      { id: 'research', label: 'Research & Resources', icon: FileText },
      { id: 'collections', label: 'Collections', icon: FolderKanban },
      { id: 'following', label: 'Following', icon: UserCheck },
    ],
  },
  {
    label: 'Academic',
    items: [
      { id: 'studio', label: 'Academic Studio', icon: Briefcase },
      { id: 'classrooms', label: 'Classrooms', icon: GraduationCap },
      { id: 'institutions', label: 'Institutions', icon: Building2 },
    ],
  },
  {
    label: 'Personal',
    items: [
      { id: 'achievements', label: 'Achievements', icon: Award },
      { id: 'knowledge-map', label: 'Knowledge Map', icon: Network },
      { id: 'flashcards', label: 'Flashcards', icon: Layers },
      { id: 'progress', label: 'Progress', icon: TrendingUp },
    ],
  },
];

export function Sidebar({
  activeTab,
  onTabChange,
  onOpenCreate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const { user, isSignedIn, isSupabaseEnabled, signOut } = useDemoAuth();
  const navigate = useNavigate();

  const handleSelect = (tab: UniverseTab) => {
    onTabChange(tab);
    onCloseMobile();
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const renderContent = (isMobileDrawer = false) => {
    const isNarrow = collapsed && !isMobileDrawer;

    return (
      <div className="h-full flex flex-col bg-[var(--bg-surface)] border-r border-[var(--border-hairline)] theme-smooth">
        <div
          className={`h-[68px] flex items-center border-b border-[var(--border-hairline)] shrink-0 ${
            isNarrow ? 'justify-center px-3' : 'justify-between px-5'
          }`}
        >
          <Link to="/" aria-label="Sutra.fm home" className="shrink-0">
            <BrandMark compact={isNarrow} />
          </Link>

          {!isMobileDrawer ? (
            <button
              type="button"
              onClick={onToggleCollapse}
              title={isNarrow ? 'Expand sidebar' : 'Collapse sidebar'}
              aria-label={isNarrow ? 'Expand sidebar' : 'Collapse sidebar'}
              className="hidden lg:inline-flex items-center justify-center w-8 h-8 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-heading)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer"
            >
              {isNarrow ? <PanelLeftOpen className="w-4 h-4" /> : <PanelLeftClose className="w-4 h-4" />}
            </button>
          ) : (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="inline-flex items-center justify-center w-8 h-8 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-heading)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        <div className={`px-3 pt-4 pb-2 ${isNarrow ? 'flex justify-center' : ''}`}>
          <motion.button
            type="button"
            whileHover={{ y: -1 }}
            whileTap={{ scale: 0.98 }}
            onClick={() => {
              onCloseMobile();
              onOpenCreate();
            }}
            title="Create Experience"
            aria-label="Create Experience"
            className={`bg-[var(--accent-primary)] hover:opacity-95 text-white dark:text-[#0B1220] font-medium text-sm rounded-xl transition-opacity cursor-pointer flex items-center justify-center gap-2 whitespace-nowrap ${
              isNarrow ? 'w-11 h-11 p-0' : 'w-full py-2.5 px-4'
            }`}
          >
            <Plus className="w-4 h-4 shrink-0" aria-hidden="true" />
            {!isNarrow && <span>Create Experience</span>}
          </motion.button>
        </div>

        <nav className="flex-1 px-3 py-2 space-y-4 overflow-y-auto" aria-label="Workspace navigation">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="space-y-0.5">
              {!isNarrow && (
                <p className="px-3.5 pb-1.5 text-[11px] font-medium tracking-[0.04em] text-[var(--text-muted)]">
                  {group.label}
                </p>
              )}
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelect(item.id)}
                    title={isNarrow ? item.label : undefined}
                    aria-current={active ? 'page' : undefined}
                    className={`relative w-full flex items-center rounded-xl text-[13.5px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      isNarrow ? 'justify-center p-2.5' : 'gap-3 px-3.5 py-2'
                    } ${
                      active
                        ? 'text-[var(--accent-primary)]'
                        : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-secondary)] hover:text-[var(--text-heading)]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId={isMobileDrawer ? 'mobile-sidebar-active' : 'desktop-sidebar-active'}
                        className="absolute inset-0 bg-[var(--bg-surface-secondary)] rounded-xl"
                        transition={{ type: 'spring', stiffness: 440, damping: 36 }}
                      />
                    )}
                    <Icon className="relative z-10 w-[17px] h-[17px] shrink-0" aria-hidden="true" />
                    {!isNarrow && <span className="relative z-10 truncate">{item.label}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="px-3 py-3 border-t border-[var(--border-hairline)] space-y-0.5 shrink-0">
          {user.isModerator && (
            <button
              type="button"
              onClick={() => handleSelect('moderation')}
              className={`w-full flex items-center rounded-xl text-[13.5px] font-medium transition-colors cursor-pointer ${
                isNarrow ? 'justify-center p-2.5' : 'gap-3 px-3.5 py-2'
              } ${
                activeTab === 'moderation'
                  ? 'bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)]'
                  : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-secondary)] hover:text-[var(--text-heading)]'
              }`}
            >
              <ShieldCheck className="w-[17px] h-[17px] shrink-0" />
              {!isNarrow && <span>Moderation Queue</span>}
            </button>
          )}
          <button
            type="button"
            onClick={() => handleSelect('settings')}
            className={`w-full flex items-center rounded-xl text-[13.5px] font-medium transition-colors cursor-pointer ${
              isNarrow ? 'justify-center p-2.5' : 'gap-3 px-3.5 py-2'
            } ${
              activeTab === 'settings'
                ? 'bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)]'
                : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-secondary)] hover:text-[var(--text-heading)]'
            }`}
          >
            <Settings className="w-[17px] h-[17px] shrink-0" />
            {!isNarrow && <span>Settings</span>}
          </button>

          <button
            type="button"
            onClick={() => handleSelect('help')}
            className={`w-full flex items-center rounded-xl text-[13.5px] font-medium transition-colors cursor-pointer ${
              isNarrow ? 'justify-center p-2.5' : 'gap-3 px-3.5 py-2'
            } ${
              activeTab === 'help'
                ? 'bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)]'
                : 'text-[var(--text-muted)] hover:bg-[var(--bg-surface-secondary)] hover:text-[var(--text-heading)]'
            }`}
          >
            <HelpCircle className="w-[17px] h-[17px] shrink-0" />
            {!isNarrow && <span>Help</span>}
          </button>

          <div
            className={`pt-2 mt-2 border-t border-[var(--border-hairline)] flex items-center ${
              isNarrow ? 'flex-col gap-2' : 'justify-between gap-2 px-1.5'
            }`}
          >
            <button
              type="button"
              onClick={() => handleSelect('settings')}
              className={`flex items-center gap-2.5 min-w-0 text-left cursor-pointer rounded-lg p-1 hover:bg-[var(--bg-surface-secondary)] ${
                isNarrow ? 'justify-center' : 'flex-1'
              }`}
            >
              <img
                src={user.avatarUrl}
                alt={user.name}
                referrerPolicy="no-referrer"
                className="w-8 h-8 rounded-full object-cover border border-[var(--border-strong)] shrink-0"
              />
              {!isNarrow && (
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-[var(--text-heading)] truncate">{user.name}</p>
                  <p className="text-[11px] text-[var(--text-muted)] truncate">
                    {isSupabaseEnabled && !isSignedIn
                      ? 'Guest · Not synced'
                      : isSupabaseEnabled && isSignedIn
                        ? 'Synced account'
                        : 'Learner profile'}
                  </p>
                </div>
              )}
            </button>

            {isSupabaseEnabled && !isSignedIn ? (
              <button
                type="button"
                onClick={() => navigate('/signin')}
                title="Sign in to sync"
                aria-label="Sign in"
                className="p-2 rounded-lg text-[var(--accent-primary)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer shrink-0"
              >
                <LogIn className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleSignOut()}
                title="Sign out"
                aria-label="Sign out"
                className="p-2 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-heading)] hover:bg-[var(--bg-surface-secondary)] transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <>
      <motion.aside
        animate={{ width: collapsed ? 76 : 252 }}
        transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
        className="hidden lg:block sticky top-0 h-screen shrink-0 z-30"
      >
        {renderContent(false)}
      </motion.aside>

      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div onClick={onCloseMobile} className="fixed inset-0 bg-black/40 backdrop-blur-[2px]" />
          <motion.aside
            initial={{ x: -280 }}
            animate={{ x: 0 }}
            exit={{ x: -280 }}
            transition={{ duration: 0.24 }}
            className="relative w-[276px] max-w-[85vw] h-full z-10 soft-elevation-lg"
          >
            {renderContent(true)}
          </motion.aside>
        </div>
      )}
    </>
  );
}
