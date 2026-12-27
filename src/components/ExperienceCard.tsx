import { motion } from 'framer-motion';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import type { LearningExperience } from '../data/demoExperiences';
import { CoverArtwork } from './CoverArtwork';

interface ExperienceCardProps {
  experience: LearningExperience;
  onOpen: (experience: LearningExperience) => void;
}

export function ExperienceCard({ experience, onOpen }: ExperienceCardProps) {
  return (
    <motion.article
      whileHover={{ y: -2 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
      className="bg-white border border-[#E4EAF3] hover:border-[#D8E7FF] rounded-2xl p-5 flex flex-col justify-between transition-colors soft-elevation"
    >
      <div>
        <div className="flex items-start gap-4">
          <CoverArtwork
            src={experience.coverImage}
            alt={`Artwork for ${experience.title}`}
            fallbackHue={experience.coverFallbackHue}
            title={experience.title}
            className="w-16 h-16 rounded-xl"
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#6B7890]">
              <span>{experience.language}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-tabular">{experience.durationLabel}</span>
            </div>
            <h3 className="mt-1 font-editorial text-lg font-semibold text-[#17345F] leading-snug line-clamp-2">
              {experience.title}
            </h3>
          </div>
        </div>

        <p className="mt-3.5 text-sm text-[#6B7890] leading-relaxed line-clamp-2">
          {experience.description}
        </p>
      </div>

      <div className="mt-5 pt-4 border-t border-[#E4EAF3]">
        <div className="flex items-center justify-between text-xs text-[#6B7890] mb-2">
          <span>{experience.lastAccessed}</span>
          <span className="font-mono font-tabular text-[#17345F] font-medium inline-flex items-center gap-1">
            {experience.isCompleted && (
              <CheckCircle2 className="w-3.5 h-3.5 text-[#3A9D78]" aria-hidden="true" />
            )}
            {experience.progress}%
          </span>
        </div>

        <div className="h-1.5 w-full rounded-full bg-[#EAF2FF] overflow-hidden mb-4">
          <div
            className={`h-full rounded-full transition-all duration-300 ${
              experience.isCompleted ? 'bg-[#3A9D78]' : 'bg-[#3478F6]'
            }`}
            style={{ width: `${experience.progress}%` }}
          />
        </div>

        <button
          type="button"
          onClick={() => onOpen(experience)}
          className="w-full inline-flex items-center justify-between text-sm font-medium text-[#3478F6] hover:text-[#2563EB] py-1 cursor-pointer group"
        >
          <span>{experience.isCompleted ? 'Review & quiz' : 'Continue listening'}</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </button>
      </div>
    </motion.article>
  );
}
