import type { KnowledgeCategory } from '../data/learningUniverse';
import type { SocialPublicationSummary } from './social';
import { supabase } from './supabase';

export type UserRole = 'student' | 'learner' | 'professor' | 'researcher';
export type ProfileVisibility = 'public' | 'members' | 'private';
export type ActivityVisibility = 'public' | 'followers' | 'private';

export const MIN_ANALYTICS_RESPONDENTS = 5;

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  student: 'Student',
  learner: 'Learner',
  professor: 'Professor',
  researcher: 'Researcher',
};

export interface VerificationRequest {
  id: string;
  userId: string;
  requestedRole: UserRole;
  designation: string;
  institution: string;
  department: string;
  evidenceUrl: string;
  note: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewerNote: string;
  createdAt: string;
  userName?: string;
  userUsername?: string;
}

export interface PublicationAnalyticsRow {
  publicationId: string;
  title: string;
  slug: string;
  contentType: string;
  visibility: string;
  views: number;
  uniqueListeners: number;
  completions: number;
  completionRate: number | null;
  quizAttempts: number;
  quizRespondents: number;
  averageScore: number | null;
  saves: number;
  shares: number;
}

export interface AnalyticsSummary {
  totals: {
    views: number;
    uniqueListeners: number;
    completions: number;
    completionRate: number | null;
    quizAttempts: number;
    quizRespondents: number;
    averageScore: number | null;
    saves: number;
    shares: number;
  };
  publications: PublicationAnalyticsRow[];
}

export interface ClassroomSummary {
  id: string;
  teacherId: string;
  title: string;
  description: string;
  subject: string;
  joinCode: string | null;
  isTeacher: boolean;
  createdAt: string;
}

export interface ClassroomPreview {
  id: string;
  title: string;
  description: string;
  subject: string;
  teacherName: string;
  teacherUsername: string;
  teacherInstitution: string;
  teacherVerified: boolean;
  memberCount: number;
  alreadyMember: boolean;
}

export interface ClassroomResource {
  id: string;
  publicationId: string | null;
  publicationSlug: string | null;
  title: string;
  note: string;
  externalUrl: string;
  createdAt: string;
}

export interface ClassroomAssignment {
  id: string;
  publicationId: string | null;
  publicationSlug: string | null;
  publicationTitle: string | null;
  title: string;
  instructions: string;
  dueAt: string | null;
  hasQuiz: boolean;
  createdAt: string;
}

export interface ClassroomSubmission {
  id: string;
  assignmentId: string;
  studentId: string;
  studentName: string;
  studentUsername: string;
  status: 'in_progress' | 'completed';
  listenProgress: number;
  quizScore: number | null;
  quizTotal: number | null;
  note: string;
  submittedAt: string;
  updatedAt: string;
}

export interface ClassroomOverview {
  id: string;
  teacherId: string;
  title: string;
  description: string;
  subject: string;
  joinCode: string | null;
  isTeacher: boolean;
  createdAt: string;
  teacher: {
    id: string;
    username: string;
    fullName: string;
    designation: string;
    institution: string;
    verified: boolean;
  };
  roster: {
    userId: string;
    role: 'teacher' | 'student';
    joinedAt: string;
    fullName: string;
    username: string;
  }[];
  resources: ClassroomResource[];
  assignments: ClassroomAssignment[];
  submissions: ClassroomSubmission[];
}

export interface Institution {
  id: string;
  slug: string;
  name: string;
  description: string;
  location: string;
  website: string;
  departments: string[];
  verified: boolean;
  createdBy: string;
  createdAt: string;
}

export interface InstitutionMember {
  institutionId: string;
  userId: string;
  role: 'admin' | 'faculty' | 'student' | 'member';
  department: string;
  status: 'pending' | 'approved' | 'rejected';
  note: string;
  createdAt: string;
  fullName: string;
  username: string;
  userRole: string;
  designation: string;
  userVerified: boolean;
}

export interface InstitutionResource {
  id: string;
  institutionId: string;
  publicationId: string;
  department: string;
  createdAt: string;
  publication: {
    id: string;
    slug: string;
    title: string;
    description: string;
    contentType: string;
    category: string;
    language: string;
    durationLabel: string;
    authorName: string;
    authorUsername: string;
  };
}

export interface CopyrightComplaint {
  id: string;
  claimantName: string;
  claimantEmail: string;
  organization: string;
  targetUrl: string;
  publicationId: string | null;
  originalWorkDescription: string;
  status: 'open' | 'reviewed' | 'resolved' | 'dismissed';
  moderatorNote: string;
  createdAt: string;
}

