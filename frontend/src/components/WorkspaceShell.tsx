'use client';

import { useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, Bell, Bookmark, Building2, ChartNoAxesCombined, ChevronRight, ClipboardCheck, FileCheck2, Files, FolderKanban, HandHeart, House, LogOut, Menu, ScanLine, UserRound, Users, WalletCards, X } from 'lucide-react';
import { useAuth } from '@/lib/useAuth';
import type { UserRole } from '@/types';
import Brand from './Brand';
import { LoadState } from './ui/WorkspacePage';

const workspaces = {
  donor: {
    label: 'Donor workspace',
    roles: ['DONOR', 'ADMIN', 'SUPER_ADMIN'] as UserRole[],
    links: [
      ['Overview', '/dashboard/donor', House], ['Donations', '/dashboard/donor/donations', WalletCards],
      ['Impact', '/dashboard/donor/impact', HandHeart], ['Saved projects', '/dashboard/donor/saved', Bookmark],
      ['Notifications', '/dashboard/donor/notifications', Bell], ['Profile', '/dashboard/donor/profile', UserRound],
    ] as const,
  },
  ngo: {
    label: 'NGO workspace',
    roles: ['NGO_ADMIN', 'ADMIN', 'SUPER_ADMIN'] as UserRole[],
    links: [
      ['Overview', '/dashboard/ngo', House], ['Projects', '/dashboard/ngo/projects', FolderKanban],
      ['Contributions', '/dashboard/ngo/donations', WalletCards], ['Analytics', '/dashboard/ngo/analytics', ChartNoAxesCombined],
      ['Organization', '/dashboard/ngo/profile', Building2],
    ] as const,
  },
  admin: {
    label: 'Platform admin',
    roles: ['ADMIN', 'SUPER_ADMIN'] as UserRole[],
    links: [
      ['Overview', '/dashboard/admin', House], ['NGO verification', '/dashboard/admin/ngos', Building2],
      ['Project approvals', '/dashboard/admin/projects', ClipboardCheck], ['Expense review', '/dashboard/admin/expenses', FileCheck2],
      ['Transactions', '/dashboard/admin/transactions', WalletCards], ['Users', '/dashboard/admin/users', Users],
      ['Ledger report', '/dashboard/admin/reports', ScanLine], ['Audit logs', '/dashboard/admin/audit-logs', Files],
    ] as const,
  },
};

export function WorkspaceShell({ kind, children }: { kind: keyof typeof workspaces; children: ReactNode }) {
  const workspace = workspaces[kind];
  const { user, loading, authorized, error, logout } = useAuth({ requiredRoles: workspace.roles });
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const current = workspace.links.find(([, href], index) => path === href || (index > 0 && path.startsWith(href + '/')));
  if (error || loading || !authorized) return <main className="mx-auto w-full max-w-xl p-8"><LoadState error={error} /></main>;

  return (
    <div className="min-h-screen md:grid md:grid-cols-[14.5rem_minmax(0,1fr)] xl:grid-cols-[16rem_minmax(0,1fr)]">
      <a href="#workspace-content" className="sr-only focus:not-sr-only focus:absolute focus:z-60 focus:bg-surface focus:p-3">Skip to content</a>
      <aside className="sticky top-0 z-30 border-b border-frame bg-[#eff2e9] md:flex md:h-dvh md:flex-col md:border-r md:border-b-0">
        <div className="flex items-center justify-between gap-3 px-4 py-3 sm:px-5 md:py-6">
          <Brand />
          <button type="button" aria-expanded={open} aria-controls="workspace-nav" aria-label={open ? 'Close navigation' : 'Open navigation'} className="grid size-11 place-items-center rounded-full border border-frame bg-surface md:hidden" onClick={() => setOpen(!open)}>
            {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
          </button>
        </div>
        <div id="workspace-nav" className={`${open ? 'flex' : 'hidden'} max-h-[calc(100dvh-4.25rem)] min-h-0 flex-1 flex-col overflow-y-auto px-3 pb-4 md:flex`}>
          <p className="eyebrow px-3 pt-2 pb-3 text-[10px]">{workspace.label}</p>
          <nav aria-label={workspace.label} className="space-y-1">
            {workspace.links.map(([label, href, Icon]) => (
              <Link key={href} href={href} aria-current={path === href ? 'page' : undefined} onClick={() => setOpen(false)}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${current?.[1] === href ? 'bg-accent text-white shadow-sm' : 'text-muted hover:bg-surface hover:text-foreground'}`}>
                <Icon className="size-[1.0625rem] shrink-0" aria-hidden /> {label}
              </Link>
            ))}
          </nav>
          <div className="mt-auto pt-6">
            <Link href={kind === 'donor' ? '/projects' : '/'} className="mb-3 flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm font-semibold text-accent hover:bg-surface" onClick={() => setOpen(false)}>
              {kind === 'donor' ? 'Explore projects' : 'Public site'} <ArrowUpRight className="size-4" aria-hidden />
            </Link>
            <div className="flex min-w-0 items-center gap-2.5 rounded-2xl border border-frame bg-surface p-2.5">
              <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-full bg-citrus text-sm font-bold">{user?.name.trim().charAt(0).toUpperCase() || 'I'}</span>
              <p title={user?.name} className="min-w-0 flex-1 truncate text-sm font-semibold">{user?.name}</p>
              <button type="button" aria-label="Sign out" title="Sign out" onClick={logout} className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-accent-soft"><LogOut className="size-4" aria-hidden /></button>
            </div>
          </div>
        </div>
      </aside>
      <main id="workspace-content" className="min-w-0">
        <div className="border-b border-frame bg-surface">
          <div className="site-width flex min-h-14 items-center gap-2 text-sm text-muted">
            {workspace.label}<ChevronRight className="size-3.5" aria-hidden /><span className="font-semibold text-foreground">{current?.[0] ?? 'Overview'}</span>
          </div>
        </div>
        {children}
      </main>
    </div>
  );
}
