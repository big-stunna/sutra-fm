import { useEffect, useRef, useState, type DragEvent } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, Check, FileText, RefreshCw, Trash2, Upload, X } from 'lucide-react';
import { LANGUAGE_OPTIONS, type SupportedLanguage } from '../../data/demoExperiences';
import { KNOWLEDGE_CATEGORIES, type KnowledgeCategory, type UniverseExperience } from '../../data/learningUniverse';
import { useLearning } from '../../context/LearningContext';
import { Button } from '../Button';

interface CreateExperienceModalProps {
  open: boolean;
  defaultLanguage: SupportedLanguage;
  onClose: () => void;
  onExperienceReady: (experience: UniverseExperience) => void;
}

const ACCEPTED_EXTENSIONS = ['.pdf', '.txt', '.md', '.doc', '.docx', '.ppt', '.pptx'];
const MAX_SIZE_BYTES = 25 * 1024 * 1024;
const EXPERIENCE_STYLES = [
  { id: 'Concise Briefing', duration: '~2 min' },
  { id: 'Deep Concept', duration: '~3 min' },
  { id: 'Exam Revision', duration: '~2 min' },
  { id: 'Story Narrative', duration: '~2.5 min' },
];
const PROCESSING_STAGES = [
  'Reading your content',
  'Understanding the ideas',
  'Adapting the language',
  'Preparing your audio experience',
];

function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function CreateExperienceModal({ open, defaultLanguage, onClose, onExperienceReady }: CreateExperienceModalProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const { addUploadedExperience, markLanguageExplored } = useLearning();

  const [isDragging, setIsDragging] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [language, setLanguage] = useState<SupportedLanguage>(defaultLanguage);
  const [style, setStyle] = useState(EXPERIENCE_STYLES[0].id);
  const [category, setCategory] = useState<KnowledgeCategory>('General Knowledge');
  const [error, setError] = useState('');
  const [phase, setPhase] = useState<'configure' | 'processing'>('configure');
  const [stageIndex, setStageIndex] = useState(0);

  useEffect(() => {
    if (open) {
      setLanguage(defaultLanguage);
      setPhase('configure');
      setStageIndex(0);
      setError('');
    }
  }, [open, defaultLanguage]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && phase === 'configure') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, phase, onClose]);

  const validateFile = (candidate: File) => {
    const lower = candidate.name.toLowerCase();
    if (!ACCEPTED_EXTENSIONS.some((ext) => lower.endsWith(ext))) {
      setError('Please upload a PDF, DOC, DOCX, PPT, PPTX, TXT, or MD file.');
      return;
    }
    if (candidate.size > MAX_SIZE_BYTES) {
      setError('File exceeds the 25 MB frontend preview limit.');
      return;
    }
    setError('');
    setFile(candidate);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const dropped = e.dataTransfer.files?.[0];
    if (dropped) validateFile(dropped);
  };

  const handleStart = () => {
    if (!file) {
      setError('Please select a document first.');
      return;
    }
    setError('');
    setPhase('processing');
    setStageIndex(0);
    markLanguageExplored(language);

    [1, 2, 3].forEach((nextStage, idx) => {
      window.setTimeout(() => setStageIndex(nextStage), (idx + 1) * 650);
    });

    window.setTimeout(() => {
      const created = addUploadedExperience({
        fileName: file.name,
        fileSize: formatSize(file.size),
        language,
        style,
        category,
      });
      setFile(null);
      setPhase('configure');
      onClose();
      onExperienceReady(created);
    }, 2800);
  };

  const activeStyleMeta = EXPERIENCE_STYLES.find((s) => s.id === style) ?? EXPERIENCE_STYLES[0];

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6" role="dialog" aria-modal="true" aria-label="Create learning experience">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => phase === 'configure' && onClose()} className="absolute inset-0 bg-black/45 backdrop-blur-[2px]" />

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
                <h2 className="font-editorial text-2xl font-semibold text-[var(--text-heading)]">Turn any document into audio</h2>
              </div>
              {phase === 'configure' && (
                <button type="button" onClick={onClose} aria-label="Close modal" className="w-9 h-9 rounded-xl text-[var(--text-muted)] hover:bg-[var(--bg-surface-secondary)] flex items-center justify-center cursor-pointer">
                  <X className="w-5 h-5" />
                </button>
              )}
            </div>

            {phase === 'configure' ? (
              <div className="p-6 sm:p-7 space-y-6">
                <input ref={inputRef} type="file" accept={ACCEPTED_EXTENSIONS.join(',')} onChange={(e) => { const picked = e.target.files?.[0]; if (picked) validateFile(picked); e.target.value = ''; }} className="hidden" />

                {!file ? (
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
                    <p className="text-sm font-semibold text-[var(--text-heading)]">Drop a paper, lecture note, PDF, or slide deck</p>
                    <p className="mt-1 text-xs text-[var(--text-muted)]">PDF, PPTX, DOCX, TXT, MD · Max 25 MB</p>
                  </motion.div>
                ) : (
                  <div className="rounded-2xl surface-secondary p-4 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="w-10 h-10 rounded-xl surface-card text-[var(--accent-primary)] flex items-center justify-center shrink-0">
                        <FileText className="w-5 h-5" />
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-[var(--text-heading)] truncate">{file.name}</p>
                        <p className="font-mono font-tabular text-xs text-[var(--text-muted)]">{formatSize(file.size)} · Ready for demo staging</p>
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

                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-[var(--text-heading)]">Experience style</span>
                    <span className="font-mono font-tabular text-xs text-[var(--text-muted)]">Estimated: {activeStyleMeta.duration}</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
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

                <div className="pt-4 border-t border-[var(--border-hairline)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <p className="text-xs text-[var(--text-muted)]">Frontend demo preview — no live AI processing request sent.</p>
                  <Button onClick={handleStart}>Start creating</Button>
                </div>
              </div>
            ) : (
              <div className="p-8 sm:p-10">
                <p className="text-xs font-medium text-[var(--accent-primary)] mb-1">Simulated demo pipeline</p>
                <h3 className="font-editorial text-2xl font-semibold text-[var(--text-heading)] mb-6">Preparing your learning preview...</h3>
                <div className="space-y-3.5">
                  {PROCESSING_STAGES.map((label, idx) => {
                    const done = idx < stageIndex;
                    const active = idx === stageIndex;
                    return (
                      <motion.div
                        key={label}
                        initial={{ opacity: 0.45, x: -4 }}
                        animate={{ opacity: idx <= stageIndex ? 1 : 0.45, x: 0 }}
                        className={`p-4 rounded-2xl border flex items-center justify-between gap-3 ${
                          done ? 'bg-[var(--bg-canvas)] border-[var(--accent-success)]/45' : active ? 'bg-[var(--bg-surface-secondary)] border-[var(--accent-primary)]' : 'bg-[var(--bg-surface)] border-[var(--border-hairline)]'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-mono shrink-0 ${done ? 'bg-[var(--accent-success)] text-white dark:text-[#0B1220]' : active ? 'bg-[var(--accent-primary)] text-white dark:text-[#0B1220]' : 'bg-[var(--bg-surface-secondary)] text-[var(--text-muted)]'}`}>
                            {done ? <Check className="w-4 h-4" /> : `0${idx + 1}`}
                          </span>
                          <span className="text-sm font-medium text-[var(--text-heading)]">{label}</span>
                        </div>
                        {active && <span className="text-xs text-[var(--accent-primary)] font-medium">In progress</span>}
                        {done && <span className="text-xs text-[var(--accent-success)] font-medium">Done</span>}
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
