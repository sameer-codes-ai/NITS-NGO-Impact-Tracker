'use client';

import { useState, type FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, ScanLine } from 'lucide-react';

export default function TrackSearchPage() {
  const router = useRouter();
  const [trackingNumber, setTrackingNumber] = useState('');
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const reference = trackingNumber.trim().toUpperCase();
    if (reference) router.push(`/track/${encodeURIComponent(reference)}`);
  }

  return <section className="site-width py-10 sm:py-16">
    <div className="mx-auto max-w-3xl overflow-hidden rounded-[1.75rem] bg-[#1d4634] px-5 py-10 text-center text-[#fffefa] shadow-[0_16px_50px_#18362920] sm:px-10 sm:py-15">
      <span className="mx-auto grid size-12 place-items-center rounded-2xl bg-citrus text-foreground"><ScanLine aria-hidden className="size-6" /></span>
      <h1 className="mt-5 font-display text-4xl tracking-[-0.05em] sm:text-6xl">Track a contribution.</h1>
      <p className="mx-auto mt-4 max-w-md text-sm leading-relaxed text-[#e1ecde] sm:text-base">Enter the reference from your request or receipt to see payment status and project progress.</p>
      <form onSubmit={submit} className="mx-auto mt-7 grid max-w-lg gap-2 rounded-2xl bg-surface p-2 text-left sm:grid-cols-[minmax(0,1fr)_auto]">
        <label className="min-w-0">
          <span className="sr-only">Tracking reference</span>
          <input type="text" required maxLength={70} className="field w-full border-transparent" placeholder="Enter your tracking reference" value={trackingNumber} onChange={(event) => setTrackingNumber(event.target.value)} />
        </label>
        <button type="submit" className="button button-citrus">Track <ArrowRight aria-hidden className="size-4" /></button>
      </form>
    </div>
  </section>;
}
