import { useEffect, useMemo, useRef, useState } from 'react';
import { getStatus, synthesize, transcribeAnswer, translateText } from '../../lib/api';
import { loadAudio, saveAudio } from '../../lib/audioStore';
import { matchTranscriptToOption, type QuizVoiceMatch } from '../../lib/quizVoice';
import { downloadOriginalDocument, downloadUserAudio, uploadUserAudio } from '../../lib/sync';
import { bindMediaSession, syncMediaSessionPlaybackState } from '../../lib/mediaSession';
import { buildTranscriptChapters, findActiveSegmentIndex } from '../../lib/transcript';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bookmark,
  BookmarkPlus,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  Loader2,
  Mic,
  Pause,
  Pencil,
  Play,
  Plus,
  Share2,
  Square,
  Star,
  Trash2,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { LANGUAGE_OPTIONS, type SupportedLanguage } from '../../data/demoExperiences';
import type { UniverseExperience } from '../../data/learningUniverse';
import { useDemoAuth } from '../../context/DemoAuthContext';
import { useCommunity } from '../../context/CommunityContext';
import { useLearning } from '../../context/LearningContext';
import { useToast } from '../../context/ToastContext';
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
  const { user, isSignedIn } = useDemoAuth();
  const { isLiveSocial, myPublications, posts } = useCommunity();
  const {
    state,
    markLanguageExplored,
    recordListeningSeconds,
    updateExperienceProgress,
    completeExperience,
    completeQuiz,
    toggleSaveTakeaway,
    toggleBookmarkExperience,
    toggleFavouriteExperience,
    addAudioBookmark,
    removeAudioBookmark,
    deleteUploadedExperience,
    setLessonAudioPath,
    setTranscript,
    addNote,
    updateNote,
    deleteNote,
  } = useLearning();
  const { showToast } = useToast();

  const [tab, setTab] = useState<'transcript' | 'takeaways' | 'notes' | 'quiz' | 'share'>('transcript');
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
  const [confirmDeleteLesson, setConfirmDeleteLesson] = useState(false);

  // Personal notes state
  const [newNoteText, setNewNoteText] = useState('');
  const [tagTimestamp, setTagTimestamp] = useState(true);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editingNoteText, setEditingNoteText] = useState('');
  const [confirmDeleteNoteId, setConfirmDeleteNoteId] = useState<string | null>(null);

  // Spoken quiz answer state
  const [recordingQuestionId, setRecordingQuestionId] = useState<string | null>(null);
  const [transcribingQuestionId, setTranscribingQuestionId] = useState<string | null>(null);
  const [voicePending, setVoicePending] = useState<Record<string, { transcript: string } & QuizVoiceMatch>>({});
  const [voiceError, setVoiceError] = useState<Record<string, string>>({});
  const recorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const audioRef = useRef<HTMLAudioElement>(null);
  const lastTickTimeRef = useRef<number | null>(null);
  const unrecordedSecRef = useRef<number>(0);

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

  const flushListeningSeconds = () => {
    const whole = Math.floor(unrecordedSecRef.current);
    if (whole > 0) {
      unrecordedSecRef.current -= whole;
      recordListeningSeconds(whole);
    }
  };

  useEffect(() => {
    getStatus().then((s) => setLive(s.live)).catch(() => setLive(null));
  }, []);

  useEffect(() => {
    setAudioUrl('');
    setDuration(0);
    setIsPlaying(false);
    setBusy(false);
    setAudioError('');
    lastTickTimeRef.current = null;
    if (!audioKey) return;
    let current = true;
    loadAudio(audioKey).then(async (blob) => {
      if (blob) {
        if (current) setAudioUrl(URL.createObjectURL(blob));
        return;
      }
      const remotePath = (stored ?? experience)?.audioPaths?.[language];
      if (remotePath && isSignedIn && !user.isDemo) {
        const downloaded = await downloadUserAudio(remotePath);
        if (downloaded) {
          await saveAudio(audioKey, downloaded);
          if (current) setAudioUrl(URL.createObjectURL(downloaded));
        }
      }
    });
    return () => {
      current = false;
      flushListeningSeconds();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioKey]);

  useEffect(() => () => { if (audioUrl) URL.revokeObjectURL(audioUrl); }, [audioUrl]);

  useEffect(() => {
    const el = audioRef.current;
    if (!el) return;
    el.playbackRate = speed;
    el.volume = volume / 100;
    el.muted = muted;
  }, [speed, volume, muted, audioUrl]);

  useEffect(() => {
    if (!experience || experience.isReferenceOnly) return;
    return bindMediaSession(
      {
        title: experience.title,
        artist: experience.sourceLabel || 'Sutra.fm',
        album: `${experience.category} · ${language}`,
        artworkUrl: experience.coverImage,
      },
      {
        onPlay: () => {
          const el = audioRef.current;
          if (el && audioUrl) void el.play().catch(() => undefined);
        },
        onPause: () => {
          audioRef.current?.pause();
        },
        onSeekBackward: (offset) => {
          const el = audioRef.current;
          if (!el) return;
          const next = Math.max(0, el.currentTime - offset);
          el.currentTime = next;
          setElapsed(next);
        },
        onSeekForward: (offset) => {
          const el = audioRef.current;
          if (!el) return;
          const maxT = duration || experience.durationSeconds || 0;
          const next = Math.min(maxT, el.currentTime + offset);
          el.currentTime = next;
          setElapsed(next);
        },
        onSeekTo: (sec) => {
          const el = audioRef.current;
          if (!el) return;
          const maxT = duration || experience.durationSeconds || 0;
          const next = Math.max(0, Math.min(maxT, sec));
          el.currentTime = next;
          setElapsed(next);
        },
      },
    );
  }, [experience, language, audioUrl, duration]);

  useEffect(() => {
    if (!experience || experience.isReferenceOnly) return;
    syncMediaSessionPlaybackState({
      isPlaying,
      elapsed,
      duration: duration || experience.durationSeconds || 0,
      playbackRate: speed,
    });
  }, [experience, isPlaying, elapsed, duration, speed]);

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
      if (isSignedIn && !user.isDemo && user.id && experience.id.startsWith('up-')) {
        const remotePath = await uploadUserAudio(user.id, experience.id, language, blob);
        if (remotePath) setLessonAudioPath(experience.id, language, remotePath);
      }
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
    const clamped = Math.max(0, Math.min(total, seconds));
    lastTickTimeRef.current = clamped;
    setElapsed(clamped);
    if (audioRef.current && audioUrl) audioRef.current.currentTime = clamped;
  };

  const handleLoaded = () => {
    const el = audioRef.current;
    if (!el || !experience || !Number.isFinite(el.duration)) return;
    setDuration(el.duration);
    const pct = state.records[experience.id]?.progress ?? 0;
    el.currentTime = pct >= 100 ? 0 : (pct / 100) * el.duration;
    el.playbackRate = speed;
    lastTickTimeRef.current = el.currentTime;
    setElapsed(el.currentTime);
  };

  const stopActiveRecorder = () => {
    try {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    } catch {
      // ignore
    }
    recorderRef.current = null;
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setRecordingQuestionId(null);
  };

  useEffect(() => () => stopActiveRecorder(), []);

  useEffect(() => {
    if (!experience) return;
    stopActiveRecorder();
    setTab('transcript');
    setLanguage(experience.language);
    setIsPlaying(false);
    const savedPct = state.records[experience.id]?.progress ?? 0;
    setElapsed(savedPct >= 100 ? 0 : Math.round((savedPct / 100) * experience.durationSeconds));
    setAnswers({});
    setQuizSubmitted(false);
    setCopied(false);
    setConfirmDeleteLesson(false);
    setNewNoteText('');
    setEditingNoteId(null);
    setConfirmDeleteNoteId(null);
    setVoicePending({});
    setVoiceError({});
    setTranscribingQuestionId(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [experience?.id]);

  useEffect(() => {
    if (!experience) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (confirmDeleteLesson) setConfirmDeleteLesson(false);
        else onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [experience, confirmDeleteLesson, onClose]);

  const waveHeights = useMemo(
    () => [24, 46, 32, 74, 88, 52, 38, 82, 92, 60, 44, 78, 64, 36, 70, 86, 48, 30, 62, 76, 44, 34, 68, 56, 42, 82, 54, 36],
    [],
  );

  const chapters = useMemo(
    () => buildTranscriptChapters(transcript, total),
    [transcript, total],
  );
  const flatSegments = useMemo(() => chapters.flatMap((c) => c.segments), [chapters]);

  if (!experience) return null;

  const isUploaded = experience.id.startsWith('up-');
  const progressRatio = total > 0 ? elapsed / total : 0;
  const activeSegIndex =
    isPlaying || elapsed > 0 ? findActiveSegmentIndex(flatSegments, progressRatio) : -1;
  const notes = state.notesByExperience[experience.id] ?? [];
  const audioBookmarks = state.bookmarksByExperience[experience.id] ?? [];
  const record = state.records[experience.id];
  const isSavedExperience = state.bookmarkedExperienceIds.includes(experience.id);
  const isFavExperience = state.favouriteExperienceIds.includes(experience.id);
  const score = experience.quiz.filter((q) => answers[q.id] === q.correctIndex).length;
  const allAnswered = experience.quiz.every((q) => answers[q.id] !== undefined);

  const handleDownloadOriginal = async () => {
    const path = (stored ?? experience)?.sourceFilePath;
    if (!path) return;
    const blob = await downloadOriginalDocument(path);
    if (!blob) {
      showToast('Could not download the original file.', 'info');
      return;
    }
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = experience.sourceLabel || 'document';
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const handleToggleVoiceQuiz = async (questionId: string, options: string[]) => {
    if (recordingQuestionId === questionId) {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
      return;
    }

    stopActiveRecorder();
    setVoiceError((prev) => ({ ...prev, [questionId]: '' }));
    setVoicePending((prev) => {
      const next = { ...prev };
      delete next[questionId];
      return next;
    });

    if (typeof MediaRecorder === 'undefined' || !navigator.mediaDevices?.getUserMedia) {
      setVoiceError((prev) => ({
        ...prev,
        [questionId]: 'Voice recording is not supported in this browser.',
      }));
      return;
    }

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setVoiceError((prev) => ({
        ...prev,
        [questionId]: 'Microphone permission was denied.',
      }));
      return;
    }

    streamRef.current = stream;
    const chunks: BlobPart[] = [];
    const mimeCandidates = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m));
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    recorderRef.current = recorder;

    recorder.ondataavailable = (e) => {
      if (e.data && e.data.size > 0) chunks.push(e.data);
    };

    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      if (streamRef.current === stream) streamRef.current = null;
      if (recorderRef.current === recorder) recorderRef.current = null;
      setRecordingQuestionId((cur) => (cur === questionId ? null : cur));

      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      if (blob.size === 0) {
        setVoiceError((prev) => ({ ...prev, [questionId]: 'No audio was captured. Try speaking again.' }));
        return;
      }

      setTranscribingQuestionId(questionId);
      try {
        const transcript = await transcribeAnswer(blob, language);
        if (!transcript) {
          setVoiceError((prev) => ({
            ...prev,
            [questionId]: 'Could not hear a clear answer. Try speaking closer to the mic.',
          }));
          return;
        }
        const match = matchTranscriptToOption(transcript, options);
        setVoicePending((prev) => ({
          ...prev,
          [questionId]: { transcript, ...match },
        }));
      } catch (err) {
        setVoiceError((prev) => ({
          ...prev,
          [questionId]: err instanceof Error ? err.message : 'Could not transcribe audio.',
        }));
      } finally {
        setTranscribingQuestionId((cur) => (cur === questionId ? null : cur));
      }
    };

    setRecordingQuestionId(questionId);
    recorder.start();
  };

  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(experience.socialPosts[sharePlatform]); } catch {}
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const handleAddNote = () => {
    if (!newNoteText.trim()) return;
    addNote(experience.id, newNoteText, tagTimestamp && elapsed > 0 ? Math.floor(elapsed) : undefined);
    setNewNoteText('');
    showToast('Note saved to this lesson.');
  };

  const handleDeleteLesson = () => {
    deleteUploadedExperience(experience.id);
    showToast(`Deleted “${experience.title}” and its audio & notes.`, 'info');
    onClose();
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
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-[var(--text-muted)]">
                {!isUploaded && (
                  <span className="px-1.5 py-0.5 rounded-md bg-[var(--bg-surface-secondary)] border border-[var(--border-strong)] text-[10px] font-semibold text-[var(--text-heading)]">
                    Sample
                  </span>
                )}
                <span className="font-medium text-[var(--accent-primary)]">{experience.contentType}</span>
                <span aria-hidden="true">·</span>
                <span>{experience.category}</span>
                <span aria-hidden="true">·</span>
                <span className="truncate">{experience.sourceLabel}</span>
              </div>
              <h2 className="font-editorial text-xl sm:text-2xl font-semibold text-[var(--text-heading)] truncate">{experience.title}</h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {(stored ?? experience).sourceFilePath && isSignedIn && !user.isDemo && (
                <button
                  type="button"
                  onClick={() => void handleDownloadOriginal()}
                  aria-label="Download original uploaded file"
                  title="Download original file"
                  className="hidden sm:inline-flex items-center gap-1.5 px-3 h-9 rounded-xl surface-card text-xs font-medium text-[var(--text-heading)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  Original
                </button>
              )}
              {onPublishExperience && (
                <button
                  type="button"
                  onClick={() => onPublishExperience(experience)}
                  aria-label="Publish or manage visibility"
                  className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 h-9 rounded-xl surface-card text-xs font-medium text-[var(--text-heading)] hover:border-[var(--accent-primary)] transition-colors cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                  <span className="inline">
                    {(() => {
                      const pub = isLiveSocial
                        ? myPublications.find((p) => p.lessonId === experience.id)
                        : posts.find((p) => p.isUserPublished && p.linkedExperienceId === experience.id);
                      if (!pub) return 'Publish';
                      return pub.visibility === 'public'
                        ? 'Public'
                        : pub.visibility === 'unlisted'
                          ? 'Unlisted'
                          : 'Private';
                    })()}
                  </span>
                </button>
              )}
              {isUploaded && (
                <button
                  type="button"
                  onClick={() => setConfirmDeleteLesson(true)}
                  aria-label="Delete uploaded lesson"
                  title="Delete uploaded lesson"
                  className="w-9 h-9 rounded-xl surface-card text-[var(--text-muted)] hover:text-red-500 flex items-center justify-center cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              )}
              <button
                type="button"
                onClick={() => toggleFavouriteExperience(experience.id)}
                aria-label={isFavExperience ? 'Remove from favourites' : 'Add to favourites'}
                title={isFavExperience ? 'Remove from favourites' : 'Favourite'}
                className={`w-9 h-9 rounded-xl border flex items-center justify-center cursor-pointer ${
                  isFavExperience ? 'bg-[var(--bg-surface-secondary)] border-amber-500/50 text-amber-500' : 'surface-card text-[var(--text-muted)]'
                }`}
              >
                <Star className={`w-4 h-4 ${isFavExperience ? 'fill-current' : ''}`} />
              </button>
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

          {confirmDeleteLesson && (
            <div
              role="alertdialog"
              aria-label="Confirm delete uploaded lesson"
              className="mx-5 sm:mx-7 mt-4 p-4 rounded-2xl surface-secondary border border-red-500/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <p className="text-xs sm:text-sm text-[var(--text-heading)]">
                Delete <strong>{experience.title}</strong>, its cached audio, and its personal notes?
              </p>
              <div className="flex items-center gap-2 shrink-0">
                <Button variant="secondary" size="sm" onClick={() => setConfirmDeleteLesson(false)}>Cancel</Button>
                <button
                  type="button"
                  onClick={handleDeleteLesson}
                  className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-red-600 text-white hover:bg-red-700 cursor-pointer"
                >
                  Delete lesson
                </button>
              </div>
            </div>
          )}

          <audio
            ref={audioRef}
            src={audioUrl || undefined}
            preload="metadata"
            onLoadedMetadata={handleLoaded}
            onPlay={() => {
              setIsPlaying(true);
              lastTickTimeRef.current = audioRef.current?.currentTime ?? 0;
            }}
            onPause={() => {
              setIsPlaying(false);
              flushListeningSeconds();
              lastTickTimeRef.current = null;
            }}
            onTimeUpdate={(e) => {
              const t = e.currentTarget.currentTime;
              setElapsed(t);
              if (live && total > 0 && !e.currentTarget.paused) {
                updateExperienceProgress(experience.id, (t / total) * 100);
                if (lastTickTimeRef.current !== null) {
                  const delta = t - lastTickTimeRef.current;
                  if (delta > 0 && delta <= 5) {
                    unrecordedSecRef.current += delta;
                    if (unrecordedSecRef.current >= 15) flushListeningSeconds();
                  }
                }
                lastTickTimeRef.current = t;
              }
            }}
            onEnded={() => {
              setIsPlaying(false);
              flushListeningSeconds();
              lastTickTimeRef.current = null;
              if (live) completeExperience(experience.id);
            }}
          />

          <div className="p-5 sm:p-7 space-y-6">
            {experience.isReferenceOnly ? (
              <div className="surface-card rounded-2xl p-6 space-y-4 soft-elevation">
                <p className="text-xs font-medium text-[var(--accent-primary)]">Saved external reference</p>
                <p className="text-sm text-[var(--text-main)] leading-relaxed">{experience.description}</p>
                {experience.sourceUrl && (
                  <a
                    href={experience.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[var(--accent-primary)] hover:underline break-all"
                  >
                    Open external source: {experience.sourceUrl}
                    <ExternalLink className="w-4 h-4 shrink-0" />
                  </a>
                )}
              </div>
            ) : (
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

                      <button
                        type="button"
                        onClick={() => {
                          addAudioBookmark(experience.id, elapsed);
                          showToast(`Bookmarked @ ${formatTime(elapsed)}.`);
                        }}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-xs font-medium text-[var(--text-heading)] hover:border-[var(--accent-primary)] cursor-pointer"
                      >
                        <BookmarkPlus className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                        Bookmark {formatTime(elapsed)}
                      </button>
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

              {audioBookmarks.length > 0 && (
                <div className="mt-3 pt-3 border-t border-[var(--border-hairline)] flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-[var(--text-muted)] mr-1">Bookmarks:</span>
                  {audioBookmarks.map((bm) => (
                    <span
                      key={bm.id}
                      className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full surface-secondary border border-[var(--border-hairline)] text-[11px]"
                    >
                      <button
                        type="button"
                        onClick={() => seek(bm.seconds)}
                        className="font-mono font-tabular text-[var(--accent-primary)] hover:underline cursor-pointer"
                      >
                        {formatTime(bm.seconds)}
                      </button>
                      <button
                        type="button"
                        onClick={() => removeAudioBookmark(experience.id, bm.id)}
                        aria-label={`Remove bookmark at ${formatTime(bm.seconds)}`}
                        className="text-[var(--text-muted)] hover:text-red-500 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>
            )}

            <div className="inline-flex flex-wrap items-center gap-1 p-1 surface-card rounded-xl">
              {[
                { id: 'transcript', label: 'Transcript' },
                { id: 'takeaways', label: `Key takeaways (${experience.takeaways.length})` },
                { id: 'notes', label: `Notes (${notes.length})` },
                { id: 'quiz', label: '3-Question Quiz' },
                { id: 'share', label: 'Share insight' },
              ].map((item) => (
                <button key={item.id} type="button" onClick={() => setTab(item.id as typeof tab)} className={`px-3.5 py-1.5 text-xs sm:text-sm font-medium rounded-lg cursor-pointer whitespace-nowrap ${tab === item.id ? 'bg-[var(--bg-surface-secondary)] text-[var(--text-heading)]' : 'text-[var(--text-muted)]'}`}>
                  {item.label}
                </button>
              ))}
            </div>

            {tab === 'transcript' && (
              <div className="surface-card rounded-2xl p-5 sm:p-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs text-[var(--accent-primary)] font-medium">Readable transcript · {language}</p>
                  {chapters.length > 0 && (
                    <span className="text-[11px] text-[var(--text-muted)]">Click any chapter or line to seek</span>
                  )}
                </div>

                {!transcript ? (
                  <p className="text-[15px] sm:text-base leading-[1.8] text-[var(--text-main)]">
                    Press play to translate this lesson into {language}.
                  </p>
                ) : (
                  <>
                    {chapters.length > 1 && (
                      <div className="flex flex-wrap gap-2 pb-4 border-b border-[var(--border-hairline)]">
                        {chapters.map((chap) => {
                          const isCurrentChap = chap.segments.some((s) => s.index === activeSegIndex);
                          return (
                            <button
                              key={chap.id}
                              type="button"
                              onClick={() => seek(chap.startRatio * total)}
                              className={`text-left px-3 py-1.5 rounded-xl border text-xs transition-colors cursor-pointer ${
                                isCurrentChap
                                  ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)] text-[var(--text-heading)]'
                                  : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-muted)] hover:text-[var(--text-heading)]'
                              }`}
                            >
                              <span className="font-mono font-tabular text-[10px] text-[var(--accent-primary)] mr-1.5">
                                {formatTime(chap.startSeconds)}
                              </span>
                              <span className="font-medium">{chap.title}</span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <div className="space-y-4">
                      {chapters.map((chap) => (
                        <div key={chap.id} className="space-y-1.5">
                          {chapters.length > 1 && (
                            <button
                              type="button"
                              onClick={() => seek(chap.startRatio * total)}
                              className="inline-flex items-center gap-2 text-[11px] font-mono text-[var(--text-muted)] hover:text-[var(--accent-primary)] cursor-pointer"
                            >
                              <span>Chapter 0{chap.index + 1}</span>
                              <span aria-hidden="true">·</span>
                              <span className="font-tabular">{formatTime(chap.startSeconds)}</span>
                            </button>
                          )}
                          <div className="flex flex-wrap gap-x-1.5 gap-y-1.5 text-[15px] sm:text-base leading-[1.75]">
                            {chap.segments.map((seg) => {
                              const isActive = seg.index === activeSegIndex;
                              return (
                                <button
                                  key={seg.id}
                                  type="button"
                                  onClick={() => seek(seg.startRatio * total)}
                                  title={`Seek to ${formatTime(seg.startSeconds)}`}
                                  className={`text-left rounded-lg px-1.5 py-0.5 transition-colors cursor-pointer ${
                                    seg.isTurnStart ? 'w-full mt-1.5' : ''
                                  } ${
                                    isActive
                                      ? 'bg-[var(--accent-highlight)] text-[var(--text-heading)] font-medium'
                                      : 'text-[var(--text-main)] hover:bg-[var(--bg-surface-secondary)]'
                                  }`}
                                >
                                  {seg.isTurnStart && seg.speaker !== undefined && (
                                    <span
                                      className={`inline-block mr-2 px-1.5 py-0.5 rounded text-[10px] font-mono font-semibold align-middle ${
                                        seg.speaker === 0
                                          ? 'bg-[var(--accent-primary)]/15 text-[var(--accent-primary)]'
                                          : 'bg-[var(--accent-success)]/15 text-[var(--accent-success)]'
                                      }`}
                                    >
                                      {seg.speaker === 0 ? 'Host A' : 'Host B'}
                                    </span>
                                  )}
                                  <span>{seg.text}</span>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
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

            {tab === 'notes' && (
              <div className="space-y-4">
                <div className="surface-card rounded-2xl p-5 space-y-3">
                  <label htmlFor="lesson-note-input" className="block text-xs font-medium text-[var(--accent-primary)]">
                    Personal note for this lesson
                  </label>
                  <textarea
                    id="lesson-note-input"
                    rows={3}
                    value={newNoteText}
                    onChange={(e) => setNewNoteText(e.target.value)}
                    placeholder="Jot down an insight, question, or connection while listening..."
                    className="w-full rounded-xl p-3 text-sm bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] focus:border-[var(--accent-primary)] focus:outline-none resize-y"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <label className="inline-flex items-center gap-2 text-xs text-[var(--text-muted)] cursor-pointer">
                      <input
                        type="checkbox"
                        checked={tagTimestamp}
                        onChange={(e) => setTagTimestamp(e.target.checked)}
                        className="accent-[var(--accent-primary)] rounded cursor-pointer"
                      />
                      <span>Tag current timestamp ({formatTime(elapsed)})</span>
                    </label>
                    <Button size="sm" disabled={!newNoteText.trim()} onClick={handleAddNote}>
                      <Plus className="w-3.5 h-3.5" />
                      Add note
                    </Button>
                  </div>
                </div>

                {notes.length === 0 ? (
                  <div className="surface-card rounded-2xl p-8 text-center">
                    <p className="font-editorial text-lg text-[var(--text-heading)]">No personal notes yet</p>
                    <p className="text-xs text-[var(--text-muted)] mt-1">
                      Notes you write here stay saved locally on this lesson.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {notes.map((note) => {
                      const isEditing = editingNoteId === note.id;
                      const isConfirmingDelete = confirmDeleteNoteId === note.id;
                      return (
                        <div key={note.id} className="surface-card rounded-2xl p-5 space-y-3">
                          {isEditing ? (
                            <>
                              <textarea
                                rows={3}
                                value={editingNoteText}
                                onChange={(e) => setEditingNoteText(e.target.value)}
                                aria-label="Edit note"
                                className="w-full rounded-xl p-3 text-sm bg-[var(--bg-canvas)] border border-[var(--accent-primary)] text-[var(--text-main)] focus:outline-none resize-y"
                              />
                              <div className="flex items-center justify-end gap-2">
                                <Button variant="secondary" size="sm" onClick={() => setEditingNoteId(null)}>
                                  Cancel
                                </Button>
                                <Button
                                  size="sm"
                                  disabled={!editingNoteText.trim()}
                                  onClick={() => {
                                    updateNote(experience.id, note.id, editingNoteText);
                                    setEditingNoteId(null);
                                    showToast('Note updated.');
                                  }}
                                >
                                  Save
                                </Button>
                              </div>
                            </>
                          ) : (
                            <>
                              <div className="flex items-start justify-between gap-3">
                                <p className="text-sm text-[var(--text-main)] leading-relaxed whitespace-pre-wrap">
                                  {note.text}
                                </p>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setEditingNoteId(note.id);
                                      setEditingNoteText(note.text);
                                      setConfirmDeleteNoteId(null);
                                    }}
                                    aria-label="Edit note"
                                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-heading)] hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => setConfirmDeleteNoteId(isConfirmingDelete ? null : note.id)}
                                    aria-label="Delete note"
                                    className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-500 hover:bg-[var(--bg-surface-secondary)] cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--text-muted)]">
                                <div className="flex items-center gap-2">
                                  {note.timestampSeconds !== undefined && (
                                    <button
                                      type="button"
                                      onClick={() => seek(note.timestampSeconds!)}
                                      className="font-mono font-tabular px-2 py-0.5 rounded-md bg-[var(--bg-surface-secondary)] text-[var(--accent-primary)] hover:underline cursor-pointer"
                                    >
                                      @ {formatTime(note.timestampSeconds)}
                                    </button>
                                  )}
                                  <span>{note.updatedAt ? `Edited ${note.updatedAt}` : note.createdAt}</span>
                                </div>

                                {isConfirmingDelete && (
                                  <div className="flex items-center gap-2">
                                    <button
                                      type="button"
                                      onClick={() => setConfirmDeleteNoteId(null)}
                                      className="text-xs text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                                    >
                                      Cancel
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        deleteNote(experience.id, note.id);
                                        setConfirmDeleteNoteId(null);
                                        showToast('Note deleted.', 'info');
                                      }}
                                      className="text-xs font-semibold text-red-500 hover:underline cursor-pointer"
                                    >
                                      Confirm delete
                                    </button>
                                  </div>
                                )}
                              </div>
                            </>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {tab === 'quiz' && (
              <div className="space-y-4">
                {experience.quiz.map((q, idx) => {
                  const picked = answers[q.id];
                  const pendingVoice = voicePending[q.id];
                  const isRecording = recordingQuestionId === q.id;
                  const isTranscribing = transcribingQuestionId === q.id;
                  const qVoiceError = voiceError[q.id];
                  return (
                    <div key={q.id} className="surface-card rounded-2xl p-5">
                      <div className="flex items-center justify-between gap-3 mb-1.5">
                        <p className="font-mono font-tabular text-xs text-[var(--accent-primary)]">Question 0{idx + 1}</p>
                        {live === true && !quizSubmitted && picked === undefined && (
                          <button
                            type="button"
                            disabled={isTranscribing}
                            onClick={() => void handleToggleVoiceQuiz(q.id, q.options)}
                            aria-label={
                              isRecording
                                ? `Stop recording answer for question ${idx + 1}`
                                : `Speak answer for question ${idx + 1}`
                            }
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-xs font-medium transition-colors cursor-pointer disabled:opacity-60 ${
                              isRecording
                                ? 'bg-red-500/15 border-red-500/50 text-red-500'
                                : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-heading)] hover:border-[var(--accent-primary)]'
                            }`}
                          >
                            {isTranscribing ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : isRecording ? (
                              <Square className="w-3 h-3 fill-current" />
                            ) : (
                              <Mic className="w-3.5 h-3.5 text-[var(--accent-primary)]" />
                            )}
                            <span>{isTranscribing ? 'Transcribing…' : isRecording ? 'Stop' : 'Speak answer'}</span>
                          </button>
                        )}
                      </div>
                      <p className="text-[15px] font-medium text-[var(--text-heading)] mb-3">{q.question}</p>
                      <div className="space-y-2">
                        {q.options.map((opt, optIdx) => {
                          const selected = picked === optIdx;
                          const isCorrect = optIdx === q.correctIndex;
                          const voiceSuggested = pendingVoice?.matchedIndex === optIdx && picked === undefined;
                          let cls = 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-main)]';
                          if (quizSubmitted || picked !== undefined) {
                            if (selected && isCorrect) cls = 'bg-[var(--accent-success)]/12 border-[var(--accent-success)] text-[var(--text-main)]';
                            else if (selected && !isCorrect) cls = 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)] text-[var(--text-main)]';
                            else if (quizSubmitted && isCorrect) cls = 'bg-[var(--accent-success)]/12 border-[var(--accent-success)]/60 text-[var(--text-main)]';
                          } else if (voiceSuggested) {
                            cls = 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)] text-[var(--text-main)]';
                          }
                          return (
                            <button
                              key={opt}
                              type="button"
                              onClick={() => {
                                if (!quizSubmitted && picked === undefined) {
                                  setAnswers((prev) => ({ ...prev, [q.id]: optIdx }));
                                  setVoicePending((prev) => {
                                    const next = { ...prev };
                                    delete next[q.id];
                                    return next;
                                  });
                                }
                              }}
                              className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm flex items-start justify-between gap-3 cursor-pointer ${cls}`}
                            >
                              <span>
                                <span className="font-mono text-xs text-[var(--text-muted)] mr-2">
                                  {String.fromCharCode(65 + optIdx)}.
                                </span>
                                {opt}
                              </span>
                              {quizSubmitted && isCorrect && <Check className="w-4 h-4 text-[var(--accent-success)] shrink-0 mt-0.5" />}
                            </button>
                          );
                        })}
                      </div>

                      {qVoiceError && (
                        <p role="alert" className="mt-3 text-xs text-red-500">
                          {qVoiceError}
                        </p>
                      )}

                      {pendingVoice && picked === undefined && !quizSubmitted && (
                        <div className="mt-3 p-3.5 rounded-xl surface-secondary border border-[var(--border-strong)] space-y-2.5">
                          <p className="text-xs text-[var(--text-muted)]">
                            Heard: <span className="font-medium text-[var(--text-heading)]">“{pendingVoice.transcript}”</span>
                          </p>
                          {pendingVoice.matchedIndex !== null ? (
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <p className="text-xs font-medium text-[var(--text-heading)]">
                                Matched option {String.fromCharCode(65 + pendingVoice.matchedIndex)}: “{q.options[pendingVoice.matchedIndex]}”
                              </p>
                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setVoicePending((prev) => {
                                      const next = { ...prev };
                                      delete next[q.id];
                                      return next;
                                    })
                                  }
                                  className="px-2.5 py-1 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                                >
                                  Dismiss
                                </button>
                                <Button
                                  size="sm"
                                  onClick={() => {
                                    const chosen = pendingVoice.matchedIndex!;
                                    setAnswers((prev) => ({ ...prev, [q.id]: chosen }));
                                    setVoicePending((prev) => {
                                      const next = { ...prev };
                                      delete next[q.id];
                                      return next;
                                    });
                                  }}
                                >
                                  Confirm answer
                                </Button>
                              </div>
                            </div>
                          ) : (
                            <p className="text-xs text-[var(--text-muted)]">
                              Could not match that cleanly to an option. Tap an option above or press Speak answer again.
                            </p>
                          )}
                        </div>
                      )}

                      {(quizSubmitted || picked !== undefined) && <p className="mt-3 text-xs text-[var(--text-muted)] leading-relaxed">{q.explanation}</p>}
                    </div>
                  );
                })}
                {!quizSubmitted ? (
                  <div className="flex items-center justify-between gap-3 pt-2">
                    <span className="text-xs text-[var(--text-muted)]">{Object.keys(answers).length} / {experience.quiz.length} answered</span>
                    <Button disabled={!allAnswered} onClick={() => { setQuizSubmitted(true); completeQuiz(experience.id, score, answers); }}>Submit quiz (+15 XP)</Button>
                  </div>
                ) : (
                  <div className="surface-card border-[var(--accent-success)]/50 rounded-2xl p-6 text-center">
                    <CheckCircle2 className="w-8 h-8 text-[var(--accent-success)] mx-auto mb-2" />
                    <h3 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">You scored {score} out of {experience.quiz.length}</h3>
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
