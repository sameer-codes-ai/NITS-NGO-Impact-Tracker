'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import AccountLayout from '@/components/AccountLayout';
import { useRouter } from 'next/navigation';
import { api, apiError } from '@/lib/api';
import { User, Lock, Mail, Phone, ArrowRight } from 'lucide-react';

export default function RegisterPage() {
  const router = useRouter();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await api.register(name, email, password, phone);
      localStorage.setItem('impacttrack_token', res.token);
      localStorage.setItem('impacttrack_user', JSON.stringify(res.user));
      localStorage.setItem('ngo_impact_user', JSON.stringify(res.user));
      window.dispatchEvent(new Event('storage'));
      router.push('/dashboard/donor');
    } catch (error) {
      setError(apiError(error, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AccountLayout>
      <header>
        <span className="icon-tile mb-5"><User aria-hidden className="size-5" /></span>
        <h1 className="display-title text-5xl">Start giving.</h1>
        <p className="mt-2 text-sm text-muted">Create a donor account to save projects and follow your contributions.</p>
      </header>

        {error && (
          <div role="alert" className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-danger text-xs font-semibold">
            {error}
          </div>
        )}

        <form onSubmit={handleRegister} className="space-y-4">
          <div>
            <label htmlFor="register-name" className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1">
              Full Legal Name
            </label>
            <div className="relative">
              <input
                id="register-name"
                type="text"
                autoComplete="name"
                maxLength={120}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="field w-full pl-10 text-sm"
                placeholder="Rahul Sharma"
              />
              <User className="w-4 h-4 text-muted absolute left-3.5 top-3" />
            </div>
          </div>

          <div>
            <label htmlFor="register-email" className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1">
              Email Address
            </label>
            <div className="relative">
              <input
                id="register-email"
                type="email"
                autoComplete="email"
                maxLength={254}
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="field w-full pl-10 text-sm"
                placeholder="rahul@example.com"
              />
              <Mail className="w-4 h-4 text-muted absolute left-3.5 top-3" />
            </div>
          </div>

          <div>
            <label htmlFor="register-phone" className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1">
              Phone Number (Optional)
            </label>
            <div className="relative">
              <input
                id="register-phone"
                type="tel"
                autoComplete="tel"
                maxLength={40}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="field w-full pl-10 text-sm"
                placeholder="+91 98765 43210"
              />
              <Phone className="w-4 h-4 text-muted absolute left-3.5 top-3" />
            </div>
          </div>

          <div>
            <label htmlFor="register-password" className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1">
              Password
            </label>
            <div className="relative">
              <input
                id="register-password"
                type="password"
                autoComplete="new-password"
                required
                minLength={12}
                maxLength={72}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="field w-full pl-10 text-sm"
                placeholder="Minimum 12 characters"
              />
              <Lock className="w-4 h-4 text-muted absolute left-3.5 top-3" />
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="button button-primary w-full"
          >
            <span>{loading ? 'Creating Account...' : 'Register as Donor'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="text-center text-xs text-muted pt-2 border-t border-frame flex items-center justify-between">
          <span>Already registered?</span>
          <Link href="/login" className="text-accent hover:underline font-bold">
            Sign In Here &rarr;
          </Link>
        </div>
    </AccountLayout>
  );
}
