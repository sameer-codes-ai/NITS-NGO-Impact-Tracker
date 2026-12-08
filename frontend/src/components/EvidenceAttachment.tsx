'use client';

import { useState } from 'react';
import { apiClient, apiError } from '@/lib/api';

interface Attachment { id: string; fileUrl: string; title?: string | null }

export function EvidenceAttachment({ item, managed = false }: { item: Attachment; managed?: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const link = URL.parse(item.fileUrl);
  const local = /^storage:expenses\/[0-9a-f]{64}\.(pdf|jpg|png)$/.test(item.fileUrl);
  const title = item.title || 'Supporting evidence';
  async function download() {
    setBusy(true);
    setError('');
    try {
      const response = await apiClient.get<Blob>(`/expenses/evidence/${encodeURIComponent(item.id)}/${managed ? 'managed' : 'public'}`, { responseType: 'blob' });
      const filename = String(response.headers['content-disposition'] ?? '').match(/filename="(evidence\.(pdf|jpg|png))"/)?.[1] ?? 'evidence';
      const objectUrl = URL.createObjectURL(response.data);
      const anchor = document.createElement('a');
      anchor.href = objectUrl;
      anchor.download = filename;
      anchor.click();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 30000);
    } catch (cause) {
      setError(apiError(cause, 'This attachment could not be downloaded.'));
    } finally { setBusy(false); }
  }
  if (local) return <div>
    <button type="button" disabled={busy} onClick={() => void download()} className="text-sm text-emerald-300 underline disabled:opacity-50">
      {busy ? 'Downloading…' : `Download ${title}`}
    </button>
    {error && <p role="alert" className="text-sm text-rose-200">{error}</p>}
  </div>;
  if (!link || link.protocol !== 'https:' || link.username || link.password) return null;
  return <a href={link.href} target="_blank" rel="noreferrer" className="text-sm text-emerald-300 underline">{title}</a>;
}