export interface ModerationAppeal {
  id: string;
  userId: string;
  userName?: string;
  userUsername?: string;
  targetType: 'account_suspension' | 'publication_removal';
  targetId: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  moderatorNote: string;
  createdAt: string;
}

export interface ModerationReportItem {
  id: string;
  reporterId: string;
  targetType: 'publication' | 'comment' | 'user';
  targetId: string;
  reason: string;
  details: string;
  status: 'open' | 'reviewed' | 'resolved';
  createdAt: string;
}

export interface ModerationQueue {
  reports: ModerationReportItem[];
  complaints: CopyrightComplaint[];
  verifications: VerificationRequest[];
  institutions: {
    id: string;
    slug: string;
    name: string;
    location: string;
    website: string;
    verified: boolean;
    createdAt: string;
  }[];
  appeals: ModerationAppeal[];
}

export function maskSmallSampleAverage(
  value: number | null | undefined,
  respondentCount: number,
): number | null {
  if (respondentCount < MIN_ANALYTICS_RESPONDENTS) return null;
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  return Math.round(value * 10) / 10;
}

export function generateJoinCode(length = 8): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < length; i++) {
    out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

export interface ResearchFilterCriteria {
  query?: string;
  subject?: string;
  language?: string;
  year?: string;
  institution?: string;
  keyword?: string;
}

export function isResearchPublication(pub: SocialPublicationSummary): boolean {
  const ct = pub.contentType.toLowerCase();
  return ct === 'research paper' || ct === 'academic pdf' || Boolean(pub.abstract?.trim()) || Boolean(pub.publicationYear);
}

export function filterResearchPublications(
  items: SocialPublicationSummary[],
  filters: ResearchFilterCriteria,
): SocialPublicationSummary[] {
  const q = (filters.query ?? '').trim().toLowerCase();
  const subj = (filters.subject ?? '').trim().toLowerCase();
  const lang = (filters.language ?? '').trim().toLowerCase();
  const year = (filters.year ?? '').trim();
  const inst = (filters.institution ?? '').trim().toLowerCase();
  const kw = (filters.keyword ?? '').trim().toLowerCase();

  return items.filter((item) => {
    if (subj && subj !== 'all') {
      const itemSubj = (item.subject || item.category || '').toLowerCase();
      if (itemSubj !== subj && item.category.toLowerCase() !== subj) return false;
    }
    if (lang && lang !== 'all' && item.language.toLowerCase() !== lang) return false;
    if (year && year !== 'all' && String(item.publicationYear ?? '') !== year) return false;
    if (inst && inst !== 'all') {
      const itemInst = (item.institutionName || item.author.institution || '').toLowerCase();
      if (!itemInst.includes(inst)) return false;
    }
    if (kw && kw !== 'all') {
      const kws = (item.keywords ?? []).map((k) => k.toLowerCase());
      if (!kws.some((k) => k.includes(kw))) return false;
    }
    if (q) {
      const hay = [
        item.title,
        item.description,
        item.abstract ?? '',
        ...(item.authors ?? []),
        item.author.fullName,
        item.institutionName ?? '',
        item.author.institution ?? '',
        item.subject ?? '',
        item.category,
        ...(item.keywords ?? []),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function findRelatedResearch(
  target: SocialPublicationSummary,
  candidates: SocialPublicationSummary[],
  limit = 4,
): SocialPublicationSummary[] {
  const targetKeywords = new Set((target.keywords ?? []).map((k) => k.trim().toLowerCase()).filter(Boolean));
  const targetSubject = (target.subject || target.category || '').trim().toLowerCase();
  const targetCategory = target.category.trim().toLowerCase();

  const scored: { item: SocialPublicationSummary; score: number }[] = [];
  for (const cand of candidates) {
    if (cand.id === target.id) continue;
    let score = 0;
    const candSubject = (cand.subject || cand.category || '').trim().toLowerCase();
    if (targetSubject && candSubject && candSubject === targetSubject) score += 3;
    if (cand.category.trim().toLowerCase() === targetCategory) score += 2;
    for (const kw of cand.keywords ?? []) {
      if (targetKeywords.has(kw.trim().toLowerCase())) score += 2;
    }
    if (score > 0) scored.push({ item: cand, score });
  }

  scored.sort((a, b) => b.score - a.score || (b.item.publicationYear ?? 0) - (a.item.publicationYear ?? 0));
  return scored.slice(0, limit).map((s) => s.item);
}

// ============================================================================
// Verification Requests
// ============================================================================
export async function fetchMyVerificationRequests(userId: string): Promise<VerificationRequest[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('verification_requests')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data.map((r: any) => ({
    id: String(r.id),
    userId: String(r.user_id),
    requestedRole: (r.requested_role ?? 'professor') as UserRole,
    designation: String(r.designation ?? ''),
    institution: String(r.institution ?? ''),
    department: String(r.department ?? ''),
    evidenceUrl: String(r.evidence_url ?? ''),
    note: String(r.note ?? ''),
    status: r.status ?? 'pending',
    reviewerNote: String(r.reviewer_note ?? ''),
    createdAt: String(r.created_at ?? ''),
  }));
}

export async function submitVerificationRequest(params: {
  userId: string;
  requestedRole: UserRole;
  designation: string;
  institution: string;
  department: string;
  evidenceUrl: string;
  note: string;
}): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('verification_requests').insert({
    user_id: params.userId,
    requested_role: params.requestedRole,
    designation: params.designation.trim(),
    institution: params.institution.trim(),
    department: params.department.trim(),
    evidence_url: params.evidenceUrl.trim(),
    note: params.note.trim(),
  });
  if (error) throw new Error(error.message);
}

// ============================================================================
// Privacy-Safe Analytics
// ============================================================================
function getAnonActorToken(): string {
  try {
    const key = 'sutra_fm_analytics_actor';
    let tok = sessionStorage.getItem(key);
    if (!tok) {
      tok = crypto.randomUUID();
      sessionStorage.setItem(key, tok);
    }
    return tok;
  } catch {
    return 'browser-session';
  }
}

export async function recordPublicationEvent(
  publicationId: string,
  eventType: 'view' | 'listen_start' | 'listen_complete' | 'quiz_attempt' | 'share',
  scorePct?: number,
): Promise<void> {
  if (!supabase || !publicationId) return;
  try {
    await supabase.rpc('record_publication_event', {
      p_publication_id: publicationId,
      p_event_type: eventType,
      p_actor_token: getAnonActorToken(),
      p_score_pct: scorePct ?? null,
    });
  } catch {
    // non-fatal telemetry
  }
}

export async function fetchPublicationAnalytics(publicationId?: string): Promise<AnalyticsSummary | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('get_publication_analytics', {
    p_publication_id: publicationId ?? null,
  });
  if (error || !data) throw new Error(error?.message ?? 'Could not load analytics.');
  const totals = data.totals ?? {};
  const tListeners = Number(totals.unique_listeners ?? 0) || 0;
  const tQuizResp = Number(totals.quiz_respondents ?? 0) || 0;
  const pubs: PublicationAnalyticsRow[] = Array.isArray(data.publications)
    ? data.publications.map((p: any) => {
        const listeners = Number(p.unique_listeners ?? 0) || 0;
        const quizResp = Number(p.quiz_respondents ?? 0) || 0;
        return {
          publicationId: String(p.publication_id),
          title: String(p.title ?? 'Untitled'),
          slug: String(p.slug ?? ''),
          contentType: String(p.content_type ?? 'Study Notes'),
          visibility: String(p.visibility ?? 'public'),
          views: Number(p.views ?? 0) || 0,
          uniqueListeners: listeners,
          completions: Number(p.completions ?? 0) || 0,
          completionRate: maskSmallSampleAverage(
            p.completion_rate !== null && p.completion_rate !== undefined ? Number(p.completion_rate) : null,
            listeners,
          ),
          quizAttempts: Number(p.quiz_attempts ?? 0) || 0,
          quizRespondents: quizResp,
          averageScore: maskSmallSampleAverage(
            p.average_score !== null && p.average_score !== undefined ? Number(p.average_score) : null,
            quizResp,
          ),
          saves: Number(p.saves ?? 0) || 0,
          shares: Number(p.shares ?? 0) || 0,
        };
      })
    : [];

  return {
    totals: {
      views: Number(totals.views ?? 0) || 0,
      uniqueListeners: tListeners,
      completions: Number(totals.completions ?? 0) || 0,
      completionRate: maskSmallSampleAverage(
        totals.completion_rate !== null && totals.completion_rate !== undefined
          ? Number(totals.completion_rate)
          : null,
        tListeners,
      ),
      quizAttempts: Number(totals.quiz_attempts ?? 0) || 0,
      quizRespondents: tQuizResp,
      averageScore: maskSmallSampleAverage(
        totals.average_score !== null && totals.average_score !== undefined
          ? Number(totals.average_score)
          : null,
        tQuizResp,
      ),
      saves: Number(totals.saves ?? 0) || 0,
      shares: Number(totals.shares ?? 0) || 0,
    },
    publications: pubs,
  };
}

// ============================================================================
// Classrooms
// ============================================================================
export async function fetchMyClassrooms(userId: string): Promise<ClassroomSummary[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('classrooms')
    .select('id, teacher_id, title, description, subject, join_code, created_at')
    .eq('archived', false)
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data.map((c: any) => {
    const isTeacher = String(c.teacher_id) === userId;
    return {
      id: String(c.id),
      teacherId: String(c.teacher_id),
      title: String(c.title),
      description: String(c.description ?? ''),
      subject: String(c.subject ?? 'General Knowledge'),
      joinCode: isTeacher ? String(c.join_code ?? '') : null,
      isTeacher,
      createdAt: String(c.created_at ?? ''),
    };
  });
}

export async function createClassroom(
  teacherId: string,
  params: { title: string; description: string; subject: KnowledgeCategory | string },
): Promise<ClassroomSummary> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const joinCode = generateJoinCode(8);
  const { data, error } = await supabase
    .from('classrooms')
    .insert({
      teacher_id: teacherId,
      title: params.title.trim(),
      description: params.description.trim(),
      subject: params.subject,
      join_code: joinCode,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return {
    id: String(data.id),
    teacherId,
    title: String(data.title),
    description: String(data.description ?? ''),
    subject: String(data.subject ?? 'General Knowledge'),
    joinCode: String(data.join_code),
    isTeacher: true,
    createdAt: String(data.created_at ?? ''),
  };
}

export async function previewClassroomByCode(code: string): Promise<ClassroomPreview | null> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('preview_classroom_by_code', { p_code: code.trim() });
  if (error) throw new Error(error.message);
  if (!data) return null;
  return {
    id: String(data.id),
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    subject: String(data.subject ?? ''),
    teacherName: String(data.teacher_name ?? 'Instructor'),
    teacherUsername: String(data.teacher_username ?? ''),
    teacherInstitution: String(data.teacher_institution ?? ''),
    teacherVerified: Boolean(data.teacher_verified),
    memberCount: Number(data.member_count ?? 0) || 0,
    alreadyMember: Boolean(data.already_member),
  };
}

export async function joinClassroomByCode(code: string, consentAcknowledged: boolean): Promise<{ classroomId: string; title: string }> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('join_classroom_by_code', {
    p_code: code.trim(),
    p_consent: consentAcknowledged,
  });
  if (error) throw new Error(error.message);
  return {
    classroomId: String(data.classroom_id),
    title: String(data.title ?? ''),
  };
}

export async function leaveClassroom(classroomId: string, userId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('classroom_members')
    .delete()
    .eq('classroom_id', classroomId)
    .eq('user_id', userId);
  if (error) throw new Error(error.message);
}

export async function fetchClassroomOverview(classroomId: string): Promise<ClassroomOverview | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.rpc('get_classroom_overview', { p_classroom_id: classroomId });
  if (error) throw new Error(error.message);
  if (!data) return null;
  return {
    id: String(data.id),
    teacherId: String(data.teacher_id),
    title: String(data.title ?? ''),
    description: String(data.description ?? ''),
    subject: String(data.subject ?? ''),
    joinCode: typeof data.join_code === 'string' ? data.join_code : null,
    isTeacher: Boolean(data.is_teacher),
    createdAt: String(data.created_at ?? ''),
    teacher: {
      id: String(data.teacher?.id ?? data.teacher_id),
      username: String(data.teacher?.username ?? ''),
      fullName: String(data.teacher?.full_name ?? 'Instructor'),
      designation: String(data.teacher?.designation ?? ''),
      institution: String(data.teacher?.institution ?? ''),
      verified: Boolean(data.teacher?.verified),
    },
    roster: Array.isArray(data.roster)
      ? data.roster.map((m: any) => ({
          userId: String(m.user_id),
          role: (m.role ?? 'student') as 'teacher' | 'student',
          joinedAt: String(m.joined_at ?? ''),
          fullName: String(m.full_name ?? 'Student'),
          username: String(m.username ?? ''),
        }))
      : [],
    resources: Array.isArray(data.resources)
      ? data.resources.map((r: any) => ({
          id: String(r.id),
          publicationId: r.publication_id ? String(r.publication_id) : null,
          publicationSlug: r.publication_slug ? String(r.publication_slug) : null,
          title: String(r.title ?? ''),
          note: String(r.note ?? ''),
          externalUrl: String(r.external_url ?? ''),
          createdAt: String(r.created_at ?? ''),
        }))
      : [],
    assignments: Array.isArray(data.assignments)
      ? data.assignments.map((a: any) => ({
          id: String(a.id),
          publicationId: a.publication_id ? String(a.publication_id) : null,
          publicationSlug: a.publication_slug ? String(a.publication_slug) : null,
          publicationTitle: a.publication_title ? String(a.publication_title) : null,
          title: String(a.title ?? ''),
          instructions: String(a.instructions ?? ''),
          dueAt: a.due_at ? String(a.due_at) : null,
          hasQuiz: a.has_quiz !== false,
          createdAt: String(a.created_at ?? ''),
        }))
      : [],
    submissions: Array.isArray(data.submissions)
      ? data.submissions.map((s: any) => ({
          id: String(s.id),
          assignmentId: String(s.assignment_id),
          studentId: String(s.student_id),
          studentName: String(s.student_name ?? 'Student'),
          studentUsername: String(s.student_username ?? ''),
          status: (s.status ?? 'completed') as 'in_progress' | 'completed',
          listenProgress: Number(s.listen_progress ?? 0) || 0,
          quizScore: s.quiz_score !== null && s.quiz_score !== undefined ? Number(s.quiz_score) : null,
          quizTotal: s.quiz_total !== null && s.quiz_total !== undefined ? Number(s.quiz_total) : null,
          note: String(s.note ?? ''),
          submittedAt: String(s.submitted_at ?? ''),
          updatedAt: String(s.updated_at ?? ''),
        }))
      : [],
  };
}

export async function addClassroomResource(params: {
  classroomId: string;
  addedBy: string;
  title: string;
  publicationId?: string | null;
  externalUrl?: string;
  note?: string;
}): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('classroom_resources').insert({
    classroom_id: params.classroomId,
    added_by: params.addedBy,
    title: params.title.trim(),
    publication_id: params.publicationId || null,
    external_url: (params.externalUrl ?? '').trim(),
    note: (params.note ?? '').trim(),
  });
  if (error) throw new Error(error.message);
}

export async function createClassroomAssignment(params: {
  classroomId: string;
  title: string;
  publicationId?: string | null;
  instructions?: string;
  dueAt?: string | null;
  hasQuiz?: boolean;
}): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('classroom_assignments').insert({
    classroom_id: params.classroomId,
    title: params.title.trim(),
    publication_id: params.publicationId || null,
    instructions: (params.instructions ?? '').trim(),
    due_at: params.dueAt || null,
    has_quiz: params.hasQuiz !== false,
  });
  if (error) throw new Error(error.message);
}

