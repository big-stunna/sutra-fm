import { useEffect, useMemo, useRef, useState } from 'react';
import { getStatus, synthesize, translateText } from '../../lib/api';
import { loadAudio, saveAudio } from '../../lib/audioStore';
import { AnimatePresence, motion } from 'framer-motion';
import { Bookmark, Check, CheckCircle2, Copy, Loader2, Pause, Play, Share2, Volume2, VolumeX, X } from 'lucide-react';
import { LANGUAGE_OPTIONS, type SupportedLanguage } from '../../data/demoExperiences';
import type { UniverseExperience } from '../../data/learningUniverse';
import { useLearning } from '../../context/LearningContext';
import { ExperienceCover } from './ExperienceCover';
import { Button } from '../Button';

interface ExperiencePlayerProps {
  experience: UniverseExperience | null;
  onClose: () => void;
  onPublishExperience?: (experience: UniverseExperience) => void;
}

function formatTime(seconds: number) {
  const s = Math.max(0, Math.floor(seconds));
  return `${Math.floor(s / 60)}:${(s % 60).toString().padStart(2, '0')}`;
}

export function ExperiencePlayer({ experience, onClose, onPublishExperience }: ExperiencePlayerProps) {
  const {
    state,
    markLanguageExplored,
    updateExperienceProgress,
    completeExperience,
    completeQuiz,
    toggleSaveTakeaway,
    toggleBookmarkExperience,
    setTranscript,
  } = useLearning();

  const [tab, setTab] = useState<'transcript' | 'takeaways' | 'quiz' | 'share'>('transcript');
  const [language, setLanguage] = useState<SupportedLanguage>('English');
  const [isPlaying, setIsPlaying] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [speed, setSpeed] = useState(1);
  const [volume, setVolume] = useState(80);
  const [muted, setMuted] = useState(false);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [quizSubmitted, setQuizSubmitted] = useState(false);
  const [sharePlatform, setSharePlatform] = useState<'linkedin' | 'x'>('linkedin');
  const [copied, setCopied] = useState(false);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [duration, setDuration] = useState(0);
  const [busy, setBusy] = useState(false);
  const [audioError, setAudioError] = useState('');
  const [live, setLive] = useState<boolean | null>(null);
  const audioKey = experience ? `${experience.id}:${language}` : '';
  const keyRef = useRef(audioKey);
  keyRef.current = audioKey;
  // The open experience is a snapshot; translations are saved to the stored copy.
  const stored = state.uploadedItems.find((item) => item.id === experience?.id);
  const transcript = (stored ?? experience)?.transcripts[language] ?? '';

  useEffect(() => {
    getStatus().then((s) => setLive(s.live)).catch(() => setLive(null));
  }, []);

  useEffect(() => {
    setAudioUrl('');
    setDuration(0);
    setIsPlaying(false);
    setBusy(false);
    setAudioError('');
    if (!audioKey) return;
    let current = true;
    loadAudio(audioKey).then((blob) => {
      if (current && blob) setAudioUrl(URL.createObjectURL(blob));
    });
    return () => { current = false; };
  }, [audioKey]);

  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = speed;
    el.volume = volume / 100;
    el.muted = muted;
  }, [speed, volume, muted, audioUrl]);

  const generateAudio = async () => {
    if (!experience || busy) return;
    const key = audioKey;
    setBusy(true);
    setAudioError('');
    try {
      let text = transcript;
      if (!text) {
        // Uploaded lessons are written in one language; others are translated on request.
        text = await translateText((stored ?? experience).transcripts[experience.language], language);
        setTranscript(experience.id, language, text);
      }
      const blob = await synthesize(text, language);
      await saveAudio(key, blob);
      if (keyRef.current === key) setAudioUrl(URL.createObjectURL(blob));
    } catch (e) {
      if (keyRef.current === key) setAudioError(e instanceof Error ? e.message : 'Could not generate audio.');
    } finally {
      if (keyRef.current === key) setBusy(false);
    }
  };

  const togglePlay = () => {
    const el = audioRef.current;
    if (!audioUrl || !el) return void generateAudio();
    if (el.paused) void el.play().catch(() => setAudioError('This audio could not be played.'));
    else el.pause();
  };

  const total = duration || experience?.durationSeconds || 0;

  const seek = (seconds: number) => {
    setElapsed(seconds);
    if (audioRef.current && audioUrl) audioRef.current.currentTime = seconds;
  };

  const handleLoaded = () => {
    const el = audioRef.current;
    if (!el || !experience || !Number.isFinite(el.duration)) return;
    setDuration(el.duration);
    const pct = state.records[experience.id]?.progress ?? experience.initialProgress;
    el.currentTime = pct >= 100 ? 0 : (pct / 100) * el.duration;
    el.playbackRate = speed;
    setElapsed(el.currentTime);
  };

  useEffect(() => {
    if (!experience) return;
    setTab('transcript');
    setLanguage(experience.language);
    setIsPlaying(false);
    const savedPct = state.records[experience.id]?.progress ?? experience.initialProgress;
    setElapsed(savedPct >= 100 ? 0 : Math.round((savedPct / 100) * experience.durationSeconds));
    setAnswers({});
    setQuizSubmitted(false);
    setCopied(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [experience?.id]);

  useEffect(() => {
    if (!experience) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [experience, onClose]);

  const waveHeights = useMemo(
    () => [24, 46, 32, 74, 88, 52, 38, 82, 92, 60, 44, 78, 64, 36, 70, 86, 48, 30, 62, 76, 44, 34, 68, 56, 42, 82, 54, 36],
    []
  );

  if (!experience) return null;

  const progressRatio = total > 0 ? elapsed / total : 0;
  const record = state.records[experience.id];
  const isSavedExperience = state.bookmarkedExperienceIds.includes(experience.id);
  const score = experience.quiz.filter((q) => answers[q.id] === q.correctIndex).length;
  const allAnswered = experience.quiz.every((q) => answers[q.id] !== undefined);

  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(experience.socialPosts[sharePlatform]); } catch {}
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={experience.title}>
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" />

        <motion.div
          initial={{ opacity: 0, y: 20, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 14, scale: 0.98 }}
          className="relative z-10 w-full max-w-4xl max-h-[90vh] overflow-y-auto bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-3xl soft-elevation-lg"
        >
          <div className="sticky top-0 z-10 bg-[var(--bg-surface)] border-b border-[var(--border-hairline)] px-5 sm:px-7 py-4 flex items-center justify-between gap-4">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-[var(--text-muted)]">
                <span className="font-medium text-[var(--accent-primary)]">{experience.contentType}</span>
                <span aria-hidden="true">·</span>
                <span>{experience.category}</span>
                <span aria-hidden="true">·</span>
                <span>{experience.sourceLabel}</span>
              </div>
              <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[var(--text-heading)] truncate">{experience.title}</h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {onPublishExperience && (
                <button
                  type="button"
                  onClick={() => onPublishExperience(experience)}
                  aria-label="Publish experience to community"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 h-9 rounded-xl surface-card text-xs font-medium text-[var(--text-heading)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  Publish
                </button>
              )}
              <button
                type="button"
                onClick={() => toggleBookmarkExperience(experience.id)}
                aria-label="Bookmark experience"
                className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer ${
                  isSavedExperience ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)] text-[var(--accent-primary)]' : 'surface-card text-[var(--text-muted)]'
                }`}
              >
                <Bookmark className={`w-4 h-4 ${isSavedExperience ? 'fill-[var(--accent-primary)]' : ''}`} />
              </button>
              <button type="button" onClick={onClose} aria-label="Close player" className="w-9 h-9 rounded-xl surface-card text-[var(--text-muted)] hover:text-[var(--text-heading)] flex items-center justify-center cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          <audio
            ref={audioRef}
            src={audioUrl || undefined}
            preload="metadata"
            onLoadedMetadata={handleLoaded}
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
            onTimeUpdate={(e) => {
              const t = e.currentTarget.currentTime;
              setElapsed(t);
              // A placeholder tone must not count as listening to the lesson.
              if (live && total > 0 && !e.currentTarget.paused) updateExperienceProgress(experience.id, (t / total) * 100);
            }}
            onEnded={() => { setIsPlaying(false); if (live) completeExperience(experience.id); }}
          />

          <div className="p-5 sm:p-7 space-y-6">
            <div className="surface-card rounded-2xl p-5 sm:p-6 soft-elevation">
              <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center">
                <ExperienceCover experience={experience} className="w-20 h-20 sm:w-24 sm:h-24 rounded-2xl shrink-0" />

                <div className="flex-1 w-full min-w-0">
                  <div className="flex items-center gap-3.5">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.94 }}
                      onClick={togglePlay}
                      disabled={busy}
                      aria-label={busy ? 'Generating audio' : isPlaying ? 'Pause' : audioUrl ? 'Play' : 'Generate audio'}
                      className="w-12 h-12 rounded-full bg-[var(--accent-primary)] text-white dark:text-[#0B1220] flex items-center justify-center shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-wait"
                    >
                      {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : isPlaying ? <Pause className="w-5 h-5 fill-current" /> : <Play className="w-5 h-5 fill-current ml-0.5" />}
                    </motion.button>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-end gap-[3px] h-11" aria-hidden="true">
                        {waveHeights.map((h, idx) => {
                          const active = idx / (waveHeights.length - 1) <= progressRatio;
                          return (
                            <motion.span
                              key={idx}
                              style={{ height: `${h}%` }}
                              animate={isPlaying ? { scaleY: [0.65, 1.08, 0.72] } : { scaleY: 1 }}
                              transition={isPlaying ? { duration: 0.8 + (idx % 5) * 0.14, repeat: Infinity, repeatType: 'mirror', delay: (idx % 6) * 0.05 } : { duration: 0.2 }}
                              className={`flex-1 rounded-full origin-bottom ${active ? 'bg-[var(--accent-primary)]' : 'bg-[var(--accent-highlight)]'}`}
                            />
                          );
                        })}
                      </div>
                      <div className="mt-1.5 flex items-center gap-3">
                        <span className="font-mono font-tabular text-[11px] text-[var(--text-muted)]">{formatTime(elapsed)}</span>
                        <input type="range" min={0} max={total} value={elapsed} disabled={!audioUrl} onChange={(e) => seek(Number(e.target.value))} aria-label="Seek timeline" className="w-full h-1.5 accent-[var(--accent-primary)] cursor-pointer" />
                        <span className="font-mono font-tabular text-[11px] text-[var(--text-muted)]">{formatTime(total)}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 pt-3.5 border-t border-[var(--border-hairline)] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <select value={speed} onChange={(e) => setSpeed(Number(e.target.value))} aria-label="Speed" className="font-mono font-tabular text-xs font-medium text-[var(--text-heading)] bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg px-2.5 py-1.5 cursor-pointer">
                        <option value={0.75}>0.75×</option>
                        <option value={1}>1.0×</option>
                        <option value={1.25}>1.25×</option>
                        <option value={1.5}>1.5×</option>
                        <option value={2}>2.0×</option>
                      </select>

                      <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg">
                        <button type="button" onClick={() => setMuted((m) => !m)} aria-label="Toggle mute" className="text-[var(--text-muted)] cursor-pointer">
                          {muted || volume === 0 ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                        </button>
                        <input type="range" min={0} max={100} value={muted ? 0 : volume} onChange={(e) => { setMuted(false); setVolume(Number(e.target.value)); }} aria-label="Volume" className="w-16 h-1 accent-[var(--accent-primary)] cursor-pointer" />
                      </div>
                    </div>

                    <button type="button" onClick={() => completeExperience(experience.id)} className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-success)] cursor-pointer">
                      <CheckCircle2 className="w-4 h-4" />
                      {record?.completed ? 'Completed (+20 XP claimed)' : 'Mark session complete (+20 XP)'}
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-xl w-fit">
                  {LANGUAGE_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => { setLanguage(opt.id); markLanguageExplored(opt.id); }}
                      className={`px-3 py-1 text-xs font-medium rounded-lg cursor-pointer whitespace-nowrap ${
                        language === opt.id ? 'bg-[var(--bg-surface)] text-[var(--text-heading)] shadow-sm' : 'text-[var(--text-muted)]'
                      }`}
                    >
                      {opt.nativeLabel}
                    </button>
                  ))}
                </div>
                <span className="text-[11px] text-[var(--text-muted)]">{audioError ? <span role="alert" className="text-red-500">{audioError}</span> : busy ? 'Generating audio…' : live === false ? 'Demo mode: audio is a placeholder tone, not a voice' : audioUrl ? 'Voice by Sarvam Bulbul' : 'Press play to generate audio (uses credits)'}</span>
              </div>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 p-1 surface-card rounded-xl">
              {[
                { id: 'transcript', label: 'Transcript' },
                { id: 'takeaways', label: `Key takeaways (${experience.takeaways.length})` },
                { id: 'quiz', label: '3-Question Quiz' },
                { id: 'share', label: 'Share insight' },
              ].map((item) => (
                <button key={item.id} type="button" onClick={() => setTab(item.id as typeof tab)} className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap ${tab === item.id ? 'bg-[var(--bg-surface-secondary)] text-[var(--text-heading)]' : 'text-[var(--text-muted)]'}`}>
                  {item.label}
                </button>
              ))}
            </div>

            {tab === 'transcript' && (
              <div className="surface-card rounded-2xl p-6">
                <p className="text-xs text-[var(--accent-primary)] font-medium mb-2">Readable transcript · {language}</p>
                <p className="text-[15px] sm:text-base leading-[1.8] text-[var(--text-main)]">{transcript || `Press play to translate this lesson into ${language}.`}</p>
              </div>
            )}

            {tab === 'takeaways' && (
              <div className="space-y-3">
                {experience.takeaways.map((tk) => {
                  const isSaved = state.savedTakeawayIds.includes(tk.id);
                  return (
                    <div key={tk.id} className="surface-card rounded-2xl p-5 flex items-start justify-between gap-4">
                      <p className="font-editorial text-base sm:text-lg text-[var(--text-heading)] leading-relaxed">“{tk.text}”</p>
                      <button type="button" onClick={() => toggleSaveTakeaway(tk.id, tk.text)} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium shrink-0 cursor-pointer ${isSaved ? 'bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)]' : 'bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-muted)]'}`}>
                        <Bookmark className={`w-3.5 h-3.5 ${isSaved ? 'fill-[var(--accent-primary)]' : ''}`} />
                        {isSaved ? 'Saved' : 'Save (+5 XP)'}
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {tab === 'quiz' && (
              <div className="space-y-4">
                {experience.quiz.map((q, idx) => {
                  const picked = answers[q.id];
                  return (
                    <div key={q.id} className="surface-card rounded-2xl p-5">
                      <p className="font-mono font-tabular text-xs text-[var(--accent-primary)] mb-1.5">Question 0{idx + 1}</p>
                      <p className="text-[15px] font-medium text-[var(--text-heading)] mb-3">{q.question}</p>
                      <div className="space-y-2">
                        {q.options.map((opt, optIdx) => {
                          const selected = picked === optIdx;
                          const isCorrect = optIdx === q.correctIndex;
                          let cls = 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-main)]';
                          if (quizSubmitted || picked !== undefined) {
                            if (selected && isCorrect) cls = 'bg-[var(--accent-success)]/12 border-[var(--accent-success)] text-[var(--text-main)]';
                            else if (selected && !isCorrect) cls = 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)] text-[var(--text-main)]';
                            else if (quizSubmitted && isCorrect) cls = 'bg-[var(--accent-success)]/12 border-[var(--accent-success)]/60 text-[var(--text-main)]';
                          }
                          return (
                            <button key={opt} type="button" onClick={() => !quizSubmitted && picked === undefined && setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))} className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm flex items-start justify-between gap-3 cursor-pointer ${cls}`}>
                              <span>{opt}</span>
                              {quizSubmitted && isCorrect && <Check className="w-4 h-4 text-[var(--accent-success)] shrink-0 mt-0.5" />}
                            </button>
                          );
                        })}
                      </div>
                      {(quizSubmitted || picked !== undefined) && <p className="mt-3 text-xs text-[var(--text-muted)] leading-relaxed">{q.explanation}</p>}
                    </div>
                  );
                })}
                {!quizSubmitted ? (
                  <div className="flex items-center justify-between gap-3 pt-2">
                    <span className="text-xs text-[var(--text-muted)]">{Object.keys(answers).length} / 3 answered</span>
                    <Button disabled={!allAnswered} onClick={() => { setQuizSubmitted(true); completeQuiz(experience.id, score); }}>Submit quiz (+15 XP)</Button>
                  </div>
                ) : (
                  <div className="surface-card border-[var(--accent-success)]/50 rounded-2xl p-6 text-center">
                    <CheckCircle2 className="w-8 h-8 text-[var(--accent-success)] mx-auto mb-2" />
                    <h3 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">You scored {score} out of 3</h3>
                    <p className="text-sm text-[var(--text-muted)] mt-1">Progress and eligible XP are recorded in your learning profile.</p>
                  </div>
                )}
              </div>
            )}

            {tab === 'share' && (
              <div className="surface-card rounded-2xl p-6">
                <div className="flex items-center justify-between gap-3 mb-4">
                  <div className="inline-flex items-center gap-1 p-1 bg-[var(--bg-canvas)] border border-[var(--border-hairline)] rounded-lg">
                    {(['linkedin', 'x'] as const).map((plat) => (
                      <button key={plat} type="button" onClick={() => setSharePlatform(plat)} className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${sharePlatform === plat ? 'bg-[var(--bg-surface)] text-[var(--text-heading)] shadow-sm' : 'text-[var(--text-muted)]'}`}>
                        {plat === 'linkedin' ? 'LinkedIn' : 'X post'}
                      </button>
                    ))}
                  </div>
                  <Button size="sm" onClick={handleCopy}>
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    {copied ? 'Copied' : 'Copy text'}
                  </Button>
                </div>
                <div className="p-5 rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)]">
                  <p className="text-sm text-[var(--text-main)] leading-relaxed whitespace-pre-line">{experience.socialPosts[sharePlatform]}</p>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
