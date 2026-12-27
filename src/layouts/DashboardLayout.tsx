import { useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Menu } from 'lucide-react';
import { BrandMark } from '../components/BrandMark';
import { DashboardSidebar, type DashboardTab } from '../components/DashboardSidebar';

interface DashboardLayoutProps {
  activeTab: DashboardTab;
  onTabChange: (tab: DashboardTab) => void;
  children: ReactNode;
}

export function DashboardLayout({ activeTab, onTabChange, children }: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-[#F7FAFF] flex">
      <DashboardSidebar
        activeTab={activeTab}
        onTabChange={onTabChange}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Compact mobile top bar */}
        <header className="lg:hidden sticky top-0 z-40 h-[60px] bg-white/95 backdrop-blur-md border-b border-[#E4EAF3] px-4 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label="Open dashboard menu"
            className="p-2 -ml-2 rounded-lg text-[#17345F] hover:bg-[#EAF2FF] cursor-pointer"
          >
            <Menu className="w-5 h-5" />
          </button>
          <Link to="/" aria-label="Sutra.fm home">
            <BrandMark />
          </Link>
          <span className="w-9" aria-hidden="true" />
        </header>

        <main className="flex-1 w-full max-w-[1280px] mx-auto px-5 sm:px-8 py-8 sm:py-10">
          {children}
        </main>
      </div>
    </div>
  );
}
