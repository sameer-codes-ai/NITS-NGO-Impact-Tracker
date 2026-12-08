'use client';

import { useState, type FormEvent } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { LoadState, WorkspacePage, field, panel, primary, secondary } from '@/components/ui/WorkspacePage';
import { apiClient, apiError } from '@/lib/api';
import { formatINR, toPaise } from '@/lib/money';
import { useApiResource } from '@/lib/useApiResource';
import type { Project } from '@/types';
import { EvidenceAttachment } from '@/components/EvidenceAttachment';

const tabs = ['Overview', 'Funding', 'Expenses', 'Milestones', 'Updates'] as const;
type Section = typeof tabs[number];

export default function ManagedProjectPage() {
  const { id } = useParams<{ id: string }>();
  const resource = useApiResource<Project>(`/projects/mine/${encodeURIComponent(id)}`);
  const evidenceConfig = useApiResource<{ uploadsAvailable: boolean }>('/expenses/evidence/config');
  const [tab, setTab] = useState<Section>('Overview');
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string }>();

  async function mutate(path: string, data: Record<string, unknown>, success: string, method: 'patch' | 'post' = 'patch') {
    setBusy(true);
    setMessage(undefined);
    try {
      await apiClient[method](path, data);
      setEditing(false);
      setMessage({ error: false, text: success });
      resource.retry();
    } catch (cause) {
      setMessage({ error: true, text: apiError(cause, 'The change could not be saved.') });
    } finally { setBusy(false); }
  }

  if (resource.status !== 'ready') return <WorkspacePage title="Project">
    <LoadState error={resource.status === 'error' ? resource.error : undefined} retry={resource.retry} />
  </WorkspacePage>;
  const project = resource.data;
  const categories = project.fundingCategories ?? [];
  const allocated = categories.reduce((total, category) => total + toPaise(category.allocatedAmount), 0);

  function edit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    void mutate(`/projects/mine/${id}`, { title: data.get('title'), location: data.get('location'), description: data.get('description') },
      'Project changes saved.');
  }

  async function upload(event: FormEvent<HTMLFormElement>, expenseId: string) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);
    const file = data.get('file');
    if (!(file instanceof File) || !file.size || file.size > 5 * 1024 * 1024) {
      setMessage({ error: true, text: 'Choose a PDF, JPEG, or PNG file up to 5 MB.' });
      return;
    }
    setBusy(true);
    setMessage(undefined);
    try {
      await apiClient.post(`/expenses/${expenseId}/evidence-file`, data);
      form.reset();
      setMessage({ error: false, text: 'Evidence uploaded and submitted for review.' });
      resource.retry();
    } catch (cause) {
      setMessage({ error: true, text: apiError(cause, 'Evidence could not be uploaded.') });
    } finally { setBusy(false); }
  }

  return <WorkspacePage title={project.title} subtitle={`${project.ngo?.name ?? 'Your organization'} · ${project.status.replaceAll('_', ' ')}`}
    action={<Link href="/dashboard/ngo/projects" className={secondary}>All projects</Link>}>
    <div className="flex flex-wrap gap-2" aria-label="Project sections">
      {tabs.map((label) => <button type="button" aria-pressed={tab === label} key={label} onClick={() => setTab(label)} className={tab === label ? primary : secondary}>{label}</button>)}
    </div>
    {message && <p role={message.error ? 'alert' : 'status'} className={message.error ? 'text-rose-200' : 'text-emerald-200'}>{message.text}</p>}
    {tab === 'Overview' && <div className={`${panel} space-y-4`}>
      {editing ? <form onSubmit={edit} className="space-y-4">
        <label className="grid gap-1 text-sm">Project title<input name="title" className={field} required maxLength={140} defaultValue={project.title} /></label>
        <label className="grid gap-1 text-sm">Location<input name="location" className={field} required maxLength={200} defaultValue={project.location} /></label>
        <label className="grid gap-1 text-sm">Description<textarea name="description" className={field} rows={6} required maxLength={5000} defaultValue={project.description} /></label>
        <div className="flex gap-2"><button disabled={busy} className={primary}>Save changes</button><button type="button" className={secondary} disabled={busy} onClick={() => setEditing(false)}>Cancel</button></div>
      </form> : <>
        <h2 className="font-semibold">Project details</h2>
        <p className="whitespace-pre-wrap text-sm text-slate-300">{project.description}</p>
        <p className="text-sm text-slate-300">{project.location}{project.targetBeneficiaries ? ` · ${project.targetBeneficiaries}` : ''}</p>
        <button type="button" className={secondary} onClick={() => setEditing(true)}>Edit project</button>
      </>}
    </div>}
    {tab === 'Funding' && <>
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {[['Goal', project.fundingGoal], ['Raised', project.amountRaised], ['Allocated', allocated / 100], ['Verified spending', project.amountUtilized ?? 0]].map(([label, amount]) =>
          <div key={label} className={panel}><dt className="text-sm text-slate-300">{label}</dt><dd className="mt-2 text-lg font-semibold">{formatINR(amount)}</dd></div>)}
      </dl>
      <div className={panel}><h2 className="mb-3 font-semibold">Funding categories</h2>
        <ul className="divide-y divide-slate-800">{categories.map((category) => <li key={category.id} className="flex flex-wrap justify-between gap-2 py-3 text-sm">
          <span className="font-medium">{category.name}</span>
          <span className="text-slate-300">{formatINR(category.allocatedAmount)} allocated · {formatINR(category.utilizedAmount ?? 0)} verified</span>
        </li>)}</ul>
      </div>
    </>}
    {tab === 'Expenses' && <div className="space-y-3">
      <Link className={secondary} href="/dashboard/ngo#expense-entry">Submit an expense</Link>
      {!project.expenses?.length && <p className={panel}>No expenses have been recorded for this project.</p>}
      {project.expenses?.map((expense) => <section key={expense.id} className={`${panel} space-y-3`}>
        <h2 className="font-medium">{expense.description} · {formatINR(expense.amount)}</h2>
        <p className="text-sm text-slate-300">Status: {expense.status ?? 'Unknown'}</p>
        {expense.status === 'REJECTED' && expense.rejectionReason && <p className="text-sm text-rose-200">{expense.rejectionReason}</p>}
        {expense.evidence?.map((item) => <div key={item.id} className="flex flex-wrap gap-2 text-sm">
          <EvidenceAttachment item={item} managed />
          <span className="text-slate-300">{item.verificationStatus}</span>
        </div>)}
        {expense.status && ['PENDING', 'SUBMITTED', 'REJECTED'].includes(expense.status) && <>
          {evidenceConfig.status === 'ready' && evidenceConfig.data.uploadsAvailable && <form className="grid max-w-lg gap-2" onSubmit={(event) => void upload(event, expense.id)}>
            <label className="grid gap-1 text-sm">Evidence file (PDF, JPEG, or PNG, up to 5 MB)
              <input name="file" type="file" className={field} accept="application/pdf,image/jpeg,image/png" required disabled={busy} />
            </label>
            <p className="text-xs text-slate-300">Use a redacted copy. Verified evidence may be published with the project.</p>
            <button disabled={busy} className={primary}>{busy ? 'Saving…' : 'Upload evidence'}</button>
          </form>}
          <form className="grid max-w-lg gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            void mutate(`/expenses/${expense.id}/resubmit`, {
              evidence: [{ fileUrl: data.get('evidence'), fileType: 'INVOICE', title: 'Supporting evidence' }],
            }, 'Evidence added and expense submitted for review.');
          }}>
          <label className="grid gap-1 text-sm">Evidence URL<input name="evidence" type="url" className={field} required placeholder="https://…" /></label>
          <button disabled={busy} className={secondary}>{expense.status === 'REJECTED' ? 'Resubmit with evidence' : 'Add evidence'}</button>
        </form></>}
      </section>)}
    </div>}
    {tab === 'Milestones' && <div className={`${panel} space-y-4`}>
      <h2 className="font-semibold">Milestones</h2>
      {!project.milestones?.length && <p className="text-sm text-slate-300">No milestones recorded yet.</p>}
      {project.milestones?.map((milestone) => <div key={milestone.id} className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <span>{milestone.title}</span>
        <select aria-label={`Status for ${milestone.title}`} className={field} disabled={busy} value={milestone.status}
          onChange={(event) => void mutate(`/milestones/${milestone.id}/status`, { status: event.target.value }, 'Milestone updated.')}>
          <option value="PENDING">Pending</option><option value="IN_PROGRESS">In progress</option><option value="COMPLETED">Completed</option>
        </select>
      </div>)}
      <form className="flex flex-wrap items-end gap-2" onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        void mutate('/milestones', { projectId: id, title: data.get('title') }, 'Milestone created.', 'post');
      }}>
        <label className="grid flex-1 gap-1 text-sm">New milestone<input name="title" className={field} maxLength={120} required /></label>
        <button disabled={busy} className={primary}>Add milestone</button>
      </form>
    </div>}
    {tab === 'Updates' && <div className={`${panel} space-y-4`}>
      <h2 className="font-semibold">Project updates</h2>
      <ul className="space-y-3">{project.updates?.map((update) => <li key={update.id}><h3 className="font-medium">{update.title}</h3><p className="whitespace-pre-wrap text-sm text-slate-300">{update.content}</p></li>)}</ul>
      <form className="grid gap-3" onSubmit={(event) => {
        event.preventDefault();
        const data = new FormData(event.currentTarget);
        void mutate('/updates', { projectId: id, title: data.get('title'), content: data.get('content') }, 'Update published.', 'post');
      }}>
        <label className="grid gap-1 text-sm">Title<input name="title" className={field} required maxLength={120} /></label>
        <label className="grid gap-1 text-sm">Update<textarea name="content" className={field} required maxLength={5000} rows={4} /></label>
        <button disabled={busy} className={primary}>Publish update</button>
      </form>
    </div>}
  </WorkspacePage>;
}
