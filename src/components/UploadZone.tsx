import { useRef, useState, type DragEvent } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, FileText, RefreshCw, Trash2, Upload } from 'lucide-react';
import { LANGUAGE_OPTIONS, type SupportedLanguage } from '../data/demoExperiences';
import { Button } from './Button';

interface UploadZoneProps {
  defaultLanguage?: SupportedLanguage;
  onDemoComplete?: (fileName: string, language: SupportedLanguage) => void;
}

const ACCEPTED_EXTENSIONS = ['.pdf', '.txt', '.md', '.doc', '.docx'];
const MAX_SIZE_BYTES = 25 * 1024 * 1024;

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function UploadZone({ defaultLanguage = 'English', onDemoComplete }: UploadZoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [language, setLanguage] = useState<SupportedLanguage>(defaultLanguage);
  const [error, setError] = useState<string>('');
  const [status, setStatus] = useState<'idle' | 'processing' | 'ready'>('idle');
  const [progress, setProgress] = useState(0);

  const validateAndSetFile = (file: File) => {
    const lowerName = file.name.toLowerCase();
    const validExt = ACCEPTED_EXTENSIONS.some((ext) => lowerName.endsWith(ext));

    if (!validExt) {
      setError('Unsupported file format. Please choose a PDF, TXT, MD, DOC, or DOCX file.');
      setSelectedFile(null);
      setStatus('idle');
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setError('This file exceeds the 25 MB preview limit. Please choose a smaller document.');
      setSelectedFile(null);
      setStatus('idle');
      return;
    }

    setError('');
    setSelectedFile(file);
    setStatus('idle');
    setProgress(0);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) validateAndSetFile(file);
  };

  const handleBrowse = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) validateAndSetFile(file);
    e.target.value = '';
  };

  const handleRemove = () => {
    setSelectedFile(null);
    setError('');
    setStatus('idle');
    setProgress(0);
  };

  const handleStartDemo = () => {
    if (!selectedFile) return;
    setStatus('processing');
    setProgress(18);

    const steps = [42, 68, 88, 100];
    steps.forEach((value, index) => {
      window.setTimeout(() => {
        setProgress(value);
        if (value === 100) {
          setStatus('ready');
          onDemoComplete?.(selectedFile.name, language);
        }
      }, (index + 1) * 420);
    });
  };

  return (
    <div className="bg-white border border-[#E4EAF3] rounded-2xl p-6 sm:p-8 soft-elevation">
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="font-editorial text-2xl sm:text-[28px] font-semibold text-[#17345F] tracking-[-0.015em]">
            Start with a page. Leave with an idea.
          </h2>
          <p className="mt-1.5 text-sm text-[#6B7890] leading-relaxed">
            Upload a PDF or document to create your next audio learning experience.
          </p>
        </div>

        <div className="shrink-0">
          <label htmlFor="upload-lang" className="block text-xs text-[#6B7890] mb-1">
            Output language
          </label>
          <select
            id="upload-lang"
            value={language}
            onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
            className="text-sm font-medium text-[#17345F] bg-[#F7FAFF] border border-[#E4EAF3] rounded-xl px-3.5 py-2 cursor-pointer focus:border-[#3478F6] focus:outline-none"
          >
            {LANGUAGE_OPTIONS.map((opt) => (
              <option key={opt.id} value={opt.id}>
                {opt.label} ({opt.nativeLabel})
              </option>
            ))}
          </select>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED_EXTENSIONS.join(',')}
        onChange={handleBrowse}
        className="hidden"
        aria-label="Upload document"
      />

      {!selectedFile ? (
        <motion.div
          role="button"
          tabIndex={0}
          onClick={() => inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              inputRef.current?.click();
            }
          }}
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          animate={{ scale: isDragging ? 1.01 : 1 }}
          transition={{ duration: 0.16 }}
          className={`rounded-2xl border-2 border-dashed p-8 sm:p-10 text-center transition-colors cursor-pointer ${
            isDragging
              ? 'border-[#3478F6] bg-[#EAF2FF]'
              : 'border-[#D8E7FF] bg-[#F7FAFF] hover:border-[#69B8E8] hover:bg-[#EAF2FF]/45'
          }`}
        >
          <div className="w-12 h-12 rounded-2xl bg-white border border-[#D8E7FF] text-[#3478F6] flex items-center justify-center mx-auto mb-4 soft-elevation">
            <Upload className="w-5 h-5" aria-hidden="true" />
          </div>
          <p className="text-[15px] font-semibold text-[#17345F]">
            Drop your document here, or <span className="text-[#3478F6]">click to browse</span>
          </p>
          <p className="mt-1.5 text-xs text-[#6B7890]">
            Supported: PDF, DOCX, DOC, TXT, MD · Max 25 MB
          </p>
        </motion.div>
      ) : (
        <div className="rounded-2xl border border-[#D8E7FF] bg-[#F7FAFF] p-5 sm:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5 min-w-0">
              <div className="w-11 h-11 rounded-xl bg-white border border-[#D8E7FF] text-[#3478F6] flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#17345F] truncate">
                  {selectedFile.name}
                </p>
                <p className="font-mono font-tabular text-xs text-[#6B7890] mt-0.5">
                  {formatFileSize(selectedFile.size)} · {language}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => inputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#17345F] bg-white border border-[#E4EAF3] rounded-lg hover:bg-[#EAF2FF] transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
                Replace
              </button>
              <button
                type="button"
                onClick={handleRemove}
                aria-label="Remove selected file"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#6B7890] bg-white border border-[#E4EAF3] rounded-lg hover:text-red-600 hover:border-red-200 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                Remove
              </button>
            </div>
          </div>

          {status !== 'idle' && (
            <div className="mt-5 pt-4 border-t border-[#D8E7FF]">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-medium text-[#17345F]">
                  {status === 'processing'
                    ? 'Simulating document preparation (demo mode)...'
                    : 'Demo preview ready — no live backend audio generated'}
                </span>
                <span className="font-mono font-tabular text-[#3478F6] font-medium">
                  {progress}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-white overflow-hidden border border-[#E4EAF3]">
                <motion.div
                  className={`h-full rounded-full ${
                    status === 'ready' ? 'bg-[#3A9D78]' : 'bg-[#3478F6]'
                  }`}
                  initial={{ width: 0 }}
                  animate={{ width: `${progress}%` }}
                  transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>

              {status === 'ready' && (
                <div className="mt-3.5 flex items-start gap-2 text-xs text-[#17243A] leading-relaxed">
                  <CheckCircle2 className="w-4 h-4 text-[#3A9D78] shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    File validated locally for <strong>{language}</strong>. Connect the Sarvam API backend in the next phase to generate real two-minute audio, quizzes, and recap cards.
                  </span>
                </div>
              )}
            </div>
          )}

          {status === 'idle' && (
            <div className="mt-5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-4 border-t border-[#D8E7FF]">
              <p className="text-xs text-[#6B7890]">
                Frontend validation complete · Ready for simulated demo run
              </p>
              <Button onClick={handleStartDemo} size="sm">
                Preview workflow
              </Button>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="mt-4 p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}
    </div>
  );
}
