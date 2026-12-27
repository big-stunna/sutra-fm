import type { KnowledgeCategory } from './learningUniverse';

export type CommunityPostType =
  | 'Lecture Notes'
  | 'Research Paper'
  | 'Learning Milestone'
  | 'AI Podcast'
  | 'Curated Collection';

export type PublicationVisibility = 'private' | 'link' | 'public';

export interface PublicationPermissions {
  audioAccess: boolean;
  originalFileDownload: boolean;
  comments: boolean;
}

export interface CommunityCreator {
  id: string;
  name: string;
  role: string;
  institution: string;
  avatarUrl: string;
  initials: string;
  subjects: string[];
  bio: string;
  publishedCount: number;
  followersCount: number;
  verifiedEducator?: boolean;
}

export interface CommunityPost {
  id: string;
  creatorId: string;
  creatorName: string;
  creatorRole: string;
  creatorAvatar?: string;
  creatorInitials: string;
  title: string;
  description: string;
  category: KnowledgeCategory;
  contentType: CommunityPostType;
  publishedDate: string;
  durationLabel: string;
  language: string;
  coverImage?: string;
  linkedExperienceId?: string;
  likesCount: number;
  savesCount: number;
  commentsCount: number;
  visibility?: PublicationVisibility;
  permissions?: PublicationPermissions;
  shareUrl?: string;
  section?: 'recent' | 'research' | 'milestone';
  includesOriginalDoc?: boolean;
  isUserPublished?: boolean;
}

export interface CommunityCollection {
  id: string;
  title: string;
  curatorName: string;
  curatorRole: string;
  description: string;
  category: KnowledgeCategory;
  itemCount: number;
  totalDuration: string;
  linkedExperienceIds: string[];
  coverVariant: 'paper' | 'editorial' | 'blueprint';
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  timestamp: string;
  kind: 'community' | 'achievement' | 'system' | 'publish';
  targetTab?: 'community' | 'achievements' | 'learning' | 'library';
}

export const RECOMMENDED_EDUCATORS: CommunityCreator[] = [
  {
    id: 'ed-ananya',
    name: 'Dr. Ananya Rao',
    role: 'Professor of Cognitive Science',
    institution: 'IISc Bengaluru',
    avatarUrl: '/src/assets/images/educator_ananya_rao_1798379336554.jpg',
    initials: 'AR',
    subjects: ['Psychology', 'Science & Technology'],
    bio: 'Translating attention research, memory studies, and graduate seminar slides into calm two-minute audio primers.',
    publishedCount: 28,
    followersCount: 1420,
    verifiedEducator: true,
  },
  {
    id: 'ed-rohan',
    name: 'Rohan Mehta',
    role: 'Staff Systems Engineer',
    institution: 'Distributed Systems Reading Group',
    avatarUrl: '/src/assets/images/educator_rohan_mehta_1798379337703.jpg',
    initials: 'RM',
    subjects: ['Engineering', 'Science & Technology'],
    bio: 'Annotated lecture recaps on consensus algorithms, database internals, and resilient architecture in Hinglish and English.',
    publishedCount: 19,
    followersCount: 980,
    verifiedEducator: true,
  },
  {
    id: 'ed-kavya',
    name: 'Kavya Nair',
    role: 'Molecular Biology Researcher',
    institution: 'NCBS Research Fellow',
    avatarUrl: '/src/assets/images/educator_kavya_nair_1798379340179.jpg',
    initials: 'KN',
    subjects: ['Science & Technology', 'General Knowledge'],
    bio: 'Open-access biology papers unpacked clearly in English and Tamil for curious students and non-specialists.',
    publishedCount: 15,
    followersCount: 740,
    verifiedEducator: true,
  },
];

