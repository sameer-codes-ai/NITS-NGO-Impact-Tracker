'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, BadgeCheck, Info } from 'lucide-react';
import { LoadState } from '@/components/ui/WorkspacePage';
import { apiClient, apiError } from '@/lib/api';
import { useAuth } from '@/lib/useAuth';
import { formatINR, toPaise } from '@/lib/money';
import type { CheckoutReceipt, DonationCartItem, PaymentMethod } from '@/types';

const cartKey = 'ngo_impact_cart';
const methodLabels = { BANK_TRANSFER: 'Bank transfer', UPI: 'UPI', CASH: 'Cash', CHEQUE: 'Cheque' };
const control = 'field w-full sm:max-w-xs';
type CheckoutResult = CheckoutReceipt & { ngo: { id: string; name: string; slug: string } };

export default function CheckoutPage() {
  const { user, loading, error: sessionError } = useAuth();
  const [items, setItems] = useState<DonationCartItem[] | null>(null);
  const [method, setMethod] = useState<keyof typeof methodLabels>('BANK_TRANSFER');
  const [anonymous, setAnonymous] = useState(false);
  const [receipts, setReceipts] = useState<CheckoutResult[]>([]);
  const [cartSnapshot, setCartSnapshot] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    const readCart = () => {
      try {
        const snapshot = localStorage.getItem(cartKey);
        const stored: unknown = JSON.parse(snapshot ?? '[]');
        setCartSnapshot(snapshot);
        setItems(Array.isArray(stored) ? stored : []);
      } catch {
        setItems([]);
        setError('Your saved cart could not be read. Open the cart and review its contents.');
      }
    };
    const timer = window.setTimeout(readCart, 0);
    return () => window.clearTimeout(timer);
  }, []);

  const groups = new Map<string, { name: string; items: DonationCartItem[]; amount: number }>();
  for (const item of items ?? []) {
    const group = groups.get(item.ngoId) ?? { name: item.ngoName, items: [], amount: 0 };
    group.items.push(item);
    group.amount += item.allocations.reduce((sum, allocation) => sum + toPaise(allocation.amount), 0);
    groups.set(item.ngoId, group);
  }
  const subtotal = [...groups.values()].reduce((sum, group) => sum + group.amount, 0);
  const exceedsLimits = groups.size > 20 || [...groups.values()].some(({ items }) =>
    items.reduce((count, item) => count + item.allocations.length, 0) > 40);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!user || !items?.length || busy || exceedsLimits) return;
    setBusy(true);
    setError('');
    try {
      const donations = [...groups].map(([ngoId, { items, amount }]) => {
        const allocations = items.flatMap((item) => item.allocations.map((allocation) => ({
          projectId: item.projectId,
          fundingCategoryId: allocation.fundingCategoryId || allocation.allocationCategoryId || '',
          amount: allocation.amount,
        })));
        return {
          ngoId,
          allocations,
          totalAmount: amount / 100,
          paymentMethod: method satisfies PaymentMethod,
          isAnonymous: anonymous,
        };
      });
      const bytes = new TextEncoder().encode(JSON.stringify([user.id, donations]));
      const digest = await crypto.subtle.digest('SHA-256', bytes);
      const fingerprint = Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, '0')).join('');
      const storageKey = `impacttrack_checkout_${fingerprint}`;
      if (localStorage.getItem(cartKey) !== cartSnapshot) {
        setError('Your cart changed in another tab. Reopen checkout from the cart to review it.');
        return;
      }
      const requestId = localStorage.getItem(storageKey) ?? crypto.randomUUID();
      localStorage.setItem(storageKey, requestId);
      const result = await apiClient.post<CheckoutResult[]>('/donations/checkout/batch', { requestId, donations });
      setReceipts(result.data);
      if (localStorage.getItem(cartKey) === cartSnapshot) localStorage.removeItem(cartKey);
      localStorage.removeItem(storageKey);
      window.dispatchEvent(new Event('storage'));
    } catch (cause) {
      setError(apiError(cause, 'The contribution request could not be saved. Retry with the same cart and details.'));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-3xl space-y-6 px-5 py-10 sm:px-8 sm:py-14">
      <Link href="/cart" className="inline-flex items-center gap-2 text-sm font-semibold text-accent hover:underline"><ArrowLeft aria-hidden className="size-4" /> Back to cart</Link>
      <header className="rounded-3xl border border-frame bg-accent-soft p-6 sm:p-8">
        {receipts.length > 0 && <BadgeCheck className="mb-4 size-7 text-accent" aria-hidden />}
        <h1 className="display-title text-4xl sm:text-5xl">{receipts.length ? 'Contribution request saved' : 'Review your contribution'}</h1>
      </header>
      {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-danger">{error}</p>}
      {receipts.length > 0 ? (
        <div className="panel space-y-4">
          <p className="text-muted">Contact each NGO to arrange one payment for the amount shown. Share your request reference with the NGO and keep the payment reference for reconciliation.</p>
          <ul className="divide-y divide-frame">
            {receipts.map((receipt) => (
              <li key={receipt.id} className="flex flex-wrap justify-between gap-2 py-3">
                <div className="min-w-0 space-y-1">
                  <Link className="block text-accent underline" href={`/ngos/${encodeURIComponent(receipt.ngo.slug)}`}>{receipt.ngo.name}</Link>
                  <Link className="block break-all text-sm text-muted underline" href={`/track/${encodeURIComponent(receipt.receiptNumber)}`}>{receipt.receiptNumber}</Link>
                </div>
                <span>{formatINR(receipt.totalAmount)}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : loading || !items ? <LoadState />
        : sessionError ? <p role="alert">{sessionError}</p>
          : !items.length ? <p>Your cart is empty. <Link href="/projects" className="text-accent underline">Explore projects</Link>.</p>
            : (
              <form onSubmit={submit} className="panel space-y-5">
                <ul className="divide-y divide-frame">
                  {[...groups].map(([ngoId, group]) => (
                    <li key={ngoId} className="space-y-1 py-3">
                      <div className="flex justify-between gap-3 font-semibold">
                        <span>{group.name}</span>
                        <span>{formatINR(group.amount / 100)}</span>
                      </div>
                      <ul className="space-y-1 text-sm text-muted">
                        {group.items.map((item) => (
                          <li key={item.projectId} className="flex justify-between gap-3">
                            <span>{item.projectTitle}</span>
                            <span>{formatINR(item.allocations.reduce((sum, allocation) => sum + toPaise(allocation.amount), 0) / 100)}</span>
                          </li>
                        ))}
                      </ul>
                    </li>
                  ))}
                </ul>
                <p className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-subtle p-4 font-semibold"><span>Total requested</span><span className="text-xl">{formatINR(subtotal / 100)}</span></p>
                <p className="flex items-start gap-2.5 text-sm leading-relaxed text-muted"><Info className="mt-0.5 size-4 shrink-0 text-accent" aria-hidden />Checkout saves one contribution request per NGO. Arrange a separate payment with each organization. ImpactTrack will show funds as received after an administrator checks the payment reference.</p>
                {exceedsLimits && <p role="alert">Checkout supports up to 20 NGOs and 40 allocations per NGO. Edit your cart to continue.</p>}
                {!user ? <Link href="/login?next=/checkout" className="button button-primary">Sign in to continue <ArrowRight aria-hidden className="size-4" /></Link>
                  : user.role === 'NGO_ADMIN' ? <p role="status">Donor checkout requires a donor account.</p>
                    : <>
                      <label className="block space-y-1">
                        <span className="text-sm font-medium">External payment method</span>
                        <select className={control} value={method} onChange={(event) => setMethod(event.target.value as keyof typeof methodLabels)} disabled={busy}>
                          {Object.entries(methodLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                        </select>
                      </label>
                      <label className="flex items-center gap-2 text-sm">
                        <input type="checkbox" checked={anonymous} disabled={busy} onChange={(event) => setAnonymous(event.target.checked)} /> Give anonymously
                      </label>
                      <button disabled={busy || subtotal < 100 || exceedsLimits} type="submit" className="button button-primary">
                        {busy ? 'Saving request…' : 'Save contribution request'}
                      </button>
                    </>}
              </form>
            )}
    </section>
  );
}
