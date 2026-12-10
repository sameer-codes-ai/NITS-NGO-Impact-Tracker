'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, LogOut, Menu, ShoppingBag, X } from 'lucide-react';
import { useAuth } from '@/lib/useAuth';
import Brand from './Brand';

const links = [['Projects', '/projects'], ['Causes', '/causes'], ['NGOs', '/ngos'], ['Track funds', '/track'], ['How it works', '/how-it-works']];

export default function Navbar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);
  const { user, logout } = useAuth();
  const workspace = user?.role === 'NGO_ADMIN' ? 'ngo'
    : user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' ? 'admin' : 'donor';

  useEffect(() => {
    function readCart() {
      try {
        const cart: unknown = JSON.parse(localStorage.getItem('ngo_impact_cart') ?? '[]');
        setCartCount(Array.isArray(cart) ? cart.length : 0);
      } catch { setCartCount(0); }
    }
    const timer = setTimeout(readCart, 0);
    window.addEventListener('storage', readCart);
    return () => { clearTimeout(timer); window.removeEventListener('storage', readCart); };
  }, []);

  return <header className="sticky top-0 z-50 border-b border-frame bg-background/95 backdrop-blur">
    <div className="site-width lg:flex lg:items-center lg:justify-between lg:gap-7">
      <div className="flex min-h-17 items-center justify-between gap-4 lg:min-h-19">
        <Brand onClick={() => setOpen(false)} />
        <button type="button" aria-controls="public-nav" aria-expanded={open} aria-label={open ? 'Close navigation' : 'Open navigation'}
          onClick={() => setOpen(!open)} className="grid size-11 place-items-center rounded-full border border-frame bg-surface lg:hidden">
          {open ? <X aria-hidden className="size-5" /> : <Menu aria-hidden className="size-5" />}
        </button>
      </div>
      <nav id="public-nav" aria-label="Main navigation" className={`${open ? 'flex' : 'hidden'} min-w-0 flex-1 flex-col gap-3 pb-4 text-sm lg:flex lg:flex-row lg:items-center lg:justify-between lg:gap-4 lg:pb-0`}>
        <div className="flex flex-wrap items-center gap-1 lg:mx-auto">
          {links.map(([label, href]) => {
            const current = path === href || path.startsWith(href + '/');
            return <Link key={href} href={href} aria-current={current ? 'page' : undefined} onClick={() => setOpen(false)}
              className={`rounded-full px-3 py-2.5 font-medium whitespace-nowrap transition-colors ${current ? 'bg-accent-soft text-accent' : 'text-muted hover:bg-surface hover:text-foreground'}`}>{label}</Link>;
          })}
        </div>
        <div className="flex flex-wrap items-center gap-2 border-t border-frame pt-3 lg:flex-nowrap lg:border-0 lg:pt-0">
          {user?.role !== 'NGO_ADMIN' && <Link href="/cart" aria-label={cartCount ? `Cart, ${cartCount} projects` : 'Cart'} title="Cart" className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-full border border-frame bg-surface px-3 text-accent hover:bg-accent-soft" onClick={() => setOpen(false)}>
            <ShoppingBag aria-hidden className="size-4" />{cartCount > 0 && <span aria-hidden className="text-xs font-bold">{cartCount}</span>}
          </Link>}
          {user ? <>
            <Link href={`/dashboard/${workspace}`} className="button button-primary" onClick={() => setOpen(false)}>Workspace <ArrowUpRight aria-hidden className="size-4" /></Link>
            <button type="button" className="grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-accent-soft" title="Sign out" aria-label="Sign out" onClick={() => { setOpen(false); logout(); }}><LogOut aria-hidden className="size-4" /></button>
          </> : <>
            <Link href="/login" className="button text-accent hover:bg-accent-soft" onClick={() => setOpen(false)}>Sign in</Link>
            <Link href="/register" className="button button-primary whitespace-nowrap" onClick={() => setOpen(false)}>Create account</Link>
          </>}
        </div>
      </nav>
    </div>
  </header>;
}
