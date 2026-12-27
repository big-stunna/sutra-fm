import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { motion } from 'framer-motion';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'navy';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps
  extends Omit<
    ButtonHTMLAttributes<HTMLButtonElement>,
    'onDrag' | 'onDragStart' | 'onDragEnd' | 'onAnimationStart'
  > {
  variant?: ButtonVariant;
  size?: ButtonSize;
  children: ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--accent-primary)] text-white dark:text-[#0B1220] hover:opacity-95 shadow-[0_6px_18px_-6px_rgba(52,120,246,0.45)] border border-transparent',
  secondary:
    'bg-[var(--bg-surface)] text-[var(--text-heading)] hover:bg-[var(--bg-surface-secondary)] border border-[var(--border-strong)]',
  ghost:
    'bg-transparent text-[var(--text-heading)] hover:bg-[var(--bg-surface-secondary)] border border-transparent',
  navy:
    'bg-[#17345F] text-white dark:bg-[#F1F6FF] dark:text-[#0B1220] hover:opacity-92 border border-transparent',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-2 text-[13px] rounded-lg gap-1.5',
  md: 'px-5 py-2.5 text-sm rounded-xl gap-2',
  lg: 'px-6 py-3.5 text-[15px] rounded-xl gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  children,
  fullWidth = false,
  className = '',
  disabled,
  ...props
}: ButtonProps) {
  return (
    <motion.button
      whileHover={disabled ? undefined : { y: -1.5 }}
      whileTap={disabled ? undefined : { scale: 0.982 }}
      transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
      disabled={disabled}
      className={[
        'inline-flex items-center justify-center font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed',
        variantClasses[variant],
        sizeClasses[size],
        fullWidth ? 'w-full' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      {...props}
    >
      {children}
    </motion.button>
  );
}
