import { useState } from 'react';
import { Check, Copy, Headphones, Lightbulb, Share2 } from 'lucide-react';
import { DEMO_EXPERIENCES } from '../data/demoExperiences';

export function ListenShowcaseVisual() {
  const [speed, setSpeed] = useState<'1.0×' | '1.25×' | '1.5×'>('1.0×');
  return (
    <div className="bg-white border border-[#E4EAF3] rounded-2xl p-6 soft-elevation">
      <div className="flex items-center justify-between pb-4 border-b border-[#E4EAF3]">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#17345F]">
          <Headphones className="w-4 h-4 text-[#3478F6]" aria-hidden="true" />
          <span>Morning commute briefing</span>
        </div>
        <span className="font-mono font-tabular text-xs text-[#6B7890]">2:14</span>
      </div>

      <p className="mt-4 font-editorial text-lg text-[#17345F]">
        The Art of Deep Work
      </p>
      <p className="mt-1.5 text-sm text-[#6B7890] leading-relaxed">
        Paced for clear recall on a walk, train ride, or quiet coffee break.
      </p>

      <div className="mt-5 flex items-center gap-1.5 h-10" aria-hidden="true">
        {[28, 52, 74, 44, 90, 62, 36, 80, 68, 40, 88, 58, 34, 70, 50, 32, 64, 46].map((h, i) => (
          <span
            key={i}
            className="flex-1 rounded-full"
            style={{
              height: `${h}%`,
              backgroundColor: i < 10 ? '#3478F6' : '#D8E7FF',
            }}
          />
        ))}
      </div>

      <div className="mt-5 pt-4 border-t border-[#E4EAF3] flex items-center justify-between">
        <span className="text-xs text-[#6B7890]">Playback pace</span>
        <div className="flex items-center gap-1 p-0.5 bg-[#F7FAFF] border border-[#E4EAF3] rounded-lg">
          {(['1.0×', '1.25×', '1.5×'] as const).map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => setSpeed(option)}
              className={`px-2.5 py-1 font-mono font-tabular text-[11px] rounded-md transition-colors cursor-pointer ${
                speed === option
                  ? 'bg-white text-[#17345F] shadow-[0_1px_2px_rgba(23,52,95,0.08)]'
                  : 'text-[#6B7890] hover:text-[#17345F]'
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export function UnderstandShowcaseVisual() {
  const question = DEMO_EXPERIENCES[0].quiz[0];
  const [selected, setSelected] = useState<number | null>(null);

  return (
    <div className="bg-white border border-[#E4EAF3] rounded-2xl p-6 soft-elevation">
      <div className="flex items-center justify-between pb-4 border-b border-[#E4EAF3]">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#17345F]">
          <Lightbulb className="w-4 h-4 text-[#3478F6]" aria-hidden="true" />
          <span>Quick recall check</span>
        </div>
        <span className="font-mono font-tabular text-xs text-[#6B7890]">1 / 3</span>
      </div>

      <p className="mt-4 text-[15px] font-medium text-[#17345F] leading-snug">
        {question.question}
      </p>

      <div className="mt-4 space-y-2">
        {question.options.map((opt, idx) => {
          const isPicked = selected === idx;
          const isCorrect = idx === question.correctIndex;
          let stateClass = 'bg-[#F7FAFF] border-[#E4EAF3] text-[#17243A] hover:border-[#D8E7FF]';
          if (selected !== null) {
            if (isCorrect) stateClass = 'bg-[#3A9D78]/10 border-[#3A9D78] text-[#17243A]';
            else if (isPicked) stateClass = 'bg-[#EAF2FF] border-[#3478F6] text-[#17243A]';
          }

          return (
            <button
              key={opt}
              type="button"
              onClick={() => setSelected(idx)}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl border text-xs sm:text-[13px] leading-relaxed transition-colors cursor-pointer flex items-start justify-between gap-3 ${stateClass}`}
            >
              <span>{opt}</span>
              {selected !== null && isCorrect && (
                <Check className="w-4 h-4 text-[#3A9D78] shrink-0 mt-0.5" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>

      <p className="mt-3.5 text-xs text-[#6B7890] leading-relaxed min-h-[2.2rem]">
        {selected !== null
          ? question.explanation
          : 'Tap an option to preview instant feedback and explanations.'}
      </p>
    </div>
  );
}

export function ShareShowcaseVisual() {
  const [platform, setPlatform] = useState<'linkedin' | 'x'>('linkedin');
  const [copied, setCopied] = useState(false);

  const text = DEMO_EXPERIENCES[0].socialPosts[platform];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // ignore clipboard errors
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="bg-white border border-[#E4EAF3] rounded-2xl p-6 soft-elevation">
      <div className="flex items-center justify-between gap-3 pb-4 border-b border-[#E4EAF3]">
        <div className="flex items-center gap-2.5 text-sm font-medium text-[#17345F]">
          <Share2 className="w-4 h-4 text-[#3478F6]" aria-hidden="true" />
          <span>Recap draft</span>
        </div>

        <div className="flex items-center gap-1 p-0.5 bg-[#F7FAFF] border border-[#E4EAF3] rounded-lg">
          <button
            type="button"
            onClick={() => setPlatform('linkedin')}
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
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
            className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
              platform === 'x'
                ? 'bg-white text-[#17345F] shadow-[0_1px_2px_rgba(23,52,95,0.08)]'
                : 'text-[#6B7890] hover:text-[#17345F]'
            }`}
          >
            X post
          </button>
        </div>
      </div>

      <div className="mt-4 p-4 rounded-xl bg-[#F7FAFF] border border-[#E4EAF3]">
        <p className="text-xs sm:text-[13px] text-[#17243A] leading-relaxed whitespace-pre-line line-clamp-5">
          {text}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2">
        <span className="text-xs text-[#6B7890]">
          {platform === 'linkedin' ? 'Structured reflection format' : 'Concise thread-ready note'}
        </span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#3478F6] hover:text-[#2563EB] px-2.5 py-1.5 rounded-lg hover:bg-[#EAF2FF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-[#3A9D78]" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? 'Copied' : 'Copy text'}
        </button>
      </div>
    </div>
  );
}
