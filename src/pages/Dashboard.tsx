import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, Moon, Sun, Trash2 } from 'lucide-react';
import { LearningProvider, useLearning } from '../context/LearningContext';
import { useCommunity } from '../context/CommunityContext';
import { useDemoAuth } from '../context/DemoAuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { LANGUAGE_OPTIONS, type SupportedLanguage } from '../data/demoExperiences';
import { LEVELS, type UniverseExperience } from '../data/learningUniverse';
import { Sidebar, type UniverseTab } from '../components/dashboard/Sidebar';
import { Topbar } from '../components/dashboard/Topbar';
import { WelcomeHero } from '../components/dashboard/WelcomeHero';
import { LearningOverview } from '../components/dashboard/LearningOverview';
import { DailyQuest } from '../components/dashboard/DailyQuest';
import { ExperienceCarousel } from '../components/dashboard/ExperienceCarousel';
import { KnowledgeConstellation } from '../components/dashboard/KnowledgeConstellation';
import { KnowledgeCollection } from '../components/dashboard/KnowledgeCollection';
import { WeeklyActivity } from '../components/dashboard/WeeklyActivity';
import { CommunityPreview } from '../components/dashboard/CommunityPreview';
import { CommunityView, type CommunityMode } from '../components/dashboard/CommunityView';
import { AchievementGrid } from '../components/dashboard/AchievementGrid';
import { ExploreView } from '../components/dashboard/ExploreView';
import { LibraryView } from '../components/dashboard/LibraryView';
import { MyLearningView } from '../components/dashboard/MyLearningView';
import { FlashcardsView } from '../components/dashboard/FlashcardsView';
import { CreateExperienceModal } from '../components/dashboard/CreateExperienceModal';
import { PublishModal } from '../components/dashboard/PublishModal';
import { ExperiencePlayer } from '../components/dashboard/ExperiencePlayer';
import { CelebrationOverlay } from '../components/dashboard/CelebrationOverlay';
import { Button } from '../components/Button';

interface DashboardProps {
  initialTab?: UniverseTab;
}

