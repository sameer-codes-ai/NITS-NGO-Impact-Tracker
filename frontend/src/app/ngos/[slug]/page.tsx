'use client';

import React, { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import { ProjectCard } from '@/components/ProjectBrowser';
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
    <div className="site-width space-y-8 py-9 sm:py-12">
      {/* NGO Header Profile Card */}
      <div className="relative overflow-hidden rounded-3xl border border-frame bg-accent-soft p-6 sm:p-10">
        {ngo.bannerUrl && (
          <div className="absolute inset-0 h-32 w-full overflow-hidden opacity-15">
            <ProjectImage src={ngo.bannerUrl} alt="" sizes="100vw" />
            <div className="absolute inset-0 bg-gradient-to-b from-transparent to-accent-soft" />
          </div>
        )}

        <div className="relative z-10 flex flex-col sm:flex-row items-start sm:items-center gap-6">
          <div className="relative w-20 h-20 rounded-2xl bg-subtle border border-frame flex items-center justify-center text-accent overflow-hidden shrink-0 shadow-lg">
            {ngo.logoUrl ? (
              <ProjectImage src={ngo.logoUrl} alt="" sizes="80px" />
            ) : (
              <Building className="w-10 h-10" />
            )}
          </div>

          <div className="space-y-2 flex-1">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="display-title text-4xl sm:text-6xl">{ngo.name}</h1>
              {ngo.verificationStatus === 'VERIFIED' && (
                <Badge variant="success" className="gap-1">
                  <CheckCircle2 className="w-3 h-3" />
                  Verified Non-Profit
                </Badge>
              )}
            </div>

            <p className="text-sm text-muted leading-relaxed max-w-3xl pt-1">
              {ngo.description}
            </p>
          </div>
        </div>

        {/* Contact & Meta Grid */}
        <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-8 pt-6 border-t border-frame/80 text-xs">
          {ngo.email && (
            <div className="flex items-center gap-2 text-muted">
              <Mail className="w-4 h-4 text-accent shrink-0" />
              <a href={`mailto:${encodeURIComponent(ngo.email).replace('%40', '@')}`} className="truncate text-accent underline">{ngo.email}</a>
            </div>
          )}
          {ngo.phone && (
            <div className="flex items-center gap-2 text-muted">
              <Phone className="w-4 h-4 text-accent shrink-0" />
              <span>{ngo.phone}</span>
            </div>
          )}
          {ngo.website && /^https:\/\//i.test(ngo.website) && (
            <div className="flex items-center gap-2 text-muted">
              <Globe className="w-4 h-4 text-accent shrink-0" />
              <a href={ngo.website} target="_blank" rel="noreferrer" className="text-accent hover:underline truncate">
                {ngo.website.replace(/^https?:\/\//, '')}
              </a>
            </div>
          )}
          {ngo.address && (
            <div className="flex items-center gap-2 text-muted">
              <MapPin className="w-4 h-4 text-accent shrink-0" />
              <span className="truncate">{ngo.address}</span>
            </div>
          )}
        </div>
      </div>

      {/* Compliance & Audit Details */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl bg-surface border border-frame flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-accent shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-muted">Organization review</div>
            <div className="text-sm font-bold text-foreground">Verified by ImpactTrack</div>
          </div>
        </div>

        <div className="p-5 rounded-2xl bg-surface border border-frame flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-cyan-500/10 border border-cyan-500/20 flex items-center justify-center text-accent shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-muted">Active Initiatives</div>
            <div className="text-sm font-bold text-foreground">{projects.length} Transparent Campaigns</div>
          </div>
        </div>
      </div>

      {/* Active Projects from this NGO */}
      <div className="space-y-6">
        <div className="flex items-center justify-between border-b border-frame pb-4">
          <div>
            <h2 className="display-title text-4xl">Projects</h2>
            <p className="text-xs text-muted mt-1">Browse the organization’s published projects.</p>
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
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{projects.map((project) => <ProjectCard key={project.id} project={project} />)}</div>
        )}
      </div>
    </div>
  );
}
