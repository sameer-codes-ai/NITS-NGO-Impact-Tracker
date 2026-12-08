'use client';

import { useState, type FormEvent } from 'react';
import { LoadState, WorkspacePage, field, panel, primary } from '@/components/ui/WorkspacePage';
import { apiClient, apiError } from '@/lib/api';
import { useApiResource } from '@/lib/useApiResource';
import type { AuthUser } from '@/lib/useAuth';

export default function ProfilePage() {
  const profile = useApiResource<AuthUser>('/auth/me');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ error: boolean; text: string }>();
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setBusy(true);
    setMessage(undefined);
    try {
      await apiClient.patch('/auth/me', { name: data.get('name'), phone: data.get('phone') });
      setMessage({ error: false, text: 'Profile saved.' });
      profile.retry();
      window.dispatchEvent(new Event('storage'));
    } catch (cause) {
      setMessage({ error: true, text: apiError(cause, 'Your profile could not be saved.') });
    } finally { setBusy(false); }
  }
  return <WorkspacePage title="Your profile" subtitle="Manage the contact information associated with your account.">
    {message && <p role={message.error ? 'alert' : 'status'}>{message.text}</p>}
    {profile.status !== 'ready' ? <LoadState error={profile.status === 'error' ? profile.error : undefined} retry={profile.retry} />
      : <form onSubmit={save} className={`${panel} max-w-lg space-y-4`}>
        <label className="grid gap-1 text-sm">Name<input className={field} name="name" maxLength={120} defaultValue={profile.data.name} required /></label>
        <label className="grid gap-1 text-sm">Email<input className={field} name="email" value={profile.data.email} readOnly /></label>
        <label className="grid gap-1 text-sm">Phone<input className={field} name="phone" type="tel" maxLength={32} defaultValue={profile.data.phone ?? ''} /></label>
        <button type="submit" disabled={busy} className={primary}>{busy ? 'Saving…' : 'Save changes'}</button>
      </form>}
  </WorkspacePage>;
}
