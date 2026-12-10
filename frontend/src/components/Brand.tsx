import Link from 'next/link';
import { Sprout } from 'lucide-react';

export default function Brand({ onClick }: { onClick?: () => void }) {
  return <Link href="/" onClick={onClick} className="inline-flex w-fit shrink-0 items-center gap-2.5 text-xl font-bold tracking-[-0.05em]">
    <span className="grid size-9 place-items-center rounded-xl bg-accent text-citrus"><Sprout aria-hidden className="size-5" /></span>
    ImpactTrack
  </Link>;
}
