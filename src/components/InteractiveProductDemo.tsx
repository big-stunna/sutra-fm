import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, FileText, Pause, Play } from 'lucide-react';
import { LANGUAGE_OPTIONS, type SupportedLanguage } from '../data/demoExperiences';

type DemoSourceKey = 'pdf' | 'lecture' | 'paper' | 'article' | 'book';

interface DemoSourceData {
  id: DemoSourceKey;
  label: string;
  title: string;
  meta: string;
  excerpt: string;
  duration: string;
  takeaways: string[];
  question: string;
  options: string[];
  correctIndex: number;
}

const DEMO_SOURCES: DemoSourceData[] = [
  {
    id: 'pdf',
    label: 'PDF',
    title: 'Quarterly Energy Storage Report',
    meta: '38 pages · Industry brief',
    excerpt:
      'Shifting midday solar surpluses into evening demand windows depends equally on storage duration and local grid flexibility.',
    duration: '2:10',
    takeaways: [
      'Generation is rising faster than long-duration storage capacity.',
      'Iron-air concepts target multi-day resilience with abundant materials.',
    ],
    question: 'Why does grid storage matter for solar energy?',
    options: ['It bridges midday supply and evening demand.', 'It blocks afternoon sunlight.'],
    correctIndex: 0,
  },
  {
    id: 'lecture',
    label: 'Lecture Notes',
    title: 'CS 402 — Distributed Consensus',
    meta: '12 slides · College notes',
    excerpt:
      'Any two majority quorums share at least one overlapping server, preventing committed decisions from silently disappearing.',
    duration: '2:25',
    takeaways: [
      'Odd cluster sizes maximize fault tolerance per node.',
      'Periodic heartbeats prevent needless leader elections.',
    ],
    question: 'How many nodes form a quorum in a 5-node cluster?',
    options: ['3 nodes', '2 nodes'],
    correctIndex: 0,
  },
  {
    id: 'paper',
    label: 'Research Paper',
    title: 'Precision Gene Editing Primer',
    meta: '19 pages · Journal review',
    excerpt:
      'Guide RNA acts as an exact address label, letting cellular repair crews update targeted DNA lines with careful off-target screening.',
    duration: '2:18',
    takeaways: [
      'Targeting specificity defines therapeutic safety.',
      'Natural cell repair pathways complete most edits.',
    ],
    question: 'What guides the editing enzyme to the right spot?',
    options: ['Guide RNA', 'External sound waves'],
    correctIndex: 0,
  },
  {
    id: 'article',
    label: 'Article',
    title: 'Civic Geometry of Harappan Cities',
    meta: '9 min read · History essay',
    excerpt:
      'Standardized 1:2:4 brick ratios and covered drains with removable inspection slabs show disciplined civic engineering millennia ago.',
    duration: '2:32',
    takeaways: [
      'Consistent measurements linked cities across vast trade routes.',
      'Drainage systems prioritized routine maintenance.',
    ],
    question: 'Which brick ratio defined Harappan construction?',
    options: ['1:2:4', '2:5:9'],
    correctIndex: 0,
  },
  {
    id: 'book',
    label: 'Book Chapter',
    title: 'Sustaining Calm Focus',
    meta: 'Chapter 3 · Personal study',
    excerpt:
      'Brief interruptions leave attention residue behind. Protecting one uninterrupted morning window outperforms fragmented sprints.',
    duration: '2:14',
    takeaways: [
      'Predictable cues lower friction to start focused work.',
      'Close each block with a two-line cue for tomorrow.',
    ],
    question: 'What lingers after switching tasks quickly?',
    options: ['Attention residue', 'Zero memory cost'],
    correctIndex: 0,
  },
];

