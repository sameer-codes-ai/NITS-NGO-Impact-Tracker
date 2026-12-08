'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ShoppingCart, Search, User, LogOut, HeartHandshake } from 'lucide-react';
import { DonationCartItem } from '../types';

export default function Navbar() {
  const router = useRouter();
  const [trackingInput, setTrackingInput] = useState('');
  const [cartCount, setCartCount] = useState(0);
  const [user, setUser] = useState<{ name?: string; role?: string; email?: string } | null>(null);

  useEffect(() => {
    const updateUserAndCart = () => {
      // Cart count
      const savedCart = localStorage.getItem('ngo_impact_cart');
      if (savedCart) {
        try {
          const items: DonationCartItem[] = JSON.parse(savedCart);
          setCartCount(items.reduce((sum, item) => sum + (item.allocations?.length || 1), 0));
        } catch {
          setCartCount(0);
        }
      } else {
        setCartCount(0);
      }

      // User session
      const savedUser = localStorage.getItem('impacttrack_user');
      if (savedUser) {
        try {
          setUser(JSON.parse(savedUser));
        } catch {
          setUser(null);
        }
      } else {
        setUser(null);
      }
    };

    updateUserAndCart();
    window.addEventListener('storage', updateUserAndCart);
    const interval = setInterval(updateUserAndCart, 1000);
    return () => {
      window.removeEventListener('storage', updateUserAndCart);
      clearInterval(interval);
    };
  }, []);

  const handleTrackSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (trackingInput.trim()) {
      router.push(`/track/${trackingInput.trim()}`);
      setTrackingInput('');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('impacttrack_token');
    localStorage.removeItem('impacttrack_user');
    setUser(null);
    window.dispatchEvent(new Event('storage'));
    router.push('/login');
  };

  return (
    <header className="sticky top-0 z-50 bg-slate-950/95 backdrop-blur-sm border-b border-slate-800 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-400">
            <HeartHandshake className="w-4 h-4" />
          </div>
          <span className="text-base font-bold tracking-tight text-white">ImpactTrack</span>
        </Link>

        {/* Tracking Quick Search */}
        <form onSubmit={handleTrackSubmit} className="hidden md:flex items-center relative max-w-xs w-full">
          <input
            type="text"
            placeholder="Track Receipt (e.g. IMP-2026-10042)"
            value={trackingInput}
            onChange={(e) => setTrackingInput(e.target.value)}
            className="w-full bg-slate-900 border border-slate-800 rounded-xl py-1.5 pl-3.5 pr-8 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-colors font-mono"
          />
          <button type="submit" title="Track Donation" className="absolute right-2.5 text-slate-400 hover:text-emerald-400 transition-colors">
            <Search className="w-3.5 h-3.5" />
          </button>
        </form>

        {/* Navigation Links */}
        <nav className="flex items-center gap-3 sm:gap-5 text-xs sm:text-sm font-medium">
          {!user ? (
            <>
              <Link href="/" className="text-slate-300 hover:text-white transition-colors">
                Discover Causes
              </Link>
              <Link href="/track" className="text-slate-300 hover:text-white transition-colors">
                Track Funds
              </Link>
              <div className="flex items-center gap-2 ml-1 sm:ml-2">
                <Link
                  href="/login"
                  className="border border-slate-800 hover:border-slate-700 bg-slate-900 text-slate-200 hover:text-white px-3 py-1.5 rounded-xl text-xs font-medium transition-colors"
                >
                  Sign In
                </Link>
                <Link
                  href="/register"
                  className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-colors"
                >
                  Register
                </Link>
              </div>
            </>
          ) : (
            <>
              {/* NGO Admin Links */}
              {(user.role === 'NGO_ADMIN' || user.role === 'NGO') && (
                <>
                  <Link href="/dashboard/ngo" className="text-slate-300 hover:text-white transition-colors">
                    My Projects
                  </Link>
                  <Link href="/projects/new" className="text-slate-300 hover:text-white transition-colors">
                    Create Project
                  </Link>
                  <Link href="/track" className="text-slate-300 hover:text-white transition-colors">
                    Track Funds
                  </Link>
                </>
              )}

              {/* Admin Links */}
              {(user.role === 'ADMIN' || user.role === 'SUPER_ADMIN') && (
                <>
                  <Link href="/dashboard/admin" className="text-slate-300 hover:text-white transition-colors">
                    Admin Panel
                  </Link>
                  <Link href="/track" className="text-slate-300 hover:text-white transition-colors">
                    Track Funds
                  </Link>
                </>
              )}

              {/* Donor Links */}
              {user.role !== 'NGO_ADMIN' && user.role !== 'NGO' && user.role !== 'ADMIN' && user.role !== 'SUPER_ADMIN' && (
                <>
                  <Link href="/" className="text-slate-300 hover:text-white transition-colors">
                    Discover Causes
                  </Link>
                  <Link href="/track" className="text-slate-300 hover:text-white transition-colors">
                    Track Funds
                  </Link>
                  <Link
                    href="/cart"
                    className="relative p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-900 transition-colors"
                    title="Cart"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    {cartCount > 0 && (
                      <span className="absolute -top-1 -right-1 bg-emerald-500 text-slate-950 font-bold text-[10px] w-4 h-4 rounded-full flex items-center justify-center">
                        {cartCount}
                      </span>
                    )}
                  </Link>
                  <Link href="/dashboard/donor" className="text-slate-300 hover:text-white transition-colors">
                    My Dashboard
                  </Link>
                </>
              )}

              {/* User Identity & Logout */}
              <div className="flex items-center gap-2.5 pl-2 border-l border-slate-800">
                <div className="flex items-center gap-1.5 text-xs text-slate-300">
                  <User className="w-3.5 h-3.5 text-slate-400" />
                  <span className="font-medium hidden sm:inline max-w-[120px] truncate">{user.name || 'User'}</span>
                </div>
                <button
                  onClick={handleLogout}
                  title="Logout"
                  className="text-slate-400 hover:text-rose-400 p-1.5 rounded-lg hover:bg-slate-900 transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
