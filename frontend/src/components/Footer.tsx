import Link from 'next/link';
import Brand from './Brand';

const groups = [
  { title: 'Explore', links: [['Projects', '/projects'], ['Causes', '/causes'], ['Organizations', '/ngos']] },
  { title: 'Resources', links: [['Track a contribution', '/track'], ['How it works', '/how-it-works'], ['About ImpactTrack', '/about']] },
  { title: 'Get involved', links: [['Donor workspace', '/dashboard/donor'], ['Register an NGO', '/ngos/register']] },
];

export default function Footer() {
  return <footer className="border-t border-frame bg-[#e9eee3]">
    <div className="site-width">
      <div className="grid gap-8 py-9 sm:grid-cols-2 lg:grid-cols-[1.35fr_1fr_1fr_1fr] lg:py-11">
        <div><Brand /><p className="mt-4 max-w-xs text-sm leading-relaxed text-muted">Choose where your contribution goes and see how it’s used.</p></div>
        {groups.map((group) => <div key={group.title}>
          <h2 className="mb-3 text-sm font-bold">{group.title}</h2>
          <ul className="space-y-2 text-sm text-muted">{group.links.map(([label, href]) => <li key={href}><Link href={href} className="hover:text-accent hover:underline">{label}</Link></li>)}</ul>
        </div>)}
      </div>
      <p className="border-t border-frame py-4 text-xs text-muted">© {new Date().getFullYear()} ImpactTrack</p>
    </div>
  </footer>;
}