export async function submitClassroomAssignment(params: {
  assignmentId: string;
  studentId: string;
  status: 'in_progress' | 'completed';
  listenProgress: number;
  quizScore?: number | null;
  quizTotal?: number | null;
  note?: string;
}): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('classroom_submissions').upsert(
    {
      assignment_id: params.assignmentId,
      student_id: params.studentId,
      status: params.status,
      listen_progress: Math.max(0, Math.min(100, Math.round(params.listenProgress))),
      quiz_score: params.quizScore ?? null,
      quiz_total: params.quizTotal ?? null,
      note: (params.note ?? '').trim(),
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'assignment_id,student_id' },
  );
  if (error) throw new Error(error.message);
}

// ============================================================================
// Institutions
// ============================================================================
export async function fetchInstitutions(): Promise<Institution[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('institutions')
    .select('*')
    .order('verified', { ascending: false })
    .order('name', { ascending: true });
  if (error || !data) return [];
  return data.map((i: any) => ({
    id: String(i.id),
    slug: String(i.slug),
    name: String(i.name),
    description: String(i.description ?? ''),
    location: String(i.location ?? ''),
    website: String(i.website ?? ''),
    departments: Array.isArray(i.departments) ? i.departments.map(String) : [],
    verified: Boolean(i.verified),
    createdBy: String(i.created_by),
    createdAt: String(i.created_at ?? ''),
  }));
}