export const INITIAL_COMMUNITY_POSTS: CommunityPost[] = [
  {
    id: 'cp-1',
    creatorId: 'ed-ananya',
    creatorName: 'Dr. Ananya Rao',
    creatorRole: 'Professor · IISc Bengaluru',
    creatorAvatar: '/src/assets/images/educator_ananya_rao_1798379336554.jpg',
    creatorInitials: 'AR',
    title: 'Memory Consolidation & Spaced Retrieval — Lecture 06',
    description:
      'Annotated seminar notes explaining why brief next-morning recall outperforms three hours of passive highlighting before exams.',
    category: 'Psychology',
    contentType: 'Lecture Notes',
    publishedDate: 'Today · 8:20 AM',
    durationLabel: '2:18 audio',
    language: 'English',
    coverImage: '/src/assets/images/community_research_cover_1798379334537.jpg',
    linkedExperienceId: 'thinking-fast-slow',
    likesCount: 84,
    savesCount: 52,
    commentsCount: 9,
    visibility: 'public',
    permissions: { audioAccess: true, originalFileDownload: true, comments: true },
    shareUrl: 'https://sutra.fm/shared/memory-consolidation-lec-06',
    section: 'recent',
    includesOriginalDoc: true,
  },
  {
    id: 'cp-2',
    creatorId: 'ed-rohan',
    creatorName: 'Rohan Mehta',
    creatorRole: 'Systems Engineer · Reading Group',
    creatorAvatar: '/src/assets/images/educator_rohan_mehta_1798379337703.jpg',
    creatorInitials: 'RM',
    title: 'Quorum Consensus Without the Math Headache',
    description:
      'A crisp Hinglish audio walkthrough covering heartbeats, split-brain prevention, and why odd-sized clusters keep distributed state honest.',
    category: 'Engineering',
    contentType: 'AI Podcast',
    publishedDate: 'Yesterday',
    durationLabel: '2:25 audio',
    language: 'Hinglish',
    linkedExperienceId: 'distributed-systems-101',
    likesCount: 112,
    savesCount: 68,
    commentsCount: 14,
    visibility: 'public',
    permissions: { audioAccess: true, originalFileDownload: false, comments: true },
    shareUrl: 'https://sutra.fm/shared/quorum-consensus-hinglish',
    section: 'recent',
    includesOriginalDoc: false,
  },
  {
    id: 'cp-3',
    creatorId: 'ed-kavya',
    creatorName: 'Kavya Nair',
    creatorRole: 'Biology Researcher · NCBS',
    creatorAvatar: '/src/assets/images/educator_kavya_nair_1798379340179.jpg',
    creatorInitials: 'KN',
    title: 'Precision Guide RNA Design in Open Clinical Trials (2026 Review)',
    description:
      'Plain-language briefing of an open-access review paper comparing off-target screening strategies across cellular repair pathways.',
    category: 'Science & Technology',
    contentType: 'Research Paper',
    publishedDate: '2 days ago',
    durationLabel: '4 min read · 2:18 audio',
    language: 'English',
    linkedExperienceId: 'crispr-primer',
    likesCount: 67,
    savesCount: 41,
    commentsCount: 6,
    visibility: 'public',
    permissions: { audioAccess: true, originalFileDownload: true, comments: true },
    shareUrl: 'https://sutra.fm/shared/guide-rna-clinical-2026',
    section: 'research',
    includesOriginalDoc: true,
  },
  {
    id: 'cp-4',
    creatorId: 'st-devika',
    creatorName: 'Devika Joshi',
    creatorRole: 'Architecture Student · CEPT Ahmedabad',
    creatorInitials: 'DJ',
    title: 'Completed 10 consecutive days of morning audio learning',
    description:
      'Switched my 15-minute bus commute from scrolling to Gujarati & English summaries covering urban drainage history and visual hierarchy.',
    category: 'History',
    contentType: 'Learning Milestone',
    publishedDate: '2 days ago',
    durationLabel: '10-day streak',
    language: 'Gujarati',
    linkedExperienceId: 'indus-urban-planning',
    likesCount: 46,
    savesCount: 19,
    commentsCount: 5,
    visibility: 'public',
    permissions: { audioAccess: true, originalFileDownload: false, comments: true },
    shareUrl: 'https://sutra.fm/milestones/devika-10-day-streak',
    section: 'milestone',
    includesOriginalDoc: false,
  },
  {
    id: 'cp-5',
    creatorId: 'ed-ananya',
    creatorName: 'Dr. Ananya Rao',
    creatorRole: 'Professor · IISc Bengaluru',
    creatorAvatar: '/src/assets/images/educator_ananya_rao_1798379336554.jpg',
    creatorInitials: 'AR',
    title: 'Starter Collection: Models for Calm Decision-Making',
    description:
      'Three concise episodes pairing behavioral economics, habit design, and slow reflective reasoning for undergraduate seminars.',
    category: 'Personal Growth',
    contentType: 'Curated Collection',
    publishedDate: '3 days ago',
    durationLabel: '3 sessions · 7 min total',
    language: 'English',
    linkedExperienceId: 'deep-work',
    likesCount: 93,
    savesCount: 74,
    commentsCount: 8,
    visibility: 'public',
    permissions: { audioAccess: true, originalFileDownload: false, comments: true },
    shareUrl: 'https://sutra.fm/collections/calm-decision-models',
    section: 'recent',
    includesOriginalDoc: false,
  },
  {
    id: 'cp-6',
    creatorId: 'ed-kavya',
    creatorName: 'Kavya Nair',
    creatorRole: 'Biology Researcher · NCBS',
    creatorAvatar: '/src/assets/images/educator_kavya_nair_1798379340179.jpg',
    creatorInitials: 'KN',
    title: 'Iron-Air Long-Duration Storage: Annual Energy Findings',
    description:
      'Key findings distilled from an open renewable energy report exploring how multi-day storage steadies evening solar peaks.',
    category: 'Science & Technology',
    contentType: 'Research Paper',
    publishedDate: '4 days ago',
    durationLabel: '3 min read · 2:10 audio',
    language: 'Tamil',
    linkedExperienceId: 'climate-grid-storage',
    likesCount: 59,
    savesCount: 38,
    commentsCount: 4,
    visibility: 'public',
    permissions: { audioAccess: true, originalFileDownload: true, comments: true },
    shareUrl: 'https://sutra.fm/shared/iron-air-grid-storage',
    section: 'research',
    includesOriginalDoc: true,
  },
  {
    id: 'cp-7',
    creatorId: 'st-arjun',
    creatorName: 'Arjun Kulkarni',
    creatorRole: 'M.Tech Candidate · IIT Bombay',
    creatorInitials: 'AK',
    title: 'Finished my first annotated research paper briefing in Hindi',
    description:
      'Turned a dense 24-page grid storage paper into three core takeaways and scored 3/3 on the follow-up recall quiz.',
    category: 'Science & Technology',
    contentType: 'Learning Milestone',
    publishedDate: '5 days ago',
    durationLabel: '3/3 quiz score',
    language: 'Hindi',
    linkedExperienceId: 'climate-grid-storage',
    likesCount: 38,
    savesCount: 15,
    commentsCount: 3,
    visibility: 'public',
    permissions: { audioAccess: true, originalFileDownload: false, comments: true },
    shareUrl: 'https://sutra.fm/milestones/arjun-first-paper',
    section: 'milestone',
    includesOriginalDoc: false,
  },
];

