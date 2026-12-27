import { createContext, useContext, useState, type ReactNode } from 'react';
import { DEMO_AVATAR_URL, type SupportedLanguage } from '../data/demoExperiences';

export interface DemoUser {
  name: string;
  email: string;
  preferredLanguage: SupportedLanguage;
  avatarUrl: string;
  isDemo: true;
}

interface DemoAuthContextValue {
  user: DemoUser;
  isSignedIn: boolean;
  signInDemo: (email: string, name?: string) => void;
  signUpDemo: (name: string, email: string) => void;
  signOutDemo: () => void;
  updatePreferredLanguage: (lang: SupportedLanguage) => void;
}

const DEFAULT_DEMO_USER: DemoUser = {
  name: 'Ananya Rao',
  email: 'ananya.demo@sutra.fm',
  preferredLanguage: 'English',
  avatarUrl: DEMO_AVATAR_URL,
  isDemo: true,
};

const SESSION_KEY = 'sutra_fm_demo_profile';

function readInitialProfile(): DemoUser {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return DEFAULT_DEMO_USER;
    const parsed = JSON.parse(raw) as Partial<DemoUser>;
    return {
      ...DEFAULT_DEMO_USER,
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name : DEFAULT_DEMO_USER.name,
      email: typeof parsed.email === 'string' && parsed.email.trim() ? parsed.email : DEFAULT_DEMO_USER.email,
      preferredLanguage:
        parsed.preferredLanguage && ['English', 'Hindi', 'Gujarati', 'Tamil', 'Hinglish'].includes(parsed.preferredLanguage)
          ? parsed.preferredLanguage
          : DEFAULT_DEMO_USER.preferredLanguage,
    };
  } catch {
    return DEFAULT_DEMO_USER;
  }
}

const DemoAuthContext = createContext<DemoAuthContextValue | null>(null);

export function DemoAuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<DemoUser>(readInitialProfile);
  const [isSignedIn, setIsSignedIn] = useState<boolean>(false);

  const persistProfile = (next: DemoUser) => {
    setUser(next);
    try {
      sessionStorage.setItem(
        SESSION_KEY,
        JSON.stringify({
          name: next.name,
          email: next.email,
          preferredLanguage: next.preferredLanguage,
        })
      );
    } catch {
      // ignore storage errors in restricted contexts
    }
  };

  const signInDemo = (email: string, name?: string) => {
    const derivedName =
      name?.trim() ||
      email
        .split('@')[0]
        .replace(/[._-]+/g, ' ')
        .replace(/\b\w/g, (char) => char.toUpperCase()) ||
      DEFAULT_DEMO_USER.name;

    persistProfile({
      ...user,
      name: derivedName,
      email: email.trim() || DEFAULT_DEMO_USER.email,
      isDemo: true,
    });
    setIsSignedIn(true);
  };

  const signUpDemo = (name: string, email: string) => {
    persistProfile({
      ...user,
      name: name.trim() || DEFAULT_DEMO_USER.name,
      email: email.trim() || DEFAULT_DEMO_USER.email,
      isDemo: true,
    });
    setIsSignedIn(true);
  };

  const signOutDemo = () => {
    setIsSignedIn(false);
    try {
      sessionStorage.removeItem(SESSION_KEY);
    } catch {
      // ignore
    }
  };

  const updatePreferredLanguage = (preferredLanguage: SupportedLanguage) => {
    persistProfile({ ...user, preferredLanguage });
  };

  return (
    <DemoAuthContext.Provider
      value={{
        user,
        isSignedIn,
        signInDemo,
        signUpDemo,
        signOutDemo,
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
