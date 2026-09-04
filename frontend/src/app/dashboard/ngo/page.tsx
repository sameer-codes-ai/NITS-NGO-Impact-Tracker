'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/useAuth';
import { apiClient, createUtilization, createProjectUpdate, FALLBACK_PROJECTS } from '@/lib/api';
import { Project } from '@/types';
import { Building, Plus, FileText, CheckCircle2, Send, Loader2, AlertCircle } from 'lucide-react';

export default function NGODashboardPage() {
  const { user, loading, authorized } = useAuth({
    requiredRoles: ['NGO_ADMIN', 'ADMIN', 'SUPER_ADMIN'],
  });

  const [projects, setProjects] = useState<Project[]>([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [activeForm, setActiveForm] = useState<'EXPENSE' | 'UPDATE'>('EXPENSE');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Expense Form State
  const [expenseData, setExpenseData] = useState({
    projectId: '',
    amount: '',
    category: 'Operations & Procurement',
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
        const res = await apiClient.get('/projects');
        const list: Project[] = res.data?.data || res.data || FALLBACK_PROJECTS;
        const projectList = Array.isArray(list) && list.length > 0 ? list : FALLBACK_PROJECTS;
        setProjects(projectList);

        if (projectList.length > 0) {
          const initialId = projectList[0].id;
          setExpenseData((prev) => ({ ...prev, projectId: prev.projectId || initialId }));
          setUpdateData((prev) => ({ ...prev, projectId: prev.projectId || initialId }));
        }
      } catch {
        setProjects(FALLBACK_PROJECTS);
        if (FALLBACK_PROJECTS.length > 0) {
          const initialId = FALLBACK_PROJECTS[0].id;
          setExpenseData((prev) => ({ ...prev, projectId: prev.projectId || initialId }));
          setUpdateData((prev) => ({ ...prev, projectId: prev.projectId || initialId }));
        }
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

  const handleExpenseSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!expenseData.amount || !expenseData.description || !expenseData.projectId) {
      setMessage({ type: 'error', text: 'Please fill in all required fields.' });
      return;
    }

    setSubmitting(true);
    setMessage(null);

    try {
      await createUtilization({
        projectId: expenseData.projectId,
        amount: parseFloat(expenseData.amount),
        category: expenseData.category,
        date: new Date().toISOString(),
        description: expenseData.description,
        vendorName: expenseData.vendorName,
        evidenceUrl:
          expenseData.evidenceUrl ||
          'https://images.unsplash.com/photo-1588072432836-e10032774350?auto=format&fit=crop&w=800&q=80',
        evidenceType: 'INVOICE_AND_RECEIPT',
      });

      setMessage({ type: 'success', text: 'Fund utilization expense and evidence successfully recorded!' });
      setExpenseData((prev) => ({
        ...prev,
        amount: '',
        category: 'Operations & Procurement',
        description: '',
        vendorName: '',
        evidenceUrl: '',
      }));
    } catch {
      setMessage({ type: 'error', text: 'Failed to record expense. Please try again.' });
    } finally {
      setSubmitting(false);
      setTimeout(() => setMessage(null), 5000);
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
        milestoneTitle: updateData.milestoneTitle,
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
            <CheckCircle2 className="w-3.5 h-3.5" /> Verified Status
          </span>
          <Link
            href="/projects/new"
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
      </div>

      {/* FORM 1: LOG EXPENSE */}
      {activeForm === 'EXPENSE' && (
        <form onSubmit={handleExpenseSubmit} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4 text-xs">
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
                onChange={(e) => setExpenseData({ ...expenseData, projectId: e.target.value })}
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
              <label className="block text-slate-300 font-semibold mb-1">Expense Category</label>
              <input
                type="text"
                value={expenseData.category}
                onChange={(e) => setExpenseData({ ...expenseData, category: e.target.value })}
                placeholder="e.g. Equipment, Training, Logistics"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-emerald-500"
              />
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
    </div>
  );
}