export async function createInstitution(
  userId: string,
  params: {
    name: string;
    description: string;
    location: string;
    website: string;
    departments: string[];
  },
): Promise<Institution> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const baseSlug =
    params.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'institution';
  const slug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
  const { data, error } = await supabase
    .from('institutions')
    .insert({
      slug,
      name: params.name.trim(),
      description: params.description.trim(),
      location: params.location.trim(),
      website: params.website.trim(),
      departments: params.departments.map((d) => d.trim()).filter(Boolean),
      created_by: userId,
    })
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return {
    id: String(data.id),
    slug: String(data.slug),
    name: String(data.name),
    description: String(data.description ?? ''),
    location: String(data.location ?? ''),
    website: String(data.website ?? ''),
    departments: Array.isArray(data.departments) ? data.departments.map(String) : [],
    verified: Boolean(data.verified),
    createdBy: String(data.created_by),
    createdAt: String(data.created_at ?? ''),
  };
}

export async function fetchInstitutionDetail(idOrSlug: string): Promise<{
  institution: Institution;
  members: InstitutionMember[];
  resources: InstitutionResource[];
} | null> {
  if (!supabase) return null;
  const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(idOrSlug);
  const { data: inst, error } = await supabase
    .from('institutions')
    .select('*')
    .eq(isUuid ? 'id' : 'slug', idOrSlug)
    .maybeSingle();
  if (error || !inst) return null;

  const instId = String(inst.id);
  const [membersRes, resourcesRes] = await Promise.all([
    supabase.from('institution_members').select('*').eq('institution_id', instId).order('created_at', { ascending: true }),
    supabase.from('institution_resources').select('*').eq('institution_id', instId).order('created_at', { ascending: false }),
  ]);

  const memberUserIds = (membersRes.data ?? []).map((m: any) => String(m.user_id));
  const pubIds = (resourcesRes.data ?? []).map((r: any) => String(r.publication_id));

  const [pubsRes, profsRes] = await Promise.all([
    pubIds.length > 0
      ? supabase.from('publications').select('id, owner_id, slug, title, description, content_type, category, language, duration_label').in('id', pubIds)
      : Promise.resolve({ data: [] as any[] }),
    memberUserIds.length > 0
      ? supabase.from('public_profiles').select('id, username, full_name, role, designation, verified').in('id', memberUserIds)
      : Promise.resolve({ data: [] as any[] }),
  ]);

  const pubOwnerIds = (pubsRes.data ?? []).map((p: any) => String(p.owner_id)).filter((id) => !memberUserIds.includes(id));
  const extraProfsRes =
    pubOwnerIds.length > 0
      ? await supabase.from('public_profiles').select('id, username, full_name, role, designation, verified').in('id', pubOwnerIds)
      : { data: [] as any[] };

  const profMap = new Map<string, any>();
  for (const p of [...(profsRes.data ?? []), ...(extraProfsRes.data ?? [])]) {
    profMap.set(String(p.id), p);
  }

  const pubMap = new Map<string, any>();
  for (const p of pubsRes.data ?? []) {
    pubMap.set(String(p.id), p);
  }

  const members: InstitutionMember[] = (membersRes.data ?? []).map((m: any) => {
    const prof = profMap.get(String(m.user_id));
    return {
      institutionId: String(m.institution_id),
      userId: String(m.user_id),
      role: m.role ?? 'member',
      department: String(m.department ?? ''),
      status: m.status ?? 'pending',
      note: String(m.note ?? ''),
      createdAt: String(m.created_at ?? ''),
      fullName: String(prof?.full_name ?? 'Member'),
      username: String(prof?.username ?? ''),
      userRole: String(prof?.role ?? 'learner'),
      designation: String(prof?.designation ?? ''),
      userVerified: Boolean(prof?.verified),
    };
  });

  const resources: InstitutionResource[] = [];
  for (const r of resourcesRes.data ?? []) {
    const p = pubMap.get(String(r.publication_id));
    if (!p) continue;
    const auth = profMap.get(String(p.owner_id));
    resources.push({
      id: String(r.id),
      institutionId: String(r.institution_id),
      publicationId: String(r.publication_id),
      department: String(r.department ?? ''),
      createdAt: String(r.created_at ?? ''),
      publication: {
        id: String(p.id),
        slug: String(p.slug),
        title: String(p.title ?? 'Untitled'),
        description: String(p.description ?? ''),
        contentType: String(p.content_type ?? 'Study Notes'),
        category: String(p.category ?? 'General Knowledge'),
        language: String(p.language ?? 'English'),
        durationLabel: String(p.duration_label ?? '2:00'),
        authorName: String(auth?.full_name ?? 'Learner'),
        authorUsername: String(auth?.username ?? ''),
      },
    });
  }

  return {
    institution: {
      id: instId,
      slug: String(inst.slug),
      name: String(inst.name),
      description: String(inst.description ?? ''),
      location: String(inst.location ?? ''),
      website: String(inst.website ?? ''),
      departments: Array.isArray(inst.departments) ? inst.departments.map(String) : [],
      verified: Boolean(inst.verified),
      createdBy: String(inst.created_by),
      createdAt: String(inst.created_at ?? ''),
    },
    members,
    resources,
  };
}

