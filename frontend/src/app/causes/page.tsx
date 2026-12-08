'use client';

import Link from 'next/link';
import { LoadState, WorkspacePage, panel } from '@/components/ui/WorkspacePage';
import { useApiResource } from '@/lib/useApiResource';
import type { Cause } from '@/types';

export default function CausesPage() {
  const causes = useApiResource<Cause[]>('/causes');
  return <WorkspacePage title="Explore causes" subtitle="Find projects working on issues you care about.">
    {causes.status !== 'ready' ? <LoadState error={causes.status === 'error' ? causes.error : undefined} retry={causes.retry} />
      : !causes.data.length ? <p className={panel}>No causes are listed yet.</p>
      : <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{causes.data.map((cause) => <li className={`${panel} space-y-2`} key={cause.id}>
        <h2 className="font-semibold">{cause.name}</h2>
        <p className="text-sm text-slate-300">{cause.description}</p>
        <Link href={`/causes/${cause.slug}`} className="text-sm text-emerald-300 underline">Explore projects</Link>
      </li>)}</ul>}
  </WorkspacePage>;
}
