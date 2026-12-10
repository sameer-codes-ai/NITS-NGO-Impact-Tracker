import type { ReactNode } from 'react';
import { CircleAlert, RefreshCw } from 'lucide-react';

export const panel = 'panel';
export const field = 'field';
export const primary = 'button button-primary';
export const secondary = 'button button-secondary';

export function WorkspacePage({ title, subtitle, action, children }: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return <section className="site-width space-y-7 py-9 sm:py-12">
    <header className="workspace-heading flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="display-title text-4xl leading-none sm:text-5xl">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl text-sm leading-relaxed text-muted sm:text-base">{subtitle}</p>}
      </div>
      {action}
    </header>
    {children}
  </section>;
}

export function LoadState({ error, retry }: { error?: string; retry?: () => void }) {
  if (!error) return <div role="status" className={`${panel} space-y-3`}>
    <span className="sr-only">Loading…</span>
    <div aria-hidden className="skeleton h-5 w-2/5" />
    <div aria-hidden className="skeleton h-3 w-3/5" />
    <div aria-hidden className="skeleton h-3 w-1/3" />
  </div>;
  return <div className={`${panel} flex flex-wrap items-center gap-4`}>
    <CircleAlert className="size-5 shrink-0 text-danger" aria-hidden />
    <p role="alert" className="min-w-0 flex-1 text-sm text-danger">{error}</p>
    {retry && <button type="button" onClick={retry} className={secondary}><RefreshCw className="size-4" aria-hidden /> Try again</button>}
  </div>;
}
