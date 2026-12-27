import { useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight, Check } from 'lucide-react';
import { Navbar } from '../components/Navbar';
import { Footer } from '../components/Footer';
import { Button } from '../components/Button';
import { HeroComposition } from '../components/HeroComposition';
import { ScrollStorySection } from '../components/ScrollStorySection';
import { InteractiveProductDemo } from '../components/InteractiveProductDemo';
import { AnimatedFlowInfographic } from '../components/AnimatedFlowInfographic';
import { AudioPlayer } from '../components/AudioPlayer';
import { LanguageCard } from '../components/LanguageCard';
import {
  DEMO_EXPERIENCES,
  LANGUAGE_OPTIONS,
  type SupportedLanguage,
} from '../data/demoExperiences';

const CONCEPT_MAP_NODES = [
  { id: 'center', label: 'Deep Focus', x: 220, y: 120, r: 34, note: 'Core concept' },
  { id: 'n1', label: 'Attention residue', x: 86, y: 58, r: 22, note: 'Definition' },
  { id: 'n2', label: 'Quiet cues', x: 356, y: 64, r: 22, note: 'Practice' },
  { id: 'n3', label: 'Mental loops', x: 96, y: 186, r: 20, note: 'Example' },
  { id: 'n4', label: 'Daily rhythm', x: 348, y: 184, r: 22, note: 'Habit link' },
];

