import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check, Copy, X } from 'lucide-react';
import type { LearningExperience, SupportedLanguage } from '../data/demoExperiences';
import { AudioPlayer } from './AudioPlayer';

interface ExperienceDetailModalProps {
  experience: LearningExperience | null;
  onClose: () => void;
}

export function ExperienceDetailModal({ experience, onClose }: ExperienceDetailModalProps) {
  const [activeTab, setActiveTab] = useState<'listen' | 'quiz' | 'share'>('listen');
  const [language, setLanguage] = useState<SupportedLanguage>('English');
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [platform, setPlatform] = useState<'linkedin' | 'x'>('linkedin');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (experience) {
      setActiveTab('listen');
      setLanguage(experience.language);
      setAnswers({});
      setCopied(false);
    }
  }, [experience]);

  useEffect(() => {
    if (!experience) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [experience, onClose]);

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  const correctCount = experience
    ? experience.quiz.filter((q) => answers[q.id] === q.correctIndex).length
    : 0;

  return (
    <AnimatePresence>
      {experience && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6"
          role="dialog"
          aria-modal="true"
          aria-label={experience.title}
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-[#17345F]/30 backdrop-blur-[2px]"
          />

          <motion.div
            initial={{ opacity: 0, y: 18, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.98 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-3xl max-h-[88vh] overflow-y-auto bg-[#F7FAFF] border border-[#E4EAF3] rounded-2xl soft-elevation-lg"
          >
            {/* Header */}
            <div className="sticky top-0 z-10 bg-white border-b border-[#E4EAF3] px-6 py-4 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-xs text-[#6B7890]">
                  {experience.category} · {experience.durationLabel} · Demo experience
                </p>
                <h2 className="font-editorial text-xl font-semibold text-[#17345F] truncate">
                  {experience.title}
                </h2>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close experience view"
                className="w-9 h-9 rounded-lg text-[#6B7890] hover:text-[#17345F] hover:bg-[#EAF2FF] flex items-center justify-center cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Segmented tabs */}
            <div className="px-6 pt-5">
              <div className="inline-flex items-center gap-1 p-1 bg-white border border-[#E4EAF3] rounded-xl">
                {[
                  { id: 'listen', label: 'Listen' },
                  { id: 'quiz', label: '3-Question Quiz' },
                  { id: 'share', label: 'Share Recap' },
                ].map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id as 'listen' | 'quiz' | 'share')}
                    className={`px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      activeTab === tab.id
                        ? 'bg-[#EAF2FF] text-[#17345F]'
                        : 'text-[#6B7890] hover:text-[#17345F]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Body */}
            <div className="p-6">
              {activeTab === 'listen' && (
                <div className="space-y-5">
                  <AudioPlayer
                    experience={experience}
                    selectedLanguage={language}
                    onLanguageChange={setLanguage}
                  />

                  <div className="bg-white border border-[#E4EAF3] rounded-2xl p-6">
                    <h3 className="text-sm font-semibold text-[#17345F] mb-3">
                      Key takeaways
                    </h3>
                    <ul className="space-y-2.5 text-sm text-[#17243A]/90">
                      {experience.takeaways.map((point) => (
                        <li key={point} className="flex items-start gap-2.5 leading-relaxed">
                          <span className="mt-2 w-1.5 h-1.5 rounded-full bg-[#3478F6] shrink-0" aria-hidden="true" />
                          <span>{point}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}

              {activeTab === 'quiz' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between text-xs text-[#6B7890] px-1">
                    <span>Answer all three questions to reinforce recall</span>
                    <span className="font-mono font-tabular font-medium text-[#17345F]">
                      {Object.keys(answers).length} / 3 answered · {correctCount} correct
                    </span>
                  </div>

                  {experience.quiz.map((q, qIndex) => {
                    const picked = answers[q.id];
                    return (
                      <div key={q.id} className="bg-white border border-[#E4EAF3] rounded-2xl p-5">
                        <p className="text-xs font-mono font-tabular text-[#3478F6] mb-1.5">
                          Question 0{qIndex + 1}
                        </p>
                        <p className="text-[15px] font-medium text-[#17345F] mb-3.5 leading-snug">
                          {q.question}
                        </p>
                        <div className="space-y-2">
                          {q.options.map((option, optIdx) => {
                            const isSelected = picked === optIdx;
                            const isCorrect = optIdx === q.correctIndex;
                            let cls = 'bg-[#F7FAFF] border-[#E4EAF3] text-[#17243A] hover:border-[#D8E7FF]';
                            if (picked !== undefined) {
                              if (isCorrect) cls = 'bg-[#3A9D78]/10 border-[#3A9D78] text-[#17243A]';
                              else if (isSelected) cls = 'bg-[#EAF2FF] border-[#3478F6] text-[#17243A]';
                            }
                            return (
                              <button
                                key={option}
                                type="button"
                                onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: optIdx }))}
                                className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm transition-colors cursor-pointer flex items-start justify-between gap-3 ${cls}`}
                              >
                                <span>{option}</span>
                                {picked !== undefined && isCorrect && (
                                  <Check className="w-4 h-4 text-[#3A9D78] shrink-0 mt-0.5" aria-hidden="true" />
                                )}
                              </button>
                            );
                          })}
                        </div>
                        {picked !== undefined && (
                          <p className="mt-3 text-xs text-[#6B7890] leading-relaxed">
                            {q.explanation}
                          </p>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}

              {activeTab === 'share' && (
                <div className="bg-white border border-[#E4EAF3] rounded-2xl p-6">
                  <div className="flex items-center justify-between gap-3 mb-4">
                    <div className="inline-flex items-center gap-1 p-1 bg-[#F7FAFF] border border-[#E4EAF3] rounded-lg">
                      <button
                        type="button"
                        onClick={() => setPlatform('linkedin')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          platform === 'linkedin'
                            ? 'bg-white text-[#17345F] shadow-[0_1px_2px_rgba(23,52,95,0.08)]'
                            : 'text-[#6B7890] hover:text-[#17345F]'
                        }`}
                      >
                        LinkedIn
                      </button>
                      <button
                        type="button"
                        onClick={() => setPlatform('x')}
                        className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                          platform === 'x'
                            ? 'bg-white text-[#17345F] shadow-[0_1px_2px_rgba(23,52,95,0.08)]'
                            : 'text-[#6B7890] hover:text-[#17345F]'
                        }`}
                      >
                        X post
                      </button>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleCopy(experience.socialPosts[platform])}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#3478F6] hover:bg-[#2563EB] rounded-lg transition-colors cursor-pointer"
                    >
                      {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied ? 'Copied to clipboard' : 'Copy draft'}
                    </button>
                  </div>

                  <div className="p-5 rounded-xl bg-[#F7FAFF] border border-[#E4EAF3]">
                    <p className="text-sm text-[#17243A] leading-relaxed whitespace-pre-line">
                      {experience.socialPosts[platform]}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