export const COMMUNITY_COLLECTIONS: CommunityCollection[] = [
  {
    id: 'cc-research',
    title: 'Open Research Worth Hearing',
    curatorName: 'Kavya Nair',
    curatorRole: 'Biology Researcher',
    description: 'Accessible audio briefings from public-access biology, clean energy, and cognitive science papers.',
    category: 'Science & Technology',
    itemCount: 4,
    totalDuration: '9 min',
    linkedExperienceIds: ['crispr-primer', 'climate-grid-storage'],
    coverVariant: 'paper',
  },
  {
    id: 'cc-systems',
    title: 'Foundations of Resilient Systems',
    curatorName: 'Rohan Mehta',
    curatorRole: 'Staff Systems Engineer',
    description: 'Core distributed computing ideas and lecture summaries tailored for CS students and working engineers.',
    category: 'Engineering',
    itemCount: 3,
    totalDuration: '7 min',
    linkedExperienceIds: ['distributed-systems-101'],
    coverVariant: 'blueprint',
  },
  {
    id: 'cc-clarity',
    title: 'Clarity, Craft & Attention',
    curatorName: 'Dr. Ananya Rao',
    curatorRole: 'Cognitive Science Professor',
    description: 'Design hierarchy, deep focus rituals, and deliberate reasoning for calm everyday work.',
    category: 'Design',
    itemCount: 4,
    totalDuration: '9 min',
    linkedExperienceIds: ['deep-work', 'swiss-typography'],
    coverVariant: 'editorial',
  },
];

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    title: 'Dr. Ananya Rao published new lecture notes',
    description: 'Memory Consolidation & Spaced Retrieval — Lecture 06 is ready in English.',
    timestamp: '2 hours ago',
    kind: 'community',
    targetTab: 'community',
  },
  {
    id: 'notif-2',
    title: 'Weekly goal is 90% complete',
    description: 'Just 15 more minutes this week to lock in your weekly rhythm achievement.',
    timestamp: 'Today',
    kind: 'achievement',
    targetTab: 'learning',
  },
  {
    id: 'notif-3',
    title: 'Rohan Mehta shared a Hinglish audio recap',
    description: 'Quorum Consensus Without the Math Headache added to Research & Resources.',
    timestamp: 'Yesterday',
    kind: 'community',
    targetTab: 'community',
  },
];
