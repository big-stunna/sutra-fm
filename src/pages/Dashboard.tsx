import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { CheckCircle2, CloudUpload, ExternalLink, Moon, Sun, Trash2, UserX } from 'lucide-react';
import { LearningProvider, useLearning } from '../context/LearningContext';
import { useCommunity } from '../context/CommunityContext';
import { useDemoAuth } from '../context/DemoAuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { LANGUAGE_OPTIONS, type SupportedLanguage } from '../data/demoExperiences';
import { KNOWLEDGE_CATEGORIES, LEVELS, type UniverseExperience } from '../data/learningUniverse';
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
import { ProfessionalDashboard } from '../components/dashboard/ProfessionalDashboard';
import { ClassroomsView } from '../components/dashboard/ClassroomsView';
import { InstitutionsView } from '../components/dashboard/InstitutionsView';
import { ModerationView } from '../components/dashboard/ModerationView';
import { Button } from '../components/Button';
import type { ActivityVisibility, ProfileVisibility } from '../lib/academic';

interface DashboardProps {
  initialTab?: UniverseTab;
}

function DashboardWorkspace({ initialTab = 'home' }: DashboardProps) {
  const navigate = useNavigate();
  const {
    user,
    isSignedIn,
    isSupabaseEnabled,
    updatePreferredLanguage,
    updateProfile,
    sendPasswordReset,
    deleteAccount,
  } = useDemoAuth();
  const { theme, setTheme } = useTheme();
  const { showToast } = useToast();
  const {
    allExperiences,
    state,
    levelInfo,
    localImportCount,
    importingLocal,
    importLocalLessons,
    dismissLocalImport,
    markLanguageExplored,
    deleteAllMyData,
  } = useLearning();
  const { resetCommunityDemo, myPublications } = useCommunity();

  const [activeTab, setActiveTab] = useState<UniverseTab>(initialTab);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [createOpen, setCreateOpen] = useState(false);
  const [retryExperience, setRetryExperience] = useState<UniverseExperience | null>(null);
  const [publishOpen, setPublishOpen] = useState(false);
  const [publishPrefill, setPublishPrefill] = useState<{ title: string; expId?: string }>({ title: '' });
  const [activeExperience, setActiveExperience] = useState<UniverseExperience | null>(null);
  const [profileName, setProfileName] = useState(user.name);
  const [profileUsername, setProfileUsername] = useState(user.username ?? '');
  const [profileBio, setProfileBio] = useState(user.bio ?? '');
  const [profileInterests, setProfileInterests] = useState<string[]>(user.interests ?? []);
  const [profileVisibility, setProfileVisibility] = useState<ProfileVisibility>(user.profileVisibility ?? 'public');
  const [activityVisibility, setActivityVisibility] = useState<ActivityVisibility>(user.activityVisibility ?? 'public');
  const [savingProfile, setSavingProfile] = useState(false);
  const [settingsSaved, setSettingsSaved] = useState('');
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  useEffect(() => {
    setProfileName(user.name);
    setProfileUsername(user.username ?? '');
    setProfileBio(user.bio ?? '');
    setProfileInterests(user.interests ?? []);
    setProfileVisibility(user.profileVisibility ?? 'public');
    setActivityVisibility(user.activityVisibility ?? 'public');
  }, [user.name, user.username, user.bio, user.interests, user.profileVisibility, user.activityVisibility]);

  useEffect(() => {
    setActiveTab(initialTab);
  }, [initialTab]);

  const openNewCreate = () => {
    setRetryExperience(null);
    setCreateOpen(true);
  };

  const openRetryCreate = (exp: UniverseExperience) => {
    setRetryExperience(exp);
    setCreateOpen(true);
  };

  const handleImportLocal = async () => {
    try {
      const count = await importLocalLessons();
      showToast(`Imported ${count} local ${count === 1 ? 'lesson' : 'lessons'} into your account.`);
    } catch {
      showToast('Could not import local lessons right now.', 'info');
    }
  };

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
        onOpenCreate={openNewCreate}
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
          {user.suspendedAt && (
            <div className="mb-7 surface-secondary border border-red-500/45 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[var(--text-heading)]">Account suspended</p>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  {user.suspendedReason || 'Publishing and community actions are paused.'}
                </p>
              </div>
              <Button size="sm" variant="secondary" onClick={() => setActiveTab('studio')}>
                Submit appeal in Studio
              </Button>
            </div>
          )}

          {isSupabaseEnabled && isSignedIn && !user.isDemo && localImportCount > 0 && (
            <div className="mb-7 surface-card border-[var(--accent-primary)]/45 rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 soft-elevation">
              <div className="flex items-start gap-3">
                <CloudUpload className="w-5 h-5 text-[var(--accent-primary)] shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-semibold text-[var(--text-heading)]">
                    Import {localImportCount} local {localImportCount === 1 ? 'lesson' : 'lessons'}?
                  </p>
                  <p className="text-xs text-[var(--text-muted)] mt-0.5">
                    You created {localImportCount === 1 ? 'a lesson' : 'lessons'} in this browser before signing in. Import {localImportCount === 1 ? 'it' : 'them'} to sync across devices.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button variant="secondary" size="sm" onClick={dismissLocalImport} disabled={importingLocal}>
                  Skip
                </Button>
                <Button size="sm" onClick={() => void handleImportLocal()} disabled={importingLocal}>
                  {importingLocal ? 'Importing…' : 'Import to account'}
                </Button>
              </div>
            </div>
          )}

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
                  onOpenCreate={openNewCreate}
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
                  onRetryExperience={openRetryCreate}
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
                  onOpenCreate={openNewCreate}
                  onRetryExperience={openRetryCreate}
                  onPublishExperience={(exp) => openPublish(exp.title, exp.id)}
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
                  onOpenPublish={(title, expId) => openPublish(title, expId)}
                  onOpenExperience={setActiveExperience}
                />
              </motion.div>
            )}

            {activeTab === 'studio' && (
              <motion.div key="tab-studio" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                <ProfessionalDashboard
                  onOpenPublish={(title, expId) => openPublish(title, expId)}
                  onOpenCreate={openNewCreate}
                />
              </motion.div>
            )}

            {activeTab === 'classrooms' && (
              <motion.div key="tab-classrooms" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                <ClassroomsView />
              </motion.div>
            )}

            {activeTab === 'institutions' && (
              <motion.div key="tab-institutions" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                <InstitutionsView />
              </motion.div>
            )}

            {activeTab === 'moderation' && (
              <motion.div key="tab-moderation" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}>
                <ModerationView />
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
                  onOpenCreate={openNewCreate}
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
                  <p className="mt-1.5 text-sm text-[var(--text-muted)]">
                    {isSupabaseEnabled && isSignedIn && !user.isDemo
                      ? 'Manage your synced profile, appearance, language, and account.'
                      : 'Customize appearance, default language, and local browser data.'}
                  </p>
                </div>

                {isSupabaseEnabled && !isSignedIn && (
                  <div className="surface-secondary rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-[var(--text-heading)]">You are browsing without an account</p>
                      <p className="text-xs text-[var(--text-muted)] mt-0.5">
                        Sign in or create an account to sync lessons, notes, flashcards, and audio across devices.
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Link to="/signin"><Button variant="secondary" size="sm">Sign in</Button></Link>
                      <Link to="/signup"><Button size="sm">Create account</Button></Link>
                    </div>
                  </div>
                )}

                <div className="surface-card rounded-3xl p-6 sm:p-7 space-y-6 soft-elevation">
                  <div className="flex items-center gap-4 pb-5 border-b border-[var(--border-hairline)]">
                    <img src={user.avatarUrl} alt={user.name} referrerPolicy="no-referrer" className="w-14 h-14 rounded-full object-cover border border-[var(--border-strong)]" />
                    <div className="min-w-0">
                      <p className="text-base font-semibold text-[var(--text-heading)] truncate">{user.name}</p>
                      <p className="text-sm text-[var(--text-muted)] truncate">{user.email}</p>
                    </div>
                  </div>

                  {isSupabaseEnabled && isSignedIn && !user.isDemo && (
                    <div className="pb-5 border-b border-[var(--border-hairline)] space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <p className="text-sm font-semibold text-[var(--text-heading)]">Public profile</p>
                        {user.username && (
                          <Link
                            to={`/u/${encodeURIComponent(user.username)}`}
                            className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-primary)] hover:underline"
                          >
                            View @{user.username}
                            <ExternalLink className="w-3 h-3" />
                          </Link>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="prof-name" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                            Display name
                          </label>
                          <input
                            id="prof-name"
                            type="text"
                            value={profileName}
                            onChange={(e) => setProfileName(e.target.value)}
                            placeholder="Your name"
                            className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] focus:border-[var(--accent-primary)] focus:outline-none"
                          />
                        </div>
                        <div>
                          <label htmlFor="prof-username" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                            Username
                          </label>
                          <input
                            id="prof-username"
                            type="text"
                            value={profileUsername}
                            onChange={(e) => setProfileUsername(e.target.value)}
                            placeholder="e.g., ananya-rao"
                            className="w-full px-3.5 py-2 text-sm font-mono rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] focus:border-[var(--accent-primary)] focus:outline-none"
                          />
                        </div>
                      </div>

                      <div>
                        <label htmlFor="prof-bio" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                          Bio (shown on your public profile; email is never shared)
                        </label>
                        <textarea
                          id="prof-bio"
                          rows={2}
                          maxLength={280}
                          value={profileBio}
                          onChange={(e) => setProfileBio(e.target.value)}
                          placeholder="What are you learning or sharing?"
                          className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] focus:border-[var(--accent-primary)] focus:outline-none resize-none"
                        />
                      </div>

                      <div>
                        <p className="text-xs font-medium text-[var(--text-muted)] mb-2">
                          Learning interests (personalizes your Community “For you” feed)
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {KNOWLEDGE_CATEGORIES.map((cat) => {
                            const active = profileInterests.includes(cat);
                            return (
                              <button
                                key={cat}
                                type="button"
                                onClick={() =>
                                  setProfileInterests((prev) =>
                                    prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
                                  )
                                }
                                className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                                  active
                                    ? 'bg-[var(--accent-primary)] text-white dark:text-[#0B1220] border-[var(--accent-primary)]'
                                    : 'bg-[var(--bg-canvas)] text-[var(--text-muted)] border-[var(--border-hairline)] hover:text-[var(--text-heading)]'
                                }`}
                              >
                                {cat}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label htmlFor="settings-prof-vis" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                            Profile visibility
                          </label>
                          <select
                            id="settings-prof-vis"
                            value={profileVisibility}
                            onChange={(e) => setProfileVisibility(e.target.value as ProfileVisibility)}
                            className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                          >
                            <option value="public">Public</option>
                            <option value="members">Signed-in members only</option>
                            <option value="private">Private</option>
                          </select>
                        </div>
                        <div>
                          <label htmlFor="settings-act-vis" className="block text-xs font-medium text-[var(--text-muted)] mb-1">
                            Learning-activity visibility
                          </label>
                          <select
                            id="settings-act-vis"
                            value={activityVisibility}
                            onChange={(e) => setActivityVisibility(e.target.value as ActivityVisibility)}
                            className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                          >
                            <option value="public">Public</option>
                            <option value="followers">Followers only</option>
                            <option value="private">Private</option>
                          </select>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <button
                          type="button"
                          onClick={async () => {
                            try {
                              await sendPasswordReset(user.email);
                              showToast(`Password reset link sent to ${user.email}.`);
                            } catch (err) {
                              showToast(err instanceof Error ? err.message : 'Could not send reset email.', 'info');
                            }
                          }}
                          className="text-xs font-medium text-[var(--accent-primary)] hover:underline cursor-pointer"
                        >
                          Send password reset email
                        </button>

                        <Button
                          size="sm"
                          disabled={savingProfile || profileName.trim().length < 2}
                          onClick={async () => {
                            setSavingProfile(true);
                            try {
                              await updateProfile({
                                name: profileName.trim(),
                                ...(profileUsername.trim() ? { username: profileUsername } : {}),
                                bio: profileBio,
                                interests: profileInterests,
                                profileVisibility,
                                activityVisibility,
                              });
                              showToast('Profile saved.');
                            } catch (err) {
                              showToast(err instanceof Error ? err.message : 'Could not update profile.', 'info');
                            } finally {
                              setSavingProfile(false);
                            }
                          }}
                        >
                          {savingProfile ? 'Saving…' : 'Save profile'}
                        </Button>
                      </div>

                      {myPublications.length > 0 && (
                        <div className="pt-4 border-t border-[var(--border-hairline)] space-y-2.5">
                          <p className="text-xs font-semibold text-[var(--text-heading)]">
                            Your published lessons ({myPublications.length})
                          </p>
                          <div className="space-y-2">
                            {myPublications.map((pub) => (
                              <div
                                key={pub.id}
                                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-xs"
                              >
                                <div className="min-w-0">
                                  <Link
                                    to={`/p/${encodeURIComponent(pub.slug)}`}
                                    className="font-medium text-[var(--text-heading)] hover:text-[var(--accent-primary)] truncate block"
                                  >
                                    {pub.title}
                                  </Link>
                                  <span className="text-[11px] text-[var(--text-muted)] capitalize">
                                    {pub.visibility} · {pub.category}
                                  </span>
                                </div>
                                <Button
                                  variant="secondary"
                                  size="sm"
                                  onClick={() => openPublish(pub.title, pub.lessonId)}
                                >
                                  Manage
                                </Button>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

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
                          Remove uploaded lessons, cached audio, notes, flashcards, saved ideas, XP, and community state.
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
                        aria-label="Confirm delete all learning data"
                        className="rounded-2xl surface-secondary border border-red-500/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <p className="text-xs text-[var(--text-heading)] leading-relaxed">
                          This permanently clears your lessons, generated audio, notes, flashcards, and progress.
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
                              showToast('All learning data, notes, and cached audio deleted.');
                            }}
                            className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 cursor-pointer whitespace-nowrap"
                          >
                            Confirm delete all
                          </button>
                        </div>
                      </div>
                    )}

                    {isSupabaseEnabled && isSignedIn && !user.isDemo && (
                      <div className="pt-4 border-t border-[var(--border-hairline)] space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                          <div>
                            <p className="text-sm font-semibold text-[var(--text-heading)]">Delete account</p>
                            <p className="text-xs text-[var(--text-muted)]">
                              Permanently delete your account, remote database rows, and all stored files.
                            </p>
                          </div>
                          {!confirmDeleteAccount && (
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => setConfirmDeleteAccount(true)}
                            >
                              <UserX className="w-3.5 h-3.5 text-red-500" />
                              Delete account
                            </Button>
                          )}
                        </div>

                        {confirmDeleteAccount && (
                          <div
                            role="alertdialog"
                            aria-label="Confirm delete account"
                            className="rounded-2xl surface-secondary border border-red-500/45 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                          >
                            <p className="text-xs text-[var(--text-heading)] leading-relaxed">
                              This permanently deletes your account and all synced lessons, audio files, and uploaded documents. This cannot be undone.
                            </p>
                            <div className="flex items-center gap-2 shrink-0">
                              <Button
                                variant="secondary"
                                size="sm"
                                disabled={deletingAccount}
                                onClick={() => setConfirmDeleteAccount(false)}
                              >
                                Cancel
                              </Button>
                              <button
                                type="button"
                                disabled={deletingAccount}
                                onClick={async () => {
                                  setDeletingAccount(true);
                                  try {
                                    await deleteAccount();
                                    resetCommunityDemo();
                                    showToast('Account deleted.');
                                    navigate('/');
                                  } catch (err) {
                                    showToast(
                                      err instanceof Error ? err.message : 'Could not delete account.',
                                      'info',
                                    );
                                    setDeletingAccount(false);
                                  }
                                }}
                                className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 cursor-pointer whitespace-nowrap disabled:opacity-60"
                              >
                                {deletingAccount ? 'Deleting…' : 'Confirm delete account'}
                              </button>
                            </div>
                          </div>
                        )}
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
        retryExperience={retryExperience}
        onClose={() => {
          setCreateOpen(false);
          setRetryExperience(null);
        }}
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
