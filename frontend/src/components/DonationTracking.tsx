'use client';

import Link from 'next/link';
import { useParams } from 'next/navigation';
import { Check, Clock } from 'lucide-react';
import { WorkspacePage, LoadState, panel, secondary } from '@/components/ui/WorkspacePage';
import { useApiResource } from '@/lib/useApiResource';
import { formatINR } from '@/lib/money';
import type { Donation } from '@/types';
import { EvidenceAttachment } from '@/components/EvidenceAttachment';
import Badge from '@/components/ui/Badge';

export default function DonationTracking({ owned = false }: { owned?: boolean }) {
  const { trackingNumber } = useParams<{ trackingNumber: string }>();
  const olderReceipt = !/^IMP-(?:\d{4}-)?[A-F0-9]{32}$/.test(trackingNumber);
  const endpoint = owned || olderReceipt ? 'my-donations' : 'track';
  const result = useApiResource<Donation & { requiresReview?: boolean }>(`/donations/${endpoint}/${encodeURIComponent(trackingNumber)}`);
  const back = <Link className={secondary} href={owned ? '/dashboard/donor/donations' : '/track'}>{owned ? 'All donations' : 'Search tracking IDs'}</Link>;
  if (result.status !== 'ready') return <WorkspacePage title="Donation tracking" action={back}>
    <LoadState error={result.status === 'error' ? result.error : undefined} retry={result.retry} />
    {olderReceipt && result.status === 'error' && <Link className={secondary} href={`/login?next=${encodeURIComponent(`/track/${trackingNumber}`)}`}>Sign in to view this receipt</Link>}
  </WorkspacePage>;

  const donation = result.data;
  const confirmed = donation.status === 'SUCCESS' && !donation.requiresReview;
  const eventTypes = new Set(donation.events?.map((event) => event.eventType));
  const projects = [...new Map(donation.allocations.flatMap(({ project }) => project ? [[project.id, project] as const] : [])).values()];
  const hasEvidence = confirmed && projects.some((project) => project.expenses?.some((expense) => expense.evidence?.length));
  const steps = [
    { title: 'Contribution recorded', done: true },
    { title: 'External payment confirmed', done: confirmed && eventTypes.has('PAYMENT_RECORDED') },
    { title: 'Funds allocated', done: confirmed && eventTypes.has('FUNDS_ALLOCATED') },
    { title: 'Evidence published', done: hasEvidence },
    { title: 'Expense verified in a supported category', done: confirmed && eventTypes.has('EXPENSE_VERIFIED') },
  ];
  const status = donation.requiresReview ? 'Historical payment awaiting verification'
    : { SUCCESS: 'Confirmed', PENDING: 'Awaiting payment', FAILED: 'Closed without payment', REFUNDED: 'Refunded' }[donation.status ?? 'PENDING'];

  return <WorkspacePage title="Donation tracking" subtitle={donation.ngo?.name} action={back}>
    <header className={`${panel} flex flex-wrap items-center justify-between gap-4 bg-accent-soft`}>
      <div><Badge variant={confirmed ? 'success' : 'neutral'}>{status}</Badge><p className="mt-2 break-all font-mono text-sm text-muted">{donation.receiptNumber}</p></div>
      <p className="display-title text-4xl">{formatINR(donation.totalAmount)}</p>
    </header>
    <section className={`${panel} space-y-4`}>
      <h2 className="font-semibold">Contribution timeline</h2>
      <ol className="divide-y divide-frame">
        {steps.map(({ title, done }) => <li key={title} className="flex items-center gap-3 py-3 text-sm">
          <span className={`grid size-8 shrink-0 place-items-center rounded-full ${done ? 'bg-accent-soft text-accent' : 'bg-subtle text-muted'}`}>
            {done ? <Check className="size-4" aria-hidden /> : <Clock className="size-4" aria-hidden />}
          </span>
          <span>{title}</span>
          <span className="ml-auto shrink-0 text-xs font-medium text-muted">{done ? 'Complete' : donation.status === 'FAILED' || donation.status === 'REFUNDED' ? 'Closed' : 'Pending'}</span>
        </li>)}
      </ol>
    </section>
    <section className={`${panel} space-y-3`}>
      <h2 className="font-semibold">{confirmed ? 'Your allocations' : 'Requested allocations'}</h2>
      <ul className="divide-y divide-frame">
        {donation.allocations.map((allocation) => <li className="flex flex-wrap justify-between gap-2 py-3 text-sm" key={allocation.id}>
          <span>{allocation.project?.title ?? 'Project'} · {allocation.fundingCategory?.name ?? 'Funding category'}</span>
          <span>{formatINR(allocation.amount)}</span>
        </li>)}
      </ul>
    </section>
    {confirmed && <section className={`${panel} space-y-4`}>
      <h2 className="font-semibold">Project spending and progress</h2>
      <p className="text-sm text-muted">These updates show project-wide spending and progress. Contributions to a category are pooled.</p>
      {projects.map((project) => <div className="space-y-3 border-t border-frame pt-4" key={project.id}>
        <Link href={`/projects/${project.slug}`} className="font-medium text-accent underline">{project.title}</Link>
        {!project.expenses?.length && <p className="text-sm text-muted">No published verified expenses yet.</p>}
        {project.expenses?.map((expense) => <div key={expense.id} className="space-y-1 text-sm">
          <p>{expense.description} · {formatINR(expense.amount)}</p>
          {expense.evidence?.map((item) => <EvidenceAttachment item={item} key={item.id} />)}
        </div>)}
        {project.milestones?.map((milestone) => <p key={milestone.id} className="text-sm text-muted">{milestone.title} · {milestone.status.replaceAll('_', ' ')}</p>)}
        {project.updates?.slice(0, 2).map((update) => <article key={update.id}><h3 className="text-sm font-medium">{update.title}</h3><p className="text-sm text-muted">{update.content}</p></article>)}
      </div>)}
    </section>}
  </WorkspacePage>;
}
