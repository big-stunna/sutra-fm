import type { KnowledgeCategory, TakeawayItem, UniverseExperience } from '../data/learningUniverse';

export interface KnowledgeMapLessonNode {
  id: string;
  experience: UniverseExperience;
  progress: number;
  takeaways: TakeawayItem[];
}

export interface KnowledgeMapCategoryGroup {
  id: string;
  category: KnowledgeCategory;
  lessons: KnowledgeMapLessonNode[];
  takeawayCount: number;
}

export interface KnowledgeMapGraphNode {
  id: string;
  kind: 'category' | 'lesson' | 'takeaway';
  label: string;
  fullText: string;
  x: number;
  y: number;
  r: number;
  category: KnowledgeCategory;
  experienceId?: string;
  takeawayId?: string;
  saved?: boolean;
}

export interface KnowledgeMapGraphEdge {
  from: string;
  to: string;
  category: KnowledgeCategory;
}

export interface KnowledgeMapData {
  groups: KnowledgeMapCategoryGroup[];
  nodes: KnowledgeMapGraphNode[];
  edges: KnowledgeMapGraphEdge[];
  width: number;
  height: number;
}

function truncate(text: string, maxLen: number): string {
  const clean = text.trim();
  return clean.length > maxLen ? `${clean.slice(0, maxLen - 1)}…` : clean;
}

/** Selects lessons the user created or actively interacted with. */
export function selectUserLessons(
  allExperiences: UniverseExperience[],
  records: Record<string, { progress?: number; completed?: boolean; quizCompleted?: boolean }>,
  bookmarkedExperienceIds: string[],
  savedTakeawayIds: string[],
): UniverseExperience[] {
  return allExperiences.filter((exp) => {
    if (exp.id.startsWith('up-')) return true;
    const rec = records[exp.id];
    if (rec && ((rec.progress ?? 0) > 0 || rec.completed || rec.quizCompleted)) return true;
    if (bookmarkedExperienceIds.includes(exp.id)) return true;
    return exp.takeaways.some((tk) => savedTakeawayIds.includes(tk.id));
  });
}

/** Builds a category -> lesson -> takeaway hierarchy and deterministic 3-tier SVG layout. */
export function buildKnowledgeMap(
  userExperiences: UniverseExperience[],
  records: Record<string, { progress?: number }>,
  savedTakeawayIds: string[],
): KnowledgeMapData {
  const byCategory = new Map<KnowledgeCategory, KnowledgeMapLessonNode[]>();

  for (const exp of userExperiences) {
    const progress = records[exp.id]?.progress ?? 0;
    const list = byCategory.get(exp.category) ?? [];
    list.push({
      id: exp.id,
      experience: exp,
      progress,
      takeaways: exp.takeaways.slice(0, 4),
    });
    byCategory.set(exp.category, list);
  }

  const groups: KnowledgeMapCategoryGroup[] = Array.from(byCategory.entries()).map(([category, lessons]) => ({
    id: `cat-${category}`,
    category,
    lessons,
    takeawayCount: lessons.reduce((sum, l) => sum + l.takeaways.length, 0),
  }));

  if (groups.length === 0) {
    return { groups: [], nodes: [], edges: [], width: 820, height: 340 };
  }

  const nodes: KnowledgeMapGraphNode[] = [];
  const edges: KnowledgeMapGraphEdge[] = [];

  // Allocate vertical slots by leaf count (at least 1 slot per lesson) so nodes never overlap.
  const totalSlots = groups.reduce(
    (sum, g) => sum + g.lessons.reduce((ls, l) => ls + Math.max(1, l.takeaways.length), 0),
    0,
  );
  const slotHeight = 56;
  const height = Math.max(340, totalSlots * slotHeight + 60);
  const width = 820;

  let slotCursor = 0;

  for (const group of groups) {
    const groupStart = slotCursor;
    const lessonYs: number[] = [];

    for (const lesson of group.lessons) {
      const lessonSpan = Math.max(1, lesson.takeaways.length);
      const lessonStart = slotCursor;
      const takeawayYs: number[] = [];

      for (const tk of lesson.takeaways) {
        const ty = 30 + (slotCursor + 0.5) * slotHeight;
        takeawayYs.push(ty);
        const tkNodeId = `tk-${tk.id}`;
        nodes.push({
          id: tkNodeId,
          kind: 'takeaway',
          label: truncate(tk.text, 28),
          fullText: tk.text,
          x: 660,
          y: ty,
          r: 13,
          category: group.category,
          experienceId: lesson.id,
          takeawayId: tk.id,
          saved: savedTakeawayIds.includes(tk.id),
        });
        edges.push({
          from: `les-${lesson.id}`,
          to: tkNodeId,
          category: group.category,
        });
        slotCursor++;
      }

      if (lesson.takeaways.length === 0) {
        slotCursor += lessonSpan;
      }

      const ly =
        takeawayYs.length > 0
          ? (takeawayYs[0] + takeawayYs[takeawayYs.length - 1]) / 2
          : 30 + (lessonStart + 0.5) * slotHeight;
      lessonYs.push(ly);

      nodes.push({
        id: `les-${lesson.id}`,
        kind: 'lesson',
        label: truncate(lesson.experience.title, 26),
        fullText: lesson.experience.title,
        x: 390,
        y: ly,
        r: 20,
        category: group.category,
        experienceId: lesson.id,
      });
      edges.push({
        from: group.id,
        to: `les-${lesson.id}`,
        category: group.category,
      });
    }

    const cy =
      lessonYs.length > 0
        ? (lessonYs[0] + lessonYs[lessonYs.length - 1]) / 2
        : 30 + (groupStart + 0.5) * slotHeight;

    nodes.push({
      id: group.id,
      kind: 'category',
      label: truncate(group.category, 20),
      fullText: group.category,
      x: 130,
      y: cy,
      r: 26,
      category: group.category,
    });
  }

  return { groups, nodes, edges, width, height };
}
