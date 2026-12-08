'use client';

import Link from 'next/link';
import { LoadState, WorkspacePage, panel, primary } from '@/components/ui/WorkspacePage';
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
      action={<Link className={primary} href="/projects">Explore projects</Link>}>
      {resource.status !== 'ready' ? <LoadState error={resource.status === 'error' ? resource.error : undefined} retry={resource.retry} /> : <>
        {overview && <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[
            ['Confirmed giving', formatINR(raised / 100)],
            ['Pending requests', donations.filter(({ status }) => status === 'PENDING').length],
            ['Projects supported', projects.size],
            ['Confirmed donations', confirmed.length],
          ].map(([label, value]) => <div key={label} className={panel}><dt className="text-sm text-slate-300">{label}</dt><dd className="mt-2 text-xl font-semibold">{value}</dd></div>)}
        </dl>}
        <section className={panel}>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">{overview ? 'Recent activity' : 'Contribution history'}</h2>
            {overview && <Link className="text-sm text-emerald-300 underline" href="/dashboard/donor/donations">All donations</Link>}
          </div>
          {rows.length === 0 ? <p className="text-sm text-slate-300">Your contributions and payment requests will appear here.</p> :
            <ul className="divide-y divide-slate-800">
              {rows.map((donation) => {
                const names = [...new Set(donation.allocations.flatMap((allocation) => allocation.project?.title ? [allocation.project.title] : []))];
                return <li className="flex flex-wrap items-start justify-between gap-3 py-4" key={donation.id}>
                  <div className="min-w-0">
                    <h3 className="font-medium">{names.join(', ') || 'Contribution'}</h3>
                    <p className="mt-1 text-sm text-slate-300">{donation.ngo?.name} · {new Date(donation.createdAt).toLocaleDateString('en-IN')}</p>
                    {donation.receiptNumber && <Link className="mt-2 inline-block text-sm text-emerald-300 underline" href={`/dashboard/donor/donations/${encodeURIComponent(donation.receiptNumber)}`}>View tracking</Link>}
                  </div>
                  <div><p className="font-semibold">{formatINR(donation.totalAmount)}</p><p className="text-sm text-slate-300">{donation.status ? statuses[donation.status] : 'Status unavailable'}</p></div>
                </li>;
              })}
            </ul>}
        </section>
      </>}
    </WorkspacePage>
  );
}
