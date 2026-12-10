import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

export default function NotFound() {
  return <section className="site-width py-14 sm:py-20">
    <div className="panel mx-auto max-w-xl space-y-4 text-center">
      <h1 className="display-title text-5xl">Page unavailable.</h1>
      <p className="text-muted">This address may have changed. You can return home or browse current projects.</p>
      <div className="flex flex-wrap justify-center gap-2">
        <Link href="/" className="button button-secondary"><ArrowLeft aria-hidden className="size-4" /> Home</Link>
        <Link href="/projects" className="button button-primary">Explore projects</Link>
      </div>
    </div>
  </section>;
}
