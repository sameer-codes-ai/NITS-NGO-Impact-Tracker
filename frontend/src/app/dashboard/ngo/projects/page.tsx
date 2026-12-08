'use client';

import { useState } from 'react';
import Link from 'next/link';
import { LoadState, WorkspacePage, panel, primary, secondary } from '@/components/ui/WorkspacePage';
import { useApiResource } from '@/lib/useApiResource';
import { formatINR } from '@/lib/money';
import type { Project, ProjectStatus } from '@/types';

const filters: { label: string; value: ProjectStatus | '' }[] = [
  { label: 'All projects', value: '' }, { label: 'Active', value: 'ACTIVE' },
  { label: 'In review', value: 'PENDING_APPROVAL' }, { label: 'Completed', value: 'COMPLETED' },
];

export default function NgoProjectsPage() {
  const resource = useApiResource<Project[]>('/projects/mine');
  const [filter, setFilter] = useState<ProjectStatus | ''>('');
  const rows = resource.status === 'ready' ? resource.data.filter((project) => !filter || project.status === filter) : [];
  return <WorkspacePage title="Projects" subtitle="Manage your organization’s work and see how each project is funded."
    action={<Link href="/dashboard/ngo/projects/new" className={primary}>New project</Link>}>
    <div className="flex flex-wrap gap-2">
      {filters.map(({ label, value }) => <button type="button" aria-pressed={filter === value} className={filter === value ? primary : secondary} key={value} onClick={() => setFilter(value)}>{label}</button>)}
    </div>
    {resource.status !== 'ready' ? <LoadState error={resource.status === 'error' ? resource.error : undefined} retry={resource.retry} />
      : !rows.length ? <p className={panel}>No projects match this view.</p>
        : <ul className="grid gap-4 xl:grid-cols-2">{rows.map((project) => {
          const progress = Number(project.fundingGoal) > 0 ? Math.round(Number(project.amountRaised) / Number(project.fundingGoal) * 100) : 0;
          return <li key={project.id} className={`${panel} space-y-3`}>
            <p className="text-xs font-medium uppercase text-slate-300">{project.status.replaceAll('_', ' ')}</p>
            <Link href={`/dashboard/ngo/projects/${project.id}`} className="text-lg font-semibold text-emerald-300 underline">{project.title}</Link>
            <p className="text-sm text-slate-300">{project.ngo?.name} · {project.location}</p>
            <p className="text-sm">{formatINR(project.amountRaised)} of {formatINR(project.fundingGoal)}</p>
            <progress aria-label={`Funding progress for ${project.title}`} value={Math.min(100, progress)} max={100} className="h-2 w-full accent-emerald-400" />
          </li>;
        })}</ul>}
  </WorkspacePage>;
}
