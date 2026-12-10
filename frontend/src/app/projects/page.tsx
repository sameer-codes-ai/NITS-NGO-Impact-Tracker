import ProjectBrowser from '@/components/ProjectBrowser';

export default function ProjectsPage() {
  return <section className="site-width space-y-8 py-10 sm:py-15">
    <header className="rounded-[1.7rem] border border-frame bg-accent-soft px-6 py-8 sm:px-10 sm:py-12">
      <p className="eyebrow">Project directory</p>
      <h1 className="display-title mt-3 text-5xl sm:text-7xl">Explore projects.</h1>
      <p className="mt-3 max-w-xl leading-relaxed text-muted">Find a project from a verified NGO and see its funding goals, updates, and published evidence.</p>
    </header>
    <ProjectBrowser />
  </section>;
}
