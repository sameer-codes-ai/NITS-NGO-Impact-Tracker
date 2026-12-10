'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/useAuth';
import { apiClient, apiError, createUtilization, createProjectUpdate } from '@/lib/api';
import { Project } from '@/types';
import { Building, Plus, FileText, CheckCircle2, Send, Loader2, AlertCircle } from 'lucide-react';

export default function NGODashboardPage() {
  const { loading, authorized } = useAuth({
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
      <div className="min-h-screen bg-background flex items-center justify-center p-4">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="w-8 h-8 text-accent animate-spin" />
          <p className="text-sm text-muted">Loading NGO Portal...</p>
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
    <div className="site-width space-y-7 py-9 sm:py-12">
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 rounded-3xl border border-frame bg-accent-soft p-6 sm:flex-row sm:items-center sm:p-8">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="display-title text-4xl sm:text-5xl">Project overview</h1>
            <p className="mt-2 text-sm text-muted">Submit expenses and keep supporters up to date.</p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/dashboard/ngo/projects/new"
            className="button button-primary"
          >
            <Plus className="w-4 h-4" />
            <span>New Project</span>
          </Link>
        </div>
      </header>

      {/* Notifications */}
      {message && (
        <div
          className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 border ${
            message.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/40 text-accent'
              : 'bg-rose-500/10 border-rose-500/40 text-danger'
          }`}
        >
          {message.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0" /> : <AlertCircle className="w-4 h-4 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="flex flex-wrap gap-x-2 border-b border-frame" role="group" aria-label="Project actions">
        <button
          type="button"
          onClick={() => {
            setActiveForm('EXPENSE');
            setMessage(null);
          }}
          className={`py-3 px-4 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors ${
            activeForm === 'EXPENSE' ? 'border-emerald-500 text-accent' : 'border-transparent text-muted hover:text-foreground'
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
            activeForm === 'UPDATE' ? 'border-emerald-500 text-accent' : 'border-transparent text-muted hover:text-foreground'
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
            activeForm === 'PROJECTS' ? 'border-emerald-500 text-accent' : 'border-transparent text-muted hover:text-foreground'
          }`}
        >
          <Building className="w-4 h-4" />
          <span>My Projects ({projects.length})</span>
        </button>
      </div>

      {/* FORM 1: LOG EXPENSE */}
      {activeForm === 'EXPENSE' && (
        <form id="expense-entry" onSubmit={handleExpenseSubmit} className="bg-surface border border-frame rounded-2xl p-6 space-y-4 text-xs">
          <div className="border-b border-frame pb-3">
            <h2 className="text-lg font-bold text-foreground">Log Verified Fund Utilization</h2>
            <p className="text-muted text-xs mt-0.5">Record an expense item with supporting invoice or receipt evidence.</p>
          </div>

          <div>
            <label className="block text-muted font-semibold mb-1">Target Project *</label>
            {loadingProjects ? (
              <div className="text-muted text-xs py-2">Loading projects...</div>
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
                className="w-full bg-background border border-frame rounded-xl p-3 text-sm text-foreground focus:outline-none focus:border-emerald-500"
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
              <label className="block text-muted font-semibold mb-1">Funding category *</label>
              <select
                required
                value={expenseData.fundingCategoryId}
                onChange={(e) => setExpenseData({ ...expenseData, fundingCategoryId: e.target.value })}
                className="w-full bg-background border border-frame rounded-xl p-3 text-sm text-foreground focus:outline-none focus:border-emerald-500"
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
              <label className="block text-muted font-semibold mb-1">Amount Spent (₹) *</label>
              <input
                type="number"
                required
                min="1"
                placeholder="e.g. 25000"
                value={expenseData.amount}
                onChange={(e) => setExpenseData({ ...expenseData, amount: e.target.value })}
                className="w-full bg-background border border-frame rounded-xl p-3 text-sm text-foreground font-bold focus:outline-none focus:border-emerald-500"
              />
            </div>
          </div>

          {selectedCategory && (
            <div className="p-3.5 rounded-xl bg-background border border-frame space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-muted font-medium">Category Budget Status:</span>
                <span className={`font-bold px-2 py-0.5 rounded-md text-[11px] ${
                  availableBalance > 0
                    ? 'bg-emerald-500/10 text-accent border border-emerald-500/20'
                    : 'bg-amber-500/10 text-amber-800 border border-amber-500/20'
                }`}>
                  {availableBalance > 0 ? `₹${availableBalance.toLocaleString('en-IN')} Available` : '₹0 Available'}
                </span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-[11px] pt-1 border-t border-frame/60">
                <div>
                  <span className="text-muted block">Allocated</span>
                  <span className="text-muted font-semibold">₹{allocatedAmount.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="text-muted block">Utilized</span>
                  <span className="text-muted font-semibold">₹{utilizedAmount.toLocaleString('en-IN')}</span>
                </div>
                <div>
                  <span className="text-muted block">Remaining</span>
                  <span className={`font-bold ${availableBalance > 0 ? 'text-accent' : 'text-danger'}`}>
                    ₹{availableBalance.toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
              {availableBalance === 0 && (
                <p className="text-[11px] text-amber-800/90 pt-1">
                  ⚠️ Notice: No verified donor funds are currently available in this category. Expenses can only be claimed against verified contributions already received for this category.
                </p>
              )}
            </div>
          )}

          <div>
            <label className="block text-muted font-semibold mb-1">Vendor / Recipient Name</label>
            <input
              type="text"
              placeholder="e.g. TechAid Solutions Pvt Ltd"
              value={expenseData.vendorName}
              onChange={(e) => setExpenseData({ ...expenseData, vendorName: e.target.value })}
              className="w-full bg-background border border-frame rounded-xl p-3 text-sm text-foreground focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-muted font-semibold mb-1">Expenditure Description *</label>
            <textarea
              rows={3}
              required
              placeholder="Detail what was purchased or distributed..."
              value={expenseData.description}
              onChange={(e) => setExpenseData({ ...expenseData, description: e.target.value })}
              className="w-full bg-background border border-frame rounded-xl p-3 text-sm text-foreground focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-muted font-semibold mb-1">Evidence Invoice / Receipt Image URL</label>
            <input
              type="url"
              placeholder="https://..."
              value={expenseData.evidenceUrl}
              onChange={(e) => setExpenseData({ ...expenseData, evidenceUrl: e.target.value })}
              className="w-full bg-background border border-frame rounded-xl p-3 text-sm text-foreground focus:outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || projects.length === 0}
            className="bg-citrus hover:bg-accent-soft disabled:opacity-50 text-foreground font-bold px-6 py-3 rounded-xl transition-all shadow-md shadow-emerald-500/20 text-sm flex items-center justify-center gap-2"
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
        <form onSubmit={handleUpdateSubmit} className="bg-surface border border-frame rounded-2xl p-6 space-y-4 text-xs">
          <div className="border-b border-frame pb-3">
            <h2 className="text-lg font-bold text-foreground">Publish Project Update</h2>
            <p className="text-muted text-xs mt-0.5">Share milestone progress, photos, and news with donors and followers.</p>
          </div>

          <div>
            <label className="block text-muted font-semibold mb-1">Target Project *</label>
            {loadingProjects ? (
              <div className="text-muted text-xs py-2">Loading projects...</div>
            ) : (
              <select
                required
                value={updateData.projectId}
                onChange={(e) => setUpdateData({ ...updateData, projectId: e.target.value })}
                className="w-full bg-background border border-frame rounded-xl p-3 text-sm text-foreground focus:outline-none focus:border-emerald-500"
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
            <label className="block text-muted font-semibold mb-1">Update Title *</label>
            <input
              type="text"
              required
              placeholder="e.g. Phase 2 Uniform Distribution Complete"
              value={updateData.title}
              onChange={(e) => setUpdateData({ ...updateData, title: e.target.value })}
              className="w-full bg-background border border-frame rounded-xl p-3 text-sm text-foreground focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-muted font-semibold mb-1">Milestone Tag (Optional)</label>
            <input
              type="text"
              placeholder="e.g. 50 Students Equipped"
              value={updateData.milestoneTitle}
              onChange={(e) => setUpdateData({ ...updateData, milestoneTitle: e.target.value })}
              className="w-full bg-background border border-frame rounded-xl p-3 text-sm text-foreground focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-muted font-semibold mb-1">Update Content *</label>
            <textarea
              rows={4}
              required
              placeholder="Write detailed progress report for donors..."
              value={updateData.content}
              onChange={(e) => setUpdateData({ ...updateData, content: e.target.value })}
              className="w-full bg-background border border-frame rounded-xl p-3 text-sm text-foreground focus:outline-none focus:border-emerald-500"
            />
          </div>

          <div>
            <label className="block text-muted font-semibold mb-1">Media / Photo URL (Optional)</label>
            <input
              type="url"
              placeholder="https://images.unsplash.com/..."
              value={updateData.mediaUrl}
              onChange={(e) => setUpdateData({ ...updateData, mediaUrl: e.target.value })}
              className="w-full bg-background border border-frame rounded-xl p-3 text-sm text-foreground focus:outline-none focus:border-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || projects.length === 0}
            className="bg-citrus hover:bg-accent-soft disabled:opacity-50 text-foreground font-bold px-6 py-3 rounded-xl transition-all shadow-md shadow-emerald-500/20 text-sm flex items-center justify-center gap-2"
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
        <div className="bg-surface border border-frame rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-frame pb-4">
            <div>
              <h2 className="text-lg font-bold text-foreground">My Projects</h2>
              <p className="text-xs text-muted mt-0.5">All initiatives managed by your organization</p>
            </div>
            <Link href="/dashboard/ngo/projects/new" className="px-3 py-1.5 rounded-xl bg-citrus hover:bg-accent-soft text-foreground text-xs font-bold transition-colors">
              + New Project
            </Link>
          </div>
          {loadingProjects ? (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 text-accent animate-spin" />
            </div>
          ) : projects.length === 0 ? (
            <div className="text-center py-12 text-muted">
              <div className="text-4xl mb-3">📋</div>
              <p className="font-semibold text-sm">No projects yet</p>
              <p className="text-xs mt-1 mb-4">Create your first transparent initiative</p>
              <Link href="/dashboard/ngo/projects/new" className="px-4 py-2 rounded-xl bg-citrus hover:bg-accent-soft text-foreground text-xs font-bold">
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
                  <div key={project.id} className="p-4 rounded-xl bg-background border border-frame">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1 min-w-0">
                        <Link href={`/dashboard/ngo/projects/${project.id}`} className="font-bold text-foreground text-sm truncate hover:underline">{project.title}</Link>
                        <div className="text-xs text-muted mt-0.5">{project.location}</div>
                        <div className="flex items-center gap-3 mt-2 flex-wrap">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                            project.status === 'ACTIVE' ? 'bg-emerald-500/10 text-accent border-emerald-500/20' :
                            project.status === 'PENDING_APPROVAL' ? 'bg-amber-500/10 text-amber-800 border-amber-500/20' :
                            'bg-frame text-muted border-frame'
                          }`}>{project.status?.replace('_', ' ')}</span>
                          <span className="text-xs text-muted">Goal: ₹{goal.toLocaleString()}</span>
                          <span className="text-xs text-accent">Raised: ₹{raised.toLocaleString()}</span>
                          <span className="text-xs text-muted">({progress}% funded)</span>
                        </div>
                        <div className="mt-2 h-1.5 bg-subtle rounded-full overflow-hidden">
                          <div
                            className="h-full bg-citrus rounded-full"
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>
                      <Link
                        href={`/projects/${project.slug}`}
                        className="shrink-0 px-3 py-1.5 rounded-lg bg-subtle hover:bg-frame text-foreground text-xs font-medium transition-colors"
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
