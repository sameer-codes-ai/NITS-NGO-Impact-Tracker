'use client';

import Link from 'next/link';
import { LoadState, WorkspacePage, panel, secondary } from '@/components/ui/WorkspacePage';
import { useApiResource } from '@/lib/useApiResource';
import type { NGO } from '@/types';

export default function NgoDirectoryPage() {
  const ngos = useApiResource<NGO[]>('/ngos');
  return <WorkspacePage title="Verified NGOs" subtitle="Meet the organizations publishing projects and evidence on ImpactTrack."
    action={<Link className={secondary} href="/ngos/register">Register an NGO</Link>}>
    {ngos.status !== 'ready' ? <LoadState error={ngos.status === 'error' ? ngos.error : undefined} retry={ngos.retry} />
      : !ngos.data.length ? <p className={panel}>There are no verified NGOs listed yet.</p>
        : <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{ngos.data.map((ngo) => <li key={ngo.id} className={`${panel} space-y-3`}>
          <h2 className="font-semibold">{ngo.name}</h2>
          <p className="line-clamp-4 text-sm text-slate-300">{ngo.description}</p>
          <Link href={`/ngos/${ngo.slug}`} className="text-sm text-emerald-300 underline">View organization</Link>
        </li>)}</ul>}
  </WorkspacePage>;
}
