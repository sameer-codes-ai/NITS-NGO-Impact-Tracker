'use client';

import Link from 'next/link';
import { ArrowUpRight, BookOpen, Droplets, HandHeart, HeartPulse, Leaf, Sprout, Utensils, UsersRound } from 'lucide-react';
import { LoadState, WorkspacePage, panel } from '@/components/ui/WorkspacePage';
import { useApiResource } from '@/lib/useApiResource';
import type { Cause } from '@/types';

const icons = { education: BookOpen, healthcare: HeartPulse, 'food-security': Utensils, 'disaster-relief': HandHeart, environment: Leaf, 'women-empowerment': UsersRound, water: Droplets };

export default function CausesPage() {
  const causes = useApiResource<Cause[]>('/causes');
  return <WorkspacePage title="Explore causes" subtitle="Find projects working on the issues you care about.">
    {causes.status !== 'ready' ? <LoadState error={causes.status === 'error' ? causes.error : undefined} retry={causes.retry} />
      : !causes.data.length ? <p className={panel}>No causes are listed yet.</p>
      : <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{causes.data.map((cause) => {
        const Icon = icons[cause.slug as keyof typeof icons] ?? Sprout;
        return <li key={cause.id} className="group min-w-0">
          <Link href={`/causes/${encodeURIComponent(cause.slug)}`} className="panel flex h-full flex-col gap-4 transition-colors hover:border-accent/40">
            <div className="flex items-center justify-between gap-3"><span className="icon-tile"><Icon className="size-5" aria-hidden /></span><ArrowUpRight className="size-5 text-accent transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden /></div>
            <div><h2 className="display-title text-3xl">{cause.name}</h2><p className="mt-2 text-sm leading-relaxed text-muted">{cause.description}</p></div>
            {cause._count && <p className="mt-auto pt-1 text-xs font-semibold text-accent">{cause._count.projects} {cause._count.projects === 1 ? 'project' : 'projects'}</p>}
          </Link>
        </li>;
      })}</ul>}
  </WorkspacePage>;
}
