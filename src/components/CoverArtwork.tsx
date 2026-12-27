import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface CoverArtworkProps {
  src: string;
  alt: string;
  fallbackHue?: string;
  className?: string;
  title?: string;
}

export function CoverArtwork({
  src,
  alt,
  fallbackHue = 'from-[var(--bg-surface-secondary)] to-[var(--accent-highlight)]',
  className = 'w-16 h-16 rounded-xl',
  title,
}: CoverArtworkProps) {
  const [hasError, setHasError] = useState(false);

  if (hasError || !src) {
    return (
      <div
        className={`bg-gradient-to-br ${fallbackHue} border border-[var(--border-strong)] flex flex-col items-center justify-center text-[var(--text-heading)] shrink-0 p-2 text-center theme-smooth ${className}`}
        role="img"
        aria-label={alt}
      >
        <BookOpen className="w-5 h-5 text-[var(--accent-primary)]" aria-hidden="true" />
        {title && <span className="mt-1 text-[10px] font-medium leading-tight line-clamp-2 text-[var(--text-heading)]/80">{title}</span>}
      </div>
    );
  }

  return (
    <div className={`relative overflow-hidden bg-[var(--bg-surface-secondary)] shrink-0 ${className}`}>
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setHasError(true)}
        className="w-full h-full object-cover"
      />
    </div>
  );
}
