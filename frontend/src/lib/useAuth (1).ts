'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { UserRole } from '@/types';

interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

interface UseAuthOptions {
  requiredRoles?: UserRole[];
  redirectTo?: string;
}

export function useAuth(options: UseAuthOptions = {}) {
  const { requiredRoles, redirectTo = '/login' } = options;
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    const raw = localStorage.getItem('impacttrack_user');
    if (!raw) {
      setLoading(false);
      if (requiredRoles) router.replace(redirectTo);
      return;
    }

    try {
      const parsed: AuthUser = JSON.parse(raw);
      setUser(parsed);

      if (requiredRoles && requiredRoles.length > 0) {
        const hasRole = requiredRoles.includes(parsed.role);
        setAuthorized(hasRole);
        if (!hasRole) router.replace('/');
      } else {
        setAuthorized(true);
      }
    } catch {
      setLoading(false);
      if (requiredRoles) router.replace(redirectTo);
      return;
    }

    setLoading(false);
  }, [requiredRoles, redirectTo, router]);

  const logout = () => {
    localStorage.removeItem('impacttrack_token');
    localStorage.removeItem('impacttrack_user');
    localStorage.removeItem('ngo_impact_token');
    localStorage.removeItem('ngo_impact_user');
    setUser(null);
    setAuthorized(false);
    window.dispatchEvent(new Event('storage'));
    router.push('/login');
  };

  return { user, loading, authorized, logout };
}
