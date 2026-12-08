'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ShieldCheck, Search, ArrowRight } from 'lucide-react';

export default function TrackSearchPage() {
  const router = useRouter();
  const [trackingNumber, setTrackingNumber] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (trackingNumber.trim()) {
      router.push(`/track/${encodeURIComponent(trackingNumber.trim().toUpperCase())}`);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-20 text-center space-y-8">
      <div className="w-16 h-16 rounded-2xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto shadow-xl">
        <ShieldCheck className="w-8 h-8" />
      </div>

      <div>
        <h1 className="text-3xl font-extrabold text-white">Track Your Donation Lifecycle</h1>
        <p className="text-sm text-slate-400 max-w-md mx-auto mt-2 leading-relaxed">
          Enter the tracking reference from your contribution request or receipt to see its status and project progress.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="max-w-md mx-auto flex items-center gap-2 bg-slate-900 border border-slate-800 p-2 rounded-2xl shadow-2xl">
        <div className="relative flex-1">
          <input
            type="text"
            aria-label="Tracking reference"
            maxLength={70}
            required
            placeholder="Enter your tracking reference"
            value={trackingNumber}
            onChange={(e) => setTrackingNumber(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl py-3 pl-10 pr-4 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
          />
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
        </div>
        <button
          type="submit"
          className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-5 py-3 rounded-xl text-xs transition-all flex items-center gap-1.5 shadow-md shadow-emerald-500/20"
        >
          <span>Track</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </form>

    </div>
  );
}
