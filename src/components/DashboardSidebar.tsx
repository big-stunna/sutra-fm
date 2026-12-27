import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  History,
  LayoutDashboard,
  LogOut,
  PlusCircle,
  Settings,
  X,
} from 'lucide-react';
import { BrandMark } from './BrandMark';
import { useDemoAuth } from '../context/DemoAuthContext';

export type DashboardTab = 'overview' | 'library' | 'create' | 'history' | 'settings';

interface DashboardSidebarProps {
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
}

const NAV_ITEMS: { id: DashboardTab; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'library', label: 'My Library', icon: BookOpen },
  { id: 'create', label: 'Create New', icon: PlusCircle },
  { id: 'history', label: 'Learning History', icon: History },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function DashboardSidebar({
  activeTab,
  onTabChange,
  mobileOpen = false,
  onCloseMobile,
}: DashboardSidebarProps) {
  const { user, signOutDemo } = useDemoAuth();
  const navigate = useNavigate();
  const [profileOpen, setProfileOpen] = useState(false);

  const handleSelect = (tab: DashboardTab) => {
    onTabChange(tab);
    onCloseMobile?.();
  };

  const handleSignOut = () => {
    signOutDemo();
    navigate('/');
  };

  const sidebarContent = (
    <div className="h-full flex flex-col bg-white border-r border-[#E4EAF3]">
      <div className="h-[68px] px-6 flex items-center justify-between border-b border-[#E4EAF3]">
        <Link to="/" aria-label="Sutra.fm home">
          <BrandMark />
        </Link>
        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close sidebar"
            className="lg:hidden p-1.5 rounded-lg text-[#6B7890] hover:bg-[#EAF2FF] hover:text-[#17345F] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      <nav className="flex-1 p-4 space-y-1" aria-label="Dashboard">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelect(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#EAF2FF] text-[#3478F6]'
                  : 'text-[#6B7890] hover:bg-[#F7FAFF] hover:text-[#17345F]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Bottom user profile section */}
      <div className="p-4 border-t border-[#E4EAF3] relative">
        {profileOpen && (
          <div className="mb-2 p-2 rounded-xl bg-[#F7FAFF] border border-[#E4EAF3] text-xs space-y-1">
            <button
              type="button"
              onClick={() => {
                setProfileOpen(false);
                handleSelect('settings');
              }}
              className="w-full text-left px-2.5 py-1.5 rounded-lg text-[#17243A] hover:bg-white cursor-pointer"
            >
              Language preference: {user.preferredLanguage}
            </button>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-full text-left px-2.5 py-1.5 rounded-lg text-red-600 hover:bg-white cursor-pointer flex items-center gap-1.5"
            >
              <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
              Sign out
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => setProfileOpen((prev) => !prev)}
          className="w-full flex items-center gap-3 p-2 rounded-xl hover:bg-[#F7FAFF] transition-colors text-left cursor-pointer"
        >
          <img
            src={user.avatarUrl}
            alt={user.name}
            referrerPolicy="no-referrer"
            className="w-9 h-9 rounded-full object-cover border border-[#D8E7FF] shrink-0 bg-[#EAF2FF]"
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-[#17345F] truncate">{user.name}</p>
            <p className="text-[11px] text-[#6B7890] truncate">Demo learner</p>
          </div>
        </button>

        <button
          type="button"
          onClick={handleSignOut}
          className="mt-2 w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-[#6B7890] hover:text-[#17345F] hover:bg-[#F7FAFF] rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          Sign out
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:block w-[256px] shrink-0 sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          <div
            onClick={onCloseMobile}
            className="fixed inset-0 bg-[#17345F]/30 backdrop-blur-[1px]"
          />
          <aside className="relative w-[272px] max-w-[85vw] h-full z-10 soft-elevation-lg">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
