'use client';

import { LoadState, WorkspacePage, panel } from '@/components/ui/WorkspacePage';
import { useApiResource } from '@/lib/useApiResource';
import { formatINR } from '@/lib/money';
import type { CheckoutReceipt } from '@/types';

interface Contribution extends CheckoutReceipt {
  ngo: { name: string };
  createdAt: string;
  allocations: { id: string; amount: string; project: { title: string }; fundingCategory: { name: string } }[];
}

export default function NgoDonationsPage() {
  const list = useApiResource<Contribution[]>('/donations/managed');
  return <WorkspacePage title="Contributions" subtitle="See the latest confirmed donations and the categories they support.">
    {list.status !== 'ready' ? <LoadState error={list.status === 'error' ? list.error : undefined} retry={list.retry} />
      : list.data.length === 0 ? <p className={panel}>There are no confirmed contributions for your organization yet.</p>
        : <ul className="space-y-3">{list.data.map((donation) => <li key={donation.id} className={`${panel} space-y-2`}>
          <p className="font-semibold">{formatINR(donation.totalAmount)} · {donation.ngo.name}</p>
          <p className="break-all text-sm text-slate-300">{donation.receiptNumber} · {new Date(donation.createdAt).toLocaleDateString('en-IN')}</p>
          <ul>{donation.allocations.map((row) => <li key={row.id} className="text-sm text-slate-300">{row.project.title} · {row.fundingCategory.name} · {formatINR(row.amount)}</li>)}</ul>
        </li>)}</ul>}
  </WorkspacePage>;
}