function DashboardWorkspace({ initialTab = 'home' }: DashboardProps) {
  const { user, updatePreferredLanguage } = useDemoAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const { allExperiences, state, levelInfo, markLanguageExplored, deleteAllMyData } = useLearning();
  const { resetCommunityDemo } = useCommunity();

  const [activeTab, setActiveTab] = useState<UniverseTab>(initialTab);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishPrefill, setPublishPrefill] = useState<{ title: string; expId?: string }>({ title: '' });
  const [activeExperience, setActiveExperience] = useState<UniverseExperience | null>(null);
  const [settingsSaved, setSettingsSaved] = useState('');
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const openPublish = (title = '', expId?: string) => {
    setPublishPrefill({ title, expId });
    setPublishOpen(true);
  };

  const handleGlobalSearch = (q: string) => {
    setSearchQuery(q);
    if (q.trim() && activeTab === 'home') {
      setActiveTab('explore');
    }
  };

  const handleScrollToQuest = () => {
    setActiveTab('home');
    window.setTimeout(() => {
      document.getElementById('daily-quest')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const continueExperiences = allExperiences.filter((e) => {
    const rec = state.records[e.id];
    return (rec?.progress ?? 0) > 0 || e.id.startsWith('up-');
  });
  const sampleExperiences = allExperiences.filter((e) => !e.id.startsWith('up-'));

  const isCommunityTab =
    activeTab === 'community' ||
    activeTab === 'research' ||
    activeTab === 'collections' ||
    activeTab === 'following';

  const communityMode: CommunityMode =
    activeTab === 'research'
      ? 'research'
      : activeTab === 'collections'
        ? 'collections'
        : activeTab === 'following'
          ? 'following'
          : 'feed';

  const handleCommunityModeChange = (mode: CommunityMode) => {
    if (mode === 'feed') setActiveTab('community');
    else setActiveTab(mode);
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-main)] flex theme-smooth">
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenCreate={() => setCreateOpen(true)}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((c) => !c)}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <Topbar
          searchQuery={searchQuery}
          onSearchChange={handleGlobalSearch}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenPublish={() => openPublish()}
          onNavigateTab={setActiveTab}
        />

        <main className="flex-1 w-full max-w-[1320px] mx-auto px-4 sm:px-8 py-7 sm:py-10">
          <AnimatePresence mode="wait">
            {activeTab === 'home' && (
              <motion.div
                key="tab-home"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.24 }}
                className="space-y-12"
              >
                <WelcomeHero
                  onOpenCreate={() => setCreateOpen(true)}
                  onStartDailyQuest={handleScrollToQuest}
                  onOpenPublish={() => openPublish()}
                />

                <LearningOverview />

                <ExperienceCarousel
                  title={continueExperiences.length > 0 ? 'Continue learning' : 'Sample library'}
                  subtitle={
                    continueExperiences.length > 0
                      ? 'Your uploaded lessons and recently started sessions.'
                      : 'Built-in sample lessons to try right away, or upload your own document above.'
                  }
                  experiences={continueExperiences.length > 0 ? continueExperiences : sampleExperiences}
                  onOpenExperience={setActiveExperience}
                />

                <DailyQuest
                  onStartQuest={(questId) => {
                    if (questId === 'quest-revisit') setActiveTab('flashcards');
                    else setActiveTab('explore');
                  }}
                />

                <KnowledgeConstellation onOpenExperience={setActiveExperience} />

                <WeeklyActivity />

                <KnowledgeCollection onRevisit={setActiveExperience} compact />

                <CommunityPreview
                  onOpenFullCommunity={(tab) => setActiveTab(tab ?? 'community')}
                  onOpenPublish={() => openPublish()}
                  onOpenExperience={setActiveExperience}
                />

                <AchievementGrid compact />
              </motion.div>
            )}

            {activeTab === 'explore' && (
              <motion.div key="tab-explore" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                <ExploreView globalSearch={searchQuery} onOpenExperience={setActiveExperience} />
              </motion.div>
            )}

            {activeTab === 'library' && (
              <motion.div key="tab-library" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                <LibraryView
                  globalSearch={searchQuery}
                  onOpenExperience={setActiveExperience}
                  onOpenCreate={() => setCreateOpen(true)}
                />
              </motion.div>
            )}

            {(activeTab === 'learning' || activeTab === 'progress') && (
              <motion.div key="tab-learning" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="space-y-10">
                <LearningOverview />
                <MyLearningView onOpenExperience={setActiveExperience} />
              </motion.div>
            )}

            {isCommunityTab && (
              <motion.div key={`tab-${activeTab}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                <CommunityView
                  mode={communityMode}
                  globalSearch={searchQuery}
                  onModeChange={handleCommunityModeChange}
                  onOpenPublish={() => openPublish()}
                  onOpenExperience={setActiveExperience}
                />
              </motion.div>
            )}

            {activeTab === 'knowledge-map' && (
              <motion.div key="tab-kmap" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="space-y-10">
                <KnowledgeConstellation onOpenExperience={setActiveExperience} expanded />
                <KnowledgeCollection onRevisit={setActiveExperience} />
              </motion.div>
            )}

            {activeTab === 'flashcards' && (
              <motion.div key="tab-flashcards" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                <FlashcardsView
                  onOpenCreate={() => setCreateOpen(true)}
                  onOpenExplore={() => setActiveTab('explore')}
                  onOpenExperience={setActiveExperience}
                />
              </motion.div>
            )}

            {activeTab === 'achievements' && (
              <motion.div key="tab-achievements" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="space-y-8">
                <div>
                  <p className="text-xs font-medium text-[var(--accent-primary)] mb-1.5">Milestones & growth</p>
                  <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)]">Achievements & Levels</h1>
                  <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                    Click any badge to preview and share your milestone card with the community or on social platforms.
                  </p>
                </div>

                <section className="surface-card rounded-3xl p-6 soft-elevation">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
                    <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
                      Level {levelInfo.current.level}: {levelInfo.current.name}
                    </h2>
                    <span className="font-mono font-tabular text-sm font-semibold text-[var(--accent-primary)]">{state.xp} XP total</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
                    {LEVELS.map((lvl) => {
                      const reached = state.xp >= lvl.minXp;
                      const current = levelInfo.current.level === lvl.level;
                      return (
                        <div
                          key={lvl.level}
                          className={`p-4 rounded-xl border ${
                            current
                              ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)]'
                              : reached
                                ? 'bg-[var(--bg-canvas)] border-[var(--accent-success)]/45'
                                : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] opacity-75'
                          }`}
                        >
                          <p className="font-mono font-tabular text-[11px] text-[var(--text-muted)]">Level 0{lvl.level}</p>
                          <p className="mt-1 text-sm font-semibold text-[var(--text-heading)]">{lvl.name}</p>
                          <p className="mt-2 font-mono font-tabular text-[11px] text-[var(--text-muted)]">{lvl.minXp}+ XP</p>
                        </div>
                      );
                    })}
                  </div>
                </section>

                <AchievementGrid />
              </motion.div>
            )}

            {activeTab === 'settings' && (
              <motion.div key="tab-settings" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="max-w-2xl space-y-6">
                <div>
                  <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)]">Settings</h1>
                  <p className="mt-1.5 text-sm text-[var(--text-muted)]">Customize appearance, default language, and local demo data.</p>
                </div>

                <div className="surface-card rounded-3xl p-6 sm:p-7 space-y-6 soft-elevation">
                  <div className="flex items-center gap-4 pb-5 border-b border-[var(--border-hairline)]">
                    <img src={user.avatarUrl} alt={user.name} referrerPolicy="no-referrer" className="w-14 h-14 rounded-full object-cover border border-[var(--border-strong)]" />
                    <div>
                      <p className="text-base font-semibold text-[var(--text-heading)]">{user.name}</p>
                      <p className="text-sm text-[var(--text-muted)]">{user.email}</p>
                    </div>
                  </div>

                  {/* Theme Appearance Selector */}
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-heading)] mb-3">Appearance</p>
                    <div className="grid grid-cols-2 gap-3">
                      {[
                        { id: 'light' as const, label: 'Light Editorial', icon: Sun, desc: 'Airy & optimistic' },
                        { id: 'dark' as const, label: 'Dark Atmosphere', icon: Moon, desc: 'Focused & cinematic' },
                      ].map((mode) => {
                        const Icon = mode.icon;
                        const active = theme === mode.id;
                        return (
                          <button
                            key={mode.id}
                            type="button"
                            onClick={() => setTheme(mode.id)}
                            className={`p-4 rounded-2xl border text-left transition-colors cursor-pointer flex items-center gap-3 ${
                              active
                                ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)]'
                                : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] hover:border-[var(--border-strong)]'
                            }`}
                          >
                            <Icon className={`w-5 h-5 ${active ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}`} />
                            <div>
                              <p className="text-sm font-medium text-[var(--text-heading)]">{mode.label}</p>
                              <p className="text-xs text-[var(--text-muted)]">{mode.desc}</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Language selector */}
                  <div>
                    <p className="text-sm font-semibold text-[var(--text-heading)] mb-3">Default listening language</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {LANGUAGE_OPTIONS.map((lang) => {
                        const active = user.preferredLanguage === lang.id;
                        return (
                          <button
                            key={lang.id}
                            type="button"
                            onClick={() => {
                              updatePreferredLanguage(lang.id as SupportedLanguage);
                              markLanguageExplored(lang.id);
                              setSettingsSaved(`Language updated to ${lang.label}.`);
                              window.setTimeout(() => setSettingsSaved(''), 2200);
                            }}
                            className={`px-4 py-3 rounded-xl border text-left transition-colors cursor-pointer flex items-center justify-between ${
                              active ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)]' : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)]'
                            }`}
                          >
                            <span>
                              <span className="block text-sm font-medium text-[var(--text-heading)]">{lang.nativeLabel}</span>
                              <span className="block text-xs text-[var(--text-muted)]">{lang.label}</span>
                            </span>
                            {active && <CheckCircle2 className="w-4 h-4 text-[var(--accent-primary)]" />}
                          </button>
                        );
                      })}
                    </div>
                    {settingsSaved && <p className="mt-3 text-xs font-medium text-[var(--accent-success)]">{settingsSaved}</p>}
                  </div>

                  <div className="pt-5 border-t border-[var(--border-hairline)] space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <p className="text-sm font-semibold text-[var(--text-heading)]">Delete all my data</p>
                        <p className="text-xs text-[var(--text-muted)]">
                          Remove uploaded lessons, cached IndexedDB audio, notes, flashcards, saved ideas, XP, and community state.
                        </p>
                      </div>
                      {!confirmDeleteAll && (
                        <Button
                          variant="secondary"
                          size="sm"
                          onClick={() => setConfirmDeleteAll(true)}
                        >
                          <Trash2 className="w-3.5 h-3.5 text-red-500" />
                          Delete all my data
                        </Button>
                      )}
                    </div>

                    {confirmDeleteAll && (
                      <div
                        role="alertdialog"
                        aria-label="Confirm delete all local data"
                        className="rounded-2xl surface-secondary border border-red-500/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <p className="text-xs text-[var(--text-heading)] leading-relaxed">
                          This permanently clears all uploaded lessons, generated audio in IndexedDB, notes, flashcards, and progress in this browser.
                        </p>
                        <div className="flex items-center gap-2 shrink-0">
                          <Button variant="secondary" size="sm" onClick={() => setConfirmDeleteAll(false)}>
                            Cancel
                          </Button>
                          <button
                            type="button"
                            onClick={() => {
                              deleteAllMyData();
                              resetCommunityDemo();
                              setConfirmDeleteAll(false);
                              showToast('All local learning data, notes, and cached audio deleted.');
                            }}
                            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 cursor-pointer whitespace-nowrap"
                          >
                            Confirm delete all
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {activeTab === 'help' && (
              <motion.div key="tab-help" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="max-w-2xl space-y-5">
                <h1 className="font-editorial text-3xl sm:text-4xl font-semibold text-[var(--text-heading)]">Help & Demo Guide</h1>
                <div className="surface-card rounded-3xl p-6 space-y-4 text-sm leading-relaxed">
                  <div>
                    <h2 className="font-semibold text-[var(--text-heading)]">What works right now?</h2>
                    <p className="text-[var(--text-muted)] mt-1">
                      Light and dark themes persisted across routes, interactive learning overview rings, daily quests, the Knowledge Constellation with concept detail traversal, weekly analytics across minutes/episodes/quizzes, Sutra Community feed with follows/saves/reactions, resource publishing with visibility and permission settings, shareable milestone cards, and audio lessons with quizzes in five Indian languages.
                    </p>
                  </div>
                  <div className="pt-4 border-t border-[var(--border-hairline)]">
                    <h2 className="font-semibold text-[var(--text-heading)]">Backend readiness</h2>
                    <p className="text-[var(--text-muted)] mt-1">
                      All state uses clean React contexts persisted in local browser storage so live API endpoints, document extraction, speech synthesis, and account syncing can plug in cleanly later.
                    </p>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </main>
      </div>

      <CreateExperienceModal
        open={createOpen}
        defaultLanguage={user.preferredLanguage}
        onClose={() => setCreateOpen(false)}
        onExperienceReady={(created) => setActiveExperience(created)}
      />

      <PublishModal
        open={publishOpen}
        onClose={() => setPublishOpen(false)}
        defaultTitle={publishPrefill.title}
        defaultLinkedExperienceId={publishPrefill.expId}
      />

      <ExperiencePlayer
        experience={activeExperience}
        onClose={() => setActiveExperience(null)}
        onPublishExperience={(exp) => {
          setActiveExperience(null);
          openPublish(exp.title, exp.id);
        }}
      />

      <CelebrationOverlay />
    </div>
  );
}

export function Dashboard({ initialTab = 'home' }: DashboardProps) {
  return (
    <LearningProvider>
      <DashboardWorkspace initialTab={initialTab} />
    </LearningProvider>
  );
}
