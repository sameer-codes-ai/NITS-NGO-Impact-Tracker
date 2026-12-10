import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { WorkspacePage, primary } from '@/components/ui/WorkspacePage';

export default function AboutPage() {
  return <WorkspacePage title="About ImpactTrack" subtitle="A platform for following NGO funding and project progress.">
    <section className="grid overflow-hidden rounded-3xl border border-frame bg-accent-soft md:grid-cols-2">
      <div className="self-center px-6 py-8 sm:px-10 sm:py-12">
        <h2 className="display-title text-4xl sm:text-5xl">From contribution to evidence.</h2>
        <p className="my-5 max-w-lg leading-relaxed text-muted">ImpactTrack connects contributions to a project’s itemized budget. NGOs share progress and submit evidence of spending. Platform administrators review that evidence before it’s published.</p>
        <Link className={primary} href="/how-it-works">See how tracking works <ArrowRight aria-hidden className="size-4" /></Link>
      </div>
      <div className="relative min-h-64 md:min-h-96"><Image src="/images/community-learning.webp" alt="" fill sizes="(max-width: 767px) 94vw, 47vw" className="hero-photo object-cover" /></div>
    </section>
  </WorkspacePage>;
}
