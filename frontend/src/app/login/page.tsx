'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import AccountLayout from '@/components/AccountLayout';
import { useRouter } from 'next/navigation';
import { api, apiError } from '@/lib/api';
import { ShieldCheck, Lock, Mail, ArrowRight, Sparkles, Building, UserCheck } from 'lucide-react';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.login(email, password);
      const user = res.user;
      localStorage.setItem('impacttrack_token', res.token);
      localStorage.setItem('ngo_impact_token', res.token);
      localStorage.setItem('impacttrack_user', JSON.stringify(user));
      localStorage.setItem('ngo_impact_user', JSON.stringify(user));
      window.dispatchEvent(new Event('storage'));

      // Redirect based on role
      const next = new URLSearchParams(window.location.search).get('next');
      if (next === '/checkout' && user.role !== 'NGO_ADMIN') {
        router.push('/checkout');
      } else if (next && /^\/track\/IMP-[A-Z0-9-]{1,64}$/.test(next)) {
        router.push(next);
      } else if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
        router.push('/dashboard/admin');
      } else if (user.role === 'NGO_ADMIN') {
        router.push('/dashboard/ngo');
      } else {
        router.push('/dashboard/donor');
      }
    } catch (error) {
      setError(apiError(error, 'Unable to sign in. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  // Quick 1-Click Demo Login
  const handleDemoLogin = async (demoEmail: string, demoPass: string) => {
    setEmail(demoEmail);
    setPassword(demoPass);
    setLoading(true);
    setError(null);
    try {
      const res = await api.login(demoEmail, demoPass);
      const user = res.user;
      localStorage.setItem('impacttrack_token', res.token);
      localStorage.setItem('ngo_impact_token', res.token);
      localStorage.setItem('impacttrack_user', JSON.stringify(user));
      localStorage.setItem('ngo_impact_user', JSON.stringify(user));
      window.dispatchEvent(new Event('storage'));

      if (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') {
        router.push('/dashboard/admin');
      } else if (user.role === 'NGO_ADMIN') {
        router.push('/dashboard/ngo');
      } else {
        router.push('/dashboard/donor');
      }
    } catch (error) {
      setError(apiError(error, 'Demo sign-in is unavailable.'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AccountLayout>
      <header>
        <span className="icon-tile mb-5"><Lock aria-hidden className="size-5" /></span>
        <h1 className="display-title text-5xl">Welcome back.</h1>
        <p className="mt-2 text-sm text-muted">Sign in to your ImpactTrack workspace.</p>
      </header>

        {/* 1-Click Demo Logins for Quick Testing */}
        {process.env.NODE_ENV === 'development' && process.env.NEXT_PUBLIC_ENABLE_DEMO_LOGIN === 'true' && (
        <div className="bg-background border border-frame/80 rounded-2xl p-4 space-y-2.5">
          <div className="text-[11px] font-bold text-muted uppercase tracking-wider flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-amber-800" />
            1-Click Demo Accounts (Evaluator Testing)
          </div>
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => handleDemoLogin('admin@impacttrack.org', 'admin123')}
              className="px-2.5 py-2 rounded-xl bg-surface hover:bg-accent-soft border border-frame hover:border-emerald-500/50 text-[11px] font-bold text-foreground transition-all flex flex-col items-center gap-1"
            >
              <ShieldCheck className="w-4 h-4 text-accent" />
              <span>Admin Portal</span>
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin('shiksha@ngo.org', 'password123')}
              className="px-2.5 py-2 rounded-xl bg-surface hover:bg-accent-soft border border-frame hover:border-teal-500/50 text-[11px] font-bold text-foreground transition-all flex flex-col items-center gap-1"
            >
              <Building className="w-4 h-4 text-accent" />
              <span>NGO Admin</span>
            </button>
            <button
              type="button"
              onClick={() => handleDemoLogin('rohit.mehta@example.com', 'password123')}
              className="px-2.5 py-2 rounded-xl bg-surface hover:bg-accent-soft border border-frame hover:border-cyan-500/50 text-[11px] font-bold text-foreground transition-all flex flex-col items-center gap-1"
            >
              <UserCheck className="w-4 h-4 text-accent" />
              <span>Donor Account</span>
            </button>
          </div>
        </div>
        )}

        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-danger text-xs font-semibold">
            {error}
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1">
              Email Address
            </label>
            <div className="relative">
              <input
                id="login-email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field w-full pl-10 text-sm"
                placeholder="you@example.com"
              />
              <Mail className="w-4 h-4 text-muted absolute left-3.5 top-3" />
            </div>
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1">
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field w-full pl-10 text-sm"
                placeholder="••••••••"
              />
              <Lock className="w-4 h-4 text-muted absolute left-3.5 top-3" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="button button-primary w-full"
          >
            <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center text-xs text-muted pt-2 border-t border-frame flex items-center justify-between">
          <span>Don&apos;t have an account?</span>
          <Link href="/register" className="text-accent hover:underline font-bold">
            Create Free Donor Account &rarr;
          </Link>
        </div>
    </AccountLayout>
  );
}
