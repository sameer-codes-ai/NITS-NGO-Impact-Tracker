'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isAxiosError } from 'axios';
import { apiClient } from '@/lib/api';
import type { UserRole } from '@/types';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  phone?: string;
}

interface Session {
  user: AuthUser | null;
  loading: boolean;
  error?: string;
}

const anonymous: Session = { user: null, loading: false };
const storageKeys = ['impacttrack_token', 'impacttrack_user', 'ngo_impact_token', 'ngo_impact_user'];

export function useAuth({ requiredRoles, redirectTo = '/login' }: {
  requiredRoles?: UserRole[];
  redirectTo?: string;
} = {}) {
  const router = useRouter();
  const [session, setSession] = useState<Session>({ user: null, loading: true });
  const roleKey = requiredRoles?.join(',') ?? '';

  useEffect(() => {
    let active = true;
    let controller: AbortController | undefined;
    async function refresh() {
      controller?.abort();
      controller = new AbortController();
      const signal = controller.signal;
      try {
        const token = localStorage.getItem('impacttrack_token');
        if (!token) {
          if (active) setSession(anonymous);
          return;
        }
        const { data } = await apiClient.get<AuthUser>('/auth/me', { signal });
        if (!active || signal.aborted) return;
        localStorage.setItem('impacttrack_user', JSON.stringify(data));
        setSession({ user: data, loading: false });
      } catch (error) {
        if (!active || signal.aborted) return;
        if (isAxiosError(error) && error.response?.status === 401) {
          storageKeys.forEach((key) => localStorage.removeItem(key));
          setSession(anonymous);
          window.dispatchEvent(new Event('storage'));
        } else {
          setSession({ ...anonymous, error: 'We could not verify your session. Refresh to try again.' });
        }
      }
    }
    const timer = window.setTimeout(refresh, 0);
    function onStorage(event: Event) {
      const key = (event as StorageEvent).key;
      if (!key || key === 'impacttrack_token') void refresh();
    }
    window.addEventListener('storage', onStorage);
    return () => {
      active = false;
      controller?.abort();
      window.clearTimeout(timer);
      window.removeEventListener('storage', onStorage);
    };
  }, []);

  const authorized = Boolean(session.user && (!roleKey || roleKey.split(',').includes(session.user.role)));

  useEffect(() => {
    if (session.loading || session.error || !roleKey || authorized) return;
    router.replace(session.user ? '/' : redirectTo);
  }, [authorized, roleKey, router, session, redirectTo]);

  function logout() {
    storageKeys.forEach((key) => localStorage.removeItem(key));
    setSession(anonymous);
    window.dispatchEvent(new Event('storage'));
    router.push('/login');
  }

  return { ...session, authorized, logout };
}
