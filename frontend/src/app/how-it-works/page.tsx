import Link from 'next/link';
import {
  ArrowDown,
  ArrowRight,
  BadgeCheck,
  Building2,
  FileCheck2,
  FolderSearch,
  HandCoins,
  ListChecks,
  ScanLine,
  Search,
} from 'lucide-react';
import { WorkspacePage, secondary } from '@/components/ui/WorkspacePage';

const guides = [
  {
    id: 'donors',
    title: 'For donors',
    icon: HandCoins,
    description: 'Choose what to support and see how the NGO uses the funds.',
    action: { href: '/projects', label: 'Explore projects' },
    steps: [
      {
        title: 'Choose a project',
        icon: FolderSearch,
        detail: 'Explore causes and review a project’s budget, milestones, and published expenses.',
      },
      {
        title: 'Request a contribution',
        icon: HandCoins,
        detail: 'Sign in, choose the budget categories you want to support, and save your request. Arrange payment separately with the NGO.',
      },
      {
        title: 'Get confirmation',
        icon: BadgeCheck,
        detail: 'An ImpactTrack administrator checks the external payment and records its reference. Confirmed funds are added to the selected categories.',
      },
      {
        title: 'Follow your contribution',
        icon: ScanLine,
        detail: 'Open your donor workspace or use your tracking reference to see payment status, project updates, and verified expenses. Contributions to each category are pooled.',
      },
    ],
  },
  {
    id: 'ngos',
    title: 'For NGOs',
    icon: Building2,
    description: 'Publish projects, receive contributions, and show how funds are used.',
    action: { href: '/ngos/register', label: 'Register an NGO' },
    steps: [
      {
        title: 'Register your NGO',
        icon: Building2,
        detail: 'Sign in and submit your organization’s registration details and a verification document for an administrator to review.',
      },
      {
        title: 'Submit a project',
        icon: ListChecks,
        detail: 'Use your NGO workspace to describe the project and build an itemized budget. Projects go live after administrator approval.',
      },
      {
        title: 'Receive contributions',
        icon: HandCoins,
        detail: 'Arrange payments directly with donors. Check your NGO workspace for contribution records as an ImpactTrack administrator confirms payments.',
      },
      {
        title: 'Report spending and progress',
        icon: FileCheck2,
        detail: 'Submit expenses with receipts or invoices for review. Publish project updates and keep milestones current so visitors can follow your progress.',
      },
    ],
  },
  {
    id: 'public',
    title: 'For public visitors',
    icon: Search,
    description: 'Browse published information and follow project progress without an account.',
    action: { href: '/track', label: 'Track a contribution' },
    steps: [
      {
        title: 'Explore projects and causes',
        icon: FolderSearch,
        detail: 'Browse projects by cause and see who runs them, where they work, and what they aim to achieve.',
      },
      {
        title: 'Visit NGO profiles',
        icon: Building2,
        detail: 'Read about verified organizations, find their public contact details, and see which projects they are running.',
      },
      {
        title: 'Review public evidence',
        icon: FileCheck2,
        detail: 'Open a project to see its funding progress, milestones, updates, and any verified expenses and published evidence.',
      },
      {
        title: 'Look up a shared reference',
        icon: ScanLine,
        detail: 'Enter a public tracking reference that someone shared with you to see the contribution status and related project activity.',
      },
    ],
  },
];

export default function HowItWorks() {
  return (
    <WorkspacePage
      title="How ImpactTrack works"
      subtitle="See how donors support projects, NGOs report on their work, and anyone can follow the results."
    >
      <nav aria-label="Jump to a guide">
        <ul role="list" className="grid gap-3 sm:grid-cols-3">
          {guides.map(({ id, title, icon: Icon }) => (
            <li key={id}>
              <a
                href={`#${id}`}
                className="flex min-h-14 items-center gap-3 rounded-2xl border border-frame bg-surface px-4 py-3 text-sm font-semibold text-accent transition-colors hover:border-accent/40 hover:bg-accent-soft"
              >
                <Icon aria-hidden className="size-5 shrink-0" />
                {title}
                <ArrowDown aria-hidden className="ml-auto size-4 shrink-0" />
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="space-y-10 sm:space-y-12">
        {guides.map(({ id, title, description, action, steps }) => (
          <section key={id} id={id} aria-labelledby={`${id}-heading`} className="scroll-mt-24 space-y-4 border-t border-frame pt-6 sm:space-y-5">
            <header className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 id={`${id}-heading`} className="display-title text-3xl sm:text-4xl">{title}</h2>
                <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted">{description}</p>
              </div>
              <Link href={action.href} className={secondary}>
                {action.label} <ArrowRight aria-hidden className="size-4" />
              </Link>
            </header>

            <ol role="list" className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {steps.map(({ title, detail, icon: Icon }) => (
                <li key={title} className="panel space-y-3">
                  <span className="icon-tile"><Icon aria-hidden className="size-5" /></span>
                  <h3 className="display-title text-2xl leading-tight">{title}</h3>
                  <p className="text-sm leading-relaxed text-muted">{detail}</p>
                </li>
              ))}
            </ol>
          </section>
        ))}
      </div>
    </WorkspacePage>
  );
}
