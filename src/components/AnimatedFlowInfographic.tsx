import { motion } from 'framer-motion';
import { AudioWaveform, BookmarkCheck, FileText, Globe, Sparkles } from 'lucide-react';

const STAGES = [
  {
    key: 'content',
    title: 'Content',
    subtitle: 'PDFs, papers, notes, essays',
    tool: 'Any source',
    icon: FileText,
  },
  {
    key: 'understand',
    title: 'Understand',
    subtitle: 'Map structure & core ideas',
    tool: 'Sarvam Vision & 105B',
    icon: Sparkles,
  },
  {
    key: 'adapt',
    title: 'Adapt',
    subtitle: 'Natural Indian phrasing',
    tool: 'Mayura',
    icon: Globe,
  },
  {
    key: 'listen',
    title: 'Listen',
    subtitle: 'Expressive 2-min briefing',
    tool: 'Bulbul',
    icon: AudioWaveform,
  },
  {
    key: 'remember',
    title: 'Remember',
    subtitle: 'Quiz & knowledge constellation',
    tool: 'Active recall',
    icon: BookmarkCheck,
  },
];

export function AnimatedFlowInfographic() {
  return (
    <div className="relative">
      {/* Desktop animated SVG spine connecting all 5 nodes */}
      <div className="hidden lg:block absolute top-[44px] left-[10%] right-[10%] h-8 pointer-events-none" aria-hidden="true">
        <svg viewBox="0 0 800 32" className="w-full h-full overflow-visible" fill="none">
          <motion.path
            d="M 0 16 L 800 16"
            stroke="var(--border-strong)"
            strokeWidth="2"
            strokeDasharray="4 6"
          />
          <motion.path
            d="M 0 16 L 800 16"
            stroke="var(--accent-primary)"
            strokeWidth="2.2"
            initial={{ pathLength: 0 }}
            whileInView={{ pathLength: 1 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
          />
          {/* Travelling signal particle */}
          <motion.circle
            r="4.5"
            fill="var(--accent-sky)"
            initial={{ cx: 0, cy: 16, opacity: 0 }}
            whileInView={{ cx: [0, 800], cy: 16, opacity: [0, 1, 1, 0] }}
            viewport={{ once: true }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut', repeatDelay: 0.5 }}
          />
        </svg>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-6 relative z-10">
        {STAGES.map((stage, idx) => {
          const Icon = stage.icon;
          return (
            <motion.div
              key={stage.key}
              initial={{ opacity: 0, y: 18 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.25 }}
              transition={{ duration: 0.5, delay: idx * 0.1, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col lg:items-center lg:text-center"
            >
              <div className="w-16 h-16 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-strong)] flex items-center justify-center text-[var(--accent-primary)] soft-elevation mb-5 relative">
                <Icon className="w-6 h-6" aria-hidden="true" />
                <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-[var(--accent-primary)] text-white dark:text-[#0B1220] font-mono font-tabular text-[10px] font-semibold flex items-center justify-center">
                  {idx + 1}
                </span>
              </div>

              <h3 className="font-editorial text-xl font-semibold text-[var(--text-heading)]">
                {stage.title}
              </h3>
              <p className="mt-1.5 text-sm text-[var(--text-muted)] leading-relaxed max-w-[190px]">
                {stage.subtitle}
              </p>
              <p className="mt-3 text-xs font-medium text-[var(--accent-primary)]">
                {stage.tool}
              </p>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
