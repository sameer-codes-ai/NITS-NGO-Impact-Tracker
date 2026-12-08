'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/useAuth';
import { apiClient, apiError, createUtilization, createProjectUpdate } from '@/lib/api';
import { Project } from '@/types';
import { Building, Plus, FileText, CheckCircle2, Send, Loader2, AlertCircle } from 'lucide-react';

export default function NGODashboardPage() {
  const { user, loading, authorized } = useAuth({
    requiredRoles: ['NGO_ADMIN', 'ADMIN', 'SUPER_ADMIN'],
  });

  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [activeForm, setActiveForm] = useState<'EXPENSE' | 'UPDATE' | 'PROJECTS'>('EXPENSE');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Expense Form State
  const [expenseData, setExpenseData] = useState({
    projectId: '',
    amount: '',
    fundingCategoryId: '',
    description: '',
    vendorName: '',
    evidenceUrl: '',
  });

  // Update Form State
  const [updateData, setUpdateData] = useState({
    projectId: '',
    title: '',
    milestoneTitle: '',
    content: '',
    mediaUrl: '',
  });

  // Fetch projects on mount
  useEffect(() => {
    async function loadProjects() {
      try {
        setLoadingProjects(true);
        const res = await apiClient.get('/projects/mine');
        const list: Project[] = res.data?.data || res.data || [];
        const projectList = Array.isArray(list) ? list : [];
        setProjects(projectList);

        if (projectList.length > 0) {
          const initialId = projectList[0].id;
          setExpenseData((prev) => ({
            ...prev,
            projectId: prev.projectId || initialId,
            fundingCategoryId: prev.fundingCategoryId || projectList[0].fundingCategories?.[0]?.id || '',
          }));
          setUpdateData((prev) => ({ ...prev, projectId: prev.projectId || initialId }));
        }
      } catch {
        setProjects([]);
        setMessage({ type: 'error', text: 'We could not load your projects. Please try again.' });
      } finally {
        setLoadingProjects(false);
      }
    }

    if (authorized) {
      loadProjects();
    }
  }, [authorized]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-emerald-500 animate-spin" />
          <p className="text-sm text-slate-400">Loading NGO Portal...</p>
        </div>
      </div>
    );
  }

  if (!authorized) {
    return null;
  }

  const currentProject = projects.find((project) => project.id === expenseData.projectId);
  const currentCategories = currentProject?.fundingCategories || [];
  const selectedCategory = currentCategories.find((cat) => cat.id === expenseData.fundingCategoryId);
  const allocatedAmount = Number(selectedCategory?.allocatedAmount || 0);
  const utilizedAmount = Number(selectedCategory?.utilizedAmount || 0);
  const availableBalance = Math.max(0, allocatedAmount - utilizedAmount);

  const handleExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseData.amount || !expenseData.description || !expenseData.projectId || !expenseData.fundingCategoryId) {
      setMessage({ type: 'error', text: 'Please fill in all required fields.' });
      return;
    }

    const numAmount = parseFloat(expenseData.amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setMessage({ type: 'error', text: 'Please enter a valid expense amount greater than 0.' });
      return;
    }

    if (numAmount > availableBalance) {
      setMessage({
        type: 'error',
        text: `Expense amount (₹${numAmount.toLocaleString('en-IN')}) exceeds available funds (₹${availableBalance.toLocaleString('en-IN')}) for "${selectedCategory?.name || 'this category'}".`,
      });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      await createUtilization({
        projectId: expenseData.projectId,
        fundingCategoryId: expenseData.fundingCategoryId,
        amount: numAmount,
        expenseDate: new Date().toISOString(),
        description: expenseData.description,
        vendorName: expenseData.vendorName,
        evidence: expenseData.evidenceUrl ? [{
          fileUrl: expenseData.evidenceUrl,
          fileType: 'INVOICE',
          title: 'Expense evidence',
        }] : [],
      });

      setMessage({ type: 'success', text: 'Fund utilization expense and evidence successfully recorded!' });

      // Refresh projects to get updated utilizedAmount
      try {
        const refreshRes = await apiClient.get('/projects/mine');
        const refreshedList: Project[] = refreshRes.data?.data || refreshRes.data || [];
        setProjects(Array.isArray(refreshedList) ? refreshedList : []);
      } catch {}

      setExpenseData((prev) => ({
        ...prev,
        amount: '',
        description: '',
        vendorName: '',
        evidenceUrl: '',
      }));
    } catch (error) {
      setMessage({
        type: 'error',
        text: apiError(error, 'Failed to record expense. Please verify available funds and try again.'),
      });
    } finally {
      setSubmitting(false);
      setTimeout(() => setMessage(null), 6000);
    }
  };

  const handleUpdateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!updateData.title || !updateData.content || !updateData.projectId) {
      setMessage({ type: 'error', text: 'Please fill in all required fields.' });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      await createProjectUpdate({
        projectId: updateData.projectId,
        title: updateData.title,
        content: updateData.content,
        mediaUrls: updateData.mediaUrl ? [updateData.mediaUrl] : [],
      });

      setMessage({ type: 'success', text: 'Project milestone update successfully published!' });
      setUpdateData((prev) => ({
        ...prev,
        title: '',
        milestoneTitle: '',
        content: '',
        mediaUrl: '',
      }));
    } catch {
      setMessage({ type: 'error', text: 'Failed to publish update. Please try again.' });
    } finally {
      setSubmitting(false);
      setTimeout(() => setMessage(null), 5000);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {/* Header */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold shrink-0">
            <Building className="w-6 h-6" />
          </div>
          <div>
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">NGO Administrator Portal</span>
            <h1 className="text-lg font-bold text-white">{user?.name || 'NGO Partner Organization'}</h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="bg-emerald-950/60 text-emerald-400 border border-emerald-800/40 text-xs font-bold px-3 py-1.5 rounded-full flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" /> Organization workspace
          </span>
          <Link
            href="/dashboard/ngo/projects/new"
            className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 transition-colors shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>New Project</span>
          </Link>
        </div>
      </div>

      {/* Notifications */}
      {message && (
        <div
          className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
            message.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/40 text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/40 text-rose-400'
          }`}
        >
          {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex border-b border-slate-800 gap-4">
        <button
          type="button"
          onClick={() => {
            setActiveForm('EXPENSE');
            setMessage(null);
          }}
          className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors ${
            activeForm === 'EXPENSE' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Log Expense</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveForm('UPDATE');
            setMessage(null);
          }}
          className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors ${
            activeForm === 'UPDATE' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Send className="w-4 h-4" />
          <span>Post Update</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setActiveForm('PROJECTS');
            setMessage(null);
          }}
          className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors ${
            activeForm === 'PROJECTS' ? 'border-emerald-500 text-emerald-400' : 'border-transparent text-slate-400 hover:text-white'
          }`}
        >
          <Building className="w-4 h-4" />
          <span>My Projects ({projects.length})</span>
        </button>
      </div>

      {/* FORM 1: LOG EXPENSE */}
      {activeForm === 'EXPENSE' && (
        <form id="expense-entry" onSubmit={handleExpenseSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 text-xs">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-bold text-white">Log Verified Fund Utilization</h2>
            <p className="text-slate-400 text-xs mt-0.5">Record an expense item with supporting invoice or receipt evidence.</p>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Target Project *</label>
            {loadingProjects ? (
              <div className="text-slate-500 text-xs py-2">Loading projects...</div>
            ) : (
              <select
                required
                value={expenseData.projectId}
                onChange={(e) => {
                  const project = projects.find((item) => item.id === e.target.value);
                  setExpenseData({
                    ...expenseData,
                    projectId: e.target.value,
                    fundingCategoryId: project?.fundingCategories?.[0]?.id || '',
                  });
                }}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 font-semibold mb-1">Funding category *</label>
              <select
                required
                value={expenseData.fundingCategoryId}
                onChange={(e) => setExpenseData({ ...expenseData, fundingCategoryId: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                <option value="" disabled>Select a funded category</option>
                {currentCategories.map((category) => {
                  const alloc = Number(category.allocatedAmount || 0);
                  const util = Number(category.utilizedAmount || 0);
                  const avail = Math.max(0, alloc - util);
                  return (
                    <option key={category.id} value={category.id}>
                      {category.name} — Avail: ₹{avail.toLocaleString('en-IN')} (Allocated: ₹{alloc.toLocaleString('en-IN')})
                    </option>
                  );
                })}
              </select>
            </div>

            <div>
              <label className="block text-slate-300 font-semibold mb-1">Amount Spent (₹) *</label>
              <input
                type="number"
                required
                min="1"
                placeholder="e.g. 25000"
                value={expenseData.amount}
                onChange={(e) => setExpenseData({ ...expenseData, amount: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white font-bold focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {selectedCategory && (
            <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-400 font-medium">Category Budget Status:</span>
                <span className={`font-bold px-2 py-0.5 rounded-md text-[11px] ${
                  availableBalance > 0
                    ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                }`}>
                  {availableBalance > 0 ? `₹${availableBalance.toLocaleString('en-IN')} Available` : '₹0 Available'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[11px] pt-1 border-t border-slate-800/60">
                <div>
                  <span className="text-slate-500 block">Allocated</span>
                  <span className="text-slate-300 font-semibold">₹{allocatedAmount.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Utilized</span>
                  <span className="text-slate-300 font-semibold">₹{utilizedAmount.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="text-slate-500 block">Remaining</span>
                  <span className={`font-bold ${availableBalance > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    ₹{availableBalance.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
              {availableBalance === 0 && (
                <p className="text-[11px] text-amber-400/90 pt-1">
                  ⚠️ Notice: No verified donor funds are currently available in this category. Expenses can only be claimed against verified contributions already received for this category.
                </p>
              )}
            </div>
          )}

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Vendor / Recipient Name</label>
            <input
              type="text"
              placeholder="e.g. TechAid Solutions Pvt Ltd"
              value={expenseData.vendorName}
              onChange={(e) => setExpenseData({ ...expenseData, vendorName: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Expenditure Description *</label>
            <textarea
              rows={3}
              required
              placeholder="Detail what was purchased or distributed..."
              value={expenseData.description}
              onChange={(e) => setExpenseData({ ...expenseData, description: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Evidence Invoice / Receipt Image URL</label>
            <input
              type="url"
              placeholder="https://..."
              value={expenseData.evidenceUrl}
              onChange={(e) => setExpenseData({ ...expenseData, evidenceUrl: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || projects.length === 0}
            className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold px-6 py-3 rounded-xl transition-all shadow-md shadow-emerald-500/20 text-sm flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Submitting Expense...</span>
              </>
            ) : (
              <span>Submit Expense & Calculate Transparency Score</span>
            )}
          </button>
        </form>
      )}

      {/* FORM 2: POST UPDATE */}
      {activeForm === 'UPDATE' && (
        <form onSubmit={handleUpdateSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 text-xs">
          <div className="border-b border-slate-800 pb-3">
            <h2 className="text-lg font-bold text-white">Publish Project Update</h2>
            <p className="text-slate-400 text-xs mt-0.5">Share milestone progress, photos, and news with donors and followers.</p>
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Target Project *</label>
            {loadingProjects ? (
              <div className="text-slate-500 text-xs py-2">Loading projects...</div>
            ) : (
              <select
                required
                value={updateData.projectId}
                onChange={(e) => setUpdateData({ ...updateData, projectId: e.target.value })}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-emerald-500"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Update Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. Phase 2 Uniform Distribution Complete"
              value={updateData.title}
              onChange={(e) => setUpdateData({ ...updateData, title: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Milestone Tag (Optional)</label>
            <input
              type="text"
              placeholder="e.g. 50 Students Equipped"
              value={updateData.milestoneTitle}
              onChange={(e) => setUpdateData({ ...updateData, milestoneTitle: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Update Content *</label>
            <textarea
              rows={4}
              required
              placeholder="Write detailed progress report for donors..."
              value={updateData.content}
              onChange={(e) => setUpdateData({ ...updateData, content: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-slate-300 font-semibold mb-1">Media / Photo URL (Optional)</label>
            <input
              type="url"
              placeholder="https://images.unsplash.com/..."
              value={updateData.mediaUrl}
              onChange={(e) => setUpdateData({ ...updateData, mediaUrl: e.target.value })}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || projects.length === 0}
            className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold px-6 py-3 rounded-xl transition-all shadow-md shadow-emerald-500/20 text-sm flex items-center justify-center gap-2"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Publishing Update...</span>
              </>
            ) : (
              <span>Publish Milestone Update</span>
            )}
          </button>
        </form>
      )}

      {/* PROJECTS LIST */}
      {activeForm === 'PROJECTS' && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-4">
            <div>
              <h2 className="text-lg font-bold text-white">My Projects</h2>
              <p className="text-xs text-slate-400 mt-0.5">All initiatives managed by your organization</p>
            </div>
            <Link href="/dashboard/ngo/projects/new" className="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors">
              + New Project
            </Link>
          </div>
          {loadingProjects ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 text-emerald-500 animate-spin" />
            </div>
          ) : projects.length === 0 ? (
            <div className="text-center py-12 text-slate-500">
              <div className="text-4xl mb-3">📋</div>
              <p className="font-semibold text-sm">No projects yet</p>
              <p className="text-xs mt-1 mb-4">Create your first transparent initiative</p>
              <Link href="/dashboard/ngo/projects/new" className="px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold">
                Create Project
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {projects.map((project) => {
                const goal = Number(project.fundingGoal) || 0;
                const raised = Number(project.amountRaised) || 0;
                const progress = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;

                return (
                  <div key={project.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <Link href={`/dashboard/ngo/projects/${project.id}`} className="font-bold text-white text-sm truncate hover:underline">{project.title}</Link>
                        <div className="text-xs text-slate-400 mt-0.5">{project.location}</div>
                        <div className="flex items-center gap-3 mt-2 flex-wrap">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            project.status === 'ACTIVE' ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' :
                            project.status === 'PENDING_APPROVAL' ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' :
                            'bg-slate-700 text-slate-300 border-slate-600'
                          }`}>{project.status?.replace('_', ' ')}</span>
                          <span className="text-xs text-slate-400">Goal: ₹{goal.toLocaleString()}</span>
                          <span className="text-xs text-emerald-400">Raised: ₹{raised.toLocaleString()}</span>
                          <span className="text-xs text-slate-500">({progress}% funded)</span>
                        </div>
                        <div className="mt-2 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-500 rounded-full"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                      <Link
                        href={`/projects/${project.slug}`}
                        className="shrink-0 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-white text-xs font-medium transition-colors"
                      >
                        View &rarr;
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
