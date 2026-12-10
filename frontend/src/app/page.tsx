import Image from 'next/image';
import Link from 'next/link';
import { ArrowDownRight, ArrowRight, BadgeCheck, BookOpenCheck, ScanLine, WalletCards } from 'lucide-react';
import ProjectBrowser from '@/components/ProjectBrowser';

const features = [
  { icon: BadgeCheck, title: 'Verified organizations', detail: 'Explore projects from reviewed NGOs.' },
  { icon: WalletCards, title: 'Itemized funding', detail: 'Choose the budget items you want to support.' },
  { icon: BookOpenCheck, title: 'Published evidence', detail: 'Follow expenses, milestones, and updates.' },
];

export default function HomePage() {
  return (
    <>
      <section className="site-width grid items-center gap-8 py-10 sm:gap-10 sm:py-14 lg:grid-cols-[.87fr_1.13fr] lg:gap-14 lg:py-16">
        <div>
          <p className="eyebrow flex items-center gap-3"><span aria-hidden className="h-px w-7 bg-accent" /> Transparent giving</p>
          <h1 className="display-title mt-6 text-[clamp(3.35rem,7.1vw,6.85rem)] leading-[.94]">Give with<br className="hidden lg:block" /> <em className="text-accent">your eyes open.</em></h1>
          <p className="mt-6 max-w-md text-base leading-relaxed text-muted sm:text-lg">Support projects run by verified NGOs. Choose what your contribution funds and follow the work through published evidence.</p>
          <div className="mt-7 flex flex-wrap items-center gap-3 sm:gap-4">
            <Link href="/projects" className="button button-primary">Explore projects <ArrowRight aria-hidden className="size-4" /></Link>
            <Link href="/track" className="button button-secondary"><ScanLine aria-hidden className="size-4" /> Track a contribution</Link>
          </div>
        </div>
        <figure className="relative isolate m-0 min-h-66 overflow-hidden rounded-[1.65rem] bg-accent-soft shadow-[0_18px_42px_#142e2016] sm:aspect-[1.4] lg:min-h-112">
          <Image src="/images/community-learning.webp" alt="Illustration of a teacher and two students reading together in a school courtyard" fill preload sizes="(max-width: 1023px) 94vw, 53vw" className="hero-photo object-cover" />
          <figcaption className="absolute right-3 bottom-3 left-3 sm:right-auto sm:bottom-5 sm:left-5">
            <Link href="/how-it-works" className="group inline-flex items-center gap-3 rounded-2xl bg-surface px-3 py-2.5 text-sm font-semibold shadow-lg sm:px-4">
              <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-citrus text-foreground"><BookOpenCheck aria-hidden className="size-4" /></span>
              See how it works
              <ArrowDownRight aria-hidden className="size-4 text-accent transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </Link>
          </figcaption>
        </figure>
      </section>

      <section aria-label="How giving works" className="border-y border-frame bg-accent-soft">
        <ul className="site-width grid gap-y-5 py-5 sm:grid-cols-3 sm:gap-x-7 sm:py-7">
          {features.map(({ icon: Icon, title, detail }) => <li key={title} className="flex items-center gap-3.5">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-accent/14 bg-surface/70 text-accent"><Icon aria-hidden className="size-5" /></span>
            <div><h2 className="text-sm font-semibold">{title}</h2><p className="mt-0.5 text-sm text-muted">{detail}</p></div>
          </li>)}
        </ul>
      </section>

      <section className="site-width space-y-6 py-12 sm:py-17" aria-labelledby="discover-projects">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div><p className="eyebrow mb-3">Discover projects</p><h2 id="discover-projects" className="display-title text-4xl sm:text-5xl">Find a project to support.</h2></div>
          <Link href="/projects" className="button button-secondary">View all projects <ArrowRight aria-hidden className="size-4" /></Link>
        </div>
        <ProjectBrowser limit={3} />
      </section>
    </>
  );
}
