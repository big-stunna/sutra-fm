import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { DEMO_AVATAR_URL, type SupportedLanguage } from '../data/demoExperiences';
import { checkIsModerator, type ActivityVisibility, type ProfileVisibility, type UserRole } from '../lib/academic';
import { clearAllAudio } from '../lib/audioStore';
import { isValidUsername, normalizeUsername } from '../lib/social';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import { deleteRemoteAccount, upsertRemoteProfileStats } from '../lib/sync';

export interface DemoUser {
  id?: string;
  name: string;
  email: string;
  username?: string;
  bio?: string;
  interests?: string[];
  role?: UserRole;
  designation?: string;
  institution?: string;
  department?: string;
  specialisation?: string;
  verified?: boolean;
  profileVisibility?: ProfileVisibility;
  activityVisibility?: ActivityVisibility;
  suspendedAt?: string | null;
  suspendedReason?: string | null;
  isModerator?: boolean;
  preferredLanguage: SupportedLanguage;
  avatarUrl: string;
  isDemo: boolean;
}

interface DemoAuthContextValue {
  user: DemoUser;
  isSignedIn: boolean;
  isSupabaseEnabled: boolean;
  authLoading: boolean;
  isRecoveryMode: boolean;
  signInDemo: (email: string, name?: string) => void;
  signUpDemo: (name: string, email: string) => void;
  signOutDemo: () => void;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (name: string, email: string, password: string) => Promise<{ needsEmailConfirmation: boolean }>;
  sendPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  updateProfile: (updates: {
    name?: string;
    username?: string;
    bio?: string;
    interests?: string[];
    role?: UserRole;
    designation?: string;
    institution?: string;
    department?: string;
    specialisation?: string;
    profileVisibility?: ProfileVisibility;
    activityVisibility?: ActivityVisibility;
    preferredLanguage?: SupportedLanguage;
  }) => Promise<void>;
  refreshAuthProfile: () => Promise<void>;
  signOut: () => Promise<void>;
  deleteAccount: () => Promise<void>;
  updatePreferredLanguage: (lang: SupportedLanguage) => void;
}

const DEFAULT_DEMO_USER: DemoUser = {
  name: 'Ananya Rao',
  email: 'ananya.demo@sutra.fm',
  preferredLanguage: 'English',
  avatarUrl: DEMO_AVATAR_URL,
  isDemo: true,
};

const GUEST_SUPABASE_USER: DemoUser = {
  name: 'Guest learner',
  email: 'Try without an account',
  preferredLanguage: 'English',
  avatarUrl: DEMO_AVATAR_URL,
  isDemo: true,
};

const SESSION_KEY = 'sutra_fm_demo_profile';
const LEARNING_STORAGE_KEY = 'sutra_fm_learning_universe_v3';
const VALID_LANGS: SupportedLanguage[] = ['English', 'Hindi', 'Gujarati', 'Tamil', 'Hinglish'];

function validLanguage(val: unknown): SupportedLanguage {
  return typeof val === 'string' && VALID_LANGS.includes(val as SupportedLanguage)
    ? (val as SupportedLanguage)
    : DEFAULT_DEMO_USER.preferredLanguage;
}

function deriveName(email: string, fallback = DEFAULT_DEMO_USER.name): string {
  return (
    email
      .split('@')[0]
      .replace(/[._-]+/g, ' ')
      .replace(/\b\w/g, (char) => char.toUpperCase()) || fallback
  );
}

function readInitialProfile(): DemoUser {
  if (isSupabaseConfigured) return GUEST_SUPABASE_USER;
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return DEFAULT_DEMO_USER;
    const parsed = JSON.parse(raw) as Partial<DemoUser>;
    return {
      ...DEFAULT_DEMO_USER,
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : DEFAULT_DEMO_USER.name,
      email: typeof parsed.email === 'string' && parsed.email.trim() ? parsed.email : DEFAULT_DEMO_USER.email,
      bio: typeof parsed.bio === 'string' ? parsed.bio : '',
      role: (parsed.role ?? 'learner') as UserRole,
      designation: typeof parsed.designation === 'string' ? parsed.designation : '',
      institution: typeof parsed.institution === 'string' ? parsed.institution : '',
      department: typeof parsed.department === 'string' ? parsed.department : '',
      specialisation: typeof parsed.specialisation === 'string' ? parsed.specialisation : '',
      verified: false,
      profileVisibility: (parsed.profileVisibility ?? 'public') as ProfileVisibility,
      activityVisibility: (parsed.activityVisibility ?? 'public') as ActivityVisibility,
      preferredLanguage: validLanguage(parsed.preferredLanguage),
    };
  } catch {
    return DEFAULT_DEMO_USER;
  }
}