export async function requestInstitutionMembership(params: {
  institutionId: string;
  userId: string;
  role: 'faculty' | 'student' | 'member';
  department: string;
  note: string;
}): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('institution_members').insert({
    institution_id: params.institutionId,
    user_id: params.userId,
    role: params.role,
    department: params.department.trim(),
    status: 'pending',
    note: params.note.trim(),
  });
  if (error) throw new Error(error.message);
}

export async function reviewInstitutionMembership(params: {
  institutionId: string;
  userId: string;
  status: 'approved' | 'rejected';
}): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase
    .from('institution_members')
    .update({ status: params.status, updated_at: new Date().toISOString() })
    .eq('institution_id', params.institutionId)
    .eq('user_id', params.userId);
  if (error) throw new Error(error.message);
}

export async function addInstitutionResource(params: {
  institutionId: string;
  publicationId: string;
  department: string;
  addedBy: string;
}): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('institution_resources').upsert(
    {
      institution_id: params.institutionId,
      publication_id: params.publicationId,
      department: params.department.trim(),
      added_by: params.addedBy,
    },
    { onConflict: 'institution_id,publication_id' },
  );
  if (error) throw new Error(error.message);
}

// ============================================================================
// Moderation, Copyright Complaints & Appeals
// ============================================================================
export async function checkIsModerator(): Promise<boolean> {
  if (!supabase) return false;
  const { data, error } = await supabase.rpc('check_is_moderator');
  if (error) return false;
  return Boolean(data);
}

