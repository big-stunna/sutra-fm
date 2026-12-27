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
  radius: number;
  experienceId: string;
  summary: string;
}

const NODES: ConstellationNode[] = [
  { id: 'psych', label: 'Psychology', subject: 'Psychology', x: 150, y: 120, radius: 28, experienceId: 'thinking-fast-slow', summary: 'Intuition & deliberate thought' },
  { id: 'habits', label: 'Habits', subject: 'Psychology', x: 280, y: 80, radius: 24, experienceId: 'atomic-habits', summary: 'Low-friction daily systems' },
  { id: 'focus', label: 'Deep Focus', subject: 'Psychology', x: 390, y: 150, radius: 30, experienceId: 'deep-work', summary: 'Uninterrupted mental windows' },
  { id: 'money', label: 'Temperament', subject: 'Psychology', x: 210, y: 235, radius: 22, experienceId: 'psychology-of-money', summary: 'Margin of safety & patience' },
  { id: 'systems', label: 'Distributed Systems', subject: 'Engineering', x: 540, y: 96, radius: 27, experienceId: 'distributed-systems-101', summary: 'Majority quorums & heartbeats' },
  { id: 'grid', label: 'Clean Energy', subject: 'Science & Tech', x: 675, y: 155, radius: 23, experienceId: 'climate-grid-storage', summary: 'Peak shifting & grid storage' },
  { id: 'crispr', label: 'Gene Editing', subject: 'Science & Tech', x: 590, y: 245, radius: 25, experienceId: 'crispr-primer', summary: 'Guide RNA & cellular repair' },
  { id: 'design', label: 'Visual Hierarchy', subject: 'Design', x: 365, y: 270, radius: 22, experienceId: 'swiss-typography', summary: 'Proportion & whitespace' },
  { id: 'history', label: 'Urban Planning', subject: 'History', x: 110, y: 285, radius: 21, experienceId: 'indus-urban-planning', summary: 'Harappan 1:2:4 geometry' },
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
}

export function KnowledgeConstellation({ onOpenExperience }: KnowledgeConstellationProps) {
  const { allExperiences } = useLearning();
  const [filter, setFilter] = useState<(typeof SUBJECT_FILTERS)[number]>('All');
  const [activeId, setActiveId] = useState<string>('focus');

  const nodeMap = useMemo(() => new Map(NODES.map((n) => [n.id, n])), []);
  const activeNode = nodeMap.get(activeId) ?? NODES[2];
  const linkedExp = allExperiences.find((e) => e.id === activeNode.experienceId);

  const isHighlighted = (node: ConstellationNode) =>
    filter === 'All' || node.subject === filter;

  return (
    <section className="surface-card rounded-3xl p-6 sm:p-8 soft-elevation">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-6">
        <div>
          <p className="text-xs font-medium tracking-[0.1em] text-[var(--accent-primary)] mb-1.5">
            Signature feature
          </p>
          <h2 className="font-editorial text-2xl sm:text-3xl font-semibold text-[var(--text-heading)]">
            Your knowledge constellation.
          </h2>
          <p className="mt-1.5 text-sm text-[var(--text-muted)] max-w-xl">
            Every concept you explore links into a growing web. Filter by subject or click any node to open its audio briefing.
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

      {/* Responsive Interactive SVG Constellation */}
      <div className="rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-canvas)] paper-grid overflow-hidden p-2 sm:p-4">
        <svg viewBox="0 0 800 340" className="w-full h-[250px] sm:h-[320px] select-none">
          {/* Connections */}
          {EDGES.map(([fromId, toId]) => {
            const a = nodeMap.get(fromId);
            const b = nodeMap.get(toId);
            if (!a || !b) return null;
            const connectedToActive = fromId === activeId || toId === activeId;
            const edgeVisible = isHighlighted(a) && isHighlighted(b);
            return (
              <motion.line
                key={`${fromId}-${toId}`}
                x1={a.x}
                y1={a.y}
                x2={b.x}
                y2={b.y}
                stroke={connectedToActive ? 'var(--accent-primary)' : 'var(--border-strong)'}
                strokeWidth={connectedToActive ? 2.2 : 1.3}
                strokeOpacity={edgeVisible ? (connectedToActive ? 0.95 : 0.65) : 0.18}
                initial={{ pathLength: 0 }}
                whileInView={{ pathLength: 1 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
              />
            );
          })}

          {/* Nodes */}
          {NODES.map((node, idx) => {
            const active = node.id === activeId;
            const visible = isHighlighted(node);
            return (
              <g
                key={node.id}
                onClick={() => setActiveId(node.id)}
                onMouseEnter={() => setActiveId(node.id)}
                className="cursor-pointer"
                style={{ opacity: visible ? 1 : 0.25, transition: 'opacity 200ms ease' }}
              >
                {active && (
                  <motion.circle
                    cx={node.x}
                    cy={node.y}
                    r={node.radius + 9}
                    fill="none"
                    stroke="var(--accent-sky)"
                    strokeWidth="1.5"
                    initial={{ scale: 0.85, opacity: 0.8 }}
                    animate={{ scale: [1, 1.12, 1], opacity: [0.85, 0.35, 0.85] }}
                    transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
                    style={{ transformOrigin: `${node.x}px ${node.y}px` }}
                  />
                )}
                <motion.circle
                  cx={node.x}
                  cy={node.y}
                  r={node.radius}
                  fill={active ? 'var(--accent-primary)' : 'var(--bg-surface)'}
                  stroke={active ? 'var(--accent-sky)' : 'var(--accent-primary)'}
                  strokeWidth={active ? 2.5 : 1.6}
                  initial={{ scale: 0 }}
                  whileInView={{ scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.4, delay: idx * 0.04 }}
                  whileHover={{ scale: 1.09 }}
                  style={{ transformOrigin: `${node.x}px ${node.y}px` }}
                />
                <text
                  x={node.x}
                  y={node.y + node.radius + 17}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight={active ? 600 : 500}
                  fill="var(--text-heading)"
                >
                  {node.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Node Detail Bar */}
      <div className="mt-4 pt-4 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <p className="text-xs text-[var(--text-muted)]">
            {activeNode.subject} · Connected concept
          </p>
          <p className="text-sm font-semibold text-[var(--text-heading)] mt-0.5">
            {activeNode.label} — <span className="font-normal text-[var(--text-muted)]">{activeNode.summary}</span>
          </p>
        </div>

        {linkedExp && (
          <button
            type="button"
            onClick={() => onOpenExperience(linkedExp)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--bg-surface-secondary)] border border-[var(--border-strong)] text-xs font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-highlight)]/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Open “{linkedExp.title}”
            <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
    </section>
  );
}
