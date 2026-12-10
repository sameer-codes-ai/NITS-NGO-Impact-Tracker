import React from 'react';

type BadgeVariant = 'success' | 'warning' | 'error' | 'info' | 'neutral';

interface BadgeProps {
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}

const variantStyles: Record<BadgeVariant, string> = {
  success: 'bg-emerald-500/10 text-accent border-emerald-500/20',
  warning: 'bg-amber-500/10 text-amber-800 border-amber-500/20',
  error: 'bg-rose-500/10 text-danger border-rose-500/20',
  info: 'bg-cyan-500/10 text-accent border-cyan-500/20',
  neutral: 'bg-subtle text-muted border-frame',
};

export default function Badge({ children, variant = 'neutral', className = '' }: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-1 text-xs font-semibold leading-tight ${variantStyles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
