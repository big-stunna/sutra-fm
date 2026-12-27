import { useEffect, useRef, useState, type DragEvent } from 'react';
import { createLesson, getStatus, parseScanned, synthesize, transcribeAnswer, type LessonResponse } from '../../lib/api';
import { extractText } from '../../lib/extract';
import { saveAudio } from '../../lib/audioStore';
import { downloadOriginalDocument, uploadOriginalDocument, uploadUserAudio } from '../../lib/sync';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Check, FileAudio, FileText, Link2, RefreshCw, RotateCcw, Trash2, Upload, X } from 'lucide-react';
import { LANGUAGE_OPTIONS, type SupportedLanguage } from '../../data/demoExperiences';
import {
  KNOWLEDGE_CATEGORIES,
  type KnowledgeCategory,
  type LessonJobStatus,
  type UniverseExperience,
} from '../../data/learningUniverse';
import { useDemoAuth } from '../../context/DemoAuthContext';
import { useLearning } from '../../context/LearningContext';
import { Button } from '../Button';

interface CreateExperienceModalProps {
  open: boolean;
  defaultLanguage: SupportedLanguage;
  retryExperience?: UniverseExperience | null;
  onClose: () => void;
  onExperienceReady: (experience: UniverseExperience) => void;
}

const ACCEPTED_EXTENSIONS = ['.pdf', '.docx', '.pptx', '.txt', '.md'];
const ACCEPTED_AUDIO_EXTENSIONS = ['.mp3', '.wav', '.m4a', '.ogg', '.opus', '.webm'];
const MAX_SIZE_BYTES = 25 * 1024 * 1024;
const MAX_AUDIO_BYTES = 4 * 1024 * 1024; // Matches server MAX_UPLOAD for /api/transcribe
const MAX_SCAN_BYTES = 4 * 1024 * 1024;
const MAX_SCAN_PAGES = 10;
const MIN_CHARS = 200;
const EXPERIENCE_STYLES = [
  { id: 'Concise Briefing', duration: '~2 min' },
  { id: 'Deep Concept', duration: '~3 min' },
  { id: 'Exam Revision', duration: '~2 min' },
  { id: 'Story Narrative', duration: '~2.5 min' },
  { id: 'Two-Host Conversation', duration: '~2.5 min' },
];
const PROCESSING_STAGES: { status: LessonJobStatus; label: string }[] = [
  { status: 'reading', label: 'Reading your content' },
  { status: 'generating', label: 'Writing the lesson and quiz' },
  { status: 'synthesizing', label: 'Generating the audio' },
];

