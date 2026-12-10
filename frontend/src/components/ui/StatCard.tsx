import React from 'react';
import { LucideIcon } from 'lucide-react';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  trend?: string;
  className?: string;
}

export default function StatCard({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  className = '',
}: StatCardProps) {
  return (
    <div className={`panel ${className}`}>
      <div className="mb-4 flex items-center justify-between gap-2 text-muted">
        <span className="text-sm font-semibold">{title}</span>
        <div className="grid size-8 shrink-0 place-items-center rounded-lg bg-surface text-accent">
          <Icon className="size-4" aria-hidden />
        </div>
      </div>
      <div className="display-title text-3xl tabular-nums xl:text-4xl">{value}</div>
      {(subtitle || trend) && (
        <div className="text-xs text-muted mt-2 flex items-center gap-1.5">
          {trend && <span className="text-accent font-semibold">{trend}</span>}
          {subtitle && <span>{subtitle}</span>}
        </div>
      )}
    </div>
  );
}
