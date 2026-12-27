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
    return {
      ...fallback,
      ...parsed,
      posts: Array.isArray(parsed.posts) && parsed.posts.length > 0 ? parsed.posts : fallback.posts,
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
  posts: CommunityPost[];
  educators: typeof RECOMMENDED_EDUCATORS;
  followedCreatorIds: string[];
  likedPostIds: string[];
  savedPostIds: string[];
  notifications: NotificationItem[];
  unreadCount: number;
  publishedCount: number;
  toggleFollow: (creatorId: string) => void;
  toggleLikePost: (postId: string) => void;
  toggleSavePost: (postId: string) => void;
  publishResource: (payload: PublishPayload) => CommunityPost;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  resetCommunityDemo: () => void;
}

const CommunityContext = createContext<CommunityContextValue | null>(null);

export function CommunityProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<PersistedCommunityState>(loadCommunityState);

  useEffect(() => {
    try {
      localStorage.setItem(COMMUNITY_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }, [state]);

  const toggleFollow = useCallback((creatorId: string) => {
    setState((prev) => {
      const following = prev.followedCreatorIds.includes(creatorId);
      return {
        ...prev,
        followedCreatorIds: following
          ? prev.followedCreatorIds.filter((id) => id !== creatorId)
          : [...prev.followedCreatorIds, creatorId],
      };
    });
  }, []);

  const toggleLikePost = useCallback((postId: string) => {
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
            : p
        ),
      };
    });
  }, []);

  const toggleSavePost = useCallback((postId: string) => {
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
            : p
        ),
      };
    });
  }, []);

  const publishResource = useCallback((payload: PublishPayload): CommunityPost => {
    const slug = payload.title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
      .slice(0, 42) || 'learning-resource';
    const id = `cp-user-${Date.now()}`;
    const initials = payload.creatorName
      .split(' ')
      .filter(Boolean)
      .map((s) => s[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() || 'YO';

    const newPost: CommunityPost = {
      id,
      creatorId: 'me',
      creatorName: payload.creatorName,
      creatorRole: 'Sutra.fm Learner · You',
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
      shareUrl: `https://sutra.fm/shared/${slug}-${id.slice(-4)}`,
      section: payload.contentType === 'Research Paper' ? 'research' : payload.contentType === 'Learning Milestone' ? 'milestone' : 'recent',
      includesOriginalDoc: payload.includesOriginalDoc,
      isUserPublished: true,
    };

    const newNotif: NotificationItem = {
      id: `notif-${Date.now()}`,
      title: `Published “${newPost.title}”`,
      description: `Visibility: ${
        payload.visibility === 'public'
          ? 'Public in Community'
          : payload.visibility === 'link'
            ? 'Anyone with the link'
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

  const markNotificationRead = useCallback((id: string) => {
    setState((prev) =>
      prev.readNotificationIds.includes(id)
        ? prev
        : { ...prev, readNotificationIds: [...prev.readNotificationIds, id] }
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

  const unreadCount = useMemo(
    () => state.notifications.filter((n) => !state.readNotificationIds.includes(n.id)).length,
    [state.notifications, state.readNotificationIds]
  );

  return (
    <CommunityContext.Provider
      value={{
        posts: state.posts,
        educators: RECOMMENDED_EDUCATORS,
        followedCreatorIds: state.followedCreatorIds,
        likedPostIds: state.likedPostIds,
        savedPostIds: state.savedPostIds,
        notifications: state.notifications,
        unreadCount,
        publishedCount: state.publishedCount,
        toggleFollow,
        toggleLikePost,
        toggleSavePost,
        publishResource,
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
