'use client';

import { useState, type FormEvent } from 'react';
import { LoadState, WorkspacePage, field, panel, primary, secondary } from '@/components/ui/WorkspacePage';
import { formatINR } from '@/lib/money';
import { apiClient, apiError } from '@/lib/api';
import { useApiResource } from '@/lib/useApiResource';

interface Discrepancy {
  id: string;
  project: string;
  category: string | null;
  storedRaised: string;
  ledgerRaised: string;
  storedSpent: string;
  ledgerSpent: string;
}
interface LegacyContribution { id: string; receiptNumber: string; totalAmount: string; createdAt: string; ngo: { name: string } }

export default function ReportsPage() {
  const report = useApiResource<{ projectsChecked: number; exceptions: Discrepancy[]; legacySuccess: LegacyContribution[]; legacySuccessCount: number }>('/admin/ledger-report');
  const [selected, setSelected] = useState<LegacyContribution>();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected || saving) return;
    const form = new FormData(event.currentTarget);
    setSaving(true);
    setError('');
    setNotice('');
    try {
      await apiClient.patch(`/donations/${encodeURIComponent(selected.id)}/settlement`, {
        status: 'SUCCESS',
        paymentRef: form.get('reference'),
        receivedAmount: Number(form.get('amount')),
      });
      setSelected(undefined);
      setNotice('Historical payment verified.');
      report.retry();
    } catch (cause) {
      setError(apiError(cause, 'The historical payment could not be verified.'));
    } finally {
      setSaving(false);
    }
  }

  return <WorkspacePage title="Ledger reconciliation" subtitle="Compare stored project and category balances with confirmed allocations and verified expenses.">
    {report.status !== 'ready' ? <LoadState error={report.status === 'error' ? report.error : undefined} retry={report.retry} />
      : <>
        <p className={panel}>{report.data.projectsChecked} projects checked · {report.data.exceptions.length} discrepancies</p>
        {report.data.exceptions.length > 0 && <div className={`${panel} overflow-x-auto`}>
          <table className="w-full min-w-140 text-left text-sm">
            <caption className="sr-only">Stored balances and corresponding ledger totals</caption>
            <thead><tr className="border-b border-slate-700">
              {['Project or category', 'Stored raised', 'Ledger raised', 'Stored spent', 'Ledger spent'].map((column) =>
                <th scope="col" key={column} className="p-2">{column}</th>)}
            </tr></thead>
            <tbody>
              {report.data.exceptions.map((row) => <tr key={row.id} className="border-b border-slate-800">
                <th scope="row" className="p-2 font-medium">{row.project}{row.category && <span className="block text-xs text-slate-300">{row.category}</span>}</th>
                {[row.storedRaised, row.ledgerRaised, row.storedSpent, row.ledgerSpent].map((amount, index) => <td key={index} className="p-2 tabular-nums">{formatINR(amount)}</td>)}
              </tr>)}
            </tbody>
          </table>
        </div>}
        <section className={`${panel} space-y-2`}>
          <h2 className="font-semibold">Historical payments to review ({report.data.legacySuccessCount})</h2>
          <p className="text-sm text-slate-300">These records are marked successful without an administrator recorded for settlement. Check them against the payment evidence.</p>
          {notice && <p role="status" className="text-sm text-emerald-300">{notice}</p>}
          {report.data.legacySuccessCount > report.data.legacySuccess.length && <p className="text-sm">Showing the oldest {report.data.legacySuccess.length} records.</p>}
          {selected && <form key={selected.id} onSubmit={verify} className="space-y-3 rounded-lg border border-slate-700 p-4">
            <h3 className="font-semibold">Verify historical payment</h3>
            <p className="break-all text-sm">{selected.receiptNumber} · {selected.ngo.name} · {formatINR(selected.totalAmount)}</p>
            <label className="grid gap-1 text-sm">External payment reference<input name="reference" className={field} required maxLength={128} /></label>
            <label className="grid gap-1 text-sm">Amount received (INR)<input name="amount" type="number" inputMode="decimal" min="1" step="0.01" className={field} required /></label>
            <label className="flex items-start gap-2 text-sm"><input type="checkbox" required />I checked the received amount and reference against the original payment evidence.</label>
            {error && <p role="alert" className="text-sm text-rose-200">{error}</p>}
            <div className="flex flex-wrap gap-2">
              <button className={primary} disabled={saving}>{saving ? 'Verifying…' : 'Verify payment'}</button>
              <button type="button" className={secondary} disabled={saving} onClick={() => { setSelected(undefined); setError(''); }}>Cancel</button>
            </div>
          </form>}
          {report.data.legacySuccess.length === 0 ? <p className="text-sm text-slate-300">No matching records.</p> : <ul className="divide-y divide-slate-800">
            {report.data.legacySuccess.map((record) => <li key={record.id} className="flex flex-wrap justify-between gap-3 py-3 text-sm">
              <span className="break-all">{record.receiptNumber} · {record.ngo.name}</span>
              <span>{formatINR(record.totalAmount)} · {new Date(record.createdAt).toLocaleDateString('en-IN')}</span>
              <button type="button" className={secondary} disabled={saving} onClick={() => { setSelected(record); setError(''); setNotice(''); }}>Review payment</button>
            </li>)}
          </ul>}
        </section>
      </>}
  </WorkspacePage>;
}
