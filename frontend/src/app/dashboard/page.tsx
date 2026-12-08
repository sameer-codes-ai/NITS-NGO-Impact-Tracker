'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/lib/useAuth';
import { LoadState } from '@/components/ui/WorkspacePage';

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading, error } = useAuth();
  useEffect(() => {
    if (loading || error) return;
    if (!user) router.replace('/login');
    else if (user.role === 'NGO_ADMIN') router.replace('/dashboard/ngo');
    else if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') router.replace('/dashboard/admin');
    else router.replace('/dashboard/donor');
  }, [error, loading, router, user]);
  return <main className="mx-auto max-w-2xl p-8"><LoadState error={error} /></main>;
}
