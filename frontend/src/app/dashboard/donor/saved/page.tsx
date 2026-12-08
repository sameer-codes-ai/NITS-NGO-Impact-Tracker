'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LoadState, WorkspacePage, panel, secondary } from '@/components/ui/WorkspacePage';
import { apiClient, apiError } from '@/lib/api';
import { useApiResource } from '@/lib/useApiResource';
import type { Project } from '@/types';

export default function SavedProjectsPage() {
  const saved = useApiResource<Project[]>('/projects/saved/mine');
  const [removing, setRemoving] = useState<string>();
  const [error, setError] = useState('');

  async function remove(id: string) {
    setRemoving(id);
    setError('');
    try {
      await apiClient.delete(`/projects/${encodeURIComponent(id)}/save`);
      saved.retry();
    } catch (cause) {
      setError(apiError(cause, 'The project could not be removed.'));
    } finally { setRemoving(undefined); }
  }
  return <WorkspacePage title="Saved projects" subtitle="Return to projects you’re following.">
    {error && <p role="alert" className="text-rose-200">{error}</p>}
    {saved.status !== 'ready' ? <LoadState error={saved.status === 'error' ? saved.error : undefined} retry={saved.retry} />
      : saved.data.length === 0 ? <p className={panel}>No saved projects yet. <Link href="/projects" className="text-emerald-300 underline">Browse projects</Link>.</p>
        : <ul className="grid gap-3 sm:grid-cols-2">{saved.data.map((project) => <li key={project.id} className={`${panel} space-y-3`}>
          <Link href={`/projects/${project.slug}`} className="font-semibold text-emerald-300 underline">{project.title}</Link>
          <p className="text-sm text-slate-300">{project.ngo?.name}</p>
          <button type="button" disabled={Boolean(removing)} className={secondary} onClick={() => void remove(project.id)}>{removing === project.id ? 'Removing…' : 'Remove'}</button>
        </li>)}</ul>}
  </WorkspacePage>;
}
