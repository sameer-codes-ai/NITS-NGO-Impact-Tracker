import React from 'react';
import Link from 'next/link';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon?: LucideIcon;
  emoji?: string;
  title: string;
  description: string;
  actionText?: string;
  actionHref?: string;
  onAction?: () => void;
  className?: string;
}

export default function EmptyState({
  icon: Icon,
  emoji,
  title,
  description,
  actionText,
  actionHref,
  onAction,
  className = '',
}: EmptyStateProps) {
  return (
    <div className={`text-center py-16 px-4 bg-surface/50 border border-frame rounded-2xl ${className}`}>
      {Icon && (
        <div className="w-12 h-12 rounded-2xl bg-subtle/80 border border-frame/60 flex items-center justify-center text-muted mx-auto mb-4">
          <Icon className="w-6 h-6" />
        </div>
      )}
      {emoji && !Icon && (
        <div className="text-4xl mb-4 select-none">{emoji}</div>
      )}
      <h3 className="font-bold text-base text-foreground">{title}</h3>
      <p className="text-xs text-muted max-w-sm mx-auto mt-1 mb-6 leading-relaxed">
        {description}
      </p>
      {actionText && actionHref && (
        <Link
          href={actionHref}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-citrus hover:bg-accent-soft text-foreground text-xs font-bold transition-all shadow-md shadow-emerald-500/20"
        >
          {actionText}
        </Link>
      )}
      {actionText && onAction && !actionHref && (
        <button
          type="button"
          onClick={onAction}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-citrus hover:bg-accent-soft text-foreground text-xs font-bold transition-all shadow-md shadow-emerald-500/20"
        >
          {actionText}
        </button>
      )}
    </div>
  );
}
