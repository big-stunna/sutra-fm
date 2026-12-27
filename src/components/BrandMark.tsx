interface BrandMarkProps {
  compact?: boolean;
  tone?: 'auto' | 'light';
}

export function BrandMark({ compact = false, tone = 'auto' }: BrandMarkProps) {
  const isForcedLight = tone === 'light';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        width="26"
        height="26"
        viewBox="0 0 28 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <path
          d="M4.5 7.5C4.5 6.39543 5.39543 5.5 6.5 5.5H11C12.6569 5.5 14 6.84315 14 8.5V22.5C14 21.1193 12.8807 20 11.5 20H6.5C5.39543 20 4.5 19.1046 4.5 18V7.5Z"
          stroke={isForcedLight ? '#FFFFFF' : 'var(--text-heading)'}
          strokeWidth="1.75"
          strokeLinejoin="round"
        />
        <path
          d="M17.5 10.5V16.5"
          stroke={isForcedLight ? '#8CC7F2' : 'var(--accent-primary)'}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M21 7.5V19.5"
          stroke={isForcedLight ? '#8CC7F2' : 'var(--accent-sky)'}
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M24.5 11.5V15.5"
          stroke={isForcedLight ? '#FFFFFF' : 'var(--text-heading)'}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeOpacity="0.6"
        />
      </svg>
      {!compact && (
        <span
          className={`font-editorial text-[21px] font-semibold tracking-[-0.02em] leading-none ${
            isForcedLight ? 'text-white' : 'text-[var(--text-heading)]'
          }`}
        >
          Sutra
          <span className={isForcedLight ? 'text-[#8CC7F2]' : 'text-[var(--accent-primary)]'}>
            .fm
          </span>
        </span>
      )}
    </span>
  );
}
