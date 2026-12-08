'use client';

import Link from 'next/link';
import { LoadState, WorkspacePage, panel } from '@/components/ui/WorkspacePage';
import { formatINR, toPaise } from '@/lib/money';
import { useApiResource } from '@/lib/useApiResource';
import type { Project } from '@/types';

export default function NgoAnalytics() {
  const resource = useApiResource<Project[]>('/projects/mine');
  const projects = resource.status === 'ready' ? resource.data : [];
  const totals = projects.reduce((sum, project) => ({
    raised: sum.raised + toPaise(project.amountRaised),
    spent: sum.spent + toPaise(project.amountUtilized ?? 0),
    active: sum.active + Number(project.status === 'ACTIVE'),
  }), { raised: 0, spent: 0, active: 0 });
  return <WorkspacePage title="Project analytics" subtitle="Compare confirmed funding and verified spending across your organization’s projects.">
    {resource.status !== 'ready' ? <LoadState error={resource.status === 'error' ? resource.error : undefined} retry={resource.retry} />
      : !projects.length ? <p className={panel}>Add a project to begin tracking your organization’s funding.</p> : <>
        <dl className="grid gap-3 sm:grid-cols-3">
          {[['Confirmed funding', formatINR(totals.raised / 100)], ['Verified spending', formatINR(totals.spent / 100)], ['Active projects', totals.active]].map(([label, value]) =>
            <div className={panel} key={label}><dt className="text-sm text-slate-300">{label}</dt><dd className="mt-2 text-xl font-semibold">{value}</dd></div>)}
        </dl>
        <ul className={`${panel} divide-y divide-slate-800`}>
          {projects.map((project) => <li key={project.id} className="py-4">
            <Link href={`/dashboard/ngo/projects/${project.id}`} className="font-medium text-emerald-300 underline">{project.title}</Link>
            <p className="mt-1 text-sm text-slate-300">{formatINR(project.amountRaised)} raised · {formatINR(project.amountUtilized ?? 0)} spent</p>
          </li>)}
        </ul>
      </>}
  </WorkspacePage>;
}
