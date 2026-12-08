'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { apiClient } from '@/lib/api';
import { NGO, Project } from '@/types';
import {
  Building,
  CheckCircle2,
  MapPin,
  Mail,
  Phone,
  Globe,
  ShieldCheck,
  ArrowRight,
  Clock,
  Layers,
} from 'lucide-react';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import EmptyState from '@/components/ui/EmptyState';
import Badge from '@/components/ui/Badge';
import { ProjectImage } from '@/components/ui/ProjectImage';

export default function NGOProfilePage() {
  const params = useParams();
  const slug = params?.slug as string;

  const [ngo, setNgo] = useState<NGO | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);

  useEffect(() => {
    async function loadNGO() {
      if (!slug) return;
      try {
        setLoading(true);
        const res = await apiClient.get(`/ngos/${slug}`);
        setNgo(res.data?.data || res.data);
        setLoadError(false);
      } catch {
        setNgo(null);
        setLoadError(true);
      } finally {
        setLoading(false);
      }
    }
    loadNGO();
  }, [slug]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner text="Loading organization profile..." />
      </div>
    );
  }

  if (loadError || !ngo) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-20">
        <EmptyState
          icon={Building}
          title="Organization Not Found"
          description={`We couldn't find an NGO with the slug "${slug}". It may be pending verification or the link is incorrect.`}
          actionText="Browse All Projects"
          actionHref="/projects"
        />
      </div>
    );
  }

  const projects: Project[] = ngo.projects || [];

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {/* NGO Header Profile Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-10 relative overflow-hidden">
        {ngo.bannerUrl && (
          <div className="absolute inset-0 h-32 w-full overflow-hidden opacity-20">
            <ProjectImage src={ngo.bannerUrl} alt="" sizes="100vw" />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-slate-900" />
          </div>
        )}

        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <div className="relative w-20 h-20 rounded-2xl bg-slate-800 border border-slate-700 flex items-center justify-center text-emerald-400 overflow-hidden shrink-0 shadow-lg">
            {ngo.logoUrl ? (
              <ProjectImage src={ngo.logoUrl} alt="" sizes="80px" />
            ) : (
              <Building className="w-10 h-10" />
            )}
          </div>

          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">{ngo.name}</h1>
              {ngo.verificationStatus === 'VERIFIED' && (
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified Non-Profit
                </Badge>
              )}
            </div>

            <p className="text-sm text-slate-300 leading-relaxed max-w-3xl pt-1">
              {ngo.description}
            </p>
          </div>
        </div>

        {/* Contact & Meta Grid */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-8 pt-6 border-t border-slate-800/80 text-xs">
          {ngo.email && (
            <div className="flex items-center gap-2 text-slate-400">
              <Mail className="w-4 h-4 text-emerald-400 shrink-0" />
              <a href={`mailto:${encodeURIComponent(ngo.email).replace('%40', '@')}`} className="truncate text-emerald-300 underline">{ngo.email}</a>
            </div>
          )}
          {ngo.phone && (
            <div className="flex items-center gap-2 text-slate-400">
              <Phone className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{ngo.phone}</span>
            </div>
          )}
          {ngo.website && /^https:\/\//i.test(ngo.website) && (
            <div className="flex items-center gap-2 text-slate-400">
              <Globe className="w-4 h-4 text-emerald-400 shrink-0" />
              <a href={ngo.website} target="_blank" rel="noreferrer" className="text-emerald-400 hover:underline truncate">
                {ngo.website.replace(/^https?:\/\//, '')}
              </a>
            </div>
          )}
          {ngo.address && (
            <div className="flex items-center gap-2 text-slate-400">
              <MapPin className="w-4 h-4 text-emerald-400 shrink-0" />
              <span className="truncate">{ngo.address}</span>
            </div>
          )}
        </div>
      </div>

      {/* Compliance & Audit Details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">Organization review</div>
            <div className="text-sm font-bold text-white">Verified by ImpactTrack</div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-slate-900 border border-slate-800 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-cyan-400 shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-400">Active Initiatives</div>
            <div className="text-sm font-bold text-white">{projects.length} Transparent Campaigns</div>
          </div>
        </div>
      </div>

      {/* Active Projects from this NGO */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div>
            <h2 className="text-xl font-bold text-white">Initiatives & Campaigns</h2>
            <p className="text-xs text-slate-400 mt-1">Verified projects currently accepting transparent itemized donations</p>
          </div>
        </div>

        {projects.length === 0 ? (
          <EmptyState
            emoji="📋"
            title="No Active Campaigns"
            description={`${ngo.name} currently has no active public campaigns.`}
            actionText="Discover Other Causes"
            actionHref="/projects"
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {projects.map((project) => {
              const goal = Number(project.fundingGoal) || 0;
              const raised = Number(project.amountRaised) || 0;
              const progress = goal > 0 ? Math.min(100, Math.round((raised / goal) * 100)) : 0;

              return (
                <div
                  key={project.id}
                  className="bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden hover:border-slate-700 transition-all flex flex-col group"
                >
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
                      <h3 className="font-bold text-base text-white group-hover:text-emerald-400 transition-colors line-clamp-1 mb-1">
                        {project.title}
                      </h3>
                      <p className="text-xs text-slate-400 line-clamp-2 leading-relaxed mb-3">
                        {project.description}
                      </p>

                      <div className="space-y-1.5">
                        <div className="flex justify-between text-xs">
                          <span className="text-slate-400 font-medium">Raised: <strong className="text-white">₹{raised.toLocaleString()}</strong></span>
                          <span className="text-slate-500">Goal: ₹{goal.toLocaleString()}</span>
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
                            Active
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-800">
                      <Link
                        href={`/projects/${project.slug}`}
                        className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold py-2.5 rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all"
                      >
                        <span>View Initiative & Allocate</span>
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
    </div>
  );
}
