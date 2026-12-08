'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { LoadState, WorkspacePage, field, panel, primary, secondary } from '@/components/ui/WorkspacePage';
import { useAuth } from '@/lib/useAuth';
import { formatINR, toPaise } from '@/lib/money';
import type { DonationCartItem } from '@/types';

const cartKey = 'ngo_impact_cart';

export default function CartPage() {
  const [items, setItems] = useState<DonationCartItem[]>();
  const [error, setError] = useState('');
  const { user } = useAuth();
  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const cart: unknown = JSON.parse(localStorage.getItem(cartKey) ?? '[]');
        if (!Array.isArray(cart) || !cart.every((item) => item && typeof item.projectId === 'string' && Array.isArray(item.allocations))) {
          setError('Your saved cart is not valid. Add your selections again from the projects page.');
          setItems([]);
        } else setItems(cart);
      } catch {
        setError('Your saved cart could not be opened. Add your selections again from the projects page.');
        setItems([]);
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  function update(cart: DonationCartItem[]) {
    setItems(cart);
    localStorage.setItem(cartKey, JSON.stringify(cart));
    window.dispatchEvent(new Event('storage'));
  }

  function change(projectId: string, index: number, amount: number) {
    update((items ?? []).map((item) => {
      if (item.projectId !== projectId) return item;
      const allocations = item.allocations.map((allocation, position) => position === index ? { ...allocation, amount } : allocation);
      return { ...item, allocations, totalAmount: allocations.reduce((sum, allocation) => sum + toPaise(allocation.amount), 0) / 100 };
    }));
  }

  const total = items?.reduce((sum, item) => sum + item.allocations.reduce((sub, allocation) => sub + toPaise(allocation.amount), 0), 0) ?? 0;
  const invalid = items?.some((item) => !item.ngoId || !item.allocations.length ||
    item.allocations.some((row) => !(row.amount >= 1) || !(row.fundingCategoryId || row.allocationCategoryId)));

  return <WorkspacePage title="Your contribution cart" subtitle="Review your allocations before saving a contribution request."
    action={<Link href="/projects" className={secondary}>Browse projects</Link>}>
    {error && <p role="alert" className="text-rose-200">{error}</p>}
    {!items ? <LoadState /> : !items.length ? <p className={panel}>Your cart is empty.</p> : <>
      <ul className="space-y-4">{items.map((item) => <li key={item.projectId} className={`${panel} space-y-3`}>
        <div className="flex flex-wrap justify-between gap-2">
          <div><Link className="font-semibold text-emerald-300 underline" href={`/projects/${item.projectSlug}`}>{item.projectTitle}</Link><p className="text-sm text-slate-300">{item.ngoName}</p></div>
          <button type="button" className={secondary} aria-label={`Remove ${item.projectTitle}`} onClick={() => update(items.filter((row) => row.projectId !== item.projectId))}>Remove</button>
        </div>
        {item.allocations.map((allocation, index) => <label key={allocation.fundingCategoryId || allocation.allocationCategoryId || index} className="flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>{allocation.categoryName || 'Category allocation'} (INR)</span>
          <input className={`${field} w-32`} type="number" inputMode="decimal" min="1" step="0.01" value={allocation.amount || ''}
            onChange={(event) => change(item.projectId, index, Math.max(0, Number(event.target.value)))} />
        </label>)}
      </li>)}</ul>
      <div className={`${panel} flex flex-wrap items-center justify-between gap-4`}>
        <p className="text-lg font-semibold">Total requested · {formatINR(total / 100)}</p>
        {!invalid && user?.role !== 'NGO_ADMIN' && <Link className={primary} href="/checkout">Continue to checkout</Link>}
      </div>
      {invalid && <p role="alert" className="text-sm text-rose-200">Each allocation must be at least ₹1. Edit or remove invalid items to continue.</p>}
    </>}
  </WorkspacePage>;
}
