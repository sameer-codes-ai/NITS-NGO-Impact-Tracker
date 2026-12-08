'use client';

import { useState, type ReactNode } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { HeartHandshake, Menu, X } from 'lucide-react';
import { useAuth } from '@/lib/useAuth';
import type { UserRole } from '@/types';

const workspaces = {
  donor: {
    label: 'Donor',
    roles: ['DONOR', 'ADMIN', 'SUPER_ADMIN'] as UserRole[],
    links: [
      ['Overview', '/dashboard/donor'], ['Donations', '/dashboard/donor/donations'],
      ['Impact', '/dashboard/donor/impact'],
      ['Saved projects', '/dashboard/donor/saved'], ['Notifications', '/dashboard/donor/notifications'],
      ['Profile', '/dashboard/donor/profile'], ['Explore projects', '/projects'],
    ],
  },
  ngo: {
    label: 'NGO Workspace',
    roles: ['NGO_ADMIN', 'ADMIN', 'SUPER_ADMIN'] as UserRole[],
    links: [
      ['Overview', '/dashboard/ngo'], ['Projects', '/dashboard/ngo/projects'],
      ['Contributions', '/dashboard/ngo/donations'], ['Analytics', '/dashboard/ngo/analytics'], ['Organization', '/dashboard/ngo/profile'],
    ],
  },
  admin: {
    label: 'Platform Admin',
    roles: ['ADMIN', 'SUPER_ADMIN'] as UserRole[],
    links: [
      ['Overview', '/dashboard/admin'], ['NGO verification', '/dashboard/admin/ngos'],
      ['Project approvals', '/dashboard/admin/projects'], ['Expense review', '/dashboard/admin/expenses'],
      ['Transactions', '/dashboard/admin/transactions'], ['Users', '/dashboard/admin/users'],
      ['Ledger report', '/dashboard/admin/reports'], ['Audit logs', '/dashboard/admin/audit-logs'],
    ],
  },
};

export function WorkspaceShell({ kind, children }: { kind: keyof typeof workspaces; children: ReactNode }) {
  const workspace = workspaces[kind];
  const { user, loading, authorized, error, logout } = useAuth({ requiredRoles: workspace.roles });
  const path = usePathname();
  const [open, setOpen] = useState(false);
  if (error) return <main className="mx-auto max-w-xl p-8"><p role="alert">{error}</p></main>;
  if (loading || !authorized) return <main className="mx-auto max-w-xl p-8" role="status">Checking workspace access…</main>;
  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <a href="#workspace-content" className="sr-only focus:not-sr-only focus:absolute focus:z-60 focus:bg-slate-900 focus:p-3">Skip to content</a>
      <aside className="border-b border-slate-800 bg-slate-900 md:w-56 md:shrink-0 md:border-r md:border-b-0">
        <div className="flex items-center justify-between gap-4 px-5 py-4">
          <div>
            <Link href="/" className="flex items-center gap-2 font-semibold"><HeartHandshake aria-hidden className="size-5 text-emerald-300" /> ImpactTrack</Link>
            <p className="mt-1 text-sm text-slate-300">{workspace.label}</p>
          </div>
          <button type="button" aria-expanded={open} aria-controls="workspace-nav" aria-label={open ? 'Close navigation' : 'Open navigation'} className="rounded-md p-2 md:hidden" onClick={() => setOpen(!open)}>
            {open ? <X aria-hidden /> : <Menu aria-hidden />}
          </button>
        </div>
        <div id="workspace-nav" className={`${open ? 'block' : 'hidden'} px-3 pb-4 md:block`}>
          <nav aria-label={workspace.label} className="space-y-1">
            {workspace.links.map(([label, href]) => (
              <Link key={href} href={href} aria-current={path === href ? 'page' : undefined} onClick={() => setOpen(false)}
                className={`block rounded-md px-3 py-2 text-sm ${path === href ? 'bg-emerald-400/15 font-semibold text-emerald-200' : 'text-slate-300 hover:bg-slate-800'}`}>
                {label}
              </Link>
            ))}
          </nav>
          <div className="mt-5 border-t border-slate-800 px-3 pt-4 text-sm">
            <p className="truncate text-slate-300">{user?.name}</p>
            <button type="button" onClick={logout} className="mt-2 text-emerald-300 underline">Sign out</button>
          </div>
        </div>
      </aside>
      <main id="workspace-content" className="min-w-0 flex-1">{children}</main>
    </div>
  );
}