export async function submitCopyrightComplaint(params: {
  reporterId?: string | null;
  claimantName: string;
  claimantEmail: string;
  organization: string;
  targetUrl: string;
  publicationId?: string | null;
  originalWorkDescription: string;
  goodFaithConfirmed: boolean;
}): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('copyright_complaints').insert({
    reporter_id: params.reporterId ?? null,
    claimant_name: params.claimantName.trim(),
    claimant_email: params.claimantEmail.trim(),
    organization: params.organization.trim(),
    target_url: params.targetUrl.trim(),
    publication_id: params.publicationId || null,
    original_work_description: params.originalWorkDescription.trim(),
    good_faith_confirmed: params.goodFaithConfirmed,
  });
  if (error) throw new Error(error.message);
}

export async function fetchMyAppeals(userId: string): Promise<ModerationAppeal[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('moderation_appeals')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });
  if (error || !data) return [];
  return data.map((a: any) => ({
    id: String(a.id),
    userId: String(a.user_id),
    targetType: a.target_type,
    targetId: String(a.target_id),
    reason: String(a.reason ?? ''),
    status: a.status ?? 'pending',
    moderatorNote: String(a.moderator_note ?? ''),
    createdAt: String(a.created_at ?? ''),
  }));
}

export async function submitModerationAppeal(params: {
  userId: string;
  targetType: 'account_suspension' | 'publication_removal';
  targetId: string;
  reason: string;
}): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.from('moderation_appeals').insert({
    user_id: params.userId,
    target_type: params.targetType,
    target_id: params.targetId,
    reason: params.reason.trim(),
  });
  if (error) throw new Error(error.message);
}

