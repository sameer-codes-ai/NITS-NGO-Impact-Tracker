'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { fetchProjects } from '@/lib/api';
import { Project, CauseCategory } from '@/types';
import {
  ShieldCheck,
  TrendingUp,
  HeartHandshake,
  Search,
  Filter,
  CheckCircle2,
  PieChart,
  Award,
  ArrowRight,
  Sparkles,
  MapPin,
  Clock,
  Users,
} from 'lucide-react';

const CATEGORIES: { label: string; value: CauseCategory | 'ALL' }[] = [
  { label: 'All Causes', value: 'ALL' },
  { label: 'Education', value: 'EDUCATION' },
  { label: 'Healthcare', value: 'HEALTHCARE' },
  { label: 'Food & Nutrition', value: 'FOOD' },
  { label: 'Disaster Relief', value: 'DISASTER_RELIEF' },
  { label: 'Environment', value: 'ENVIRONMENT' },
  { label: 'Women Empowerment', value: 'WOMEN_EMPOWERMENT' },
];

export default function HomePage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<CauseCategory | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    async function loadData() {
      setLoading(true);
      const data = await fetchProjects(
        selectedCategory !== 'ALL' ? selectedCategory : undefined,
        searchQuery || undefined,
      );
      setProjects(data);
      setLoading(false);
    }
    loadData();
  }, [selectedCategory, searchQuery]);

  return (
    <div className="space-y-16 pb-20">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden bg-gradient-to-b from-slate-900 via-slate-950 to-slate-950 pt-16 pb-20 border-b border-slate-800/80">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(16,185,129,0.15),rgba(255,255,255,0))] pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-semibold mb-6">
            <Sparkles className="w-3.5 h-3.5" />
            <span>NITS NGO Transparency Platform — 100% Auditable Fund Allocation</span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-white max-w-4xl mx-auto leading-tight mb-6">
            Donate → Allocate → Track <br className="hidden sm:inline" />
            <span className="bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400 bg-clip-text text-transparent">
              See Real-Time Impact
            </span>
          </h1>

          <p className="text-base sm:text-lg text-slate-400 max-w-2xl mx-auto mb-10 leading-relaxed">
            Stop guessing where your money goes. Choose exact budget allocations for vetted NGOs, track expenditures item-by-item, and inspect verified invoice evidence.
          </p>

          {/* Core Product Loop Pill Navigation */}
          <div className="flex flex-wrap justify-center gap-3 max-w-3xl mx-auto mb-12">
            {[
              { title: '1. Discover Cause', desc: 'Browse verified NGO projects' },
              { title: '2. Custom Allocate', desc: 'Split ₹ into Food, Medicine, Books' },
              { title: '3. Track Funds', desc: 'Follow unique ID IMP-2026-XXXX' },
              { title: '4. Verify Evidence', desc: 'Inspect receipts & photo updates' },
            ].map((step, idx) => (
              <div
                key={idx}
                className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 text-left flex-1 min-w-[160px] hover:border-emerald-500/40 transition-colors shadow-sm"
              >
                <div className="text-xs font-bold text-emerald-400 mb-0.5">{step.title}</div>
                <div className="text-[11px] text-slate-400 leading-tight">{step.desc}</div>
              </div>
            ))}
          </div>

          {/* Quick CTAs */}
          <div className="flex flex-wrap items-center justify-center gap-4">
            <a
              href="#causes"
              className="bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold px-6 py-3.5 rounded-xl shadow-lg shadow-emerald-500/20 transition-all hover:scale-105 flex items-center gap-2 text-sm"
            >
              <HeartHandshake className="w-5 h-5" />
              <span>Explore Active Projects</span>
            </a>
            <Link
              href="/track"
              className="bg-slate-800 hover:bg-slate-700 text-white font-semibold px-6 py-3.5 rounded-xl border border-slate-700 transition-all hover:scale-105 flex items-center gap-2 text-sm"
            >
              <ShieldCheck className="w-5 h-5 text-teal-400" />
              <span>Track Existing Donation</span>
            </Link>
          </div>
        </div>

        {/* Live Platform Impact Stats Bar */}
        <div className="max-w-6xl mx-auto px-4 mt-14">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 bg-slate-900/60 border border-slate-800/80 rounded-2xl p-6 backdrop-blur-md shadow-2xl">
            <div className="text-center border-r border-slate-800/60 last:border-0">
              <div className="text-2xl sm:text-3xl font-extrabold text-white">₹1,57,000+</div>
              <div className="text-xs text-slate-400 mt-1 font-medium">Transparently Allocated</div>
            </div>
            <div className="text-center border-r border-slate-800/60 last:border-0">
              <div className="text-2xl sm:text-3xl font-extrabold text-emerald-400">95.2%</div>
              <div className="text-xs text-slate-400 mt-1 font-medium">Verified Evidence Rate</div>
            </div>
            <div className="text-center border-r border-slate-800/60 last:border-0">
              <div className="text-2xl sm:text-3xl font-extrabold text-teal-300">750+</div>
              <div className="text-xs text-slate-400 mt-1 font-medium">Beneficiaries Reached</div>
            </div>
            <div className="text-center">
              <div className="text-2xl sm:text-3xl font-extrabold text-cyan-400">100%</div>
              <div className="text-xs text-slate-400 mt-1 font-medium">NGO Audit Verification</div>
            </div>
          </div>
        </div>
      </section>

      {/* DISCOVERY & CAUSES SECTION */}
      <section id="causes" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-400 uppercase tracking-wider mb-1">
              <Filter className="w-4 h-4" />
              <span>Explore Verified Projects</span>
            </div>
            <h2 className="text-3xl font-extrabold text-white tracking-tight">Select a Cause & Customize Allocation</h2>
          </div>

          {/* Search bar */}
          <div className="relative max-w-sm w-full">
            <input
              type="text"
              placeholder="Search by project name or location..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl py-2.5 pl-10 pr-4 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500"
            />
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
          </div>
        </div>

        {/* Category Pills Filter */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setSelectedCategory(cat.value)}
              className={`px-4 py-2 rounded-xl text-xs font-semibold transition-all ${
                selectedCategory === cat.value
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                  : 'bg-slate-900 text-slate-400 border border-slate-800 hover:border-slate-700 hover:text-white'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Projects Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-slate-900 border border-slate-800 rounded-2xl h-96 animate-pulse" />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="bg-slate-900/50 border border-slate-800 rounded-2xl p-12 text-center text-slate-400">
            <p className="text-sm">No active projects found matching your criteria.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {projects.map((project) => {
              const progressPct = Math.min(100, Math.round((project.amountRaised / project.fundingGoal) * 100));

              return (
                <div
                  key={project.id}
                  className="bg-slate-900/90 border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-700 transition-all hover:shadow-xl hover:shadow-slate-950 flex flex-col group"
                >
                  {/* Cover Image */}
                  <div className="relative h-48 w-full overflow-hidden bg-slate-800">
                    <img
                      src={project.coverImageUrl || 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=800&q=80'}
                      alt={project.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-slate-950 via-transparent to-transparent" />

                    {/* Category Tag */}
                    <span className="absolute top-3 left-3 bg-slate-900/90 backdrop-blur-md text-emerald-400 font-bold text-[10px] uppercase tracking-wider px-3 py-1 rounded-full border border-emerald-500/30">
                      {(project.cause?.name || project.category || 'Education').replace('_', ' ')}
                    </span>

                    {/* Transparency Score Badge */}
                    <div className="absolute top-3 right-3 bg-slate-900/90 backdrop-blur-md text-white px-2.5 py-1 rounded-full border border-slate-700 flex items-center gap-1.5 text-xs font-bold shadow-md">
                      <Award className="w-3.5 h-3.5 text-amber-400" />
                      <span>{project.transparencyScore || 94}/100 Score</span>
                    </div>

                    {/* NGO Name overlay */}
                    <div className="absolute bottom-3 left-3 right-3 flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-slate-800 overflow-hidden border border-slate-700 flex-shrink-0">
                        {project.ngo?.logoUrl ? (
                          <img src={project.ngo.logoUrl} alt={project.ngo.name || 'NGO'} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full bg-emerald-500" />
                        )}
                      </div>
                      <span className="text-xs text-slate-200 font-medium truncate flex items-center gap-1">
                        {project.ngo?.name || 'Verified Partner NGO'}
                        {project.ngo?.verificationStatus === 'VERIFIED' && (
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 inline" />
                        )}
                      </span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                    <div>
                      <h3 className="font-bold text-base text-white group-hover:text-emerald-400 transition-colors line-clamp-2 mb-2">
                        {project.title}
                      </h3>
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-4">
                        {project.summary || project.description}
                      </p>

                      <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-slate-500" />
                          {project.location}
                        </span>
                        {project.targetBeneficiaries && (
                          <span className="text-emerald-400/90 font-medium truncate max-w-[150px]">
                            {project.targetBeneficiaries}
                          </span>
                        )}
                      </div>

                      {/* Progress Meter */}
                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400 font-medium">Raised: <strong className="text-white">₹{project.amountRaised.toLocaleString()}</strong></span>
                          <span className="text-slate-500">Goal: ₹{project.fundingGoal.toLocaleString()}</span>
                        </div>
                        <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                        <div className="flex justify-between text-[11px] text-slate-500 pt-0.5">
                          <span>{progressPct}% Funded</span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            Active Campaign
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Pre-defined Allocation Categories Badges */}
                    {((project.fundingCategories && project.fundingCategories.length > 0) || (project.allocationCategories && project.allocationCategories.length > 0)) && (
                      <div className="pt-2 border-t border-slate-800/80">
                        <div className="text-[11px] font-semibold text-slate-400 mb-1.5">Allocation Line-Items:</div>
                        <div className="flex flex-wrap gap-1.5">
                          {(project.fundingCategories || project.allocationCategories || []).slice(0, 3).map((cat: any) => (
                            <span key={cat.id} className="bg-slate-800/90 text-slate-300 text-[10px] px-2 py-0.5 rounded border border-slate-700">
                              {cat.name}
                            </span>
                          ))}
                          {(project.fundingCategories?.length || project.allocationCategories?.length || 0) > 3 && (
                            <span className="text-[10px] text-emerald-400 font-medium self-center">+ More</span>
                          )}
                        </div>
                      </div>
                    )}

                    {/* Action Button */}
                    <div className="pt-3 border-t border-slate-800 flex items-center justify-between gap-3">
                      <Link
                        href={`/projects/${project.slug}`}
                        className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-bold py-2.5 rounded-xl text-xs text-center shadow-md shadow-emerald-500/10 flex items-center justify-center gap-1.5 transition-all hover:scale-[1.02]"
                      >
                        <span>Choose Allocation & Donate</span>
                        <ArrowRight className="w-4 h-4" />
                      </Link>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* WHY IMPACTTRACK TRANSPARENCY SECTION */}
      <section className="bg-slate-900/60 border-y border-slate-800/80 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-12">
            <h2 className="text-3xl font-extrabold text-white mb-4">Why Donors Trust ImpactTrack</h2>
            <p className="text-sm text-slate-400">
              Unlike generic donation platforms where your money goes into an opaque pool, we provide granular financial control and empirical proof of delivery.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-emerald-500/30 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center mb-4 border border-emerald-500/20">
                <PieChart className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white mb-2">Itemized Budget Allocation</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Assign your donation to specific needs like Food, Medical Supplies, or Uniforms instead of an unallocated lump sum.
              </p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-teal-500/30 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-teal-500/10 text-teal-400 flex items-center justify-center mb-4 border border-teal-500/20">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white mb-2">Invoice & Evidence Uploads</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                NGOs record every purchase with uploaded receipts, vendor invoices, and photo proofs verified by platform administrators.
              </p>
            </div>

            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 hover:border-cyan-500/30 transition-colors">
              <div className="w-12 h-12 rounded-xl bg-cyan-500/10 text-cyan-400 flex items-center justify-center mb-4 border border-cyan-500/20">
                <TrendingUp className="w-6 h-6" />
              </div>
              <h3 className="text-base font-bold text-white mb-2">Unique Tracking ID</h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Every donation gets an audit ID like <code className="text-emerald-400 bg-slate-800 px-1 rounded">IMP-2026-10482</code> allowing real-time lifecycle tracking.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
