'use client';

import Link from 'next/link';
import { ArrowUpRight, BadgeCheck, Building2 } from 'lucide-react';
import { LoadState, WorkspacePage, panel, secondary } from '@/components/ui/WorkspacePage';
import { useApiResource } from '@/lib/useApiResource';
import type { NGO } from '@/types';

export default function NgoDirectoryPage() {
  const ngos = useApiResource<NGO[]>('/ngos');
  return <WorkspacePage title="Verified NGOs" subtitle="Meet the organizations publishing projects and evidence on ImpactTrack."
    action={<Link className={secondary} href="/ngos/register">Register an NGO</Link>}>
    {ngos.status !== 'ready' ? <LoadState error={ngos.status === 'error' ? ngos.error : undefined} retry={ngos.retry} />
      : !ngos.data.length ? <p className={panel}>There are no verified NGOs listed yet.</p>
        : <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{ngos.data.map((ngo) => <li key={ngo.id} className={`${panel} flex flex-col gap-4`}>
          <div className="flex items-center justify-between gap-3"><span className="icon-tile"><Building2 className="size-5" aria-hidden /></span><span className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-accent"><BadgeCheck className="size-3.5" aria-hidden /> Verified</span></div>
          <h2 className="display-title text-3xl">{ngo.name}</h2>
          <p className="line-clamp-4 text-sm leading-relaxed text-muted">{ngo.description}</p>
          <Link href={`/ngos/${encodeURIComponent(ngo.slug)}`} aria-label={`View organization: ${ngo.name}`} className="mt-auto flex items-center justify-between gap-2 border-t border-frame pt-3 text-sm font-semibold text-accent hover:underline">View organization <ArrowUpRight className="size-4" aria-hidden /></Link>
        </li>)}</ul>}
  </WorkspacePage>;
}
