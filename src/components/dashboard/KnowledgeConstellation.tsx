import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useLearning } from '../../context/LearningContext';
import type { UniverseExperience } from '../../data/learningUniverse';

interface ConstellationNode {
  id: string;
  label: string;
  subject: 'Psychology' | 'Science & Tech' | 'Engineering' | 'Design' | 'History';
  x: number;
  y: number;
  sessionsCount: number;
  importance: 'Core' | 'Growing' | 'Emerging';
  experienceId: string;
  summary: string;
  driftDelay: number;
}

const NODES: ConstellationNode[] = [
  { id: 'psych', label: 'Cognitive Models', subject: 'Psychology', x: 145, y: 120, sessionsCount: 5, importance: 'Core', experienceId: 'thinking-fast-slow', summary: 'Intuition vs. deliberate reflection when framing assumptions.', driftDelay: 0.1 },
  { id: 'habits', label: 'Habit Systems', subject: 'Psychology', x: 280, y: 78, sessionsCount: 4, importance: 'Core', experienceId: 'atomic-habits', summary: 'Low-friction cues and two-minute entry rituals.', driftDelay: 0.5 },
  { id: 'focus', label: 'Deep Focus', subject: 'Psychology', x: 392, y: 152, sessionsCount: 6, importance: 'Core', experienceId: 'deep-work', summary: 'Protecting uninterrupted cognitive windows from attention residue.', driftDelay: 0.0 },
  { id: 'money', label: 'Temperament', subject: 'Psychology', x: 205, y: 242, sessionsCount: 3, importance: 'Growing', experienceId: 'psychology-of-money', summary: 'Margin of safety and patience under long-term uncertainty.', driftDelay: 0.8 },
  { id: 'systems', label: 'Distributed Systems', subject: 'Engineering', x: 542, y: 98, sessionsCount: 5, importance: 'Core', experienceId: 'distributed-systems-101', summary: 'Majority quorums, heartbeats, and fault-tolerant consensus.', driftDelay: 0.3 },
  { id: 'grid', label: 'Clean Energy', subject: 'Science & Tech', x: 675, y: 158, sessionsCount: 2, importance: 'Emerging', experienceId: 'climate-grid-storage', summary: 'Peak shifting midday solar generation into evening reliability.', driftDelay: 1.1 },
  { id: 'crispr', label: 'Gene Editing', subject: 'Science & Tech', x: 590, y: 252, sessionsCount: 4, importance: 'Growing', experienceId: 'crispr-primer', summary: 'Guide RNA addressing paired with endogenous cellular repair.', driftDelay: 0.6 },
  { id: 'design', label: 'Visual Hierarchy', subject: 'Design', x: 365, y: 274, sessionsCount: 3, importance: 'Growing', experienceId: 'swiss-typography', summary: 'Using proportion, alignment, and whitespace over heavy borders.', driftDelay: 0.9 },
  { id: 'history', label: 'Urban Planning', subject: 'History', x: 108, y: 282, sessionsCount: 2, importance: 'Emerging', experienceId: 'indus-urban-planning', summary: 'Harappan 1:2:4 masonry ratios and civic drainage grids.', driftDelay: 1.3 },
];

const EDGES: [string, string][] = [
  ['psych', 'habits'],
  ['habits', 'focus'],
  ['psych', 'money'],
  ['focus', 'systems'],
  ['focus', 'design'],
  ['systems', 'grid'],
  ['grid', 'crispr'],
  ['systems', 'crispr'],
  ['money', 'history'],
  ['habits', 'design'],
];

const SUBJECT_FILTERS = ['All', 'Psychology', 'Science & Tech', 'Engineering', 'Design', 'History'] as const;

interface KnowledgeConstellationProps {
  onOpenExperience: (exp: UniverseExperience) => void;
  expanded?: boolean;
}

