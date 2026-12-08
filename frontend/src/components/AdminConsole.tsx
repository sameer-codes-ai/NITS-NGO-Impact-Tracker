'use client';

import React, { useState, useEffect } from 'react';
import { useAuth } from '@/lib/useAuth';
import { api, apiClient, apiError, type AdminStats, type AuditEntry } from '@/lib/api';
import { formatINR } from '@/lib/money';
import { EvidenceAttachment } from '@/components/EvidenceAttachment';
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
  FolderCheck,
} from 'lucide-react';

type AdminTab = 'overview' | 'manual-donation' | 'expense-reviews' | 'audit-logs' | 'ngo-verification' | 'project-approvals';

export default function AdminConsole({ initialTab = 'overview' }: { initialTab?: AdminTab }) {
  const { user, loading: authLoading, authorized } = useAuth({
    requiredRoles: ['ADMIN', 'SUPER_ADMIN'],
  });

  const [activeTab, setActiveTab] = useState<AdminTab>(initialTab);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [pendingExpenses, setPendingExpenses] = useState<Expense[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditEntry[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState(false);
  const [reload, setReload] = useState(0);
  const [operationMessage, setOperationMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [expenseRejection, setExpenseRejection] = useState<{ id: string; reason: string }>();
  const [reviewing, setReviewing] = useState(false);
  const [pendingNgos, setPendingNgos] = useState<NGO[]>([]);
  const [pendingProjects, setPendingProjects] = useState<Project[]>([]);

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
        const [dashData, pending, logs, ngoRes, projRes, ngoQueue, projectQueue] = await Promise.all([
          api.getAdminDashboard(),
          api.getPendingExpenses(),
          api.getAdminAuditLogs(),
          apiClient.get<NGO[]>('/ngos/mine'),
          apiClient.get<Project[]>('/projects/mine'),
          apiClient.get<NGO[]>('/ngos/pending'),
          apiClient.get<Project[]>('/projects/pending'),
        ]);

        if (dashData?.stats) {
          setStats(dashData.stats);
        }
        setPendingExpenses(Array.isArray(pending) ? pending : []);
        setAuditLogs(logs?.data || (Array.isArray(logs) ? logs : []));

        const finalProjects = projRes.data.filter((project) => project.status === 'ACTIVE');
        const finalNgos = ngoRes.data.filter((ngo) => ngo.verificationStatus === 'VERIFIED');

        setNgos(finalNgos);
        setProjects(finalProjects);

        setPendingNgos(ngoQueue.data);
        setPendingProjects(projectQueue.data);
        setDataError(false);

        if (finalNgos.length > 0) {
          const initialNgo = finalNgos[0];
          const matchingProjects = finalProjects.filter(
            (p) => p.ngoId === initialNgo.id || p.ngo?.id === initialNgo.id
          );
          const initialProj = matchingProjects[0];
          const categories =
            initialProj?.fundingCategories || initialProj?.allocationCategories || [];

          setManualForm((prev) => ({
            ...prev,
            ngoId: initialNgo.id,
            projectId: initialProj?.id || '',
            fundingCategoryId: categories[0]?.id || '',
          }));
        }
      } catch {
        setDataError(true);
      } finally {
        setDataLoading(false);
      }
    }

    if (authorized) {
      loadData();
    }
  }, [authorized, reload]);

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

  const handleVerifyExpense = async (id: string, status: 'VERIFIED' | 'REJECTED', reason?: string) => {
    if (reviewing || (status === 'REJECTED' && !reason?.trim())) return;
    setReviewing(true);
    try {
      await api.verifyExpense(id, status, reason);
      setPendingExpenses((prev) => prev.filter((e) => e.id !== id));
      setExpenseRejection(undefined);
      setOperationMessage({ type: 'success', text: `Expense successfully marked as ${status}.` });
      setTimeout(() => setOperationMessage(null), 4000);
    } catch (error) {
      setOperationMessage({ type: 'error', text: apiError(error, 'Expense review could not be saved.') });
    } finally {
      setReviewing(false);
    }
  };

  const handleUpdateProjectStatus = async (projectId: string, status: 'ACTIVE' | 'REJECTED', title: string) => {
    try {
      await apiClient.patch(`/projects/${projectId}/status`, { status });
      setPendingProjects((prev) => prev.filter((p) => p.id !== projectId));
      setOperationMessage({
        type: 'success',
        text: status === 'ACTIVE'
          ? `Initiative "${title}" has been approved and is now active!`
          : `Initiative "${title}" has been rejected.`,
      });
      setTimeout(() => setOperationMessage(null), 4000);
    } catch (error) {
      setOperationMessage({
        type: 'error',
        text: apiError(error, 'Failed to update initiative.'),
      });
    }
  };

  const handleManualDonationSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualForm.ngoId || !manualForm.projectId) {
      setOperationMessage({ type: 'error', text: 'Please select an NGO and a Project.' });
      return;
    }

    setSubmittingManual(true);
    setManualSuccess(null);
    try {
      const numAmount = parseFloat(manualForm.amount);
      const res = await apiClient.post('/donations/manual', {
        ngoId: manualForm.ngoId,
        projectId: manualForm.projectId,
        totalAmount: numAmount,
        paymentMethod: manualForm.paymentMethod,
        paymentRef: manualForm.paymentRef,
        donorName: manualForm.donorName,
        donorEmail: manualForm.donorEmail || undefined,
        notes: manualForm.notes,
        allocations: [
          {
            projectId: manualForm.projectId,
            fundingCategoryId: manualForm.fundingCategoryId,
            amount: numAmount,
          },
        ],
      }).then((response) => response.data);
      if (!res.receiptNumber) throw new Error('Missing receipt');
      setManualSuccess(res.receiptNumber);
      setOperationMessage({ type: 'success', text: 'Offline transaction successfully recorded!' });
      setManualForm((prev) => ({
        ...prev,
        donorName: '',
        donorEmail: '',
        amount: '',
        paymentRef: '',
        notes: '',
      }));
    } catch (error) {
      setOperationMessage({ type: 'error', text: apiError(error, 'Failed to record donation.') });
    } finally {
      setSubmittingManual(false);
    }
  };

  if (authLoading || (authorized && dataLoading)) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
      </div>
    );
  }

  if (!authorized) {
    return null;
  }

  if (dataError) {
    return <div className="space-y-3 p-8">
      <p role="alert">Admin data is unavailable. Try again before reviewing any records.</p>
      <button className="rounded-lg border border-slate-600 px-4 py-2" onClick={() => { setDataLoading(true); setReload((value) => value + 1); }}>Retry</button>
    </div>;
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
    <section className="min-h-screen bg-slate-950 text-slate-100 py-10 px-4 sm:px-6 lg:px-8">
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
          <button
            onClick={() => setActiveTab('ngo-verification')}
            className={`pb-3 px-4 font-semibold text-sm transition-colors border-b-2 whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'ngo-verification'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <ShieldCheck className="w-4 h-4" /> NGO Verification
            {pendingNgos.length > 0 && (
              <span className="px-2 py-0.5 text-xs bg-amber-500 text-slate-950 font-bold rounded-full">
                {pendingNgos.length}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('project-approvals')}
            className={`pb-3 px-4 font-semibold text-sm transition-colors border-b-2 whitespace-nowrap flex items-center gap-2 ${
              activeTab === 'project-approvals'
                ? 'border-emerald-500 text-emerald-400'
                : 'border-transparent text-slate-400 hover:text-slate-200'
            }`}
          >
            <FolderCheck className="w-4 h-4" /> Initiative Approvals
            {pendingProjects.length > 0 && (
              <span className="px-2 py-0.5 text-xs bg-amber-500 text-slate-950 font-bold rounded-full">
                {pendingProjects.length}
              </span>
            )}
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
                  {formatINR(stats?.totalDonatedAmount ?? 0)}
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
                  {formatINR(stats?.totalUtilizedAmount ?? 0)}
                </div>
                <div className="text-xs text-slate-400 mt-2">Backed by vendor invoices</div>
              </div>

              <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800">
                <div className="flex items-center justify-between text-slate-400 mb-2">
                  <span className="text-xs font-semibold uppercase tracking-wider">Verified NGOs</span>
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="text-2xl font-bold text-white">{stats?.verifiedNgos ?? ngos.length} NGOs</div>
                <div className="text-xs text-slate-400 mt-2">Approved by platform reviewers</div>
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

            {operationMessage && (
              <div
                className={`mb-6 p-4 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                  operationMessage.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {operationMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span>{operationMessage.text}</span>
              </div>
            )}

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
                  required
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

            {operationMessage && (
              <div
                className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                  operationMessage.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {operationMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span>{operationMessage.text}</span>
              </div>
            )}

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
                          {exp.project?.ngo?.name || 'Partner NGO'}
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
                          {exp.evidence.map((item) => <EvidenceAttachment item={item} key={item.id} managed />)}
                        </div>
                      </div>
                    )}

                    {expenseRejection?.id === exp.id && <form className="grid gap-2" onSubmit={(event) => {
                      event.preventDefault();
                      void handleVerifyExpense(exp.id, 'REJECTED', expenseRejection.reason);
                    }}>
                      <label className="grid gap-1 text-sm">Reason for rejection
                        <textarea rows={3} required maxLength={1000} disabled={reviewing} value={expenseRejection.reason}
                          onChange={(event) => setExpenseRejection({ id: exp.id, reason: event.target.value })}
                          className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2" />
                      </label>
                      <div className="flex flex-wrap gap-2">
                        <button disabled={reviewing || !expenseRejection.reason.trim()} className="rounded-lg border border-rose-700 px-3 py-2 text-sm text-rose-200 disabled:opacity-50">Reject expense</button>
                        <button type="button" disabled={reviewing} onClick={() => setExpenseRejection(undefined)} className="px-3 py-2 text-sm text-slate-300">Cancel</button>
                      </div>
                    </form>}
                    <div className="flex flex-wrap justify-end gap-3 pt-2">
                      <button
                        type="button"
                        disabled={reviewing || expenseRejection?.id === exp.id}
                        onClick={() => setExpenseRejection({ id: exp.id, reason: '' })}
                        className="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold transition-colors flex items-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4" /> Reject
                      </button>
                      <button
                        type="button"
                        disabled={reviewing || !exp.evidence?.some((item) => item.verificationStatus === 'PENDING')}
                        onClick={() => void handleVerifyExpense(exp.id, 'VERIFIED')}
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
                auditLogs.map((log) => (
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

        {/* Tab 5: NGO Verification */}
        {activeTab === 'ngo-verification' && (
          <div className="space-y-4">
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
              <div className="flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="text-lg font-bold text-white">NGO Verification Queue</h3>
                  <p className="text-xs text-slate-400">Review compliance documentation, 80G/12A certificates, and grant platform verification status.</p>
                </div>
              </div>
            </div>

            {operationMessage && (
              <div
                className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                  operationMessage.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {operationMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span>{operationMessage.text}</span>
              </div>
            )}

            {pendingNgos.length === 0 ? (
              <div className="text-center py-16 bg-slate-900 border border-slate-800 rounded-2xl">
                <ShieldCheck className="w-10 h-10 text-emerald-400 mx-auto mb-3 opacity-60" />
                <h3 className="text-lg font-bold text-white">All Clear! No Pending NGO Applications</h3>
                <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
                  All registered NGOs on the platform have been verified or audited.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {pendingNgos.map((ngo) => (
                  <div key={ngo.id} className="p-6 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-white text-base">{ngo.name}</span>
                        <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                          {ngo.verificationStatus}
                        </span>
                      </div>
                      <div className="text-xs text-slate-400">{ngo.email} · Reg #{ngo.registrationNumber}</div>
                      <div className="text-xs text-slate-500 line-clamp-2 max-w-2xl">{ngo.description}</div>
                      <ul className="space-y-1 pt-2 text-sm">
                        {ngo.verificationDocuments?.filter((url) => /^https:\/\//i.test(url)).map((url, index) => <li key={url}>
                          <a href={url} target="_blank" rel="noreferrer" className="text-emerald-300 underline">Review verification document {index + 1}</a>
                        </li>)}
                      </ul>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        onClick={async () => {
                          try {
                            await apiClient.patch(`/ngos/${ngo.id}/verify`, { status: 'VERIFIED' });
                            setPendingNgos((prev) => prev.filter((n) => n.id !== ngo.id));
                            setOperationMessage({ type: 'success', text: `Verified ${ngo.name} successfully.` });
                            setTimeout(() => setOperationMessage(null), 4000);
                          } catch (error) {
                            setOperationMessage({ type: 'error', text: apiError(error, 'Verification failed.') });
                          }
                        }}
                        className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold transition-colors flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Verify
                      </button>
                      <button
                        onClick={async () => {
                          try {
                            await apiClient.patch(`/ngos/${ngo.id}/verify`, { status: 'REJECTED' });
                            setPendingNgos((prev) => prev.filter((n) => n.id !== ngo.id));
                            setOperationMessage({ type: 'success', text: `Rejected ${ngo.name}.` });
                            setTimeout(() => setOperationMessage(null), 4000);
                          } catch (error) {
                            setOperationMessage({ type: 'error', text: apiError(error, 'Rejection failed.') });
                          }
                        }}
                        className="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold transition-colors flex items-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4" /> Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Tab 6: Initiative Approvals */}
        {activeTab === 'project-approvals' && (
          <div className="space-y-4">
            <div className="p-4 bg-slate-900 border border-slate-800 rounded-xl">
              <div className="flex items-center gap-3">
                <FolderCheck className="w-5 h-5 text-emerald-400" />
                <div>
                  <h3 className="text-lg font-bold text-white">Initiative Approval Queue</h3>
                  <p className="text-xs text-slate-400">
                    Review, audit, and activate proposed project initiatives submitted by partner NGOs.
                  </p>
                </div>
              </div>
            </div>

            {operationMessage && (
              <div
                className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
                  operationMessage.type === 'success'
                    ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                    : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
                }`}
              >
                {operationMessage.type === 'success' ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
                )}
                <span>{operationMessage.text}</span>
              </div>
            )}

            {pendingProjects.length === 0 ? (
              <div className="text-center py-16 bg-slate-900 border border-slate-800 rounded-2xl">
                <FolderCheck className="w-10 h-10 text-emerald-400 mx-auto mb-3 opacity-60" />
                <h3 className="text-lg font-bold text-white">All Clear! No Pending Initiatives</h3>
                <p className="text-sm text-slate-400 mt-1 max-w-md mx-auto">
                  All submitted NGO initiatives have been reviewed and approved.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {pendingProjects.map((project) => (
                  <div key={project.id} className="p-6 bg-slate-900 border border-slate-800 rounded-2xl space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-slate-800">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-white text-base">{project.title}</h4>
                          <span className="text-[10px] uppercase font-bold px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            {project.status?.replace('_', ' ')}
                          </span>
                        </div>
                        <div className="text-xs text-slate-400 flex items-center gap-2 flex-wrap">
                          <span>NGO: <strong className="text-white">{project.ngo?.name || 'Partner NGO'}</strong></span>
                          <span>•</span>
                          <span>Location: {project.location || 'Not specified'}</span>
                          {project.targetBeneficiaries && (
                            <>
                              <span>•</span>
                              <span>Target: {project.targetBeneficiaries}</span>
                            </>
                          )}
                        </div>
                        <p className="text-xs text-slate-400 mt-2 max-w-3xl leading-relaxed">
                          {project.description}
                        </p>
                      </div>
                      <div className="text-left sm:text-right shrink-0">
                        <div className="text-xs uppercase text-slate-400 font-semibold">Funding Target</div>
                        <div className="text-xl font-extrabold text-emerald-400">
                          ₹{Number(project.fundingGoal).toLocaleString('en-IN')}
                        </div>
                      </div>
                    </div>

                    {/* Funding Categories Preview */}
                    {project.fundingCategories && project.fundingCategories.length > 0 && (
                      <div>
                        <div className="text-xs font-semibold text-slate-400 mb-2">Itemized Budget Categories:</div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                          {project.fundingCategories.map((cat) => (
                            <div key={cat.id} className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                              <div className="font-semibold text-white">{cat.name}</div>
                              <div className="text-emerald-400 font-bold mt-0.5">₹{Number(cat.requiredAmount).toLocaleString('en-IN')}</div>
                              {cat.unitCost && (
                                <div className="text-[10px] text-slate-500 mt-0.5">
                                  ₹{Number(cat.unitCost).toLocaleString('en-IN')} {cat.unitLabel ? `per ${cat.unitLabel}` : ''}
                                </div>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        onClick={() => handleUpdateProjectStatus(project.id, 'REJECTED', project.title)}
                        className="px-4 py-2 rounded-xl bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 text-xs font-bold transition-colors flex items-center gap-1.5"
                      >
                        <XCircle className="w-4 h-4" /> Reject Initiative
                      </button>
                      <button
                        onClick={() => handleUpdateProjectStatus(project.id, 'ACTIVE', project.title)}
                        className="px-5 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-slate-950 text-xs font-bold transition-colors flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-4 h-4" /> Approve & Activate Initiative
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
