'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LoadState, WorkspacePage, panel, secondary } from '@/components/ui/WorkspacePage';
import { apiClient, apiError } from '@/lib/api';
import { useApiResource } from '@/lib/useApiResource';

interface Notice { id: string; title: string; message: string; isRead: boolean; createdAt: string; link?: string }

export default function NotificationsPage() {
  const notices = useApiResource<Notice[]>('/notifications');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function mark(id?: string) {
    setBusy(true);
    setError('');
    try {
      await apiClient.patch(id ? `/notifications/${encodeURIComponent(id)}/read` : '/notifications/read-all');
      notices.retry();
    } catch (cause) {
      setError(apiError(cause, 'Notifications could not be updated.'));
    } finally { setBusy(false); }
  }
  return <WorkspacePage title="Notifications" subtitle="Payment confirmations and updates from the projects you follow."
    action={notices.status === 'ready' && notices.data.some((notice) => !notice.isRead) &&
      <button type="button" disabled={busy} onClick={() => void mark()} className={secondary}>Mark all read</button>}>
    {error && <p role="alert" className="text-rose-200">{error}</p>}
    {notices.status !== 'ready' ? <LoadState error={notices.status === 'error' ? notices.error : undefined} retry={notices.retry} />
      : notices.data.length === 0 ? <p className={panel}>You’re all caught up.</p>
        : <ul className="space-y-3">{notices.data.map((notice) => <li key={notice.id} className={`${panel} space-y-2`}>
          <h2 className="font-semibold">{notice.title} {!notice.isRead && <span className="text-sm text-emerald-300">· Unread</span>}</h2>
          <p className="text-sm text-slate-300">{notice.message}</p>
          <p className="text-xs text-slate-400">{new Date(notice.createdAt).toLocaleDateString('en-IN')}</p>
          <div className="flex flex-wrap gap-4 text-sm">
            {notice.link && /^\/(track|projects)\/[^/]+$/.test(notice.link) && <Link href={notice.link} className="text-emerald-300 underline">View details</Link>}
            {!notice.isRead && <button type="button" disabled={busy} onClick={() => void mark(notice.id)} className="text-emerald-300 underline disabled:opacity-50">Mark read</button>}
          </div>
        </li>)}</ul>}
  </WorkspacePage>;
}