export async function fetchModerationQueue(): Promise<ModerationQueue> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { data, error } = await supabase.rpc('get_moderation_queue');
  if (error) throw new Error(error.message);
  return {
    reports: (data?.reports ?? []).map((r: any) => ({
      id: String(r.id),
      reporterId: String(r.reporter_id ?? ''),
      targetType: r.target_type,
      targetId: String(r.target_id),
      reason: String(r.reason ?? ''),
      details: String(r.details ?? ''),
      status: r.status ?? 'open',
      createdAt: String(r.created_at ?? ''),
    })),
    complaints: (data?.complaints ?? []).map((c: any) => ({
      id: String(c.id),
      claimantName: String(c.claimant_name ?? ''),
      claimantEmail: String(c.claimant_email ?? ''),
      organization: String(c.organization ?? ''),
      targetUrl: String(c.target_url ?? ''),
      publicationId: c.publication_id ? String(c.publication_id) : null,
      originalWorkDescription: String(c.original_work_description ?? ''),
      status: c.status ?? 'open',
      moderatorNote: String(c.moderator_note ?? ''),
      createdAt: String(c.created_at ?? ''),
    })),
    verifications: (data?.verifications ?? []).map((v: any) => ({
      id: String(v.id),
      userId: String(v.user_id),
      requestedRole: (v.requested_role ?? 'professor') as UserRole,
      designation: String(v.designation ?? ''),
      institution: String(v.institution ?? ''),
      department: String(v.department ?? ''),
      evidenceUrl: String(v.evidence_url ?? ''),
      note: String(v.note ?? ''),
      status: v.status ?? 'pending',
      reviewerNote: String(v.reviewer_note ?? ''),
      createdAt: String(v.created_at ?? ''),
      userName: String(v.user_name ?? 'Learner'),
      userUsername: String(v.user_username ?? ''),
    })),
    institutions: (data?.institutions ?? []).map((i: any) => ({
      id: String(i.id),
      slug: String(i.slug ?? ''),
      name: String(i.name ?? ''),
      location: String(i.location ?? ''),
      website: String(i.website ?? ''),
      verified: Boolean(i.verified),
      createdAt: String(i.created_at ?? ''),
    })),
    appeals: (data?.appeals ?? []).map((a: any) => ({
      id: String(a.id),
      userId: String(a.user_id),
      userName: String(a.user_name ?? 'Learner'),
      userUsername: String(a.user_username ?? ''),
      targetType: a.target_type,
      targetId: String(a.target_id),
      reason: String(a.reason ?? ''),
      status: a.status ?? 'pending',
      moderatorNote: String(a.moderator_note ?? ''),
      createdAt: String(a.created_at ?? ''),
    })),
  };
}

