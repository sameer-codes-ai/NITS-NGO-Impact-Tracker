'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { apiClient, apiError } from '@/lib/api';
import { formatINR, toPaise } from '@/lib/money';
import { useAuth } from '@/lib/useAuth';
import { Cause, NGO } from '@/types';
import { Layers, Plus, Trash2, CheckCircle2, ArrowRight, IndianRupee } from 'lucide-react';

export default function CreateProjectForm() {
  const { loading: authLoading, authorized } = useAuth({ requiredRoles: ['NGO_ADMIN', 'ADMIN', 'SUPER_ADMIN'] });

  const [ngos, setNgos] = useState<NGO[]>([]);
  const [causes, setCauses] = useState<Cause[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    ngoId: '',
    causeId: '',
    title: '',
    slug: '',
    description: '',
    location: '',
    targetBeneficiaries: '',
    coverImageUrl: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800',
  });

  useEffect(() => {
    async function loadFormData() {
      try {
        const [ngoResponse, causeResponse] = await Promise.all([
          apiClient.get('/ngos/mine'),
          apiClient.get('/causes'),
        ]);
        const ngoList: NGO[] = ngoResponse.data?.data || ngoResponse.data || [];
        const causeList: Cause[] = causeResponse.data?.data || causeResponse.data || [];
        setNgos(ngoList);
        setCauses(causeList);
        setForm((current) => ({
          ...current,
          ngoId: current.ngoId || ngoList[0]?.id || '',
          causeId: current.causeId || causeList[0]?.id || '',
        }));
      } catch {
        setError('We could not load your organization or causes. Please refresh and try again.');
      }
    }
    if (authorized) loadFormData();
  }, [authorized]);

  const [categories, setCategories] = useState([
    { name: '', requiredAmount: 120000, unitCost: 3000, unitLabel: 'Per Unit', description: '' },
    { name: '', requiredAmount: 80000, unitCost: 1000, unitLabel: 'Per Unit', description: '' },
  ]);

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const fundingGoal = categories.reduce((sum, category) => sum + toPaise(category.requiredAmount), 0) / 100;

  const addCategory = () => {
    setCategories([
      ...categories,
      { name: '', requiredAmount: 50000, unitCost: 1000, unitLabel: 'Per Unit', description: '' },
    ]);
  };

  const removeCategory = (idx: number) => {
    if (categories.length <= 1) return;
    setCategories(categories.filter((_, i) => i !== idx));
  };

  const updateCategory = (idx: number, field: 'name' | 'requiredAmount' | 'unitLabel', value: string) => {
    setCategories((values) => values.map((category, index) => index === idx
      ? { ...category, [field]: field === 'requiredAmount' ? Number(value) : value } : category));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const generatedSlug = form.slug || form.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const { data: project } = await apiClient.post<{ id: string }>('/projects', {
        ...form,
        fundingGoal,
        slug: generatedSlug,
        fundingCategories: categories.map((c) => ({
          name: c.name,
          description: c.description || undefined,
          requiredAmount: c.requiredAmount,
          unitCost: c.unitCost || undefined,
          unitLabel: c.unitLabel || undefined,
        })),
      });
      setSuccess(project.id);
    } catch (error) {
      setError(apiError(error, 'Failed to create project'));
    } finally {
      setLoading(false);
    }
  };

  if (authLoading) return <div className="flex items-center justify-center min-h-[60vh]"><div className="w-8 h-8 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin" /></div>;
  if (!authorized) return null;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-10 space-y-8">
        {/* Header */}
        <div className="border-b border-slate-800 pb-6">
          <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-center justify-center text-emerald-400 mb-3">
            <Layers className="w-6 h-6" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white">Create New Transparent Initiative</h1>
          <p className="text-xs text-slate-400 mt-1">
            Define itemized funding categories so donors can allocate exact line-item amounts to your project.
          </p>
        </div>

        {success ? (
          <div className="bg-slate-950 border border-emerald-500/30 rounded-2xl p-8 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
            <h3 className="text-xl font-bold text-white">Project Submitted for Approval</h3>
            <p className="text-xs text-slate-400 max-w-md mx-auto">
              Your initiative is pending platform review and will become publicly discoverable after approval.
            </p>
            <div className="flex justify-center gap-4 pt-2">
              <Link
                href={`/dashboard/ngo/projects/${success}`}
                className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs"
              >
                View Submitted Initiative &rarr;
              </Link>
              <Link
                href="/dashboard/ngo"
                className="px-5 py-2.5 bg-slate-800 hover:bg-slate-700 text-white font-bold rounded-xl text-xs"
              >
                NGO Dashboard
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <label className="grid gap-1 text-sm">
                Organization
                <select required value={form.ngoId} onChange={(event) => setForm({ ...form, ngoId: event.target.value })}
                  className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2">
                  <option value="" disabled>Choose an organization</option>
                  {ngos.map((ngo) => <option key={ngo.id} value={ngo.id}>{ngo.name} · {ngo.verificationStatus}</option>)}
                </select>
              </label>
              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Initiative Title *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') })}
                  placeholder="e.g. Solar Powered Clean Water RO Systems for 10 Villages"
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Cause Domain *
                  </label>
                  <select
                    value={form.causeId}
                    onChange={(e) => setForm({ ...form, causeId: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="" disabled>Select a cause</option>
                    {causes.map((cause) => (
                      <option key={cause.id} value={cause.id}>{cause.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Geographic Location *
                  </label>
                  <input
                    type="text"
                    required
                    value={form.location}
                    onChange={(e) => setForm({ ...form, location: e.target.value })}
                    placeholder="e.g. Varanasi, Uttar Pradesh"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                  Detailed Project Description & Impact Goals *
                </label>
                <textarea
                  rows={3}
                  required
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Explain why this project is essential, who benefits, and expected milestones..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Target Beneficiaries
                  </label>
                  <input
                    type="text"
                    value={form.targetBeneficiaries}
                    onChange={(e) => setForm({ ...form, targetBeneficiaries: e.target.value })}
                    placeholder="e.g. 1,200 School Children"
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                    Cover Image URL
                  </label>
                  <input
                    type="url"
                    value={form.coverImageUrl}
                    onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })}
                    placeholder="https://images.unsplash.com/..."
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
                  />
                </div>
              </div>
            </div>

            {/* FUNDING CATEGORIES SECTION */}
            <div className="space-y-4 pt-4 border-t border-slate-800">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <IndianRupee className="w-4 h-4 text-emerald-400" />
                    Itemized Budget Funding Categories
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Total funding goal: {formatINR(fundingGoal)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={addCategory}
                  className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs font-bold text-emerald-400 border border-slate-700 flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Category
                </button>
              </div>

              <div className="space-y-3">
                {categories.map((cat, idx) => (
                  <div key={idx} className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] uppercase font-bold text-slate-400">Category #{idx + 1}</span>
                      {categories.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removeCategory(idx)}
                          className="text-slate-500 hover:text-rose-400 p-1 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <div className="sm:col-span-1">
                        <label className="block text-[10px] text-slate-400 mb-0.5">Category Name *</label>
                        <input
                          type="text"
                          required
                          value={cat.name}
                          onChange={(e) => updateCategory(idx, 'name', e.target.value)}
                          placeholder="e.g. Student Tablet Kits"
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-0.5">Required Amount (₹) *</label>
                        <input
                          type="number"
                          required
                          min="1"
                          step="0.01"
                          value={cat.requiredAmount}
                          onChange={(e) => updateCategory(idx, 'requiredAmount', e.target.value)}
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-emerald-400 font-bold focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                      <div>
                        <label className="block text-[10px] text-slate-400 mb-0.5">Unit Metric (e.g. Per Tablet)</label>
                        <input
                          type="text"
                          value={cat.unitLabel}
                          onChange={(e) => updateCategory(idx, 'unitLabel', e.target.value)}
                          placeholder="Per Tablet Kit"
                          className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !form.ngoId || !form.causeId}
              className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              <span>{loading ? 'Submitting project…' : `Submit for review · ${formatINR(fundingGoal)}`}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
