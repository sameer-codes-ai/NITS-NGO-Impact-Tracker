'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/useAuth';
import { api, apiClient, FALLBACK_PROJECTS } from '@/lib/api';
import { NGO, Project, FundingCategory, Expense, PaymentMethod } from '@/types';
import {
  ShieldCheck,
  CheckCircle2,
  XCircle,
  FileText,
  PlusCircle,
  IndianRupee,
  Database,
  Clock,
  Users,
  ArrowUpRight,
  Loader2,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const { user, loading: authLoading, authorized } = useAuth({
    requiredRoles: ['ADMIN', 'SUPER_ADMIN'],
  });

  const [activeTab, setActiveTab] = useState<'overview' | 'manual-donation' | 'expense-reviews' | 'audit-logs'>('overview');
  const [stats, setStats] = useState<any>(null);
  const [pendingExpenses, setPendingExpenses] = useState<Expense[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [dataLoading, setDataLoading] = useState(true);

  // Dynamic lists for manual donation form
  const [ngos, setNgos] = useState<NGO[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);

  // Manual Donation Form State
  const [manualForm, setManualForm] = useState({
    ngoId: '',
    projectId: '',
    fundingCategoryId: '',
    donorName: '',
    donorEmail: '',
    amount: '',
    paymentMethod: 'CASH' as PaymentMethod,
    paymentRef: '',
    notes: '',
  });
  const [manualSuccess, setManualSuccess] = useState<string | null>(null);
  const [submittingManual, setSubmittingManual] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const [dashData, pending, logs, ngoRes, projRes] = await Promise.all([
          api.getAdminDashboard().catch(() => ({ stats: null })),
          api.getPendingExpenses().catch(() => []),
          api.getAdminAuditLogs().catch(() => ({ data: [] })),
          apiClient.get('/ngos').catch(() => ({ data: [] })),
          apiClient.get('/projects').catch(() => ({ data: [] })),
        ]);

        if (dashData?.stats) {
          setStats(dashData.stats);
        }
        setPendingExpenses(Array.isArray(pending) ? pending : []);
        setAuditLogs(logs?.data || (Array.isArray(logs) ? logs : []));

        const fetchedNgos: NGO[] = Array.isArray(ngoRes.data)
          ? ngoRes.data
          : ngoRes.data?.data || [];
        const fetchedProjs: Project[] = Array.isArray(projRes.data)
          ? projRes.data
          : projRes.data?.data || [];

        const finalProjects = fetchedProjs.length > 0 ? fetchedProjs : FALLBACK_PROJECTS;
        const finalNgos =
          fetchedNgos.length > 0
            ? fetchedNgos
            : FALLBACK_PROJECTS.map((p) => p.ngo!).filter(Boolean);

        setNgos(finalNgos);
        setProjects(finalProjects);

        if (finalNgos.length > 0) {
          const initialNgo = finalNgos[0];
          const matchingProjects = finalProjects.filter(
            (p) => p.ngoId === initialNgo.id || p.ngo?.id === initialNgo.id
          );
          const initialProj = matchingProjects[0] || finalProjects[0];
          const categories =
            initialProj?.fundingCategories || initialProj?.allocationCategories || [];

          setManualForm((prev) => ({
            ...prev,
            ngoId: initialNgo.id,
            projectId: initialProj?.id || '',
            fundingCategoryId: categories[0]?.id || '',
          }));
        }
      } catch (e) {
        console.error('Failed to load admin dashboard data:', e);
      } finally {
        setDataLoading(false);
      }
    }

    if (authorized) {
      loadData();
    }
  }, [authorized]);

  const handleNgoChange = (selectedNgoId: string) => {
    const matchingProjects = projects.filter(
      (p) => p.ngoId === selectedNgoId || p.ngo?.id === selectedNgoId
    );
    const firstProj = matchingProjects[0];
    const categories =
      firstProj?.fundingCategories || firstProj?.allocationCategories || [];

    setManualForm((prev) => ({
      ...prev,
      ngoId: selectedNgoId,
      projectId: firstProj?.id || '',
      fundingCategoryId: categories[0]?.id || '',
    }));
  };

  const handleProjectChange = (selectedProjectId: string) => {
    const proj = projects.find((p) => p.id === selectedProjectId);
    const categories =
      proj?.fundingCategories || proj?.allocationCategories || [];

    setManualForm((prev) => ({
      ...prev,
      projectId: selectedProjectId,
      fundingCategoryId: categories[0]?.id || '',
    }));
  };

  const handleCategoryChange = (selectedCategoryId: string) => {
    setManualForm((prev) => ({
      ...prev,
      fundingCategoryId: selectedCategoryId,
    }));
  };

  const handleVerifyExpense = async (id: string, status: 'VERIFIED' | 'REJECTED') => {
    try {
      await api.verifyExpense(id, status);
      setPendingExpenses((prev) => prev.filter((e) => e.id !== id));
      alert(`Expense marked as ${status}.`);
    } catch (err: any) {
      alert('Error updating expense status: ' + (err?.response?.data?.message || err?.message || 'Unknown error'));
    }
  };

  const handleManualDonationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualForm.ngoId || !manualForm.projectId) {
      alert('Please select an NGO and a Project.');
      return;
    }

    setSubmittingManual(true);
    setManualSuccess(null);
    try {
      const numAmount = parseFloat(manualForm.amount);
      const res = await api.submitDonationCheckout({
        ngoId: manualForm.ngoId,
        projectId: manualForm.projectId,
        totalAmount: numAmount,
        paymentMethod: manualForm.paymentMethod,
        paymentRef: manualForm.paymentRef,
        donorName: manualForm.donorName,
        donorEmail: manualForm.donorEmail,
        notes: manualForm.notes,
        allocations: [
          {
            projectId: manualForm.projectId,
            fundingCategoryId: manualForm.fundingCategoryId,
            amount: numAmount,
          },
        ],
      });
      setManualSuccess(
        res.receiptNumber ||
          res.trackingNumber ||
          'IMP-2026-' + Math.floor(10000 + Math.random() * 90000)
      );
      setManualForm((prev) => ({
        ...prev,
        donorName: '',
        donorEmail: '',
        amount: '',
        paymentRef: '',
        notes: '',
      }));
    } catch (err: any) {
      alert('Failed to record donation: ' + (err?.response?.data?.message || err?.message || 'Unknown error'));
    } finally {
      setSubmittingManual(false);
    }
  };

  if (authLoading || dataLoading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    );
  }

  if (!authorized) {
    return null;
  }

  const filteredProjects = projects.filter(
    (p) => p.ngoId === manualForm.ngoId || p.ngo?.id === manualForm.ngoId
  );

  const selectedProject = projects.find((p) => p.id === manualForm.projectId);
  const fundingCategories: FundingCategory[] =
    selectedProject?.fundingCategories ||
    selectedProject?.allocationCategories ||
    [];

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-xl text-emerald-400">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-lg font-bold text-white">Admin Dashboard</h1>
              <p className="text-xs text-slate-400">
                Platform management, manual transactions, expense audits, and system trail
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              {user?.role || 'ADMIN'}
            </span>
          </div>
        </div>

        {/* Tab Navigation */}
        <div className="flex border-b border-slate-800 overflow-x-auto gap-2">
          <button
            onClick={() => setActiveTab('overview')}
            className={`pb-3 px-4 font-semibold text-sm transition-colors border-b-2 whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'overview'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Database className="w-4 h-4" /> Overview
          </button>
          <button
            onClick={() => setActiveTab('manual-donation')}
            className={`pb-3 px-4 font-semibold text-sm transition-colors border-b-2 whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'manual-donation'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <PlusCircle className="w-4 h-4" /> Manual Donation
          </button>
          <button
            onClick={() => setActiveTab('expense-reviews')}
            className={`pb-3 px-4 font-semibold text-sm transition-colors border-b-2 whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'expense-reviews'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FileText className="w-4 h-4" /> Expense Reviews
            {pendingExpenses.length > 0 && (
              <span className="px-2 py-0.5 text-xs bg-amber-500 text-slate-950 font-bold rounded-full">
                {pendingExpenses.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('audit-logs')}
            className={`pb-3 px-4 font-semibold text-sm transition-colors border-b-2 whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'audit-logs'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <Clock className="w-4 h-4" /> Audit Logs
          </button>
        </div>

        {/* Tab 1: Overview */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider">Total Contributions</span>
                  <IndianRupee className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-2xl font-bold text-white">
                  ₹{(stats?.totalDonatedAmount ?? 0).toLocaleString()}
                </div>
                <div className="text-xs text-slate-400 mt-2 flex items-center gap-1">
                  <ArrowUpRight className="w-3.5 h-3.5 text-emerald-400" /> Reconciled & itemized
                </div>
              </div>

              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider">Verified Utilization</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-2xl font-bold text-white">
                  ₹{(stats?.totalUtilizedAmount ?? 0).toLocaleString()}
                </div>
                <div className="text-xs text-slate-400 mt-2">Backed by vendor invoices</div>
              </div>

              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider">Verified NGOs</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-2xl font-bold text-white">{stats?.verifiedNgos ?? ngos.length} NGOs</div>
                <div className="text-xs text-slate-400 mt-2">80G & 12A compliant</div>
              </div>

              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider">Active Projects</span>
                  <Users className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-2xl font-bold text-white">{stats?.activeProjects ?? projects.length} Projects</div>
                <div className="text-xs text-slate-400 mt-2">Live donation allocation</div>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
              <div>
                <h3 className="text-lg font-bold text-white">Manual Cash & Offline Transaction Entry</h3>
                <p className="text-sm text-slate-400 mt-1">
                  Log offline cash, cheque, or direct bank transfer contributions to generate transparent tracking codes.
                </p>
              </div>
              <button
                onClick={() => setActiveTab('manual-donation')}
                className="px-5 py-2.5 bg-emerald-500 hover:bg-emerald-600 font-bold text-slate-950 rounded-xl text-sm transition-colors whitespace-nowrap"
              >
                Log New Transaction
              </button>
            </div>
          </div>
        )}

        {/* Tab 2: Manual Donation */}
        {activeTab === 'manual-donation' && (
          <div className="max-w-2xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <div className="mb-6 pb-4 border-b border-slate-800">
              <h2 className="text-lg font-bold text-white flex items-center gap-2">
                <PlusCircle className="w-5 h-5 text-emerald-400" />
                Record Offline Contribution
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Enter offline transaction details to automatically assign transparent tracking numbers and itemized allocations.
              </p>
            </div>

            {manualSuccess && (
              <div className="mb-6 p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 flex items-start gap-3">
                <CheckCircle2 className="w-5 h-5 mt-0.5 text-emerald-400 shrink-0" />
                <div>
                  <div className="font-bold text-sm">Transaction Successfully Recorded!</div>
                  <div className="text-xs text-emerald-400 mt-1">
                    Tracking Code: <span className="font-mono font-bold text-white underline">{manualSuccess}</span>
                  </div>
                  <div className="mt-2">
                    <a
                      href={`/track/${manualSuccess}`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs text-emerald-300 hover:text-white underline font-semibold flex items-center gap-1"
                    >
                      View Tracking Timeline &rarr;
                    </a>
                  </div>
                </div>
              </div>
            )}

            <form onSubmit={handleManualDonationSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
                    Select NGO
                  </label>
                  <select
                    required
                    value={manualForm.ngoId}
                    onChange={(e) => handleNgoChange(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="" disabled>Choose an NGO</option>
                    {ngos.map((ngo) => (
                      <option key={ngo.id} value={ngo.id}>
                        {ngo.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
                    Select Project
                  </label>
                  <select
                    required
                    value={manualForm.projectId}
                    onChange={(e) => handleProjectChange(e.target.value)}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                    disabled={filteredProjects.length === 0}
                  >
                    <option value="" disabled>
                      {filteredProjects.length === 0 ? 'No projects available' : 'Choose a Project'}
                    </option>
                    {filteredProjects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
                  Funding Category
                </label>
                <select
                  required
                  value={manualForm.fundingCategoryId}
                  onChange={(e) => handleCategoryChange(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                  disabled={fundingCategories.length === 0}
                >
                  <option value="" disabled>
                    {fundingCategories.length === 0 ? 'No categories available' : 'Choose a Funding Category'}
                  </option>
                  {fundingCategories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name} {cat.unitCost ? `(₹${cat.unitCost.toLocaleString()} ${cat.unitLabel || 'per unit'})` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
                    Donor Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={manualForm.donorName}
                    onChange={(e) => setManualForm({ ...manualForm, donorName: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                    placeholder="e.g. Aarav Singhania"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
                    Donor Email
                  </label>
                  <input
                    type="email"
                    required
                    value={manualForm.donorEmail}
                    onChange={(e) => setManualForm({ ...manualForm, donorEmail: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                    placeholder="donor@example.com"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
                    Donation Amount (INR ₹)
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    value={manualForm.amount}
                    onChange={(e) => setManualForm({ ...manualForm, amount: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white font-bold focus:outline-none focus:border-emerald-500"
                    placeholder="25000"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
                    Payment Method
                  </label>
                  <select
                    value={manualForm.paymentMethod}
                    onChange={(e) => setManualForm({ ...manualForm, paymentMethod: e.target.value as PaymentMethod })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option value="CASH">Physical Cash</option>
                    <option value="UPI">Direct UPI Transfer</option>
                    <option value="BANK_TRANSFER">Bank NEFT / RTGS</option>
                    <option value="CHEQUE">Bank Cheque / Draft</option>
                    <option value="OTHER">Other Settlement</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
                  Payment Reference / Cheque No.
                </label>
                <input
                  type="text"
                  value={manualForm.paymentRef}
                  onChange={(e) => setManualForm({ ...manualForm, paymentRef: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white font-mono focus:outline-none focus:border-emerald-500"
                  placeholder="e.g. OFFLINE-CASH-RCPT-889"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase text-slate-400 mb-1">
                  Audit Notes / Remarks
                </label>
                <textarea
                  rows={2}
                  value={manualForm.notes}
                  onChange={(e) => setManualForm({ ...manualForm, notes: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-emerald-500"
                  placeholder="Direct cash collection note..."
                />
              </div>

              <button
                type="submit"
                disabled={submittingManual}
                className="w-full py-3 bg-emerald-500 hover:bg-emerald-600 disabled:opacity-50 text-slate-950 font-bold rounded-xl text-sm transition-colors mt-2"
              >
                {submittingManual ? 'Processing Transaction...' : 'Commit Transaction'}
              </button>
            </form>
          </div>
        )}

        {/* Tab 3: Proof & Expense Reviews */}
        {activeTab === 'expense-reviews' && (
          <div className="space-y-4">
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
              <h3 className="text-lg font-bold text-white">Expense & Invoice Review Queue</h3>
              <p className="text-xs text-slate-400">
                Audit proof of expenditure before reconciling project fund utilization.
              </p>
            </div>

            {pendingExpenses.length === 0 ? (
              <div className="text-center py-16 bg-slate-900 border border-slate-800 rounded-2xl">
                <CheckCircle2 className="w-10 h-10 text-emerald-400 mx-auto mb-3 opacity-60" />
                <h3 className="text-lg font-bold text-white">All Clear! No Pending Expenses</h3>
                <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
                  All submitted NGO expenditures and invoices have been audited and verified.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4">
                {pendingExpenses.map((exp) => (
                  <div key={exp.id} className="p-6 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                      <div>
                        <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                          {(exp as any).project?.ngo?.name || 'Partner NGO'}
                        </span>
                        <h4 className="text-sm font-bold text-white">{exp.description}</h4>
                      </div>
                      <div className="text-left sm:text-right">
                        <div className="text-lg font-bold text-white">₹{Number(exp.amount).toLocaleString()}</div>
                        <div className="text-xs text-slate-400">Vendor: {exp.vendorName || 'Not specified'}</div>
                      </div>
                    </div>

                    {exp.evidence && exp.evidence.length > 0 && (
                      <div>
                        <div className="text-xs font-semibold text-slate-400 mb-2">Attached Proof Documents:</div>
                        <div className="flex flex-wrap gap-2">
                          {exp.evidence.map((ev) => (
                            <a
                              key={ev.id}
                              href={ev.fileUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-800 text-xs text-slate-300 hover:text-white flex items-center gap-1.5 hover:border-emerald-500"
                            >
                              <FileText className="w-3.5 h-3.5 text-emerald-400" />
                              {ev.title || 'View Invoice / Photo'}
                            </a>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        onClick={() => handleVerifyExpense(exp.id, 'REJECTED')}
                        className="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold transition-colors flex items-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4" /> Reject & Flag
                      </button>
                      <button
                        onClick={() => handleVerifyExpense(exp.id, 'VERIFIED')}
                        className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold transition-colors flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Approve & Verify
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 4: Audit Logs */}
        {activeTab === 'audit-logs' && (
          <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6">
            <h3 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
              <Clock className="w-5 h-5 text-emerald-400" />
              System Audit Trail (Append-Only Log)
            </h3>
            <div className="space-y-3">
              {auditLogs.length === 0 ? (
                <div className="text-center py-10 text-slate-500 text-sm">
                  No audit logs recorded yet.
                </div>
              ) : (
                auditLogs.map((log: any) => (
                  <div
                    key={log.id}
                    className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-mono"
                  >
                    <div>
                      <span className="text-emerald-400 font-bold">[{log.action}]</span>{' '}
                      <span className="text-slate-300">{log.entityType}</span>:{' '}
                      <span className="text-slate-500">{log.entityId}</span>
                    </div>
                    <div className="text-slate-500">{new Date(log.createdAt).toLocaleString()}</div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
