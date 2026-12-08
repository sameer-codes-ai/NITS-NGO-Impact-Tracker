'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { LoadState, WorkspacePage, panel } from '@/components/ui/WorkspacePage';
import { useApiResource } from '@/lib/useApiResource';
import { formatINR } from '@/lib/money';
import type { Cause, Project } from '@/types';

export default function CausePage() {
  const { slug } = useParams<{ slug: string }>();
  const cause = useApiResource<Cause & { projects: Project[] }>(`/causes/${encodeURIComponent(slug)}`);
  return <WorkspacePage title={cause.status === 'ready' ? cause.data.name : 'Cause'} subtitle={cause.status === 'ready' ? cause.data.description : undefined}>
    {cause.status !== 'ready' ? <LoadState error={cause.status === 'error' ? cause.error : undefined} retry={cause.retry} />
      : !cause.data.projects.length ? <p className={panel}>There are no active projects in this cause yet.</p>
        : <ul className="grid gap-4 sm:grid-cols-2">{cause.data.projects.map((project) => <li key={project.id} className={`${panel} space-y-2`}>
          <h2><Link href={`/projects/${project.slug}`} className="font-semibold text-emerald-300 underline">{project.title}</Link></h2>
          <p className="text-sm text-slate-300">{project.location} · {formatINR(project.amountRaised)} raised</p>
        </li>)}</ul>}
  </WorkspacePage>;
}
