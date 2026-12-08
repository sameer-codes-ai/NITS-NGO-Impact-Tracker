'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import Navbar from './Navbar';
import Footer from './Footer';

export default function SiteChrome({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  if (pathname === '/dashboard' || pathname.startsWith('/dashboard/') ||
      pathname.startsWith('/ngo/') || pathname.startsWith('/admin/')) return children;
  return (
    <>
      <a href="#content" className="sr-only focus:not-sr-only focus:absolute focus:z-60 focus:bg-slate-900 focus:p-3">Skip to content</a>
      <Navbar />
      <main id="content" className="flex-1">{children}</main>
      <Footer />
    </>
  );
}
