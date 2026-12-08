import Link from 'next/link';
import { WorkspacePage, panel, primary } from '@/components/ui/WorkspacePage';

const stages = [
  ['Choose a project', 'Explore causes and review an NGO’s budget, milestones, and published expenses.'],
  ['Request an allocation', 'Choose the budget categories you want to support. Save your request and arrange payment with the NGO.'],
  ['Get confirmation', 'An administrator checks the external payment and records its reference before any funds are added to the project.'],
  ['Follow progress', 'Use your tracking reference to see verified expenses and project updates. Contributions to a category are pooled.'],
];

export default function HowItWorks() {
  return <WorkspacePage title="How ImpactTrack works" action={<Link href="/projects" className={primary}>Explore projects</Link>}>
    <ol className="grid gap-4 sm:grid-cols-2">{stages.map(([title, detail]) => <li className={`${panel} space-y-2`} key={title}>
      <h2 className="font-semibold">{title}</h2><p className="text-sm leading-relaxed text-slate-300">{detail}</p>
    </li>)}</ol>
  </WorkspacePage>;
}
