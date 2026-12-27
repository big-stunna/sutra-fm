import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import {
  INITIAL_COMMUNITY_POSTS,
  INITIAL_NOTIFICATIONS,
  RECOMMENDED_EDUCATORS,
  type CommunityPost,
  type CommunityPostType,
  type NotificationItem,
  type PublicationPermissions,
  type PublicationVisibility,
} from '../data/communityData';
import type { KnowledgeCategory } from '../data/learningUniverse';
import {
  fetchCollections,
  fetchCommunityFeedData,
  fetchMyPublications,
  slugifyPublicationTitle,
  toggleAppreciatePublication,
  toggleFollowUser,
  toggleSavePublication,
  type PublicProfile,
  type SocialCollection,
  type SocialPublicationSummary,
} from '../lib/social';
import { useDemoAuth } from './DemoAuthContext';

interface PersistedCommunityState {
  posts: CommunityPost[];
  followedCreatorIds: string[];
  likedPostIds: string[];
  savedPostIds: string[];
  notifications: NotificationItem[];
  readNotificationIds: string[];
  publishedCount: number;
}

const COMMUNITY_STORAGE_KEY = 'sutra_fm_community_v2';

function normalizeLocalVisibility(vis: unknown): PublicationVisibility {
  if (vis === 'private' || vis === 'public' || vis === 'unlisted') return vis;
  if (vis === 'link') return 'unlisted';
  return 'public';
}

function buildInitialCommunityState(): PersistedCommunityState {
  return {
    posts: INITIAL_COMMUNITY_POSTS,
    followedCreatorIds: ['ed-ananya'],
    likedPostIds: ['cp-1'],
    savedPostIds: ['cp-3'],
    notifications: INITIAL_NOTIFICATIONS,
    readNotificationIds: [],
    publishedCount: 0,
  };
}

function loadCommunityState(): PersistedCommunityState {
  try {
    const raw = localStorage.getItem(COMMUNITY_STORAGE_KEY);
    if (!raw) return buildInitialCommunityState();
    const parsed = JSON.parse(raw) as Partial<PersistedCommunityState>;
    const fallback = buildInitialCommunityState();
    const posts = Array.isArray(parsed.posts) && parsed.posts.length > 0 ? parsed.posts : fallback.posts;
    return {
      ...fallback,
      ...parsed,
      posts: posts.map((p) => ({
        ...p,
        visibility: normalizeLocalVisibility((p as any).visibility),
      })),
      notifications:
        Array.isArray(parsed.notifications) && parsed.notifications.length > 0
          ? parsed.notifications
          : fallback.notifications,
    };
  } catch {
    return buildInitialCommunityState();
  }
}

export interface PublishPayload {
  title: string;
  description: string;
  contentType: CommunityPostType;
  category: KnowledgeCategory;
  language: string;
  durationLabel: string;
  visibility: PublicationVisibility;
  permissions: PublicationPermissions;
  includesOriginalDoc: boolean;
  linkedExperienceId?: string;
  creatorName: string;
  creatorAvatar?: string;
}

interface CommunityContextValue {
  isLiveSocial: boolean;
  socialLoading: boolean;
  posts: CommunityPost[];
  educators: typeof RECOMMENDED_EDUCATORS;
  followedCreatorIds: string[];
  likedPostIds: string[];
  savedPostIds: string[];
  notifications: NotificationItem[];
  unreadCount: number;
  publishedCount: number;
  // Real Supabase social state
  remotePublications: SocialPublicationSummary[];
  myPublications: SocialPublicationSummary[];
  remoteProfiles: PublicProfile[];
  remoteCollections: SocialCollection[];
  refreshCommunity: () => Promise<void>;
  toggleFollow: (creatorId: string) => void;
  toggleLikePost: (postId: string) => void;
  toggleSavePost: (postId: string) => void;
  publishResource: (payload: PublishPayload) => CommunityPost;
  updateLocalPost: (
    postId: string,
    patch: Partial<Pick<CommunityPost, 'title' | 'description' | 'category' | 'visibility' | 'permissions' | 'includesOriginalDoc'>>,
  ) => void;
  unpublishLocalPost: (postId: string) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetCommunityDemo: () => void;
}

const CommunityContext = createContext<CommunityContextValue | null>(null);