const DemoAuthContext = createContext<DemoAuthContextValue | null>(null);

export function DemoAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DemoUser>(readInitialProfile);
  const [isSignedIn, setIsSignedIn] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(isSupabaseConfigured);
  const [isRecoveryMode, setIsRecoveryMode] = useState<boolean>(false);

  const persistLocalProfile = useCallback((next: DemoUser) => {
    setUser(next);
    if (isSupabaseConfigured) return;
    try {
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          name: next.name,
          email: next.email,
          bio: next.bio,
          role: next.role,
          designation: next.designation,
          institution: next.institution,
          department: next.department,
          specialisation: next.specialisation,
          profileVisibility: next.profileVisibility,
          activityVisibility: next.activityVisibility,
          preferredLanguage: next.preferredLanguage,
        }),
      );
    } catch {
      // ignore storage errors in restricted contexts
    }
  }, []);

  const hydrateSupabaseUser = useCallback(
    async (authUser: { id: string; email?: string | null; user_metadata?: Record<string, unknown> }) => {
      if (!supabase) return;
      const email = authUser.email ?? '';
      const metaName = typeof authUser.user_metadata?.full_name === 'string' ? authUser.user_metadata.full_name : '';
      let fullName = metaName.trim() || deriveName(email, 'Learner');
      let preferredLanguage: SupportedLanguage = 'English';
      let username = '';
      let bio = '';
      let interests: string[] = [];
      let role: UserRole = 'learner';
      let designation = '';
      let institution = '';
      let department = '';
      let specialisation = '';
      let verified = false;
      let profileVisibility: ProfileVisibility = 'public';
      let activityVisibility: ActivityVisibility = 'public';
      let suspendedAt: string | null = null;
      let suspendedReason: string | null = null;

      const [{ data: prof }, isMod] = await Promise.all([
        supabase
          .from('profiles')
          .select(
            'full_name, preferred_language, username, bio, interests, role, designation, institution, department, specialisation, verified, profile_visibility, activity_visibility, suspended_at, suspended_reason',
          )
          .eq('id', authUser.id)
          .maybeSingle(),
        checkIsModerator().catch(() => false),
      ]);

      if (prof) {
        if (typeof prof.full_name === 'string' && prof.full_name.trim()) {
          fullName = prof.full_name.trim();
        }
        preferredLanguage = validLanguage(prof.preferred_language);
        if (typeof prof.username === 'string') username = prof.username;
        if (typeof prof.bio === 'string') bio = prof.bio;
        if (Array.isArray(prof.interests)) interests = prof.interests.map(String);
        if (typeof prof.role === 'string') role = prof.role as UserRole;
        if (typeof prof.designation === 'string') designation = prof.designation;
        if (typeof prof.institution === 'string') institution = prof.institution;
        if (typeof prof.department === 'string') department = prof.department;
        if (typeof prof.specialisation === 'string') specialisation = prof.specialisation;
        verified = Boolean(prof.verified);
        if (typeof prof.profile_visibility === 'string') {
          profileVisibility = prof.profile_visibility as ProfileVisibility;
        }
        if (typeof prof.activity_visibility === 'string') {
          activityVisibility = prof.activity_visibility as ActivityVisibility;
        }
        suspendedAt = typeof prof.suspended_at === 'string' ? prof.suspended_at : null;
        suspendedReason = typeof prof.suspended_reason === 'string' ? prof.suspended_reason : null;
      }

      setUser({
        id: authUser.id,
        name: fullName,
        email,
        username,
        bio,
        interests,
        role,
        designation,
        institution,
        department,
        specialisation,
        verified,
        profileVisibility,
        activityVisibility,
        suspendedAt,
        suspendedReason,
        isModerator: isMod,
        preferredLanguage,
        avatarUrl: DEMO_AVATAR_URL,
        isDemo: false,
      });
      setIsSignedIn(true);
    },
    [],
  );

  const refreshAuthProfile = useCallback(async () => {
    if (!supabase || !isSupabaseConfigured) return;
    const { data } = await supabase.auth.getUser();
    if (data.user) {
      await hydrateSupabaseUser(data.user);
    }
  }, [hydrateSupabaseUser]);

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setAuthLoading(false);
      return;
    }

    let active = true;
    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!active) return;
        if (data.session?.user) {
          await hydrateSupabaseUser(data.session.user);
        } else {
          setUser(GUEST_SUPABASE_USER);
          setIsSignedIn(false);
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      if (event === 'PASSWORD_RECOVERY') {
        setIsRecoveryMode(true);
      }
      if (session?.user) {
        void hydrateSupabaseUser(session.user);
      } else {
        setUser(GUEST_SUPABASE_USER);
        setIsSignedIn(false);
      }
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [hydrateSupabaseUser]);

  const signInDemo = useCallback(
    (email: string, name?: string) => {
      const derivedName = name?.trim() || deriveName(email);
      persistLocalProfile({
        ...user,
        name: derivedName,
        email: email.trim() || DEFAULT_DEMO_USER.email,
        isDemo: true,
      });
      setIsSignedIn(true);
    },
    [persistLocalProfile, user],
  );

  const signUpDemo = useCallback(
    (name: string, email: string) => {
      persistLocalProfile({
        ...user,
        name: name.trim() || DEFAULT_DEMO_USER.name,
        email: email.trim() || DEFAULT_DEMO_USER.email,
        isDemo: true,
      });
      setIsSignedIn(true);
    },
    [persistLocalProfile, user],
  );

  const signOutDemo = useCallback(() => {
    setIsSignedIn(false);
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { data, error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    if (error) throw new Error(error.message);
    if (data.user) await hydrateSupabaseUser(data.user);
  }, [hydrateSupabaseUser]);

  const signUpWithEmail = useCallback(
    async (name: string, email: string, password: string) => {
      if (!supabase) throw new Error('Supabase is not configured.');
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: name.trim() },
        },
      });
      if (error) throw new Error(error.message);
      if (data.session?.user) {
        await hydrateSupabaseUser(data.session.user);
      }
      return { needsEmailConfirmation: !data.session };
    },
    [hydrateSupabaseUser],
  );

  const sendPasswordReset = useCallback(async (email: string) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/signin?reset=1`,
    });
    if (error) throw new Error(error.message);
  }, []);

  const updatePassword = useCallback(async (newPassword: string) => {
    if (!supabase) throw new Error('Supabase is not configured.');
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) throw new Error(error.message);
    setIsRecoveryMode(false);
  }, []);

  const updateProfile = useCallback(
    async (updates: {
      name?: string;
      username?: string;
      bio?: string;
      interests?: string[];
      role?: UserRole;
      designation?: string;
      institution?: string;
      department?: string;
      specialisation?: string;
      profileVisibility?: ProfileVisibility;
      activityVisibility?: ActivityVisibility;
      preferredLanguage?: SupportedLanguage;
    }) => {
      const nextName = updates.name !== undefined ? updates.name.trim() || user.name : user.name;
      const nextLang = updates.preferredLanguage ?? user.preferredLanguage;
      let nextUsername = user.username;
      if (updates.username !== undefined) {
        const cleaned = normalizeUsername(updates.username);
        if (!isValidUsername(cleaned)) {
          throw new Error('Username must be 3–30 characters using lowercase letters, numbers, hyphens, or underscores.');
        }
        nextUsername = cleaned;
      }
      const nextBio = updates.bio !== undefined ? updates.bio.trim().slice(0, 280) : user.bio;
      const nextInterests = updates.interests !== undefined ? updates.interests : user.interests;
      const nextRole = updates.role ?? user.role ?? 'learner';
      const nextDesignation = updates.designation !== undefined ? updates.designation.trim().slice(0, 120) : user.designation;
      const nextInstitution = updates.institution !== undefined ? updates.institution.trim().slice(0, 160) : user.institution;
      const nextDepartment = updates.department !== undefined ? updates.department.trim().slice(0, 120) : user.department;
      const nextSpecialisation = updates.specialisation !== undefined ? updates.specialisation.trim().slice(0, 160) : user.specialisation;
      const nextProfileVis = updates.profileVisibility ?? user.profileVisibility ?? 'public';
      const nextActivityVis = updates.activityVisibility ?? user.activityVisibility ?? 'public';

      const nextUser: DemoUser = {
        ...user,
        name: nextName,
        username: nextUsername,
        bio: nextBio,
        interests: nextInterests,
        role: nextRole,
        designation: nextDesignation,
        institution: nextInstitution,
        department: nextDepartment,
        specialisation: nextSpecialisation,
        profileVisibility: nextProfileVis,
        activityVisibility: nextActivityVis,
        preferredLanguage: nextLang,
      };

      if (supabase && user.id && !user.isDemo) {
        if (updates.name !== undefined) {
          const { error } = await supabase.auth.updateUser({ data: { full_name: nextName } });
          if (error) throw new Error(error.message);
        }
        try {
          await upsertRemoteProfileStats(user.id, {
            fullName: nextName,
            ...(updates.username !== undefined && { username: nextUsername }),
            ...(updates.bio !== undefined && { bio: nextBio }),
            ...(updates.interests !== undefined && { interests: nextInterests }),
            ...(updates.role !== undefined && { role: nextRole }),
            ...(updates.designation !== undefined && { designation: nextDesignation }),
            ...(updates.institution !== undefined && { institution: nextInstitution }),
            ...(updates.department !== undefined && { department: nextDepartment }),
            ...(updates.specialisation !== undefined && { specialisation: nextSpecialisation }),
            ...(updates.profileVisibility !== undefined && { profileVisibility: nextProfileVis }),
            ...(updates.activityVisibility !== undefined && { activityVisibility: nextActivityVis }),
            preferredLanguage: nextLang,
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : '';
          if (/unique|duplicate/i.test(msg)) {
            throw new Error('That username is already taken. Choose another.');
          }
          throw err;
        }
      }

      persistLocalProfile(nextUser);
    },
    [persistLocalProfile, user],
  );

  const updatePreferredLanguage = useCallback(
    (preferredLanguage: SupportedLanguage) => {
      void updateProfile({ preferredLanguage });
    },
    [updateProfile],
  );

  const signOut = useCallback(async () => {
    if (supabase && isSignedIn && !user.isDemo) {
      await supabase.auth.signOut();
    }
    setIsRecoveryMode(false);
    setUser(isSupabaseConfigured ? GUEST_SUPABASE_USER : DEFAULT_DEMO_USER);
    signOutDemo();
  }, [isSignedIn, signOutDemo, user.isDemo]);

  const deleteAccount = useCallback(async () => {
    if (supabase && user.id && !user.isDemo) {
      await deleteRemoteAccount(user.id);
      await supabase.auth.signOut().catch(() => undefined);
    }
    void clearAllAudio();
    try {
      localStorage.removeItem(LEARNING_STORAGE_KEY);
      if (user.id) localStorage.removeItem(`sutra_fm_import_dismissed_${user.id}`);
    } catch {
      // ignore
    }
    setIsRecoveryMode(false);
    setUser(isSupabaseConfigured ? GUEST_SUPABASE_USER : DEFAULT_DEMO_USER);
    signOutDemo();
  }, [signOutDemo, user.id, user.isDemo]);

  return (
    <DemoAuthContext.Provider
      value={{
        user,
        isSignedIn,
        isSupabaseEnabled: isSupabaseConfigured,
        authLoading,
        isRecoveryMode,
        signInDemo,
        signUpDemo,
        signOutDemo,
        signInWithEmail,
        signUpWithEmail,
        sendPasswordReset,
        updatePassword,
        updateProfile,
        refreshAuthProfile,
        signOut,
        deleteAccount,
        updatePreferredLanguage,
      }}
    >
      {children}
    </DemoAuthContext.Provider>
  );
}

export function useDemoAuth() {
  const ctx = useContext(DemoAuthContext);
  if (!ctx) {
    throw new Error('useDemoAuth must be used inside DemoAuthProvider');
  }
  return ctx;
}