// A takedown must delete the published files too: the media bucket is readable by exact URL.
async function removeTakenDownMedia(publicationId: string): Promise<void> {
  if (!supabase || !publicationId) return;
  const { data } = await supabase.from('publications').select('owner_id').eq('id', publicationId).maybeSingle();
  if (!data) return;
  const bucket = supabase.storage.from('published-media');
  for (const folder of ['audio', 'original']) {
    const dir = `${data.owner_id}/${publicationId}/${folder}`;
    const { data: files } = await bucket.list(dir, { limit: 100 });
    if (files?.length) await bucket.remove(files.map((f) => `${dir}/${f.name}`));
  }
}

export async function moderatorResolveReport(params: {
  reportId: string;
  status: 'open' | 'reviewed' | 'resolved';
  removeContent?: boolean;
  suspendUser?: boolean;
  note?: string;
}): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('moderator_resolve_report', {
    p_report_id: params.reportId,
    p_status: params.status,
    p_remove_content: Boolean(params.removeContent),
    p_suspend_user: Boolean(params.suspendUser),
    p_note: params.note ?? '',
  });
  if (error) throw new Error(error.message);
  if (params.removeContent) {
    const { data } = await supabase.from('reports').select('target_type, target_id').eq('id', params.reportId).maybeSingle();
    if (data?.target_type === 'publication') await removeTakenDownMedia(String(data.target_id));
  }
}

export async function moderatorResolveComplaint(params: {
  complaintId: string;
  status: 'open' | 'reviewed' | 'resolved' | 'dismissed';
  removePublication?: boolean;
  note?: string;
}): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('moderator_resolve_complaint', {
    p_complaint_id: params.complaintId,
    p_status: params.status,
    p_remove_publication: Boolean(params.removePublication),
    p_note: params.note ?? '',
  });
  if (error) throw new Error(error.message);
  if (params.removePublication) {
    const { data } = await supabase.from('copyright_complaints').select('publication_id').eq('id', params.complaintId).maybeSingle();
    if (data?.publication_id) await removeTakenDownMedia(String(data.publication_id));
  }
}

export async function moderatorReviewVerification(params: {
  requestId: string;
  decision: 'approved' | 'rejected';
  note?: string;
}): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('review_verification_request', {
    p_request_id: params.requestId,
    p_decision: params.decision,
    p_note: params.note ?? '',
  });
  if (error) throw new Error(error.message);
}

export async function moderatorVerifyInstitution(institutionId: string, verified: boolean): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('verify_institution', {
    p_institution_id: institutionId,
    p_verified: verified,
  });
  if (error) throw new Error(error.message);
}

export async function moderatorResolveAppeal(params: {
  appealId: string;
  decision: 'approved' | 'rejected';
  note?: string;
}): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('moderator_resolve_appeal', {
    p_appeal_id: params.appealId,
    p_decision: params.decision,
    p_note: params.note ?? '',
  });
  if (error) throw new Error(error.message);
}

export async function moderatorRestorePublication(publicationId: string): Promise<void> {
  if (!supabase) throw new Error('Supabase is not configured.');
  const { error } = await supabase.rpc('moderator_restore_publication', {
    p_publication_id: publicationId,
  });
  if (error) throw new Error(error.message);
}
