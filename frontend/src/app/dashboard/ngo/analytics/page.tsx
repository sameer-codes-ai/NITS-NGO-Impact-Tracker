'use client';

import Link from 'next/link';
import { ArrowUpRight, BookOpenCheck, FolderKanban, WalletCards } from 'lucide-react';
import { LoadState, WorkspacePage, panel } from '@/components/ui/WorkspacePage';
import StatCard from '@/components/ui/StatCard';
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
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard title="Confirmed funding" value={formatINR(totals.raised / 100)} icon={WalletCards} className="bg-accent-soft" />
          <StatCard title="Verified spending" value={formatINR(totals.spent / 100)} icon={BookOpenCheck} />
          <StatCard title="Active projects" value={totals.active} icon={FolderKanban} />
        </div>
        <section className={panel}>
          <h2 className="font-semibold">Verified spending by project</h2>
          <ul className="mt-2 divide-y divide-frame">
            {projects.map((project) => {
              const raised = toPaise(project.amountRaised);
              const spent = toPaise(project.amountUtilized ?? 0);
              const percentSpent = raised > 0 ? Math.min(100, Math.max(0, Math.round(spent / raised * 100))) : 0;
              return <li key={project.id} className="space-y-2.5 py-4">
                <Link href={`/dashboard/ngo/projects/${encodeURIComponent(project.id)}`} className="flex items-center justify-between gap-2 font-medium text-accent hover:underline">{project.title}<ArrowUpRight aria-hidden className="size-4 shrink-0" /></Link>
                <progress max={100} value={percentSpent} className="impact-progress" aria-label={`Share of confirmed funding spent for ${project.title}`} />
                <p className="text-sm text-muted">{formatINR(spent / 100)} verified spending of {formatINR(raised / 100)} confirmed</p>
              </li>;
            })}
          </ul>
        </section>
      </>}
  </WorkspacePage>;
}
