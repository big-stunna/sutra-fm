import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Bookmark, FolderOpen, List, Network } from 'lucide-react';
import { useLearning } from '../../context/LearningContext';
import type { KnowledgeCategory, UniverseExperience } from '../../data/learningUniverse';
import { buildKnowledgeMap, type KnowledgeMapGraphNode } from '../../lib/knowledgeMap';

interface KnowledgeConstellationProps {
  onOpenExperience: (exp: UniverseExperience) => void;
  expanded?: boolean;
}

export function KnowledgeConstellation({ onOpenExperience, expanded = false }: KnowledgeConstellationProps) {
  const { userExperiences, allExperiences, state } = useLearning();
  const [filter, setFilter] = useState<'All' | KnowledgeCategory>('All');
  const [viewMode, setViewMode] = useState<'graph' | 'list'>('graph');
  const [selectedId, setSelectedId] = useState<string>('');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const filteredExperiences = useMemo(
    () => (filter === 'All' ? userExperiences : userExperiences.filter((e) => e.category === filter)),
    [userExperiences, filter],
  );

  const mapData = useMemo(
    () => buildKnowledgeMap(filteredExperiences, state.records, state.savedTakeawayIds),
    [filteredExperiences, state.records, state.savedTakeawayIds],
  );

  const categoriesPresent = useMemo(
    () => Array.from(new Set(userExperiences.map((e) => e.category))),
    [userExperiences],
  );

  const nodeMap = useMemo(() => new Map(mapData.nodes.map((n) => [n.id, n])), [mapData.nodes]);

  useEffect(() => {
    if (mapData.nodes.length === 0) {
      setSelectedId('');
      return;
    }
    if (!selectedId || !nodeMap.has(selectedId)) {
      const firstLesson = mapData.nodes.find((n) => n.kind === 'lesson') ?? mapData.nodes[0];
      setSelectedId(firstLesson.id);
    }
  }, [mapData.nodes, nodeMap, selectedId]);

  const activeNode: KnowledgeMapGraphNode | null = selectedId ? (nodeMap.get(selectedId) ?? null) : null;
  const hoveredNode = hoveredId ? (nodeMap.get(hoveredId) ?? null) : null;
  const linkedExp = activeNode?.experienceId
    ? allExperiences.find((e) => e.id === activeNode.experienceId)
    : undefined;

  const connectedNeighbors = useMemo(() => {
    if (!activeNode) return [];
    const ids = new Set<string>();
    for (const edge of mapData.edges) {
      if (edge.from === activeNode.id) ids.add(edge.to);
      if (edge.to === activeNode.id) ids.add(edge.from);
    }
    return Array.from(ids)
      .map((id) => nodeMap.get(id))
      .filter((n): n is KnowledgeMapGraphNode => Boolean(n));
  }, [activeNode, mapData.edges, nodeMap]);

  return (
    <section className="surface-card rounded-3xl p-6 sm:p-8 soft-elevation">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1">Knowledge map</p>
          <h2 className="font-editorial text-2xl sm:text-[30px] font-semibold text-[var(--text-heading)]">
            Your knowledge map
          </h2>
          <p className="mt-1.5 text-sm text-[var(--text-muted)] max-w-xl">
            Built from your uploaded and studied lessons: category → lesson → takeaway.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {categoriesPresent.length > 1 && (
            <div className="flex flex-wrap items-center gap-1.5">
              {(['All', ...categoriesPresent] as const).map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setFilter(subj)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    filter === subj
                      ? 'bg-[var(--accent-primary)] text-white dark:text-[#0B1220] border-[var(--accent-primary)]'
                      : 'bg-[var(--bg-surface-secondary)] text-[var(--text-muted)] border-[var(--border-hairline)] hover:text-[var(--text-heading)]'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          )}

          {userExperiences.length > 0 && (
            <div className="hidden md:inline-flex items-center p-1 surface-secondary rounded-xl">
              <button
                type="button"
                onClick={() => setViewMode('graph')}
                aria-label="Graph view"
                className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'graph' ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm' : 'text-[var(--text-muted)]'}`}
              >
                <Network className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                aria-label="List view"
                className={`p-1.5 rounded-lg cursor-pointer ${viewMode === 'list' ? 'bg-[var(--bg-surface)] text-[var(--accent-primary)] shadow-sm' : 'text-[var(--text-muted)]'}`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      {userExperiences.length === 0 ? (
        <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] p-8 sm:p-10 text-center space-y-3">
          <FolderOpen className="w-7 h-7 text-[var(--accent-sky)] mx-auto" />
          <p className="font-editorial text-xl text-[var(--text-heading)]">Your knowledge map starts empty</p>
          <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-md mx-auto">
            Upload a document or open a sample lesson to connect categories, lessons, and key takeaways here.
          </p>
        </div>
      ) : (
        <>
          {/* Mobile list view (always visible below md, or on desktop when list mode selected) */}
          <div className={viewMode === 'list' ? 'block space-y-4' : 'md:hidden space-y-4'}>
            {mapData.groups.map((group) => (
              <div key={group.id} className="rounded-2xl surface-secondary p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-editorial text-lg font-semibold text-[var(--text-heading)]">{group.category}</h3>
                  <span className="font-mono font-tabular text-xs text-[var(--text-muted)]">
                    {group.lessons.length} {group.lessons.length === 1 ? 'lesson' : 'lessons'}
                  </span>
                </div>
                <div className="space-y-3">
                  {group.lessons.map((lesson) => (
                    <div key={lesson.id} className="rounded-xl bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-3.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => onOpenExperience(lesson.experience)}
                          className="text-left font-semibold text-sm text-[var(--text-heading)] hover:text-[var(--accent-primary)] cursor-pointer"
                        >
                          {lesson.experience.title}
                        </button>
                        <span className="font-mono font-tabular text-[11px] text-[var(--text-muted)] shrink-0">
                          {lesson.progress}%
                        </span>
                      </div>
                      {lesson.takeaways.length > 0 && (
                        <ul className="space-y-1.5 pl-3 border-l-2 border-[var(--border-strong)]">
                          {lesson.takeaways.map((tk) => (
                            <li key={tk.id} className="text-xs text-[var(--text-muted)] leading-relaxed flex items-start gap-1.5">
                              {state.savedTakeawayIds.includes(tk.id) && (
                                <Bookmark className="w-3 h-3 text-[var(--accent-primary)] fill-[var(--accent-primary)] shrink-0 mt-0.5" />
                              )}
                              <span>{tk.text}</span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Desktop SVG Graph + Detail Panel */}
          {viewMode === 'graph' && (
            <div className="hidden md:grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-8 relative rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] paper-grid overflow-hidden p-3">
                {hoveredNode && hoveredNode.id !== activeNode?.id && (
                  <div className="absolute top-3 left-3 z-10 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs shadow-sm pointer-events-none max-w-xs truncate">
                    <span className="font-semibold text-[var(--text-heading)]">{hoveredNode.fullText}</span>
                    <span className="text-[var(--text-muted)]"> · {hoveredNode.kind}</span>
                  </div>
                )}

                <div className="flex items-center gap-4 text-[11px] text-[var(--text-muted)] px-2 pb-2">
                  <span>Category</span>
                  <span aria-hidden="true">→</span>
                  <span>Lesson</span>
                  <span aria-hidden="true">→</span>
                  <span>Takeaway</span>
                </div>

                <svg
                  viewBox={`0 0 ${mapData.width} ${mapData.height}`}
                  className={`w-full ${expanded ? 'min-h-[340px]' : 'max-h-[420px]'} select-none`}
                  role="img"
                  aria-label="Knowledge map connecting categories, lessons, and takeaways"
                >
                  {mapData.edges.map((edge) => {
                    const a = nodeMap.get(edge.from);
                    const b = nodeMap.get(edge.to);
                    if (!a || !b) return null;
                    const connected = activeNode && (edge.from === activeNode.id || edge.to === activeNode.id);
                    return (
                      <line
                        key={`${edge.from}-${edge.to}`}
                        x1={a.x}
                        y1={a.y}
                        x2={b.x}
                        y2={b.y}
                        stroke={connected ? 'var(--accent-primary)' : 'var(--border-strong)'}
                        strokeWidth={connected ? 2.2 : 1.3}
                        strokeOpacity={connected ? 0.92 : 0.65}
                      />
                    );
                  })}

                  {mapData.nodes.map((node) => {
                    const active = activeNode?.id === node.id;
                    const neighbor = connectedNeighbors.some((n) => n.id === node.id);
                    const fill = active
                      ? 'var(--accent-primary)'
                      : node.kind === 'category'
                        ? 'var(--bg-surface-secondary)'
                        : node.saved
                          ? 'var(--accent-highlight)'
                          : 'var(--bg-surface)';

                    return (
                      <g
                        key={node.id}
                        tabIndex={0}
                        role="button"
                        aria-label={`${node.kind}: ${node.fullText}`}
                        onClick={() => setSelectedId(node.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedId(node.id);
                          }
                        }}
                        onMouseEnter={() => setHoveredId(node.id)}
                        onMouseLeave={() => setHoveredId(null)}
                        className="cursor-pointer focus:outline-none"
                      >
                        <circle
                          cx={node.x}
                          cy={node.y}
                          r={node.r}
                          fill={fill}
                          stroke={active || neighbor ? 'var(--accent-primary)' : 'var(--border-strong)'}
                          strokeWidth={active ? 2.5 : neighbor ? 2 : 1.4}
                        />
                        <text
                          x={node.x}
                          y={node.y + node.r + 14}
                          textAnchor="middle"
                          fontSize={node.kind === 'category' ? '12' : '11'}
                          fontWeight={active || node.kind === 'category' ? 600 : 500}
                          fill="var(--text-heading)"
                          className="pointer-events-none"
                        >
                          {node.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              <div className="lg:col-span-4 rounded-2xl surface-secondary p-5 sm:p-6 flex flex-col justify-between">
                {activeNode ? (
                  <div>
                    <p className="text-xs text-[var(--text-muted)] capitalize">
                      <span>{activeNode.category}</span>
                      <span className="mx-1.5" aria-hidden="true">·</span>
                      <span>{activeNode.kind}</span>
                    </p>
                    <h3 className="mt-1.5 font-editorial text-xl font-semibold text-[var(--text-heading)] leading-snug">
                      {activeNode.fullText}
                    </h3>

                    {connectedNeighbors.length > 0 && (
                      <div className="mt-5">
                        <p className="text-xs text-[var(--text-muted)] mb-2">Connected</p>
                        <div className="flex flex-wrap gap-1.5">
                          {connectedNeighbors.map((n) => (
                            <button
                              key={n.id}
                              type="button"
                              onClick={() => setSelectedId(n.id)}
                              className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-xs font-medium text-[var(--text-heading)] transition-colors cursor-pointer text-left"
                            >
                              {n.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-sm text-[var(--text-muted)]">Select a node to inspect it.</p>
                )}

                {linkedExp && (
                  <button
                    type="button"
                    onClick={() => onOpenExperience(linkedExp)}
                    className="mt-6 w-full inline-flex items-center justify-between px-4 py-2.5 rounded-xl bg-[var(--accent-primary)] hover:opacity-95 text-white dark:text-[#0B1220] text-xs font-semibold transition-opacity cursor-pointer"
                  >
                    <span className="truncate pr-2">Open “{linkedExp.title}”</span>
                    <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
