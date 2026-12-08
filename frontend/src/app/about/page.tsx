import Link from 'next/link';
import { WorkspacePage, panel } from '@/components/ui/WorkspacePage';

export default function AboutPage() {
  return <WorkspacePage title="About ImpactTrack" subtitle="A platform for following NGO funding and project progress.">
    <section className={`${panel} max-w-3xl space-y-3`}>
      <h2 className="font-semibold">From contribution to evidence</h2>
      <p className="text-sm leading-relaxed text-slate-300">ImpactTrack connects contributions to a project’s itemized budget. NGOs share progress and submit evidence of spending, and platform administrators review that evidence before publication.</p>
      <Link className="text-sm text-emerald-300 underline" href="/how-it-works">See how contributions are tracked</Link>
    </section>
  </WorkspacePage>;
}
