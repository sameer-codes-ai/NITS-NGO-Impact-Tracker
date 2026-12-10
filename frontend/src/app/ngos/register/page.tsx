'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { api, apiClient, apiError } from '@/lib/api';
import { Building, CheckCircle2, ArrowRight } from 'lucide-react';

export default function RegisterNGOPage() {
  const [form, setForm] = useState({
    name: '',
    slug: '',
    description: '',
    registrationNumber: '',
    email: '',
    phone: '',
    website: '',
    address: '',
    logoUrl: '',
    bannerUrl: '',
    verificationDocuments: '',
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      await apiClient.post('/ngos/register', {
        ...form,
        slug: (form.slug || form.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')).replace(/^-+|-+$/g, ''),
        verificationDocuments: form.verificationDocuments ? [form.verificationDocuments] : [],
      });
      // A donor gains organization access as soon as the server creates membership.
      const profile = await api.getProfile().catch(() => null);
      if (profile) {
        localStorage.setItem('impacttrack_user', JSON.stringify(profile));
        window.dispatchEvent(new Event('storage'));
      }
      setSuccess(true);
    } catch (error) {
      setError(apiError(error, 'Failed to submit NGO registration'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="form-card space-y-7">
        {/* Header */}
        <div className="border-b border-frame pb-6">
          <div className="icon-tile mb-4">
            <Building className="size-5" aria-hidden />
          </div>
          <h1 className="display-title text-4xl sm:text-5xl">Register an NGO.</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted">
            Submit your organization for review so you can publish projects and report how contributions are used.
          </p>
        </div>

        {success ? (
          <div className="bg-background border border-emerald-500/30 rounded-2xl p-8 text-center space-y-4">
            <CheckCircle2 className="w-12 h-12 text-accent mx-auto" />
            <h3 className="text-xl font-bold text-foreground">NGO Registration Submitted!</h3>
            <p className="text-xs text-muted max-w-md mx-auto">
              Your organization has been submitted to the platform audit queue. Once approved by our compliance team, you will receive full access to publish initiatives.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-2">
              <Link
                href="/dashboard/ngo"
                className="px-5 py-2.5 bg-citrus hover:bg-accent-soft text-foreground font-bold rounded-xl text-xs"
              >
                Open NGO workspace &rarr;
              </Link>
              <Link
                href="/"
                className="px-5 py-2.5 bg-subtle hover:bg-frame text-foreground font-bold rounded-xl text-xs"
              >
                Return Home
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-6">
            {error && (
              <div className="p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-danger text-xs font-semibold">
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1">
                  NGO Name *
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value, slug: e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-') })}
                  placeholder="e.g. Green Earth Foundation"
                  className="w-full bg-background border border-frame rounded-xl px-4 py-2.5 text-xs text-foreground placeholder-muted focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1">
                  Registration Number (80G / 12A / Darpan) *
                </label>
                <input
                  type="text"
                  required
                  value={form.registrationNumber}
                  onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
                  placeholder="NGO-DEL-2024-99881"
                  className="w-full bg-background border border-frame rounded-xl px-4 py-2.5 text-xs text-foreground placeholder-muted focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1">
                Official Mission & Description *
              </label>
              <textarea
                rows={3}
                required
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Describe your organization's mission, focus communities, and track record..."
                className="w-full bg-background border border-frame rounded-xl px-4 py-2.5 text-xs text-foreground placeholder-muted focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1">
                  Public NGO contact email *
                </label>
                <input
                  type="email"
                  required
                  value={form.email}
                  onChange={(e) => setForm({ ...form, email: e.target.value })}
                  placeholder="contact@ngo.org"
                  className="w-full bg-background border border-frame rounded-xl px-4 py-2.5 text-xs text-foreground placeholder-muted focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  placeholder="+91 11 2345 6789"
                  className="w-full bg-background border border-frame rounded-xl px-4 py-2.5 text-xs text-foreground placeholder-muted focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1">
                  Logo Image URL
                </label>
                <input
                  type="url"
                  value={form.logoUrl}
                  onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                  placeholder="https://images.unsplash.com/..."
                  className="w-full bg-background border border-frame rounded-xl px-4 py-2.5 text-xs text-foreground placeholder-muted focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1">
                  Website URL
                </label>
                <input
                  type="url"
                  value={form.website}
                  onChange={(e) => setForm({ ...form, website: e.target.value })}
                  placeholder="https://ngo.org"
                  className="w-full bg-background border border-frame rounded-xl px-4 py-2.5 text-xs text-foreground placeholder-muted focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-muted uppercase tracking-wider mb-1">
                Verification Proof Document (80G / FCRA Certificate URL)
              </label>
              <input
                type="text"
                value={form.verificationDocuments}
                onChange={(e) => setForm({ ...form, verificationDocuments: e.target.value })}
                placeholder="https://example.com/docs/80g-cert.pdf"
                className="w-full bg-background border border-frame rounded-xl px-4 py-2.5 text-xs text-foreground placeholder-muted focus:outline-none focus:border-emerald-500"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 bg-citrus hover:bg-accent-soft disabled:opacity-50 text-foreground font-bold rounded-xl text-xs transition-all flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20"
            >
              <span>{loading ? 'Submitting Application...' : 'Submit NGO for Audit & Verification'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
