import Image from 'next/image';
import type { ReactNode } from 'react';

export default function AccountLayout({ children }: { children: ReactNode }) {
  return <section className="form-layout">
    <figure className="relative hidden h-full min-h-[32rem] overflow-hidden rounded-3xl bg-accent lg:block">
      <Image src="/images/community-learning.webp" alt="" fill sizes="(min-width: 1024px) 42vw, 1px" className="hero-photo object-cover" />
    </figure>
    <div className="form-card mx-auto w-full max-w-xl space-y-6">{children}</div>
  </section>;
}