export function KnowledgeConstellation({ onOpenExperience, expanded = false }: KnowledgeConstellationProps) {
  const { allExperiences, state } = useLearning();
  const [filter, setFilter] = useState<(typeof SUBJECT_FILTERS)[number]>('All');
  const [activeId, setActiveId] = useState<string>('focus');
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const nodeMap = useMemo(() => new Map(NODES.map((n) => [n.id, n])), []);
  const activeNode = nodeMap.get(activeId) ?? NODES[2];
  const hoveredNode = hoveredId ? nodeMap.get(hoveredId) : null;
  const linkedExp = allExperiences.find((e) => e.id === activeNode.experienceId);
  const linkedRec = linkedExp ? state.records[linkedExp.id] : undefined;
  const masteryPct = linkedRec?.progress ?? linkedExp?.initialProgress ?? 0;

  const connectedNeighbors = useMemo(() => {
    const ids = new Set<string>();
    for (const [a, b] of EDGES) {
      if (a === activeId) ids.add(b);
      if (b === activeId) ids.add(a);
    }
    return Array.from(ids)
      .map((id) => nodeMap.get(id))
      .filter((n): n is ConstellationNode => Boolean(n));
  }, [activeId, nodeMap]);

  const isHighlighted = (node: ConstellationNode) => filter === 'All' || node.subject === filter;
  const getRadius = (node: ConstellationNode) => 17 + node.sessionsCount * 2.2;

  return (
    <section className="surface-card rounded-3xl p-6 sm:p-8 soft-elevation">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium text-[var(--accent-primary)] mb-1">Knowledge map</p>
          <h2 className="font-editorial text-2xl sm:text-[30px] font-semibold text-[var(--text-heading)]">
            Your knowledge constellation
          </h2>
          <p className="mt-1.5 text-sm text-[var(--text-muted)] max-w-xl">
            Node sizes reflect your learning frequency. Hover to preview a concept, or click to inspect its connections and launch its briefing.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {SUBJECT_FILTERS.map((subj) => (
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
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Interactive SVG Graph */}
        <div className="lg:col-span-8 relative rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] paper-grid overflow-hidden p-2 sm:p-4">
          {hoveredNode && hoveredNode.id !== activeNode.id && (
            <div className="hidden sm:block absolute top-3 left-3 z-10 px-3 py-1.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-strong)] text-xs shadow-sm pointer-events-none">
              <span className="font-semibold text-[var(--text-heading)]">{hoveredNode.label}</span>
              <span className="text-[var(--text-muted)]"> · {hoveredNode.subject} · {hoveredNode.sessionsCount} sessions</span>
            </div>
          )}

          <svg
            viewBox="0 0 800 340"
            className={`w-full ${expanded ? 'h-[320px] sm:h-[420px]' : 'h-[260px] sm:h-[340px]'} select-none`}
            role="img"
            aria-label="Interactive concept network graph"
          >
            {EDGES.map(([fromId, toId]) => {
              const a = nodeMap.get(fromId);
              const b = nodeMap.get(toId);
              if (!a || !b) return null;
              const connected = fromId === activeId || toId === activeId;
              const edgeVisible = isHighlighted(a) && isHighlighted(b);
              return (
                <motion.line
                  key={`${fromId}-${toId}`}
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke={connected ? 'var(--accent-primary)' : 'var(--border-strong)'}
                  strokeWidth={connected ? 2.2 : 1.25}
                  strokeOpacity={edgeVisible ? (connected ? 0.92 : 0.62) : 0.16}
                  strokeDasharray={connected ? '0' : '4 5'}
                  initial={{ pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
                />
              );
            })}

            {NODES.map((node, idx) => {
              const active = node.id === activeId;
              const visible = isHighlighted(node);
              const r = getRadius(node);
              const neighbor = connectedNeighbors.some((n) => n.id === node.id);

              return (
                <motion.g
                  key={node.id}
                  onClick={() => setActiveId(node.id)}
                  onMouseEnter={() => setHoveredId(node.id)}
                  onMouseLeave={() => setHoveredId(null)}
                  className="cursor-pointer"
                  animate={{ y: active ? 0 : [0, -2.5, 0] }}
                  transition={{
                    duration: 4.5 + (idx % 3) * 0.9,
                    repeat: Infinity,
                    ease: 'easeInOut',
                    delay: node.driftDelay,
                  }}
                  style={{ opacity: visible ? 1 : 0.22 }}
                >
                  {active && (
                    <motion.circle
                      cx={node.x}
                      cy={node.y}
                      r={r + 8}
                      fill="none"
                      stroke="var(--accent-sky)"
                      strokeWidth="1.5"
                      animate={{ scale: [1, 1.13, 1], opacity: [0.85, 0.3, 0.85] }}
                      transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
                      style={{ transformOrigin: `${node.x}px ${node.y}px` }}
                    />
                  )}
                  <motion.circle
                    cx={node.x}
                    cy={node.y}
                    r={r}
                    fill={active ? 'var(--accent-primary)' : neighbor ? 'var(--bg-surface-secondary)' : 'var(--bg-surface)'}
                    stroke={active ? 'var(--accent-sky)' : 'var(--accent-primary)'}
                    strokeWidth={active ? 2.4 : neighbor ? 2 : 1.4}
                    initial={{ scale: 0 }}
                    whileInView={{ scale: 1 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.38, delay: idx * 0.035 }}
                    whileHover={{ scale: 1.08 }}
                    style={{ transformOrigin: `${node.x}px ${node.y}px` }}
                  />
                  <text
                    x={node.x}
                    y={node.y + 4}
                    textAnchor="middle"
                    fontSize="10.5"
                    fontWeight={600}
                    fill={active ? '#FFFFFF' : 'var(--text-heading)'}
                    className="font-mono font-tabular pointer-events-none"
                  >
                    {node.sessionsCount}
                  </text>
                  <text
                    x={node.x}
                    y={node.y + r + 16}
                    textAnchor="middle"
                    fontSize="11.5"
                    fontWeight={active ? 600 : 500}
                    fill="var(--text-heading)"
                    className="pointer-events-none"
                  >
                    {node.label}
                  </text>
                </motion.g>
              );
            })}
          </svg>
        </div>

        {/* Dedicated Concept Detail Panel */}
        <div className="lg:col-span-4 rounded-2xl surface-secondary p-5 sm:p-6 flex flex-col justify-between">
          <div>
            <p className="text-xs text-[var(--text-muted)]">
              <span>{activeNode.subject}</span>
              <span className="mx-1.5" aria-hidden="true">·</span>
              <span>{activeNode.importance} concept</span>
            </p>
            <h3 className="mt-1.5 font-editorial text-2xl font-semibold text-[var(--text-heading)] leading-tight">
              {activeNode.label}
            </h3>
            <p className="mt-2.5 text-sm text-[var(--text-muted)] leading-relaxed">
              {activeNode.summary}
            </p>

            {/* Mastery indicator */}
            <div className="mt-5 pt-4 border-t border-[var(--border-hairline)]">
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-[var(--text-muted)]">Session frequency</span>
                <span className="font-mono font-tabular font-medium text-[var(--text-heading)]">
                  {activeNode.sessionsCount} touchpoints · {masteryPct}% listened
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-[var(--bg-surface)] overflow-hidden">
                <motion.div
                  key={activeNode.id}
                  initial={{ width: 0 }}
                  animate={{ width: `${Math.max(12, masteryPct)}%` }}
                  transition={{ duration: 0.45 }}
                  className="h-full rounded-full bg-[var(--accent-primary)]"
                />
              </div>
            </div>

            {/* Connected neighbor buttons */}
            {connectedNeighbors.length > 0 && (
              <div className="mt-5">
                <p className="text-xs text-[var(--text-muted)] mb-2">Connected ideas</p>
                <div className="flex flex-wrap gap-1.5">
                  {connectedNeighbors.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => setActiveId(n.id)}
                      className="px-2.5 py-1 rounded-lg bg-[var(--bg-surface)] border border-[var(--border-hairline)] hover:border-[var(--accent-primary)] text-xs font-medium text-[var(--text-heading)] transition-colors cursor-pointer"
                    >
                      {n.label}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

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
    </section>
  );
}