function buildExperienceFromLesson(
  id: string,
  lesson: LessonResponse,
  meta: {
    source: string;
    language: SupportedLanguage;
    category: KnowledgeCategory;
    style: string;
    sourceText?: string;
    sourceFilePath?: string;
    audioPaths?: Partial<Record<SupportedLanguage, string>>;
    jobStatus: LessonJobStatus;
  },
): UniverseExperience {
  const seconds = Math.max(8, Math.round(lesson.script.split(/\s+/).length / 2.4));
  const transcripts = { English: '', Hindi: '', Gujarati: '', Tamil: '', Hinglish: '' };
  transcripts[meta.language] = lesson.script;
  return {
    id,
    title: lesson.title,
    sourceLabel: meta.source,
    description: `${meta.style} in ${meta.language}, made from ${meta.source}.${lesson.truncated ? ' Only the first part of the document was used.' : ''}`,
    contentType: meta.source.toLowerCase().endsWith('.pptx') ? 'Presentation' : 'Study Notes',
    category: meta.category,
    language: meta.language,
    durationSeconds: seconds,
    durationLabel: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`,
    lastAccessed: new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
    initialProgress: 0,
    coverVariant: 'notebook',
    coverAccent: '#3478F6',
    takeaways: lesson.takeaways.map((text, i) => ({
      id: `tk-${id}-${i}`,
      experienceId: id,
      text,
      sourceTitle: lesson.title,
      category: meta.category,
      savedDate: 'Today',
    })),
    transcripts,
    quiz: lesson.quiz.map((q, i) => ({ id: `q-${id}-${i}`, ...q })),
    socialPosts: { linkedin: lesson.linkedin, x: lesson.x },
    jobStatus: meta.jobStatus,
    jobStyle: meta.style,
    sourceText: meta.sourceText,
    sourceFilePath: meta.sourceFilePath,
    audioPaths: meta.audioPaths,
  };
}

function buildPendingExperience(
  id: string,
  meta: {
    title: string;
    source: string;
    language: SupportedLanguage;
    category: KnowledgeCategory;
    style: string;
    sourceText?: string;
    sourceFilePath?: string;
    jobStatus: LessonJobStatus;
    jobError?: string;
  },
): UniverseExperience {
  return {
    id,
    title: meta.title,
    sourceLabel: meta.source,
    description: `${meta.style} in ${meta.language} from ${meta.source}.`,
    contentType: meta.source.toLowerCase().endsWith('.pptx') ? 'Presentation' : 'Study Notes',
    category: meta.category,
    language: meta.language,
    durationSeconds: 120,
    durationLabel: '2:00',
    lastAccessed: new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
    initialProgress: 0,
    coverVariant: 'notebook',
    coverAccent: '#3478F6',
    takeaways: [],
    transcripts: { English: '', Hindi: '', Gujarati: '', Tamil: '', Hinglish: '' },
    quiz: [],
    socialPosts: { linkedin: '', x: '' },
    jobStatus: meta.jobStatus,
    jobError: meta.jobError,
    jobStyle: meta.style,
    sourceText: meta.sourceText,
    sourceFilePath: meta.sourceFilePath,
  };
}

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function newLessonId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `up-${crypto.randomUUID()}`;
  }
  return `up-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export function CreateExperienceModal({
  open,
  defaultLanguage,
  retryExperience = null,
  onClose,
  onExperienceReady,
}: CreateExperienceModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { user, isSignedIn } = useDemoAuth();
  const { upsertExperience, markLanguageExplored } = useLearning();
  const abortRef = useRef<AbortController | null>(null);
  const [mode, setMode] = useState<'file' | 'text' | 'audio' | 'link'>('file');
  const [pasted, setPasted] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTitle, setLinkTitle] = useState('');
  const [linkNotes, setLinkNotes] = useState('');
  const [live, setLive] = useState<boolean | null>(null);
  const audioInputRef = useRef<HTMLInputElement>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState<SupportedLanguage>(defaultLanguage);
  const [style, setStyle] = useState(EXPERIENCE_STYLES[0].id);
  const [category, setCategory] = useState<KnowledgeCategory>('General Knowledge');
  const [error, setError] = useState('');
  const [phase, setPhase] = useState<'configure' | 'processing'>('configure');
  const [jobStatus, setJobStatus] = useState<LessonJobStatus>('reading');
  const [activeLesson, setActiveLesson] = useState<UniverseExperience | null>(null);

  const remoteUserId = isSignedIn && !user.isDemo && user.id ? user.id : null;

  useEffect(() => {
    if (!open) return;
    getStatus().then((s) => setLive(s.live)).catch(() => setLive(null));
    if (retryExperience) {
      setLanguage(retryExperience.language);
      setCategory(retryExperience.category);
      setStyle(retryExperience.jobStyle ?? EXPERIENCE_STYLES[0].id);
      setActiveLesson(retryExperience);
      if (retryExperience.sourceText || retryExperience.sourceFilePath) {
        setError('');
        void runPipeline(retryExperience, false);
      } else {
        setPhase('configure');
        setJobStatus('failed');
        setError(
          retryExperience.jobError
            ? `${retryExperience.jobError} Choose your file or paste text to retry.`
            : 'Choose your file or paste text to retry this lesson.',
        );
      }
    } else {
      setLanguage(defaultLanguage);
      setPhase('configure');
      setJobStatus('reading');
      setActiveLesson(null);
      setError('');
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, retryExperience?.id]);

  // Leaving the dashboard stops the work, so no further credits are spent.
  useEffect(() => () => abortRef.current?.abort(), []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && (phase === 'configure' || jobStatus === 'failed')) onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, phase, jobStatus, onClose]);

  const validateFile = (candidate: File) => {
    const lower = candidate.name.toLowerCase();
    if (!ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      setError('Please upload a PDF, DOCX, PPTX, TXT or MD file.');
      return;
    }
    if (candidate.size > MAX_SIZE_BYTES) {
      setError('That file is over 25 MB.');
      return;
    }
    setError('');
    setFile(candidate);
  };

  const validateAudioFile = (candidate: File) => {
    const lower = candidate.name.toLowerCase();
    if (!ACCEPTED_AUDIO_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      setError('Please upload an MP3, WAV, M4A, OGG, OPUS, or WEBM audio file.');
      return;
    }
    if (candidate.size > MAX_AUDIO_BYTES) {
      setError('Audio uploads for transcription are limited to 4 MB.');
      return;
    }
    setError('');
    setAudioFile(candidate);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) validateFile(dropped);
  };

  const cancel = () => {
    abortRef.current?.abort();
    if (activeLesson && activeLesson.jobStatus !== 'ready') {
      const failed: UniverseExperience = {
        ...activeLesson,
        jobStatus: 'failed',
        jobError: 'Cancelled before completion.',
      };
      upsertExperience(failed);
      setActiveLesson(failed);
    }
    setPhase('configure');
  };

  const runPipeline = async (existing?: UniverseExperience, useFormMeta = true) => {
    const lessonId = existing?.id ?? activeLesson?.id ?? newLessonId();
    const targetLang = useFormMeta ? language : (existing?.language ?? language);
    const targetStyle = useFormMeta ? style : (existing?.jobStyle ?? style);
    const targetCategory = useFormMeta ? category : (existing?.category ?? category);
    const sourceLabel =
      (useFormMeta && mode === 'file' && file ? file.name : undefined) ??
      (useFormMeta && mode === 'audio' && audioFile ? audioFile.name : undefined) ??
      existing?.sourceLabel ??
      (mode === 'file' && file ? file.name : mode === 'audio' && audioFile ? audioFile.name : 'pasted text');

    setError('');
    setPhase('processing');
    const controller = new AbortController();
    abortRef.current = controller;
    const { signal } = controller;

    let currentRow: UniverseExperience =
      existing ??
      buildPendingExperience(lessonId, {
        title:
          mode === 'file' && file
            ? file.name.replace(/\.[^.]+$/, '')
            : mode === 'audio' && audioFile
              ? audioFile.name.replace(/\.[^.]+$/, '')
              : 'New audio lesson',
        source: sourceLabel,
        language: targetLang,
        category: targetCategory,
        style: targetStyle,
        sourceText: mode === 'text' ? pasted.trim() : undefined,
        jobStatus: 'reading',
      });

    const saveStatus = (patch: Partial<UniverseExperience>) => {
      currentRow = { ...currentRow, ...patch };
      setActiveLesson(currentRow);
      if (patch.jobStatus) setJobStatus(patch.jobStatus);
      upsertExperience(currentRow);
    };

    try {
      let text = currentRow.sourceText?.trim() ?? '';
      let sourceFilePath = currentRow.sourceFilePath;

      if (!text) {
        saveStatus({ jobStatus: 'reading', jobError: undefined });
        if (mode === 'audio' && audioFile) {
          if (audioFile.size > MAX_AUDIO_BYTES) {
            throw new Error('Audio uploads for transcription are limited to 4 MB.');
          }
          if (remoteUserId && !sourceFilePath) {
            sourceFilePath = await uploadOriginalDocument(remoteUserId, lessonId, audioFile);
          }
          text = await transcribeAnswer(audioFile, targetLang, signal);
        } else if (mode === 'file' && file) {
          if (remoteUserId && !sourceFilePath) {
            sourceFilePath = await uploadOriginalDocument(remoteUserId, lessonId, file);
          }
          const extracted = await extractText(file);
          text = extracted.text;
          if (extracted.scanned) {
            if (file.size > MAX_SCAN_BYTES || extracted.pages > MAX_SCAN_PAGES) {
              throw new Error(`This looks like a scan. Scans are limited to ${MAX_SCAN_PAGES} pages and 4 MB.`);
            }
            text = await parseScanned(file, targetLang, signal);
          }
        } else if (sourceFilePath) {
          const blob = await downloadOriginalDocument(sourceFilePath);
          if (!blob) throw new Error('Could not access the uploaded file for retry. Please upload it again.');
          const recoveredFile = new File([blob], sourceLabel, { type: blob.type || 'application/octet-stream' });
          const extracted = await extractText(recoveredFile);
          text = extracted.text;
          if (extracted.scanned) {
            if (recoveredFile.size > MAX_SCAN_BYTES || extracted.pages > MAX_SCAN_PAGES) {
              throw new Error(`This looks like a scan. Scans are limited to ${MAX_SCAN_PAGES} pages and 4 MB.`);
            }
            text = await parseScanned(recoveredFile, targetLang, signal);
          }
        } else {
          text = pasted.trim();
        }
        if (text.length < MIN_CHARS) throw new Error('There is not enough readable text in this file.');
        saveStatus({ sourceText: text.slice(0, 32_000), sourceFilePath });
      }

      signal.throwIfAborted();

      if (!currentRow.transcripts[targetLang]) {
        saveStatus({ jobStatus: 'generating', jobError: undefined });
        const lesson = await createLesson(text, targetLang, targetStyle, signal);
        currentRow = buildExperienceFromLesson(lessonId, lesson, {
          source: sourceLabel,
          language: targetLang,
          category: targetCategory,
          style: targetStyle,
          sourceText: text.slice(0, 32_000),
          sourceFilePath,
          audioPaths: currentRow.audioPaths,
          jobStatus: 'synthesizing',
        });
        setActiveLesson(currentRow);
        setJobStatus('synthesizing');
        upsertExperience(currentRow);
      } else {
        saveStatus({ jobStatus: 'synthesizing', jobError: undefined });
      }

      signal.throwIfAborted();

      try {
        const audioBlob = await synthesize(currentRow.transcripts[targetLang], targetLang, signal);
        await saveAudio(`${lessonId}:${targetLang}`, audioBlob);
        if (remoteUserId) {
          const audioPath = await uploadUserAudio(remoteUserId, lessonId, targetLang, audioBlob);
          if (audioPath) {
            currentRow = {
              ...currentRow,
              audioPaths: { ...(currentRow.audioPaths ?? {}), [targetLang]: audioPath },
            };
          }
        }
      } catch (e) {
        if (signal.aborted) throw e;
        // The lesson text is already generated: keep it ready and let the player retry the audio.
      }

      signal.throwIfAborted();
      saveStatus({ jobStatus: 'ready', jobError: undefined });
      markLanguageExplored(targetLang);
      setFile(null);
      setAudioFile(null);
      setPasted('');
      setPhase('configure');
      onClose();
      onExperienceReady(currentRow);
    } catch (e) {
      if (signal.aborted) return;
      const msg = e instanceof Error ? e.message : 'Something went wrong. Try again.';
      saveStatus({ jobStatus: 'failed', jobError: msg });
      setError(msg);
    }
  };

  const handleSaveExternalReference = () => {
    const cleanUrl = linkUrl.trim();
    if (!/^https?:\/\/\S+$/i.test(cleanUrl)) {
      return setError('Enter a valid http:// or https:// link.');
    }
    const title = linkTitle.trim() || cleanUrl;
    const lessonId = newLessonId();
    const refExp: UniverseExperience = {
      id: lessonId,
      title,
      sourceLabel: cleanUrl,
      description:
        linkNotes.trim() ||
        'Saved external study reference. Sutra.fm saves links as references only and does not fetch external pages.',
      contentType: 'Article',
      category,
      language,
      durationSeconds: 0,
      durationLabel: 'Reference',
      lastAccessed: new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
      initialProgress: 0,
      coverVariant: 'editorial',
      coverAccent: '#3478F6',
      takeaways: [],
      transcripts: { English: '', Hindi: '', Gujarati: '', Tamil: '', Hinglish: '' },
      quiz: [],
      socialPosts: { linkedin: '', x: '' },
      jobStatus: 'ready',
      sourceUrl: cleanUrl,
      isReferenceOnly: true,
    };
    upsertExperience(refExp);
    setLinkUrl('');
    setLinkTitle('');
    setLinkNotes('');
    setError('');
    onClose();
    onExperienceReady(refExp);
  };

  const handleStart = () => {
    if (mode === 'link') return handleSaveExternalReference();
    if (mode === 'audio') {
      if (!audioFile) return setError('Choose an audio file first (max 4 MB).');
      if (live === false) return setError('Audio transcription requires a Sarvam API key.');
      return void runPipeline(activeLesson ?? undefined, true);
    }
    if (mode === 'file' && !file) return setError('Choose a file first.');
    if (mode === 'text' && pasted.trim().length < MIN_CHARS) {
      return setError(`Paste at least ${MIN_CHARS} characters so there is something to teach.`);
    }
    void runPipeline(activeLesson ?? undefined, true);
  };

  const activeStyleMeta = EXPERIENCE_STYLES.find((s) => s.id === style) ?? EXPERIENCE_STYLES[0];
  const stageIndex =
    jobStatus === 'reading' || jobStatus === 'queued'
      ? 0
      : jobStatus === 'generating'
        ? 1
        : jobStatus === 'synthesizing' || jobStatus === 'ready'
          ? 2
          : activeLesson?.transcripts[language]
            ? 2
            : activeLesson?.sourceText
              ? 1
              : 0;

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6" role="dialog" aria-modal="true" aria-label="Create learning experience">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => (phase === 'configure' || jobStatus === 'failed') && onClose()}
            className="absolute inset-0 bg-black/45 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22 }}
            className="relative z-10 w-full max-w-2xl max-h-[90vh] overflow-y-auto surface-card rounded-3xl soft-elevation-lg"
          >
            <div className="px-6 sm:px-7 py-5 border-b border-[var(--border-hairline)] flex items-center justify-between gap-4">
              <div>
                <p className="text-xs font-medium text-[var(--accent-primary)]">Create Experience</p>
                <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">Turn your notes into a lesson</h2>
              </div>
              {(phase === 'configure' || jobStatus === 'failed') && (
                <button type="button" onClick={onClose} aria-label="Close modal" className="w-9 h-9 rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-surface-secondary)] flex items-center justify-center cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {phase === 'configure' ? (
              <div className="p-6 sm:p-7 space-y-6">
                <div role="group" aria-label="Source" className="inline-flex flex-wrap gap-1 p-1 surface-secondary rounded-xl">
                  {([
                    ['file', 'Document'],
                    ['text', 'Paste text'],
                    ['audio', 'Upload audio'],
                    ['link', 'External link'],
                  ] as const).map(([id, label]) => (
                    <button key={id} type="button" aria-pressed={mode === id} onClick={() => { setMode(id); setError(''); }} className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg cursor-pointer ${mode === id ? 'surface-card text-[var(--text-heading)]' : 'text-[var(--text-muted)]'}`}>
                      {label}
                    </button>
                  ))}
                </div>

                <input ref={inputRef} type="file" accept={ACCEPTED_EXTENSIONS.join(',')} onChange={(e) => { const picked = e.target.files?.[0]; if (picked) validateFile(picked); e.target.value = ''; }} className="hidden" />
                <input ref={audioInputRef} type="file" accept={ACCEPTED_AUDIO_EXTENSIONS.join(',')} onChange={(e) => { const picked = e.target.files?.[0]; if (picked) validateAudioFile(picked); e.target.value = ''; }} className="hidden" />

                {mode === 'link' ? (
                  <div className="space-y-3 rounded-2xl surface-secondary p-4">
                    <div className="flex items-start gap-2.5 text-xs text-[var(--text-muted)]">
                      <Link2 className="w-4 h-4 text-[var(--accent-primary)] shrink-0 mt-0.5" />
                      <p>
                        Saved as a study reference in your library. <strong className="text-[var(--text-heading)]">Sutra.fm does not fetch external links.</strong>
                      </p>
                    </div>
                    <input
                      type="url"
                      value={linkUrl}
                      onChange={(e) => setLinkUrl(e.target.value)}
                      placeholder="https://arxiv.org/abs/..."
                      aria-label="External reference URL"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                    />
                    <input
                      type="text"
                      value={linkTitle}
                      onChange={(e) => setLinkTitle(e.target.value)}
                      placeholder="Title for this reference"
                      aria-label="Reference title"
                      className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)]"
                    />
                    <textarea
                      rows={2}
                      value={linkNotes}
                      onChange={(e) => setLinkNotes(e.target.value)}
                      placeholder="Personal study note (optional)"
                      className="w-full px-3.5 py-2 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] resize-none"
                    />
                  </div>
                ) : mode === 'audio' ? (
                  !audioFile ? (
                    <div
                      role="button"
                      tabIndex={0}
                      onClick={() => audioInputRef.current?.click()}
                      onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); audioInputRef.current?.click(); } }}
                      className="rounded-2xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)]"
                    >
                      <div className="w-12 h-12 rounded-2xl surface-card text-[var(--accent-primary)] flex items-center justify-center mx-auto mb-3 soft-elevation">
                        <FileAudio className="w-5 h-5" />
                      </div>
                      <p className="text-sm font-semibold text-[var(--text-heading)]">Upload a lecture recording or voice note</p>
                      <p className="mt-1 text-xs text-[var(--text-muted)]">
                        MP3, WAV, M4A, OGG, OPUS or WEBM · <strong>Maximum 4 MB</strong> (current transcription limit). Transcribed with Sarvam Saaras v4.
                      </p>
                    </div>
                  ) : (
                    <div className="rounded-2xl surface-secondary p-4 flex items-center justify-between gap-4">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-10 h-10 rounded-xl surface-card text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                          <FileAudio className="w-5 h-5" />
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[var(--text-heading)] truncate">{audioFile.name}</p>
                          <p className="font-mono font-tabular text-xs text-[var(--text-muted)]">{formatSize(audioFile.size)} · max 4 MB</p>
                        </div>
                      </div>
                      <button type="button" onClick={() => setAudioFile(null)} className="p-2 rounded-lg surface-card text-[var(--text-muted)] hover:text-red-500 cursor-pointer" aria-label="Remove audio file"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  )
                ) : mode === 'text' ? (
                  <textarea value={pasted} onChange={(e) => setPasted(e.target.value)} rows={7} aria-label="Text to learn from" placeholder="Paste notes, an article or a chapter here" className="w-full rounded-2xl p-4 text-sm leading-relaxed bg-[var(--bg-canvas)] border border-[var(--border-strong)] text-[var(--text-main)] resize-y" />
                ) : !file ? (
                  <motion.div
                    role="button"
                    tabIndex={0}
                    onClick={() => inputRef.current?.click()}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); inputRef.current?.click(); } }}
                    onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    animate={{ scale: isDragging ? 1.01 : 1 }}
                    className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors cursor-pointer ${
                      isDragging ? 'border-[var(--accent-primary)] bg-[var(--bg-surface-secondary)]' : 'border-[var(--border-strong)] bg-[var(--bg-canvas)] hover:border-[var(--accent-primary)]'
                    }`}
                  >
                    <div className="w-12 h-12 rounded-2xl surface-card text-[var(--accent-primary)] flex items-center justify-center mx-auto mb-3 soft-elevation">
                      <Upload className="w-5 h-5" />
                    </div>
                    <p className="text-sm font-semibold text-[var(--text-heading)]">Drop a chapter, paper, slides or lecture notes</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">PDF, DOCX, PPTX, TXT or MD. Scanned PDFs: up to 10 pages and 4 MB.</p>
                  </motion.div>
                ) : (
                  <div className="rounded-2xl surface-secondary p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-xl surface-card text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--text-heading)] truncate">{file.name}</p>
                        <p className="font-mono font-tabular text-xs text-[var(--text-muted)]">{formatSize(file.size)}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button type="button" onClick={() => inputRef.current?.click()} className="p-2 rounded-lg surface-card text-[var(--text-heading)] cursor-pointer" aria-label="Replace file"><RefreshCw className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setFile(null)} className="p-2 rounded-lg surface-card text-[var(--text-muted)] hover:text-red-500 cursor-pointer" aria-label="Remove file"><Trash2 className="w-3.5 h-3.5" /></button>
                    </div>
                  </div>
                )}

                {error && <p className="text-xs text-red-500 flex items-center gap-2"><AlertCircle className="w-4 h-4 shrink-0" />{error}</p>}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="create-lang" className="block text-xs font-medium text-[var(--text-heading)] mb-1.5">Output language</label>
                    <select id="create-lang" value={language} onChange={(e) => setLanguage(e.target.value as SupportedLanguage)} className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] cursor-pointer">
                      {LANGUAGE_OPTIONS.map((opt) => <option key={opt.id} value={opt.id}>{opt.label} ({opt.nativeLabel})</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="create-cat" className="block text-xs font-medium text-[var(--text-heading)] mb-1.5">Topic category</label>
                    <select id="create-cat" value={category} onChange={(e) => setCategory(e.target.value as KnowledgeCategory)} className="w-full px-3.5 py-2.5 text-sm rounded-xl bg-[var(--bg-canvas)] border border-[var(--border-hairline)] text-[var(--text-main)] cursor-pointer">
                      {KNOWLEDGE_CATEGORIES.map((cat) => <option key={cat} value={cat}>{cat}</option>)}
                    </select>
                  </div>
                </div>

                {mode !== 'link' && (
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-[var(--text-heading)]">Experience style</span>
                    <span className="font-mono font-tabular text-xs text-[var(--text-muted)]">Estimated: {activeStyleMeta.duration}</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {EXPERIENCE_STYLES.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => setStyle(item.id)}
                        className={`px-3 py-2.5 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                          style === item.id ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)] text-[var(--text-heading)]' : 'bg-[var(--bg-canvas)] border-[var(--border-hairline)] text-[var(--text-muted)]'
                        }`}
                      >
                        {item.id}
                      </button>
                    ))}
                  </div>
                </div>
                )}

                <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-[var(--text-muted)]">
                    {mode === 'link'
                      ? 'Saved locally or synced as a reference link only.'
                      : live === false
                        ? 'Demo mode: no Sarvam key yet, so lessons are samples built from your text.'
                        : 'Lessons are generated by Sarvam AI and can contain mistakes.'}
                  </p>
                  <Button onClick={handleStart}>{mode === 'link' ? 'Save reference' : 'Create lesson'}</Button>
                </div>
              </div>
            ) : (
              <div className="p-8 sm:p-10">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <p className="text-xs font-medium text-[var(--accent-primary)]">{live === false ? 'Demo mode' : 'Sarvam AI'}</p>
                  <span className="font-mono text-[11px] text-[var(--text-muted)]">Status: {jobStatus}</span>
                </div>
                <h3 className="font-editorial text-2xl font-semibold text-[var(--text-heading)] mb-6">
                  {jobStatus === 'failed' ? 'Lesson generation paused' : 'Making your lesson'}
                </h3>
                <div className="space-y-3.5">
                  {PROCESSING_STAGES.map((stage, idx) => {
                    const done = jobStatus === 'ready' || idx < stageIndex;
                    const active = jobStatus !== 'failed' && idx === stageIndex;
                    const failedHere = jobStatus === 'failed' && idx === stageIndex;
                    return (
                      <motion.div
                        key={stage.label}
                        initial={{ opacity: 0.45, x: -4 }}
                        animate={{ opacity: idx <= stageIndex ? 1 : 0.45, x: 0 }}
                        className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                          failedHere
                            ? 'bg-[var(--bg-canvas)] border-red-500/45'
                            : done
                              ? 'bg-[var(--bg-canvas)] border-[var(--accent-success)]/45'
                              : active
                                ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)]'
                                : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono shrink-0 ${
                              failedHere
                                ? 'bg-red-600 text-white'
                                : done
                                  ? 'bg-[var(--accent-success)] text-white dark:text-[#0B1220]'
                                  : active
                                    ? 'bg-[var(--accent-primary)] text-white dark:text-[#0B1220]'
                                    : 'bg-[var(--bg-surface-secondary)] text-[var(--text-muted)]'
                            }`}
                          >
                            {done ? <Check className="w-4 h-4" /> : `0${idx + 1}`}
                          </span>
                          <span className="text-sm font-medium text-[var(--text-heading)]">{stage.label}</span>
                        </div>
                        {failedHere && <span className="text-xs text-red-500 font-medium">Failed</span>}
                        {active && <span className="text-xs text-[var(--accent-primary)] font-medium">In progress</span>}
                        {done && <span className="text-xs text-[var(--accent-success)] font-medium">Done</span>}
                      </motion.div>
                    );
                  })}
                </div>

                {jobStatus === 'failed' ? (
                  <div className="mt-6 space-y-4">
                    {error && (
                      <p className="text-xs text-red-500 flex items-start gap-2">
                        <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>{error}</span>
                      </p>
                    )}
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={onClose}
                        className="text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer"
                      >
                        Close (saved in library)
                      </button>
                      <Button onClick={() => void runPipeline(activeLesson ?? undefined, false)}>
                        <RotateCcw className="w-4 h-4" />
                        Retry without duplicating
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-6 flex items-center justify-between gap-3">
                    <p className="text-xs text-[var(--text-muted)]">This can take a minute or two.</p>
                    <button type="button" onClick={cancel} className="text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text-heading)] cursor-pointer">
                      Cancel
                    </button>
                  </div>
                )}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
