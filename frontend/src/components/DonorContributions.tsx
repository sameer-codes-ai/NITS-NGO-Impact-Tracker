'use client';

import Link from 'next/link';
import { ArrowRight, BookOpenCheck, Clock3, HandHeart, WalletCards } from 'lucide-react';
import { LoadState, WorkspacePage, panel, primary } from '@/components/ui/WorkspacePage';
import Badge from '@/components/ui/Badge';
import { useApiResource } from '@/lib/useApiResource';
import { formatINR, toPaise } from '@/lib/money';
import type { Donation } from '@/types';

const statuses = { SUCCESS: 'Confirmed', PENDING: 'Awaiting payment', FAILED: 'Closed without payment', REFUNDED: 'Refunded' };

export default function DonorContributions({ overview = false }: { overview?: boolean }) {
  const resource = useApiResource<Donation[]>('/donations/my-donations');
  const donations = resource.status === 'ready' ? resource.data : [];
  const confirmed = donations.filter(({ status }) => status === 'SUCCESS');
  const raised = confirmed.reduce((sum, donation) => sum + toPaise(donation.totalAmount), 0);
  const projects = new Set(confirmed.flatMap((donation) =>
    donation.allocations.flatMap((allocation) => allocation.project?.id ? [allocation.project.id] : [])));
  const rows = overview ? donations.slice(0, 5) : donations;
  return (
    <WorkspacePage title={overview ? 'Your giving' : 'Donations'} subtitle="Review your contributions and follow the work they support."
      action={<Link className={primary} href="/projects">Explore projects <ArrowRight className="size-4" aria-hidden /></Link>}>
      {resource.status !== 'ready' ? <LoadState error={resource.status === 'error' ? resource.error : undefined} retry={resource.retry} /> : <>
        {overview && <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {[
            { label: 'Confirmed giving', value: formatINR(raised / 100), icon: WalletCards },
            { label: 'Pending requests', value: donations.filter(({ status }) => status === 'PENDING').length, icon: Clock3 },
            { label: 'Projects supported', value: projects.size, icon: HandHeart },
            { label: 'Confirmed donations', value: confirmed.length, icon: BookOpenCheck },
          ].map(({ label, value, icon: Icon }, index) => <div key={label} className={`${panel} ${index === 0 ? 'bg-accent-soft' : ''}`}>
            <dt className="flex items-center justify-between gap-2 text-sm font-semibold text-muted">{label}<Icon aria-hidden className="size-5 shrink-0 text-accent" /></dt>
            <dd className="display-title mt-4 text-3xl tabular-nums">{value}</dd>
          </div>)}
        </dl>}
        <section className={panel}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">{overview ? 'Recent activity' : 'Contribution history'}</h2>
            {overview && <Link className="text-sm text-accent underline" href="/dashboard/donor/donations">All donations</Link>}
          </div>
          {rows.length === 0 ? <p className="text-sm text-muted">Your contributions and payment requests will appear here.</p> :
            <ul className="divide-y divide-frame">
              {rows.map((donation) => {
                const names = [...new Set(donation.allocations.flatMap((allocation) => allocation.project?.title ? [allocation.project.title] : []))];
                return <li className="flex flex-wrap items-start justify-between gap-3 py-4" key={donation.id}>
                  <div className="min-w-0">
                    <h3 className="font-medium">{names.join(', ') || 'Contribution'}</h3>
                    <p className="mt-1 text-sm text-muted">{donation.ngo?.name} · {new Date(donation.createdAt).toLocaleDateString('en-IN')}</p>
                    {donation.receiptNumber && <Link className="mt-2 inline-block text-sm text-accent underline" href={`/dashboard/donor/donations/${encodeURIComponent(donation.receiptNumber)}`}>View tracking</Link>}
                  </div>
                  <div className="space-y-1"><p className="font-semibold tabular-nums">{formatINR(donation.totalAmount)}</p><Badge variant={donation.status === 'SUCCESS' ? 'success' : donation.status === 'PENDING' ? 'warning' : 'neutral'}>{donation.status ? statuses[donation.status] : 'Status unavailable'}</Badge></div>
                </li>;
              })}
            </ul>}
        </section>
      </>}
    </WorkspacePage>
  );
}
