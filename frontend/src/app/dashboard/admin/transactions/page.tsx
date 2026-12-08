'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { LoadState, WorkspacePage, field, panel, primary, secondary } from '@/components/ui/WorkspacePage';
import { apiClient, apiError } from '@/lib/api';
import { useApiResource } from '@/lib/useApiResource';
import { formatINR } from '@/lib/money';
import type { CheckoutReceipt, PaymentMethod } from '@/types';

interface Transaction extends CheckoutReceipt { ngo: { name: string }; paymentMethod?: PaymentMethod; createdAt: string }
type Outcome = 'SUCCESS' | 'FAILED' | 'REFUNDED';

export default function TransactionsPage() {
  const [view, setView] = useState<'pending' | 'managed'>('pending');
  const resource = useApiResource<Transaction[]>(`/donations/${view}`);
  const [review, setReview] = useState<{ row: Transaction; status: Outcome }>();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string }>();

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!review || busy) return;
    setBusy(true);
    setMessage(undefined);
    const data = new FormData(event.currentTarget);
    try {
      await apiClient.patch(`/donations/${review.row.id}/settlement`, {
        status: review.status,
        paymentRef: review.status === 'SUCCESS' ? data.get('reference') : undefined,
        receivedAmount: review.status === 'SUCCESS' ? Number(data.get('amount')) : undefined,
      });
      setMessage({ error: false, text: 'Transaction status updated.' });
      setReview(undefined);
      resource.retry();
    } catch (cause) {
      setMessage({ error: true, text: apiError(cause, 'Transaction status could not be updated.') });
    } finally { setBusy(false); }
  }

  return <WorkspacePage title="Transactions" subtitle="Reconcile external payments before they enter the contribution ledger."
    action={<Link className={primary} href="/dashboard/admin/transactions/offline">Record offline payment</Link>}>
    <div className="flex flex-wrap gap-2" aria-label="Transaction status">
      <button type="button" className={view === 'pending' ? primary : secondary} aria-pressed={view === 'pending'} onClick={() => { setView('pending'); setReview(undefined); }}>Pending requests</button>
      <button type="button" className={view === 'managed' ? primary : secondary} aria-pressed={view === 'managed'} onClick={() => { setView('managed'); setReview(undefined); }}>Confirmed contributions</button>
    </div>
    {message && <p role={message.error ? 'alert' : 'status'} className={message.error ? 'text-rose-200' : 'text-emerald-200'}>{message.text}</p>}
    {review && <form key={`${review.row.id}-${review.status}`} className={`${panel} space-y-3`} onSubmit={submit}>
      <h2 className="font-semibold">{review.status === 'SUCCESS' ? 'Confirm received payment' : review.status === 'REFUNDED' ? 'Record completed refund' : 'Close unpaid request'}</h2>
      <p className="text-sm text-slate-300">{review.row.ngo.name} · {formatINR(review.row.totalAmount)} · {review.row.receiptNumber}</p>
      {review.status === 'SUCCESS' && <>
        <label className="grid max-w-lg gap-1 text-sm">Bank transaction or cash receipt reference<input name="reference" className={field} required maxLength={128} /></label>
        <label className="grid max-w-lg gap-1 text-sm">Amount received (INR)<input name="amount" type="number" inputMode="decimal" min="1" step="0.01" className={field} required /></label>
      </>}
      <label className="flex items-start gap-2 text-sm"><input type="checkbox" required className="mt-1" />{review.status === 'SUCCESS' ? 'I checked the amount and verified the external payment.' : review.status === 'REFUNDED' ? 'I verified that the refund was completed outside ImpactTrack.' : 'I verified that this request has no settled payment.'}</label>
      <div className="flex gap-2"><button className={primary} disabled={busy}>{busy ? 'Saving…' : 'Confirm change'}</button><button type="button" className={secondary} disabled={busy} onClick={() => setReview(undefined)}>Cancel</button></div>
    </form>}
    {resource.status !== 'ready' ? <LoadState error={resource.status === 'error' ? resource.error : undefined} retry={resource.retry} />
      : resource.data.length === 0 ? <p className={panel}>No transactions to show.</p> : <ul className="space-y-3">{resource.data.map((row) => <li key={row.id} className={`${panel} flex flex-wrap items-center justify-between gap-3`}>
        <div>
          <p className="font-medium">{row.ngo.name} · {formatINR(row.totalAmount)}</p>
          <Link href={`/track/${row.receiptNumber}`} className="break-all text-sm text-emerald-300 underline">{row.receiptNumber}</Link>
          <p className="text-sm text-slate-300">{new Date(row.createdAt).toLocaleDateString('en-IN')}{row.paymentMethod && ` · ${row.paymentMethod.replaceAll('_', ' ')}`}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {view === 'pending' ? <>
            <button type="button" className={primary} disabled={busy} onClick={() => setReview({ row, status: 'SUCCESS' })}>Reconcile payment</button>
            <button type="button" className={secondary} disabled={busy} onClick={() => setReview({ row, status: 'FAILED' })}>Close request</button>
          </> : <button type="button" className={secondary} disabled={busy} onClick={() => setReview({ row, status: 'REFUNDED' })}>Record refund</button>}
        </div>
      </li>)}</ul>}
  </WorkspacePage>;
}
