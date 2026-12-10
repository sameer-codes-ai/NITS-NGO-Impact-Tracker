import Link from 'next/link';
import { ArrowRight, BadgeCheck, FolderSearch, HandCoins, ScanLine } from 'lucide-react';
import { WorkspacePage, primary } from '@/components/ui/WorkspacePage';

const stages = [
  { title: 'Choose a project', icon: FolderSearch, detail: 'Explore causes and review an NGO’s budget, milestones, and published expenses.' },
  { title: 'Request an allocation', icon: HandCoins, detail: 'Choose the budget categories you want to support. Save your request and arrange payment with the NGO.' },
  { title: 'Get confirmation', icon: BadgeCheck, detail: 'An administrator checks the external payment and records its reference before any funds are added to the project.' },
  { title: 'Follow progress', icon: ScanLine, detail: 'Use your tracking reference to see verified expenses and project updates. Contributions to a category are pooled.' },
];

export default function HowItWorks() {
  return <WorkspacePage title="How ImpactTrack works" subtitle="Follow a contribution from your first allocation to the evidence an NGO publishes." action={<Link href="/projects" className={primary}>Explore projects <ArrowRight aria-hidden className="size-4" /></Link>}>
    <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{stages.map(({ title, detail, icon: Icon }) => <li className="panel space-y-4" key={title}>
      <span className="icon-tile"><Icon className="size-5" aria-hidden /></span>
      <h2 className="display-title text-3xl">{title}</h2><p className="text-sm leading-relaxed text-muted">{detail}</p>
    </li>)}</ol>
  </WorkspacePage>;
}
