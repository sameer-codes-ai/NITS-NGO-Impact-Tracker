'use client';

import { useState } from 'react';
import { LoadState, WorkspacePage, panel, secondary } from '@/components/ui/WorkspacePage';
import { useApiResource } from '@/lib/useApiResource';
import type { UserRole } from '@/types';

interface Account { id: string; name: string; email: string; role: UserRole; createdAt: string }

export default function UsersPage() {
  const [page, setPage] = useState(1);
  const accounts = useApiResource<{ data: Account[]; meta: { totalPages: number } }>(`/admin/users?page=${page}&limit=25`);
  return <WorkspacePage title="Users" subtitle="Review registered accounts and their assigned platform roles.">
    {accounts.status !== 'ready' ? <LoadState error={accounts.status === 'error' ? accounts.error : undefined} retry={accounts.retry} />
      : <>
        {accounts.data.data.length === 0 ? <p className={panel}>No users found.</p> : <ul className={`${panel} divide-y divide-slate-800`}>
          {accounts.data.data.map((account) => <li key={account.id} className="flex flex-wrap justify-between gap-2 py-3">
            <div><p className="font-medium">{account.name}</p><p className="break-all text-sm text-slate-300">{account.email}</p></div>
            <p className="text-sm text-slate-300">{account.role.replaceAll('_', ' ')}</p>
          </li>)}
        </ul>}
        <nav aria-label="Users pagination" className="flex items-center gap-3 text-sm">
          <button className={secondary} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
          <span>Page {page}</span>
          <button className={secondary} disabled={page >= accounts.data.meta.totalPages} onClick={() => setPage(page + 1)}>Next</button>
        </nav>
      </>}
  </WorkspacePage>;
}
