'use client';

import Link from 'next/link';
import { LoadState, WorkspacePage, panel, primary } from '@/components/ui/WorkspacePage';
import { useApiResource } from '@/lib/useApiResource';
import type { NGO } from '@/types';

export default function NgoProfilePage() {
  const organizations = useApiResource<NGO[]>('/ngos/mine');
  return <WorkspacePage title="Organization" subtitle="Review your organization’s registration and public listing."
    action={<Link href="/ngos/register" className={primary}>Register an NGO</Link>}>
    {organizations.status !== 'ready' ? <LoadState error={organizations.status === 'error' ? organizations.error : undefined} retry={organizations.retry} />
      : organizations.data.length === 0 ? <p className={panel}>There are no organizations associated with your account.</p>
        : <ul className="space-y-3">{organizations.data.map((ngo) => <li key={ngo.id} className={`${panel} space-y-2`}>
          <h2 className="font-semibold">{ngo.name}</h2>
          <p className="text-sm text-slate-300">Verification: {ngo.verificationStatus}</p>
          <p className="text-sm text-slate-300">{ngo.description}</p>
          <p className="text-sm">{ngo.email}</p>
          {ngo.verificationStatus === 'VERIFIED' && <Link href={`/ngos/${ngo.slug}`} className="text-sm text-emerald-300 underline">View public profile</Link>}
        </li>)}</ul>}
  </WorkspacePage>;
}
