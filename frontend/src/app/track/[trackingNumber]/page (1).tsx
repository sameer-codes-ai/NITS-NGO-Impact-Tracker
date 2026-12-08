'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { fetchDonationByTracking } from '@/lib/api';
import { Donation } from '@/types';
import { ShieldCheck, CheckCircle2, Clock, FileText, Eye, ArrowLeft, ExternalLink, Award, Sparkles } from 'lucide-react';

const LIFECYCLE_STEPS = [
  { key: 'RECEIVED', title: '1. Received', desc: 'Fund received & reconciled into escrow ledger' },
  { key: 'ALLOCATED', title: '2. Allocated', desc: 'Reserved for specific line-item procurement' },
  { key: 'PROCUREMENT', title: '3. Procurement', desc: 'PO issued to certified suppliers & vendors' },
  { key: 'UTILIZED', title: '4. Evidence Uploaded', desc: 'Tax invoices & field delivery proofs uploaded' },
  { key: 'COMPLETED', title: '5. Verified & Closed', desc: 'Third-party admin audit passed' },
];

export default function TrackingDetailPage() {
  const params = useParams();
  const router = useRouter();
  const trackingNumber = params?.trackingNumber as string;

  const [donation, setDonation] = useState<Donation | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      if (!trackingNumber) return;
      setLoading(true);
      const data = await fetchDonationByTracking(trackingNumber);
      setDonation(data);
      setLoading(false);
    }
    load();
  }, [trackingNumber]);

  if (loading || !donation) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20 text-center space-y-4">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-sm text-slate-400">Searching audit ledger for {trackingNumber}...</p>
      </div>
    );
  }

  const stepKeyMap: Record<string, number> = { RECEIVED: 0, ALLOCATED: 1, PROCUREMENT: 2, UTILIZED: 3, COMPLETED: 4 };
  const activeIdx = stepKeyMap[donation.lifecycleStep || 'UTILIZED'] ?? 3;
  const receiptCode = donation.receiptNumber || donation.trackingNumber || trackingNumber;
  const projectObj = donation.project || (donation.allocations && donation.allocations[0]?.project);
  const ngoName = donation.ngo?.name || projectObj?.ngo?.name || 'Partner NGO';

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-6">
        <div>
          <button onClick={() => router.push('/track')} className="text-xs text-slate-400 hover:text-white flex items-center gap-1 mb-2">
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Search Another Donation</span>
          </button>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-extrabold text-white">Donation #{receiptCode}</h1>
            <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold px-3 py-1 rounded-full flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" /> Verified Audit Trail
            </span>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 px-4 py-2 rounded-xl text-right">
          <span className="text-[10px] text-slate-400 uppercase font-semibold block">Total Donated</span>
          <span className="text-xl font-extrabold text-emerald-400">₹{donation.totalAmount.toLocaleString('en-IN')}</span>
        </div>
      </div>

      {/* STEP-BY-STEP LIFECYCLE TIMELINE */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
        <h3 className="text-base font-bold text-white flex items-center gap-2">
          <Clock className="w-5 h-5 text-emerald-400" />
          Fund Lifecycle Timeline
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-5 gap-4 relative">
          {LIFECYCLE_STEPS.map((step, idx) => {
            const isCompleted = idx <= activeIdx;
            const isCurrent = idx === activeIdx;

            return (
              <div
                key={step.key}
                className={`p-4 rounded-xl border flex flex-col justify-between space-y-2 transition-all ${
                  isCurrent
                    ? 'bg-emerald-950/40 border-emerald-500 text-white shadow-lg shadow-emerald-500/10'
                    : isCompleted
                    ? 'bg-slate-950 border-slate-800 text-slate-300'
                    : 'bg-slate-950/40 border-slate-900 text-slate-600 opacity-60'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={`text-[10px] font-bold uppercase tracking-wider ${isCompleted ? 'text-emerald-400' : 'text-slate-500'}`}>
                    Step {idx + 1}
                  </span>
                  {isCompleted && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                </div>

                <div>
                  <h4 className="font-bold text-xs leading-snug">{step.title.split('. ')[1]}</h4>
                  <p className="text-[11px] text-slate-400 mt-1 leading-tight">{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* PROJECT & ITEM ALLOCATIONS */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left 2 Cols: Project Info & Allocations */}
        <div className="lg:col-span-2 space-y-6">
          {projectObj && (
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
              <h3 className="text-base font-bold text-white border-b border-slate-800 pb-3">Target Project & NGO</h3>
              <div className="flex items-center gap-4">
                <img
                  src={projectObj.coverImageUrl || 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=400&q=80'}
                  alt={projectObj.title}
                  className="w-20 h-20 rounded-xl object-cover border border-slate-800 flex-shrink-0"
                />
                <div>
                  <h4 className="font-bold text-base text-white">{projectObj.title}</h4>
                  <p className="text-xs text-slate-400 mt-0.5">NGO: {ngoName}</p>
                  <button
                    onClick={() => router.push(`/projects/${projectObj.slug}`)}
                    className="text-xs text-emerald-400 hover:underline flex items-center gap-1 font-semibold mt-2"
                  >
                    View Full Project Transparency Page <ExternalLink className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>
          )}

          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white border-b border-slate-800 pb-3">Your Itemized Allocation Breakdown</h3>
            <div className="space-y-3 text-xs">
              {donation.allocations?.map((alloc) => {
                const categoryObj = alloc.fundingCategory || alloc.allocationCategory;
                const catName = categoryObj?.name || 'Allocated Project Resource';
                return (
                  <div key={alloc.id} className="flex justify-between items-center bg-slate-950 p-3 rounded-xl border border-slate-800">
                    <div>
                      <span className="font-semibold text-slate-200 block">{catName}</span>
                      {alloc.impactQuantity && categoryObj?.unitLabel && (
                        <span className="text-[10px] text-emerald-400 font-bold">
                          Provides {alloc.impactQuantity} {categoryObj.unitLabel}s
                        </span>
                      )}
                    </div>
                    <span className="text-emerald-400 font-extrabold text-sm">₹{alloc.amount.toLocaleString('en-IN')}</span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Col: Evidence & Verification Status */}
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Award className="w-5 h-5 text-amber-400" />
              <h3 className="text-base font-bold text-white">Project Audit Score</h3>
            </div>
            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-center">
              <div className="text-3xl font-extrabold text-emerald-400">{projectObj?.transparencyScore || 92}/100</div>
              <p className="text-[11px] text-slate-400 mt-1">Verified Invoice Uploads & Audit Trail</p>
            </div>
          </div>

          {/* Verified Evidence Logs */}
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <FileText className="w-4 h-4 text-emerald-400" />
              Verified Evidence Logs
            </h3>

            {(projectObj?.expenses || projectObj?.utilizations) && (projectObj.expenses?.length || projectObj.utilizations?.length) ? (
              <div className="space-y-3">
                {(projectObj.expenses || projectObj.utilizations)?.map((u: any) => (
                  <div key={u.id} className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs space-y-1.5">
                    <div className="flex justify-between font-semibold text-slate-200">
                      <span className="truncate max-w-[160px]">{u.category || u.fundingCategory?.name || 'Expense'}</span>
                      <span className="text-white">₹{Number(u.amount).toLocaleString('en-IN')}</span>
                    </div>
                    <p className="text-[11px] text-slate-400 truncate">{u.description}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">Invoices and proof attachments will appear here once audited.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
