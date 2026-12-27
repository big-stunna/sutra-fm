import { useRef, useState } from 'react';
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from 'framer-motion';
import { FileText, Headphones, Play } from 'lucide-react';

const SCENES = [
  {
    index: '01',
    title: 'Knowledge is everywhere.',
    subtitle: 'A quiet page holds weeks of research, class lectures, and lived perspective.',
  },
  {
    index: '02',
    title: 'Hidden inside pages, notes, articles, and research…',
    subtitle: 'Key ideas wait beneath dense paragraphs, slide decks, and unread bookmarks.',
  },
  {
    index: '03',
    title: 'But understanding shouldn’t take forever.',
    subtitle: 'Core concepts distill smoothly into a clear, human narrative flow.',
  },
  {
    index: '04',
    title: 'Meet a better way to learn.',
    subtitle: 'Press play in the language that feels natural — wherever your day takes you.',
  },
];

const WAVE = [24, 52, 36, 78, 92, 58, 40, 86, 68, 34, 80, 62, 44, 88, 54, 30, 72, 48];

export function ScrollStorySection() {
  const sectionRef = useRef<HTMLDivElement>(null);
  const [sceneIdx, setSceneIdx] = useState(0);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start start', 'end end'],
  });

  const smooth = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });

  useMotionValueEvent(smooth, 'change', (latest) => {
    if (latest < 0.25) setSceneIdx(0);
    else if (latest < 0.5) setSceneIdx(1);
    else if (latest < 0.78) setSceneIdx(2);
    else setSceneIdx(3);
  });

  // Document transforms across scenes
  const docOpacity = useTransform(smooth, [0, 0.25, 0.52, 0.68], [1, 1, 0.35, 0]);
  const docScale = useTransform(smooth, [0, 0.45, 0.68], [1, 0.92, 0.76]);
  const docY = useTransform(smooth, [0, 0.5], [0, -28]);

  // Concept chips fan out from document then converge into waveform
  const nodeSpread = useTransform(smooth, [0.16, 0.4, 0.65], [0, 1, 0]);
  const nodeOpacity = useTransform(smooth, [0.14, 0.28, 0.58, 0.72], [0, 1, 1, 0]);
  const n1X = useTransform(nodeSpread, [0, 1], [0, -140]);
  const n1Y = useTransform(nodeSpread, [0, 1], [0, -82]);
  const n2X = useTransform(nodeSpread, [0, 1], [0, 145]);
  const n2Y = useTransform(nodeSpread, [0, 1], [0, -76]);
  const n3X = useTransform(nodeSpread, [0, 1], [0, -125]);
  const n3Y = useTransform(nodeSpread, [0, 1], [0, 86]);
  const n4X = useTransform(nodeSpread, [0, 1], [0, 130]);
  const n4Y = useTransform(nodeSpread, [0, 1], [0, 84]);

  // Waveform blooms in scene 3
  const waveOpacity = useTransform(smooth, [0.42, 0.58, 0.8, 0.92], [0, 1, 1, 0.3]);
  const waveScale = useTransform(smooth, [0.42, 0.64], [0.7, 1.04]);

  // Final audio player emerges in scene 4
  const playerOpacity = useTransform(smooth, [0.68, 0.84], [0, 1]);
  const playerY = useTransform(smooth, [0.68, 0.88], [32, 0]);
  const playerScale = useTransform(smooth, [0.68, 0.88], [0.94, 1]);

  return (
    <section
      ref={sectionRef}
      className="relative bg-[var(--bg-surface-secondary)]/55 border-y border-[var(--border-hairline)] theme-smooth"
    >
      {/* Desktop pinned storytelling sequence */}
      <div className="hidden lg:block h-[290vh] relative">
        <div className="sticky top-[70px] h-[calc(100vh-70px)] max-w-7xl mx-auto px-8 flex items-center">
          <div className="grid grid-cols-12 gap-12 w-full items-center">
            {/* Left changing editorial copy */}
            <div className="col-span-5 space-y-6">
              <p className="font-mono font-tabular text-xs tracking-[0.14em] text-[var(--accent-primary)]">
                Scene {SCENES[sceneIdx].index} / 04
              </p>

              <div className="min-h-[180px]">
                <motion.h2
                  key={SCENES[sceneIdx].title}
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.36, ease: [0.16, 1, 0.3, 1] }}
                  className="font-editorial text-4xl xl:text-[46px] font-semibold text-[var(--text-heading)] leading-[1.12] tracking-[-0.02em]"
                >
                  {SCENES[sceneIdx].title}
                </motion.h2>
                <motion.p
                  key={SCENES[sceneIdx].subtitle}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.36, delay: 0.06 }}
                  className="mt-4 text-base text-[var(--text-muted)] leading-relaxed max-w-md"
                >
                  {SCENES[sceneIdx].subtitle}
                </motion.p>
              </div>

              {/* Minimal vertical scene progress indicator */}
              <div className="flex items-center gap-2 pt-2">
                {SCENES.map((s, idx) => (
                  <span
                    key={s.index}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === sceneIdx
                        ? 'w-10 bg-[var(--accent-primary)]'
                        : idx < sceneIdx
                          ? 'w-5 bg-[var(--accent-sky)]'
                          : 'w-5 bg-[var(--border-strong)]'
                    }`}
                  />
                ))}
              </div>
            </div>

            {/* Right continuous morphing stage */}
            <div className="col-span-7 relative h-[440px] flex items-center justify-center paper-grid rounded-[32px] border border-[var(--border-hairline)] bg-[var(--bg-surface)] overflow-hidden soft-elevation">
              {/* Scene 1: Source Document */}
              <motion.div
                style={{ opacity: docOpacity, scale: docScale, y: docY }}
                className="absolute w-[310px] rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-surface)] p-6 soft-elevation"
              >
                <div className="flex items-center gap-2.5 pb-4 border-b border-[var(--border-hairline)]">
                  <FileText className="w-4 h-4 text-[var(--accent-primary)]" />
                  <span className="text-xs font-medium text-[var(--text-heading)]">
                    Research & lecture notes
                  </span>
                </div>
                <div className="mt-5 space-y-3">
                  <div className="h-2.5 w-4/5 rounded-full bg-[var(--accent-highlight)]" />
                  <div className="h-2.5 w-full rounded-full bg-[var(--bg-surface-secondary)]" />
                  <div className="h-2.5 w-11/12 rounded-full bg-[var(--bg-surface-secondary)]" />
                  <div className="h-2.5 w-3/4 rounded-full bg-[var(--accent-primary)]/30" />
                  <div className="h-2.5 w-5/6 rounded-full bg-[var(--bg-surface-secondary)]" />
                  <div className="h-2.5 w-2/3 rounded-full bg-[var(--bg-surface-secondary)]" />
                </div>
              </motion.div>

              {/* Scene 2: Concept Fragments orbiting out */}
              <motion.div
                style={{ opacity: nodeOpacity, x: n1X, y: n1Y }}
                className="absolute px-4 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-heading)] soft-elevation"
              >
                Research PDFs
              </motion.div>
              <motion.div
                style={{ opacity: nodeOpacity, x: n2X, y: n2Y }}
                className="absolute px-4 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-heading)] soft-elevation"
              >
                Core concepts
              </motion.div>
              <motion.div
                style={{ opacity: nodeOpacity, x: n3X, y: n3Y }}
                className="absolute px-4 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-heading)] soft-elevation"
              >
                Lecture notes
              </motion.div>
              <motion.div
                style={{ opacity: nodeOpacity, x: n4X, y: n4Y }}
                className="absolute px-4 py-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--text-heading)] soft-elevation"
              >
                Saved articles
              </motion.div>

              {/* Scene 3: Flowing waveform */}
              <motion.div
                style={{ opacity: waveOpacity, scale: waveScale }}
                className="absolute flex items-center gap-2 h-32 px-8"
              >
                {WAVE.map((h, i) => (
                  <motion.span
                    key={i}
                    style={{ height: `${h}%` }}
                    animate={{ scaleY: [0.65, 1.08, 0.72] }}
                    transition={{
                      duration: 1 + (i % 4) * 0.2,
                      repeat: Infinity,
                      repeatType: 'mirror',
                      delay: i * 0.05,
                    }}
                    className="w-2 rounded-full bg-[var(--accent-primary)] origin-center"
                  />
                ))}
              </motion.div>

              {/* Scene 4: Immersive audio player */}
              <motion.div
                style={{ opacity: playerOpacity, y: playerY, scale: playerScale }}
                className="absolute w-[390px] rounded-2xl border border-[var(--accent-primary)]/45 bg-[var(--bg-surface)] p-6 soft-elevation-lg"
              >
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)] mb-4">
                  <span className="inline-flex items-center gap-1.5 text-[var(--accent-primary)] font-medium">
                    <Headphones className="w-3.5 h-3.5" />
                    Illustration · Audio learning experience
                  </span>
                  <span className="font-mono font-tabular">2:18 · EN / HI / GU / TA</span>
                </div>

                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-[var(--accent-primary)] text-white dark:text-[#0B1220] flex items-center justify-center shrink-0">
                    <Play className="w-5 h-5 fill-current ml-0.5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-editorial text-lg font-semibold text-[var(--text-heading)] truncate">
                      From notes to clarity
                    </p>
                    <p className="text-xs text-[var(--text-muted)] mt-0.5">
                      Audio · Transcript · 3-question check
                    </p>
                  </div>
                </div>
                <div className="mt-5 h-1.5 rounded-full bg-[var(--bg-surface-secondary)] overflow-hidden">
                  <div className="h-full w-3/5 rounded-full bg-[var(--accent-primary)]" />
                </div>
              </motion.div>
            </div>
          </div>
        </div>
      </div>

      {/* Lightweight non-pinned narrative for mobile & tablet */}
      <div className="lg:hidden max-w-2xl mx-auto px-5 py-16 space-y-6">
        <p className="text-xs font-medium tracking-[0.12em] text-[var(--accent-primary)]">
          The shift
        </p>
        <div className="space-y-4">
          {SCENES.map((scene, idx) => (
            <motion.div
              key={scene.index}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.45, delay: idx * 0.06 }}
              className="surface-card rounded-2xl p-6"
            >
              <p className="font-mono font-tabular text-xs text-[var(--accent-primary)] mb-2">
                {scene.index}
              </p>
              <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">
                {scene.title}
              </h2>
              <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">
                {scene.subtitle}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
