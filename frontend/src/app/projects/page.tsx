'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { fetchProjects } from '@/lib/api';
import { Project } from '@/types';
import { Layers, ArrowRight, Clock, CheckCircle2 } from 'lucide-react';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import EmptyState from '@/components/ui/EmptyState';
import { ProjectImage } from '@/components/ui/ProjectImage';

export default function ProjectsPage() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetchProjects()
      .then((data) => {
        setProjects(data);
        setError(false);
      })
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div>
        <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-emerald-400 uppercase">
          <Layers className="w-4 h-4" />
          <span>Explore Verified Initiatives</span>
        </div>
        <h1 className="mt-2 text-3xl sm:text-4xl font-extrabold text-white tracking-tight">
          Projects You Can Follow, Fund, and Verify
        </h1>
        <p className="text-xs sm:text-sm text-slate-400 mt-2 max-w-2xl">
          Browse transparent campaigns from audited non-profit partners. Every contribution is allocated to itemized budget line items with publicly verifiable invoice receipts.
        </p>
      </div>

      {loading ? (
        <div className="py-20 flex justify-center">
          <LoadingSpinner text="Loading verified projects..." />
        </div>
      ) : error ? (
        <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs font-semibold text-center">
          We couldn’t load projects at this time. Please refresh and try again.
        </div>
      ) : projects.length === 0 ? (
        <EmptyState
          emoji="🌍"
          title="No Active Campaigns Found"
          description="There are currently no active public initiatives matching this directory."
          actionText="Return Home"
          actionHref="/"
        />
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((project) => {
            const goal = Number(project.fundingGoal) || 0;
            const raised = Number(project.amountRaised) || 0;
            const progress = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;

            return (
              <div
                key={project.id}
                className="rounded-2xl border border-slate-800 bg-slate-900 overflow-hidden hover:border-slate-700 transition-all flex flex-col justify-between group"
              >
                {/* Cover Image */}
                <div className="relative h-44 w-full bg-slate-800 overflow-hidden">
                  <ProjectImage
                    src={project.coverImageUrl || 'https://images.unsplash.com/photo-1488521787991-ed7bbaae773c?auto=format&fit=crop&w=800&q=80'}
                    alt={project.title}
                    sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  {project.cause && (
                    <span className="absolute top-3 left-3 bg-slate-900/90 backdrop-blur-md text-emerald-400 font-bold text-[10px] uppercase tracking-wider px-3 py-1 rounded-full border border-emerald-500/30">
                      {project.cause.name}
                    </span>
                  )}
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <h2 className="font-bold text-base text-white group-hover:text-emerald-400 transition-colors line-clamp-1 mb-1">
                      {project.title}
                    </h2>
                    <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-3">
                      {project.description}
                    </p>

                    {project.ngo && (
                      <div className="flex items-center gap-1.5 text-xs text-slate-300 mb-3">
                        <Link
                          href={`/ngos/${project.ngo.slug}`}
                          className="hover:text-emerald-400 font-medium transition-colors flex items-center gap-1"
                        >
                          <span>{project.ngo.name}</span>
                          {project.ngo.verificationStatus === 'VERIFIED' && (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                          )}
                        </Link>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <div className="flex justify-between text-xs">
                        <span className="text-slate-400 font-medium">Raised: <strong className="text-white">₹{raised.toLocaleString('en-IN')}</strong></span>
                        <span className="text-slate-500">Goal: ₹{goal.toLocaleString('en-IN')}</span>
                      </div>
                      <div className="w-full h-2 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-emerald-500 rounded-full"
                          style={{ width: `${progress}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[11px] text-slate-500">
                        <span>{progress}% Funded</span>
                        <span className="flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          Active Campaign
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-800">
                    <Link
                      href={`/projects/${project.slug}`}
                      className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all"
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
    </div>
  );
}
