'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/useAuth';
import { fetchUserDonations } from '@/lib/api';
import { Donation } from '@/types';
import { ShieldCheck, Clock, ArrowRight, User, HeartHandshake } from 'lucide-react';

export default function DonorDashboardPage() {
  const { user, loading, authorized } = useAuth({ requiredRoles: ['DONOR', 'ADMIN', 'SUPER_ADMIN'] });
  const [donations, setDonations] = useState<Donation[]>([]);
  const [donationsLoading, setDonationsLoading] = useState(true);

  useEffect(() => {
    if (!authorized) return;

    async function loadDonations() {
      setDonationsLoading(true);
      try {
        const data = await fetchUserDonations();
        setDonations(Array.isArray(data) ? data : []);
      } catch (err) {
        console.error('Failed to load donations:', err);
        setDonations([]);
      } finally {
        setDonationsLoading(false);
      }
    }

    loadDonations();
  }, [authorized]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center">
        <div className="w-8 h-8 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin mb-3" />
        <p className="text-xs text-slate-400">Loading donor dashboard...</p>
      </div>
    );
  }

  if (!authorized) {
    return null;
  }

  const totalDonated = donations.reduce((sum, d) => sum + (d.totalAmount || 0), 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center text-emerald-400 shrink-0">
            <User className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-white">
              {user?.name ? `${user.name}'s Donor Dashboard` : 'Donor Impact Dashboard'}
            </h1>
            <p className="text-xs text-slate-400">
              Track your itemized allocations, tax receipts, and verified proof files
            </p>
          </div>
        </div>

        <Link
          href="/projects"
          className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs transition-colors self-start sm:self-auto"
        >
          <span>Explore Causes</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-2">
          <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">
            Total Lifetime Giving
          </span>
          <div className="text-2xl font-bold text-white">₹{totalDonated.toLocaleString('en-IN')}</div>
          <span className="text-xs text-emerald-400 font-medium block">100% Directly Allocated to Line-Items</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-2">
          <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">
            Initiatives Supported
          </span>
          <div className="text-2xl font-bold text-white">{donations.length} Contributions</div>
          <span className="text-xs text-slate-400 font-medium block">Across Verified Impact Causes</span>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-2">
          <span className="text-xs text-slate-400 font-semibold uppercase tracking-wider block">
            Verified Tax Receipts
          </span>
          <div className="text-2xl font-bold text-white">{donations.length} Invoices</div>
          <span className="text-xs text-emerald-400 font-medium block">100% Tax Deductible (80G Certified)</span>
        </div>
      </div>

      {/* Donations List */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Clock className="w-5 h-5 text-emerald-400" />
            Donation History & Audit Tracking
          </h2>
          <span className="text-xs text-slate-400">
            {donations.length} {donations.length === 1 ? 'record' : 'records'}
          </span>
        </div>

        {donationsLoading ? (
          <div className="py-12 text-center text-xs text-slate-400">Loading donation records...</div>
        ) : donations.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <HeartHandshake className="w-10 h-10 text-slate-600 mx-auto" />
            <p className="text-sm font-medium text-white">No donations found</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              You have not made any donations yet. Explore transparent initiatives and track every rupee in real time.
            </p>
            <div className="pt-2">
              <Link
                href="/projects"
                className="inline-flex items-center gap-1.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs transition-colors"
              >
                <span>Browse Initiatives</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            {donations.map((d) => {
              const trackingCode = d.receiptNumber || d.trackingNumber || d.id;
              const projectTitle = d.project?.title || 'Project';
              const ngoName = d.ngo?.name || d.project?.ngo?.name || 'NGO';
              const statusBadge = d.lifecycleStep || d.status || 'RECEIVED';

              return (
                <div
                  key={d.id}
                  className="bg-slate-950 border border-slate-800 rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:border-slate-700 transition-colors"
                >
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-xs font-bold text-emerald-400">{trackingCode}</span>
                      <span className="bg-slate-800 text-slate-300 text-xs px-2 py-0.5 rounded uppercase font-semibold">
                        {statusBadge}
                      </span>
                    </div>
                    <h3 className="text-sm font-bold text-white">{projectTitle}</h3>
                    <p className="text-xs text-slate-400">
                      NGO: <span className="text-slate-300">{ngoName}</span>
                    </p>
                  </div>

                  <div className="flex items-center gap-4 self-end sm:self-auto">
                    <div className="text-right">
                      <span className="text-base font-bold text-white block">
                        ₹{(d.totalAmount || 0).toLocaleString('en-IN')}
                      </span>
                      {d.createdAt && (
                        <span className="text-xs text-slate-500">
                          {new Date(d.createdAt).toLocaleDateString('en-IN', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric',
                          })}
                        </span>
                      )}
                    </div>

                    <Link
                      href={`/track/${trackingCode}`}
                      className="inline-flex items-center gap-1.5 bg-slate-800 hover:bg-slate-700 text-white text-xs font-semibold px-3.5 py-2 rounded-xl border border-slate-700 hover:border-emerald-500/50 transition-colors shrink-0"
                    >
                      <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Track</span>
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
