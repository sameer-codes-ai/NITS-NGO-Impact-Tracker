'use client';

import Link from 'next/link';
import { LoadState, WorkspacePage, panel } from '@/components/ui/WorkspacePage';
import { formatINR, toPaise } from '@/lib/money';
import { useApiResource } from '@/lib/useApiResource';
import type { Donation } from '@/types';

export default function DonorImpact() {
  const resource = useApiResource<Donation[]>('/donations/my-donations');
  const funded = new Map<string, { category: string; project: string; slug: string; amount: number }>();
  if (resource.status === 'ready') {
    for (const donation of resource.data) {
      if (donation.status !== 'SUCCESS') continue;
      for (const allocation of donation.allocations) {
        if (!allocation.project || !allocation.fundingCategory) continue;
        const key = allocation.fundingCategory.id;
        const previous = funded.get(key);
        funded.set(key, {
          category: allocation.fundingCategory.name,
          project: allocation.project.title,
          slug: allocation.project.slug,
          amount: (previous?.amount ?? 0) + toPaise(allocation.amount),
        });
      }
    }
  }
  return <WorkspacePage title="Your impact" subtitle="See the budget categories you supported through confirmed donations. Follow each project for reported outcomes.">
    {resource.status !== 'ready' ? <LoadState error={resource.status === 'error' ? resource.error : undefined} retry={resource.retry} />
      : !funded.size ? <p className={panel}>Your confirmed allocations will appear here.</p>
      : <ul className="grid gap-3 lg:grid-cols-2">{Array.from(funded.entries()).map(([key, item]) =>
        <li key={key} className={`${panel} space-y-2`}>
          <h2 className="font-medium">{item.category} · {formatINR(item.amount / 100)}</h2>
          <Link href={`/projects/${item.slug}`} className="text-sm text-emerald-300 underline">{item.project}</Link>
        </li>)}</ul>}
  </WorkspacePage>;
}
