import type { UniverseExperience } from '../../data/learningUniverse';
import { CoverArtwork } from '../CoverArtwork';

interface ExperienceCoverProps {
  experience: UniverseExperience;
  className?: string;
}

export function ExperienceCover({ experience, className = 'w-full h-36 rounded-xl' }: ExperienceCoverProps) {
  if (experience.coverVariant === 'photo' && experience.coverImage) {
    return (
      <CoverArtwork
        src={experience.coverImage}
        alt={`Artwork for ${experience.title}`}
        title={experience.title}
        className={className}
      />
    );
  }

  if (experience.coverVariant === 'paper') {
    return (
      <div
        className={`relative overflow-hidden bg-[var(--bg-surface-secondary)] border border-[var(--border-strong)] p-4 flex flex-col justify-between theme-smooth ${className}`}
        aria-hidden="true"
      >
        <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)]">
          <span>{experience.contentType}</span>
          <span>FIG 01</span>
        </div>
        <svg viewBox="0 0 180 56" className="w-full h-12" fill="none">
          <path d="M4 44 C36 44, 48 12, 90 12 C132 12, 144 44, 176 44" stroke="var(--accent-primary)" strokeWidth="1.75" />
          <path d="M4 44 C36 44, 58 24, 90 24 C122 24, 144 44, 176 44" stroke="var(--accent-sky)" strokeWidth="1.5" strokeDasharray="4 4" />
          <circle cx="90" cy="12" r="3.5" fill="var(--text-heading)" />
          <circle cx="90" cy="24" r="2.5" fill="var(--accent-primary)" />
        </svg>
        <div className="flex items-center gap-1.5">
          <span className="h-1.5 w-10 rounded-full bg-[var(--text-heading)]/20" />
          <span className="h-1.5 w-6 rounded-full bg-[var(--accent-primary)]/60" />
        </div>
      </div>
    );
  }

  if (experience.coverVariant === 'blueprint') {
    return (
      <div
        className={`relative overflow-hidden bg-[#17345F] border border-[#253852] text-white p-4 flex flex-col justify-between ${className}`}
        aria-hidden="true"
      >
        <div
          className="absolute inset-0 opacity-20"
          style={{
            backgroundImage:
              'linear-gradient(to right, #69B8E8 1px, transparent 1px), linear-gradient(to bottom, #69B8E8 1px, transparent 1px)',
            backgroundSize: '18px 18px',
          }}
        />
        <div className="relative flex items-center justify-between text-[10px] font-mono text-[#D8E7FF]">
          <span>{experience.category}</span>
          <span>NODE 5</span>
        </div>
        <svg viewBox="0 0 180 50" className="relative w-full h-11" fill="none">
          <circle cx="28" cy="25" r="7" stroke="#69B8E8" strokeWidth="1.5" />
          <circle cx="90" cy="13" r="7" fill="#3478F6" />
          <circle cx="90" cy="39" r="7" stroke="#D8E7FF" strokeWidth="1.5" />
          <circle cx="152" cy="25" r="7" stroke="#69B8E8" strokeWidth="1.5" />
          <path d="M35 23 L83 14 M35 27 L83 38 M97 14 L145 23 M97 38 L145 27" stroke="#D8E7FF" strokeWidth="1.2" strokeOpacity="0.65" />
        </svg>
        <p className="relative text-[10px] font-mono text-[#D8E7FF]/80">Quorum consensus diagram</p>
      </div>
    );
  }

  if (experience.coverVariant === 'slides') {
    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-br from-[var(--bg-canvas)] to-[var(--accent-highlight)] border border-[var(--border-strong)] p-4 flex flex-col justify-between theme-smooth ${className}`}
        aria-hidden="true"
      >
        <div className="flex items-center justify-between">
          <span className="w-8 h-8 rounded-full border-2 border-[var(--accent-primary)]" />
          <span className="font-mono text-[10px] text-[var(--text-muted)]">04 / 12</span>
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="h-8 rounded bg-[var(--bg-surface)] border border-[var(--border-hairline)]" />
          <div className="h-8 rounded bg-[var(--accent-primary)]" />
          <div className="h-8 rounded bg-[var(--text-heading)]/15" />
        </div>
        <span className="h-1.5 w-16 rounded-full bg-[var(--text-heading)]/25" />
      </div>
    );
  }

  if (experience.coverVariant === 'editorial') {
    return (
      <div
        className={`relative overflow-hidden bg-[var(--bg-surface)] border border-[var(--border-hairline)] p-4 flex flex-col justify-between theme-smooth ${className}`}
        aria-hidden="true"
      >
        <span className="text-[10px] font-mono text-[var(--accent-primary)]">{experience.contentType}</span>
        <div className="space-y-1.5">
          <span className="block h-2 w-11/12 rounded bg-[var(--text-heading)]" />
          <span className="block h-2 w-2/3 rounded bg-[var(--accent-sky)]/65" />
          <span className="block h-1.5 w-4/5 rounded bg-[var(--bg-surface-secondary)]" />
        </div>
        <div className="flex items-end justify-between">
          <span className="font-editorial italic text-xl text-[var(--text-heading)]/80">“</span>
          <span className="text-[10px] text-[var(--text-muted)]">1:2:4 Ratio</span>
        </div>
      </div>
    );
  }

  // Notebook default
  return (
    <div
      className={`relative overflow-hidden bg-[var(--bg-canvas)] border border-[var(--border-strong)] p-4 flex flex-col justify-between theme-smooth ${className}`}
      style={{
        backgroundImage: 'repeating-linear-gradient(to bottom, transparent 0px, transparent 19px, var(--grid-line) 20px)',
      }}
      aria-hidden="true"
    >
      <div className="flex items-center justify-between text-[10px] font-mono text-[var(--text-muted)]">
        <span>{experience.contentType}</span>
        <span className="text-[var(--accent-primary)]">Notes</span>
      </div>
      <div className="flex items-end gap-1 h-8">
        {[28, 56, 40, 82, 60, 90, 44, 68, 38, 62].map((h, i) => (
          <span
            key={i}
            className="flex-1 rounded-full"
            style={{ height: `${h}%`, backgroundColor: i < 5 ? 'var(--accent-primary)' : 'var(--accent-highlight)' }}
          />
        ))}
      </div>
      <span className="text-[10px] text-[var(--text-muted)]">{experience.durationLabel} audio briefing</span>
    </div>
  );
}