export function InteractiveProductDemo() {
  const [sourceKey, setSourceKey] = useState<DemoSourceKey>('paper');
  const [outputMode, setOutputMode] = useState<'audio' | 'takeaways' | 'quiz'>('audio');
  const [language, setLanguage] = useState<SupportedLanguage>('English');
  const [playing, setPlaying] = useState(false);
  const [progress, setProgress] = useState(34);
  const [answer, setAnswer] = useState<number | null>(null);

  const source = DEMO_SOURCES.find((s) => s.id === sourceKey) ?? DEMO_SOURCES[0];
  const langMeta = LANGUAGE_OPTIONS.find((l) => l.id === language) ?? LANGUAGE_OPTIONS[0];

  useEffect(() => {
    setAnswer(null);
    setPlaying(false);
    setProgress(28);
  }, [sourceKey]);

  useEffect(() => {
    if (!playing) return;
    const t = window.setInterval(() => {
      setProgress((p) => (p >= 100 ? 0 : p + 4));
    }, 350);
    return () => window.clearInterval(t);
  }, [playing]);

  return (
    <div className="space-y-7">
      {/* Source type switcher */}
      <div className="flex flex-wrap items-center gap-2">
        {DEMO_SOURCES.map((item) => {
          const active = item.id === sourceKey;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSourceKey(item.id)}
              className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[var(--accent-primary)] text-white dark:text-[#0B1220] border-[var(--accent-primary)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-muted)] border-[var(--border-hairline)] hover:text-[var(--text-heading)] hover:border-[var(--border-strong)]'
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Split interactive transformation canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Input preview */}
        <div className="lg:col-span-5 surface-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between soft-elevation">
          <AnimatePresence mode="wait">
            <motion.div
              key={source.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.24 }}
            >
              <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pb-4 border-b border-[var(--border-hairline)]">
                <span className="inline-flex items-center gap-2 font-medium text-[var(--accent-primary)]">
                  <FileText className="w-4 h-4" />
                  {source.label}
                </span>
                <span>{source.meta}</span>
              </div>

              <h3 className="mt-5 font-editorial text-2xl font-semibold text-[var(--text-heading)] leading-snug">
                {source.title}
              </h3>

              <p className="mt-4 text-sm sm:text-[15px] leading-[1.75] text-[var(--text-muted)]">
                {source.excerpt}
              </p>
            </motion.div>
          </AnimatePresence>

          <p className="mt-6 pt-4 border-t border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
            Illustration · Sample source excerpt shown locally
          </p>
        </div>

        {/* Right: Transformed output preview */}
        <div className="lg:col-span-7 surface-card rounded-3xl p-6 sm:p-7 flex flex-col justify-between soft-elevation">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--border-hairline)]">
              <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-surface-secondary)] border border-[var(--border-hairline)]">
                {[
                  { id: 'audio', label: 'Audio' },
                  { id: 'takeaways', label: 'Key takeaways' },
                  { id: 'quiz', label: 'Quiz' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setOutputMode(tab.id as typeof outputMode)}
                    className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      outputMode === tab.id
                        ? 'bg-[var(--bg-surface)] text-[var(--text-heading)] shadow-sm'
                        : 'text-[var(--text-muted)] hover:text-[var(--text-heading)]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
                aria-label="Preview language"
                className="text-xs font-medium text-[var(--text-heading)] bg-[var(--bg-surface-secondary)] border border-[var(--border-hairline)] rounded-xl px-3 py-1.5 cursor-pointer"
              >
                {LANGUAGE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.nativeLabel}
                  </option>
                ))}
              </select>
            </div>

            <AnimatePresence mode="wait">
              {outputMode === 'audio' && (
                <motion.div
                  key={`audio-${source.id}-${language}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="pt-6 space-y-5"
                >
                  <div className="flex items-center gap-4">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={() => setPlaying((p) => !p)}
                      aria-label={playing ? 'Pause demo' : 'Play demo'}
                      className="w-12 h-12 rounded-full bg-[var(--accent-primary)] text-white dark:text-[#0B1220] flex items-center justify-center shrink-0 cursor-pointer"
                    >
                      {playing ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                    </motion.button>

                    <div className="flex-1 flex items-end gap-1 h-12" aria-hidden="true">
                      {[26, 48, 34, 76, 92, 54, 42, 82, 66, 38, 86, 58, 32, 74, 46, 64, 40, 52].map((h, i) => {
                        const active = (i / 17) * 100 <= progress;
                        return (
                          <motion.span
                            key={i}
                            style={{ height: `${h}%` }}
                            animate={playing ? { scaleY: [0.6, 1.1, 0.72] } : { scaleY: 1 }}
                            transition={
                              playing
                                ? { duration: 0.7 + (i % 4) * 0.16, repeat: Infinity, repeatType: 'mirror', delay: i * 0.03 }
                                : { duration: 0.2 }
                            }
                            className={`flex-1 rounded-full origin-bottom ${
                              active ? 'bg-[var(--accent-primary)]' : 'bg-[var(--accent-highlight)]'
                            }`}
                          />
                        );
                      })}
                    </div>

                    <span className="font-mono font-tabular text-xs text-[var(--text-muted)] shrink-0">
                      {source.duration}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed text-[var(--text-main)] bg-[var(--bg-surface-secondary)] border border-[var(--border-hairline)] rounded-2xl p-4">
                    “{langMeta.sampleLine}”
                  </p>
                </motion.div>
              )}

              {outputMode === 'takeaways' && (
                <motion.div
                  key={`tk-${source.id}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="pt-6 space-y-3"
                >
                  {source.takeaways.map((line, i) => (
                    <div
                      key={line}
                      className="p-4 rounded-2xl bg-[var(--bg-surface-secondary)] border border-[var(--border-hairline)] flex items-start gap-3"
                    >
                      <span className="font-mono font-tabular text-xs text-[var(--accent-primary)] mt-0.5">
                        0{i + 1}
                      </span>
                      <p className="text-sm text-[var(--text-main)] leading-relaxed">{line}</p>
                    </div>
                  ))}
                </motion.div>
              )}

              {outputMode === 'quiz' && (
                <motion.div
                  key={`qz-${source.id}`}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  className="pt-6 space-y-3"
                >
                  <p className="text-[15px] font-medium text-[var(--text-heading)]">{source.question}</p>
                  {source.options.map((opt, idx) => {
                    const picked = answer === idx;
                    const correct = idx === source.correctIndex;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswer(idx)}
                        className={`w-full text-left px-4 py-3 rounded-xl border text-sm flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                          answer !== null && correct
                            ? 'bg-[var(--accent-success)]/12 border-[var(--accent-success)] text-[var(--text-main)]'
                            : picked
                              ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)] text-[var(--text-main)]'
                              : 'bg-[var(--bg-surface-secondary)] border-[var(--border-hairline)] text-[var(--text-main)] hover:border-[var(--border-strong)]'
                        }`}
                      >
                        <span>{opt}</span>
                        {answer !== null && correct && <Check className="w-4 h-4 text-[var(--accent-success)]" />}
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <p className="mt-6 pt-4 border-t border-[var(--border-hairline)] text-xs text-[var(--text-muted)]">
            Illustration · Simulated player preview (no audio) · {langMeta.label} ({langMeta.nativeLabel})
          </p>
        </div>
      </div>
    </div>
  );
}
