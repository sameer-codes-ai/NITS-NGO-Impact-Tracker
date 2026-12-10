'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import { LoadState, WorkspacePage, panel, secondary } from '@/components/ui/WorkspacePage';
import { ProjectCard } from '@/components/ProjectBrowser';
import { useApiResource } from '@/lib/useApiResource';
import type { Cause, Project } from '@/types';

export default function CausePage() {
  const { slug } = useParams<{ slug: string }>();
  const cause = useApiResource<Cause & { projects: Project[] }>(`/causes/${encodeURIComponent(slug)}`);
  return <WorkspacePage title={cause.status === 'ready' ? cause.data.name : 'Cause'} subtitle={cause.status === 'ready' ? cause.data.description : undefined} action={<Link href="/causes" className={secondary}><ArrowLeft className="size-4" aria-hidden /> All causes</Link>}>
    {cause.status !== 'ready' ? <LoadState error={cause.status === 'error' ? cause.error : undefined} retry={cause.retry} />
      : !cause.data.projects.length ? <p className={panel}>There are no active projects in this cause yet.</p>
        : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{cause.data.projects.map((project) => <ProjectCard key={project.id} project={project} />)}</div>}
  </WorkspacePage>;
}
