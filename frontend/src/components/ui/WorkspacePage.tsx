import type { ReactNode } from 'react';

export const panel = 'rounded-xl border border-frame bg-surface p-5';
export const field = 'rounded-lg border border-slate-700 bg-background px-3 py-2 text-foreground';
export const primary = 'rounded-lg bg-accent px-4 py-2 font-semibold text-background hover:bg-accent-hover disabled:opacity-50';
export const secondary = 'rounded-lg border border-slate-700 px-4 py-2 font-semibold text-foreground hover:bg-frame disabled:opacity-50';

export function WorkspacePage({ title, subtitle, action, children }: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return <section className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-8">
    <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-800 pb-5">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-sm text-muted">{subtitle}</p>}
      </div>
      {action}
    </header>
    {children}
  </section>;
}

export function LoadState({ error, retry }: { error?: string; retry?: () => void }) {
  if (!error) return <p role="status" className={panel}>Loading…</p>;
  return <div className={`${panel} space-y-3`}>
    <p role="alert" className="text-danger">{error}</p>
    {retry && <button type="button" onClick={retry} className={secondary}>Try again</button>}
  </div>;
}