export function CommunityProvider({ children }: { children: ReactNode }) {
  const { user, isSignedIn, isSupabaseEnabled } = useDemoAuth();
  const viewerId = isSupabaseEnabled && isSignedIn && !user.isDemo && user.id ? user.id : undefined;

  const [state, setState] = useState<PersistedCommunityState>(loadCommunityState);
  const [socialLoading, setSocialLoading] = useState<boolean>(isSupabaseEnabled);
  const [remotePublications, setRemotePublications] = useState<SocialPublicationSummary[]>([]);
  const [myPublications, setMyPublications] = useState<SocialPublicationSummary[]>([]);
  const [remoteProfiles, setRemoteProfiles] = useState<PublicProfile[]>([]);
  const [remoteCollections, setRemoteCollections] = useState<SocialCollection[]>([]);
  const [remoteFollowedIds, setRemoteFollowedIds] = useState<string[]>([]);

  useEffect(() => {
    if (isSupabaseEnabled) return;
    try {
      localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state, isSupabaseEnabled]);

  const refreshCommunity = useCallback(async () => {
    if (!isSupabaseEnabled) return;
    setSocialLoading(true);
    try {
      const [feedData, cols, mine] = await Promise.all([
        fetchCommunityFeedData(viewerId),
        fetchCollections(),
        viewerId ? fetchMyPublications(viewerId) : Promise.resolve([]),
      ]);
      setRemotePublications(feedData.publications);
      setRemoteProfiles(feedData.profiles);
      setRemoteFollowedIds(feedData.followedIds);
      setRemoteCollections(cols);
      setMyPublications(mine);
    } catch (err) {
      console.warn('Could not load community feed:', err);
    } finally {
      setSocialLoading(false);
    }
  }, [isSupabaseEnabled, viewerId]);

  useEffect(() => {
    if (!isSupabaseEnabled) {
      setSocialLoading(false);
      return;
    }
    void refreshCommunity();
  }, [isSupabaseEnabled, refreshCommunity]);

  const toggleFollow = useCallback(
    (creatorId: string) => {
      if (isSupabaseEnabled) {
        if (!viewerId) return;
        const currentlyFollowing = remoteFollowedIds.includes(creatorId);
        setRemoteFollowedIds((prev) =>
          currentlyFollowing ? prev.filter((id) => id !== creatorId) : [...prev, creatorId],
        );
        setRemoteProfiles((prev) =>
          prev.map((p) => (p.id === creatorId ? { ...p, viewerFollowing: !currentlyFollowing } : p)),
        );
        setRemotePublications((prev) =>
          prev.map((p) => (p.ownerId === creatorId ? { ...p, viewerFollowing: !currentlyFollowing } : p)),
        );
        void toggleFollowUser(viewerId, creatorId, currentlyFollowing).catch(() => {
          void refreshCommunity();
        });
        return;
      }

      setState((prev) => {
        const following = prev.followedCreatorIds.includes(creatorId);
        return {
          ...prev,
          followedCreatorIds: following
            ? prev.followedCreatorIds.filter((id) => id !== creatorId)
            : [...prev.followedCreatorIds, creatorId],
        };
      });
    },
    [isSupabaseEnabled, viewerId, remoteFollowedIds, refreshCommunity],
  );

  const toggleLikePost = useCallback(
    (postId: string) => {
      if (isSupabaseEnabled) {
        if (!viewerId) return;
        const target = remotePublications.find((p) => p.id === postId);
        if (!target) return;
        const currentlyLiked = target.viewerLiked;
        setRemotePublications((prev) =>
          prev.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  viewerLiked: !currentlyLiked,
                  likesCount: Math.max(0, p.likesCount + (currentlyLiked ? -1 : 1)),
                }
              : p,
          ),
        );
        void toggleAppreciatePublication(viewerId, postId, currentlyLiked).catch(() => {
          void refreshCommunity();
        });
        return;
      }

      setState((prev) => {
        const already = prev.likedPostIds.includes(postId);
        return {
          ...prev,
          likedPostIds: already
            ? prev.likedPostIds.filter((id) => id !== postId)
            : [...prev.likedPostIds, postId],
          posts: prev.posts.map((p) =>
            p.id === postId
              ? { ...p, likesCount: Math.max(0, p.likesCount + (already ? -1 : 1)) }
              : p,
          ),
        };
      });
    },
    [isSupabaseEnabled, viewerId, remotePublications, refreshCommunity],
  );

  const toggleSavePost = useCallback(
    (postId: string) => {
      if (isSupabaseEnabled) {
        if (!viewerId) return;
        const target = remotePublications.find((p) => p.id === postId);
        if (!target) return;
        const currentlySaved = target.viewerSaved;
        setRemotePublications((prev) =>
          prev.map((p) =>
            p.id === postId
              ? {
                  ...p,
                  viewerSaved: !currentlySaved,
                  savesCount: Math.max(0, p.savesCount + (currentlySaved ? -1 : 1)),
                }
              : p,
          ),
        );
        void toggleSavePublication(viewerId, postId, currentlySaved).catch(() => {
          void refreshCommunity();
        });
        return;
      }

      setState((prev) => {
        const already = prev.savedPostIds.includes(postId);
        return {
          ...prev,
          savedPostIds: already
            ? prev.savedPostIds.filter((id) => id !== postId)
            : [postId, ...prev.savedPostIds],
          posts: prev.posts.map((p) =>
            p.id === postId
              ? { ...p, savesCount: Math.max(0, p.savesCount + (already ? -1 : 1)) }
              : p,
          ),
        };
      });
    },
    [isSupabaseEnabled, viewerId, remotePublications, refreshCommunity],
  );

  const publishResource = useCallback((payload: PublishPayload): CommunityPost => {
    const id = `cp-user-${Date.now()}`;
    const slug = slugifyPublicationTitle(payload.title, id.slice(-4));
    const initials =
      payload.creatorName
        .split(' ')
        .filter(Boolean)
        .map((s) => s[0])
        .join('')
        .slice(0, 2)
        .toUpperCase() || 'YO';

    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const newPost: CommunityPost = {
      id,
      slug,
      creatorId: 'me',
      creatorName: payload.creatorName,
      creatorRole: 'Sutra.fm Learner · Local preview',
      creatorAvatar: payload.creatorAvatar,
      creatorInitials: initials,
      title: payload.title.trim(),
      description: payload.description.trim(),
      category: payload.category,
      contentType: payload.contentType,
      publishedDate: 'Just now',
      durationLabel: payload.durationLabel,
      language: payload.language,
      linkedExperienceId: payload.linkedExperienceId,
      likesCount: 0,
      savesCount: 0,
      commentsCount: 0,
      visibility: payload.visibility,
      permissions: payload.permissions,
      shareUrl: origin ? `${origin}/p/${slug}` : `/p/${slug}`,
      section:
        payload.contentType === 'Research Paper'
          ? 'research'
          : payload.contentType === 'Learning Milestone'
            ? 'milestone'
            : 'recent',
      includesOriginalDoc: payload.includesOriginalDoc,
      isUserPublished: true,
    };

    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}`,
      title: `Published “${newPost.title}”`,
      description: `Visibility: ${
        payload.visibility === 'public'
          ? 'Public in local preview'
          : payload.visibility === 'unlisted'
            ? 'Unlisted link (local preview)'
            : 'Private draft'
      }.`,
      timestamp: 'Just now',
      kind: 'publish',
      targetTab: 'community',
    };

    setState((prev) => ({
      ...prev,
      posts: [newPost, ...prev.posts],
      publishedCount: prev.publishedCount + 1,
      notifications: [newNotif, ...prev.notifications].slice(0, 12),
    }));

    return newPost;
  }, []);

  const updateLocalPost = useCallback(
    (
      postId: string,
      patch: Partial<
        Pick<CommunityPost, 'title' | 'description' | 'category' | 'visibility' | 'permissions' | 'includesOriginalDoc'>
      >,
    ) => {
      setState((prev) => ({
        ...prev,
        posts: prev.posts.map((p) => (p.id === postId ? { ...p, ...patch } : p)),
      }));
    },
    [],
  );

  const unpublishLocalPost = useCallback((postId: string) => {
    setState((prev) => ({
      ...prev,
      posts: prev.posts.filter((p) => p.id !== postId),
    }));
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) =>
      prev.readNotificationIds.includes(id)
        ? prev
        : { ...prev, readNotificationIds: [...prev.readNotificationIds, id] },
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      readNotificationIds: prev.notifications.map((n) => n.id),
    }));
  }, []);

  const resetCommunityDemo = useCallback(() => {
    const fresh = buildInitialCommunityState();
    setState(fresh);
    try {
      localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(fresh));
    } catch {
      // ignore
    }
  }, []);

  const activeNotifications = useMemo(() => {
    if (isSupabaseEnabled) {
      return state.notifications.filter((n) => n.kind !== 'community');
    }
    return state.notifications;
  }, [isSupabaseEnabled, state.notifications]);

  const unreadCount = useMemo(
    () => activeNotifications.filter((n) => !state.readNotificationIds.includes(n.id)).length,
    [activeNotifications, state.readNotificationIds],
  );

  const effectivePublishedCount = isSupabaseEnabled ? myPublications.length : state.publishedCount;
  const effectiveFollowedIds = isSupabaseEnabled ? remoteFollowedIds : state.followedCreatorIds;
  const effectiveLikedIds = useMemo(
    () =>
      isSupabaseEnabled
        ? remotePublications.filter((p) => p.viewerLiked).map((p) => p.id)
        : state.likedPostIds,
    [isSupabaseEnabled, remotePublications, state.likedPostIds],
  );
  const effectiveSavedIds = useMemo(
    () =>
      isSupabaseEnabled
        ? remotePublications.filter((p) => p.viewerSaved).map((p) => p.id)
        : state.savedPostIds,
    [isSupabaseEnabled, remotePublications, state.savedPostIds],
  );

  return (
    <CommunityContext.Provider
      value={{
        isLiveSocial: isSupabaseEnabled,
        socialLoading,
        posts: state.posts,
        educators: RECOMMENDED_EDUCATORS,
        followedCreatorIds: effectiveFollowedIds,
        likedPostIds: effectiveLikedIds,
        savedPostIds: effectiveSavedIds,
        notifications: activeNotifications,
        unreadCount,
        publishedCount: effectivePublishedCount,
        remotePublications,
        myPublications,
        remoteProfiles,
        remoteCollections,
        refreshCommunity,
        toggleFollow,
        toggleLikePost,
        toggleSavePost,
        publishResource,
        updateLocalPost,
        unpublishLocalPost,
        markNotificationRead,
        markAllNotificationsRead,
        resetCommunityDemo,
      }}
    >
      {children}
    </CommunityContext.Provider>
  );
}

export function useCommunity() {
  const ctx = useContext(CommunityContext);
  if (!ctx) throw new Error('useCommunity must be used inside CommunityProvider');
  return ctx;
}