export function LandingPage() {
  const [selectedLang, setSelectedLang] = useState<SupportedLanguage>('English');
  const [activeNode, setActiveNode] = useState('center');
  const [quizChoice, setQuizChoice] = useState<number | null>(null);

  const activeLanguageObj =
    LANGUAGE_OPTIONS.find((item) => item.id === selectedLang) ?? LANGUAGE_OPTIONS[0];
  const nodeDetail = CONCEPT_MAP_NODES.find((n) => n.id === activeNode) ?? CONCEPT_MAP_NODES[0];

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-main)] flex flex-col theme-smooth">
      <Navbar />

      <main className="flex-1">
        {/* HERO */}
        <section className="relative overflow-hidden paper-grid border-b border-[var(--border-hairline)]">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 pt-12 pb-16 sm:pt-20 sm:pb-24 lg:pt-24 lg:pb-28">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
              <div className="lg:col-span-6">
                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.45 }}
                  className="text-xs font-medium tracking-[0.14em] text-[var(--accent-primary)] mb-5"
                >
                  A new way to experience knowledge
                </motion.p>

                <motion.h1
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1], delay: 0.08 }}
                  className="font-editorial font-semibold text-[var(--text-heading)] tracking-[-0.028em] leading-[1.06]"
                  style={{ fontSize: 'clamp(2.5rem, 4.9vw, 4.3rem)' }}
                >
                  The world is full of things worth knowing.
                  <br />
                  <span className="italic font-normal text-[var(--accent-primary)]">
                    Make time for all of them.
                  </span>
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: 0.16 }}
                  className="mt-6 text-base sm:text-[17px] leading-[1.72] text-[var(--text-muted)] max-w-xl"
                >
                  Turn books, notes, articles, research, and ideas into immersive audio learning experiences. Understand more, wherever life takes you.
                </motion.p>

                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.55, delay: 0.24 }}
                  className="mt-8 flex flex-wrap items-center gap-3.5"
                >
                  <Link to="/signup">
                    <Button size="lg">
                      Start exploring
                      <ArrowRight className="w-4 h-4" aria-hidden="true" />
                    </Button>
                  </Link>
                  <Button
                    variant="secondary"
                    size="lg"
                    onClick={() =>
                      document.getElementById('how-it-works')?.scrollIntoView({ behavior: 'smooth' })
                    }
                  >
                    See how it works
                  </Button>
                  <Link
                    to="/dashboard"
                    className="text-sm font-medium text-[var(--accent-primary)] hover:underline px-2 py-2"
                  >
                    Try without an account
                  </Link>
                </motion.div>

                <motion.p
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ duration: 0.55, delay: 0.32 }}
                  className="mt-7 text-xs sm:text-[13px] text-[var(--text-muted)] flex flex-wrap items-center gap-x-2.5 gap-y-1"
                >
                  <span>For students & researchers</span>
                  <span aria-hidden="true">·</span>
                  <span>Multi-language audio</span>
                  <span aria-hidden="true">·</span>
                  <span>Built for curious minds</span>
                </motion.p>
              </div>

              <div className="lg:col-span-6">
                <HeroComposition />
              </div>
            </div>
          </div>
        </section>

        {/* PINNED SCROLL-DRIVEN STORYTELLING */}
        <ScrollStorySection />

        {/* INTERACTIVE PRODUCT DEMONSTRATION */}
        <section id="discover" className="py-20 sm:py-28 bg-[var(--bg-canvas)] scroll-mt-20">
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              className="max-w-2xl mb-10"
            >
              <p className="text-xs font-medium tracking-[0.12em] text-[var(--accent-primary)] mb-3">
                Interactive preview
              </p>
              <h2 className="font-editorial text-3xl sm:text-[42px] font-semibold text-[var(--text-heading)] leading-[1.14] tracking-[-0.02em]">
                Bring any source. Hear what matters.
              </h2>
              <p className="mt-3 text-base text-[var(--text-muted)] leading-relaxed">
                Select a content format below to preview how Sutra.fm transforms dense material into audio, structured takeaways, and active recall checks.
              </p>
            </motion.div>

            <InteractiveProductDemo />
          </div>
        </section>

        {/* ANIMATED INFOGRAPHIC: HOW SUTRA WORKS */}
        <section
          id="how-it-works"
          className="py-20 sm:py-28 bg-[var(--bg-surface)] border-y border-[var(--border-hairline)] scroll-mt-20 theme-smooth"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <motion.div
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              className="max-w-2xl lg:mx-auto lg:text-center mb-16"
            >
              <p className="text-xs font-medium tracking-[0.12em] text-[var(--accent-primary)] mb-3">
                How it works
              </p>
              <h2 className="font-editorial text-3xl sm:text-[42px] font-semibold text-[var(--text-heading)] leading-[1.14] tracking-[-0.02em]">
                From raw pages to lasting recall.
              </h2>
              <p className="mt-3 text-base text-[var(--text-muted)]">
                A thoughtful pipeline designed around Indian languages and long-form learning.
              </p>
            </motion.div>

            <AnimatedFlowInfographic />
          </div>
        </section>

        {/* FEATURE STORYTELLING — 3 FULL-WIDTH EDITORIAL SECTIONS */}
        <section id="experience" className="py-20 sm:py-28 bg-[var(--bg-canvas)] scroll-mt-20">
          <div className="max-w-7xl mx-auto px-5 sm:px-8 space-y-24 sm:space-y-32">
            {/* Listen */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-5">
                <p className="font-mono font-tabular text-xs text-[var(--accent-primary)] mb-3">
                  01 · Listen
                </p>
                <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[var(--text-heading)] leading-[1.1]">
                  Knowledge, in a voice you love.
                </h2>
                <p className="mt-5 text-base text-[var(--text-muted)] leading-[1.72]">
                  No robotic skimming. Calm, structured audio crafted for walks, commutes, and quiet breaks — in English, Hindi, Gujarati, Tamil, or Hinglish.
                </p>
              </div>
              <div className="lg:col-span-7">
                <AudioPlayer
                  experience={DEMO_EXPERIENCES[0]}
                  selectedLanguage={selectedLang}
                  onLanguageChange={setSelectedLang}
                />
              </div>
            </div>

            {/* Understand: Interactive Concept Map */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-7 order-2 lg:order-1 surface-card rounded-3xl p-6 sm:p-8 soft-elevation">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pb-3 border-b border-[var(--border-hairline)]">
                  <span>Interactive illustration · Knowledge map</span>
                  <span>Tap a node</span>
                </div>

                <svg viewBox="0 0 440 240" className="w-full h-56 sm:h-64 my-2">
                  {CONCEPT_MAP_NODES.slice(1).map((node) => (
                    <motion.line
                      key={node.id}
                      x1="220"
                      y1="120"
                      x2={node.x}
                      y2={node.y}
                      stroke={activeNode === node.id ? 'var(--accent-primary)' : 'var(--border-strong)'}
                      strokeWidth={activeNode === node.id ? 2.4 : 1.5}
                      initial={{ pathLength: 0 }}
                      whileInView={{ pathLength: 1 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.9 }}
                    />
                  ))}

                  {CONCEPT_MAP_NODES.map((node) => {
                    const active = activeNode === node.id;
                    return (
                      <g
                        key={node.id}
                        onClick={() => setActiveNode(node.id)}
                        className="cursor-pointer"
                      >
                        <motion.circle
                          cx={node.x}
                          cy={node.y}
                          r={node.r}
                          fill={
                            node.id === 'center' || active
                              ? 'var(--accent-primary)'
                              : 'var(--bg-surface-secondary)'
                          }
                          stroke={active ? 'var(--accent-sky)' : 'var(--border-strong)'}
                          strokeWidth={active ? 3 : 1.5}
                          whileHover={{ scale: 1.08 }}
                          style={{ transformOrigin: `${node.x}px ${node.y}px` }}
                        />
                        <text
                          x={node.x}
                          y={node.y + node.r + 16}
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight={active || node.id === 'center' ? 600 : 500}
                          fill="var(--text-heading)"
                        >
                          {node.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>

                <div className="pt-3 border-t border-[var(--border-hairline)] flex items-center justify-between text-xs">
                  <span className="font-semibold text-[var(--text-heading)]">{nodeDetail.label}</span>
                  <span className="text-[var(--text-muted)]">{nodeDetail.note}</span>
                </div>
              </div>

              <div className="lg:col-span-5 order-1 lg:order-2">
                <p className="font-mono font-tabular text-xs text-[var(--accent-primary)] mb-3">
                  02 · Understand
                </p>
                <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[var(--text-heading)] leading-[1.1]">
                  Not just heard. Actually understood.
                </h2>
                <p className="mt-5 text-base text-[var(--text-muted)] leading-[1.72]">
                  Every session maps core definitions, examples, and neighboring ideas together so concepts stick as a connected web rather than isolated bullets.
                </p>
              </div>
            </div>

            {/* Remember */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
              <div className="lg:col-span-5">
                <p className="font-mono font-tabular text-xs text-[var(--accent-primary)] mb-3">
                  03 · Remember
                </p>
                <h2 className="font-editorial text-3xl sm:text-5xl font-semibold text-[var(--text-heading)] leading-[1.1]">
                  Turn today’s learning into tomorrow’s knowledge.
                </h2>
                <p className="mt-5 text-base text-[var(--text-muted)] leading-[1.72]">
                  A three-question recall check, saved takeaways, and steady progress tracking turn fleeting reading into ideas you can actually use.
                </p>
              </div>

              <div className="lg:col-span-7 surface-card rounded-3xl p-6 sm:p-8 soft-elevation space-y-5">
                <div className="flex items-center justify-between text-xs text-[var(--text-muted)] pb-3 border-b border-[var(--border-hairline)]">
                  <span>Sample illustration · Knowledge check</span>
                  <span className="font-mono font-tabular text-[var(--accent-success)]">+15 XP on finish</span>
                </div>
                <p className="font-editorial text-xl text-[var(--text-heading)]">
                  Why does brief task switching lower focus on complex material?
                </p>
                <div className="space-y-2.5">
                  {[
                    'Attention residue stays tied to the previous topic.',
                    'Short messages permanently erase saved notes.',
                  ].map((opt, idx) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setQuizChoice(idx)}
                      className={`w-full text-left px-4 py-3 rounded-xl border text-sm flex items-center justify-between gap-3 transition-colors cursor-pointer ${
                        quizChoice !== null && idx === 0
                          ? 'bg-[var(--accent-success)]/12 border-[var(--accent-success)] text-[var(--text-main)]'
                          : quizChoice === idx
                            ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)] text-[var(--text-main)]'
                            : 'bg-[var(--bg-surface-secondary)] border-[var(--border-hairline)] text-[var(--text-main)]'
                      }`}
                    >
                      <span>{opt}</span>
                      {quizChoice !== null && idx === 0 && <Check className="w-4 h-4 text-[var(--accent-success)]" />}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* LANGUAGES */}
        <section
          id="languages"
          className="py-20 sm:py-28 bg-[var(--bg-surface)] border-y border-[var(--border-hairline)] scroll-mt-20 theme-smooth"
        >
          <div className="max-w-7xl mx-auto px-5 sm:px-8">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12">
              <div className="max-w-2xl">
                <p className="text-xs font-medium tracking-[0.12em] text-[var(--accent-primary)] mb-3">
                  Languages
                </p>
                <h2 className="font-editorial text-3xl sm:text-[42px] font-semibold text-[var(--text-heading)] leading-[1.14]">
                  Learn in the language that feels like home.
                </h2>
              </div>
              <p className="text-sm text-[var(--text-muted)]">
                Previewing: <span className="font-medium text-[var(--text-heading)]">{activeLanguageObj.nativeLabel}</span>
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              {LANGUAGE_OPTIONS.map((lang) => (
                <LanguageCard
                  key={lang.id}
                  language={lang}
                  isSelected={selectedLang === lang.id}
                  onSelect={() => setSelectedLang(lang.id)}
                />
              ))}
            </div>
          </div>
        </section>

        {/* FINAL CTA */}
        <section className="py-24 sm:py-32 bg-[#17345F] dark:bg-[#0E1A2E] text-white text-center relative overflow-hidden">
          <div
            className="absolute inset-0 opacity-15 pointer-events-none"
            style={{
              backgroundImage:
                'radial-gradient(circle at 50% 0%, #6EA6FF 0%, transparent 60%)',
            }}
            aria-hidden="true"
          />
          <div className="relative max-w-3xl mx-auto px-5 sm:px-8">
            <h2 className="font-editorial text-3xl sm:text-5xl lg:text-[54px] font-semibold leading-[1.08] tracking-[-0.025em]">
              There’s always something more to discover.
            </h2>
            <p className="mt-5 text-base sm:text-lg text-[#D8E7FF] max-w-xl mx-auto leading-relaxed">
              Bring your curiosity. Sutra.fm will help you take it further.
            </p>
            <div className="mt-9">
              <Link to="/signup">
                <Button size="lg" className="!bg-white !text-[#17345F] hover:!bg-[#EAF2FF]">
                  Start your learning journey
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </Button>
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
