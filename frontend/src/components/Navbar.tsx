'use client';

import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { HeartHandshake, Menu, ShoppingCart, X } from 'lucide-react';
import { useAuth } from '@/lib/useAuth';

const links = [['Causes', '/causes'], ['Projects', '/projects'], ['NGOs', '/ngos'], ['Track funds', '/track'], ['How it works', '/how-it-works']];

export default function Navbar() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const { user, logout } = useAuth();
  const workspace = user?.role === 'NGO_ADMIN' ? 'ngo'
    : user?.role === 'ADMIN' || user?.role === 'SUPER_ADMIN' ? 'admin' : 'donor';

  return <header className="sticky top-0 z-50 border-b border-slate-800 bg-slate-950 text-white">
    <div className="mx-auto max-w-7xl px-4 md:flex md:items-center md:justify-between md:gap-5 md:px-6">
      <div className="flex min-h-16 items-center justify-between gap-3">
        <Link href="/" className="flex items-center gap-2 font-semibold" onClick={() => setOpen(false)}>
          <HeartHandshake aria-hidden className="size-6 text-emerald-300" /> ImpactTrack
        </Link>
        <button type="button" aria-controls="public-nav" aria-expanded={open} aria-label={open ? 'Close navigation' : 'Open navigation'}
          onClick={() => setOpen(!open)} className="rounded-lg p-2 md:hidden">
          {open ? <X aria-hidden /> : <Menu aria-hidden />}
        </button>
      </div>
      <nav id="public-nav" aria-label="Main navigation" className={`${open ? 'flex' : 'hidden'} flex-col gap-3 pb-4 text-sm md:flex md:flex-row md:flex-wrap md:items-center md:justify-end md:gap-4 md:pb-0`}>
        {links.map(([label, href]) => <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}
          onClick={() => setOpen(false)} className={path === href ? 'text-emerald-300' : 'text-slate-300 hover:text-white'}>{label}</Link>)}
        {user?.role !== 'NGO_ADMIN' && <Link href="/cart" className="flex items-center gap-2 text-slate-300 hover:text-white" onClick={() => setOpen(false)}>
          <ShoppingCart aria-hidden className="size-4" /> Cart
        </Link>}
        {user ? <>
          <Link href={`/dashboard/${workspace}`} className="font-medium text-emerald-300" onClick={() => setOpen(false)}>Workspace</Link>
          <button type="button" className="w-fit text-slate-300 underline" onClick={() => { setOpen(false); logout(); }}>Sign out</button>
        </> : <>
          <Link href="/login" className="text-slate-300 hover:text-white" onClick={() => setOpen(false)}>Sign in</Link>
          <Link href="/register" className="w-fit rounded-lg bg-emerald-400 px-3 py-2 font-semibold text-slate-950" onClick={() => setOpen(false)}>Register</Link>
        </>}
      </nav>
    </div>
  </header>;
}
