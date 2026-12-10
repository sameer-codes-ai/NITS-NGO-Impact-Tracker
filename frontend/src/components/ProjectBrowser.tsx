'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, FolderOpen, MapPin, Search } from 'lucide-react';
import { fetchProjects } from '@/lib/api';
import { formatINR } from '@/lib/money';
import type { Project } from '@/types';
import { ProjectImage } from './ui/ProjectImage';
import { LoadState } from './ui/WorkspacePage';

const categories = [
  ['All causes', ''], ['Education', 'education'], ['Healthcare', 'healthcare'],
  ['Food & nutrition', 'food-security'], ['Disaster relief', 'disaster-relief'],
  ['Environment', 'environment'], ['Women’s empowerment', 'women-empowerment'],
];

export function ProjectCard({ project }: { project: Project }) {
  const raised = Number(project.amountRaised) || 0;
  const goal = Number(project.fundingGoal) || 0;
  const progress = goal > 0 ? Math.max(0, Math.min(100, Math.round(raised / goal * 100))) : 0;
  return (
    <article className="project-card flex min-w-0 flex-col overflow-hidden rounded-2xl border border-frame bg-surface shadow-[0_4px_22px_#182e2406] transition-shadow hover:shadow-[0_12px_30px_#182e2412]">
      <div className="project-cover relative isolate grid aspect-[1.8] place-items-center overflow-hidden">
        <FolderOpen className="size-11 text-accent/40" aria-hidden />
        <ProjectImage src={project.coverImageUrl} alt="" sizes="(max-width: 639px) 92vw, (max-width: 1023px) 46vw, 28vw" />
        {project.cause?.name && <span className="absolute top-3 left-3 rounded-full bg-surface px-3 py-1.5 text-xs font-semibold text-accent shadow-sm">{project.cause.name}</span>}
      </div>
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div>
          <h3 className="text-lg font-semibold tracking-tight"><Link className="hover:underline" href={`/projects/${encodeURIComponent(project.slug)}`}>{project.title}</Link></h3>
          <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
            {project.ngo?.name}
            {project.location && <span className="inline-flex items-center gap-1"><MapPin aria-hidden className="size-3.5" />{project.location}</span>}
          </p>
        </div>
        <p className="line-clamp-2 text-sm leading-relaxed text-muted">{project.description}</p>
        <div className="mt-auto space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-1 text-xs"><span><strong>{formatINR(raised)}</strong> raised of {formatINR(goal)}</span><span className="font-semibold text-accent">{progress}%</span></div>
          <progress className="impact-progress" value={progress} max={100} aria-label={`Funding progress for ${project.title}`} />
        </div>
        <Link href={`/projects/${encodeURIComponent(project.slug)}`} aria-label={`View project: ${project.title}`} className="flex items-center justify-between gap-2 border-t border-frame pt-3 text-sm font-semibold text-accent hover:underline">View project <ArrowUpRight aria-hidden className="size-4" /></Link>
      </div>
    </article>
  );
}

export default function ProjectBrowser({ limit }: { limit?: number }) {
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const [projects, setProjects] = useState<Project[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setStatus('loading');
      try {
        const result = await fetchProjects(category || undefined, query.trim() || undefined, controller.signal);
        if (!controller.signal.aborted) {
          setProjects(result);
          setStatus('ready');
        }
      } catch {
        if (!controller.signal.aborted) setStatus('error');
      }
    }, query ? 250 : 0);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [category, query, attempt]);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by cause">
          {categories.map(([label, value]) => <button key={label} type="button" aria-pressed={category === value} onClick={() => setCategory(value)} className={`rounded-full border px-3.5 py-2 text-xs font-semibold transition-colors ${category === value ? 'border-accent bg-accent text-white' : 'border-frame bg-surface text-muted hover:bg-accent-soft'}`}>{label}</button>)}
        </div>
        <label className="relative w-full sm:w-64">
          <span className="sr-only">Search projects</span><Search className="pointer-events-none absolute top-3 left-3.5 size-4 text-muted" aria-hidden />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} className="field w-full py-2 pl-10 text-sm" placeholder="Search projects" />
        </label>
      </div>
      {status === 'loading' ? <LoadState /> : status === 'error' ? <LoadState error="Projects are temporarily unavailable." retry={() => setAttempt((value) => value + 1)} />
        : projects.length === 0 ? <div className="panel flex items-center gap-4"><span className="icon-tile"><FolderOpen className="size-5" aria-hidden /></span><div><h3 className="font-semibold">No projects found</h3><p className="mt-0.5 text-sm text-muted">{category || query ? 'Try a different search or cause.' : 'Check back for new projects.'}</p></div></div>
        : <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{projects.slice(0, limit).map((project) => <ProjectCard key={project.id} project={project} />)}</div>}
    </div>
  );
}
