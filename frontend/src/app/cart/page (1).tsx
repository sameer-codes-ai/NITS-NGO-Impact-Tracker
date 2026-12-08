'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { DonationCartItem } from '@/types';
import { ShoppingCart, Trash2, ArrowRight, ShieldCheck, HeartHandshake, ChevronLeft, Sparkles } from 'lucide-react';

export default function CartPage() {
  const router = useRouter();
  const [cartItems, setCartItems] = useState<DonationCartItem[]>([]);
  const [tipPercentage, setTipPercentage] = useState<number>(0);

  useEffect(() => {
    const savedCart = localStorage.getItem('ngo_impact_cart');
    if (savedCart) {
      try {
        setCartItems(JSON.parse(savedCart));
      } catch (e) {
        setCartItems([]);
      }
    }
  }, []);

  const updateItemAllocations = (projectId: string, allocId: string, newAmount: number) => {
    const updated = cartItems.map((item) => {
      const pId = item.projectId || item.project?.id;
      if (pId === projectId) {
        const newAllocations = item.allocations.map((a) => {
          const aId = a.fundingCategoryId || a.allocationCategoryId;
          return aId === allocId ? { ...a, amount: newAmount } : a;
        });
        const newTotal = newAllocations.reduce((sum, a) => sum + a.amount, 0);
        return { ...item, allocations: newAllocations, totalAmount: newTotal };
      }
      return item;
    });
    setCartItems(updated);
    localStorage.setItem('ngo_impact_cart', JSON.stringify(updated));
    window.dispatchEvent(new Event('storage'));
  };

  const removeItem = (projectId: string) => {
    const updated = cartItems.filter((i) => (i.projectId || i.project?.id) !== projectId);
    setCartItems(updated);
    localStorage.setItem('ngo_impact_cart', JSON.stringify(updated));
    window.dispatchEvent(new Event('storage'));
  };

  const subtotal = cartItems.reduce((sum, item) => sum + item.totalAmount, 0);
  const platformTip = Math.round((subtotal * tipPercentage) / 100);
  const grandTotal = subtotal + platformTip;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 font-bold">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-white">Your Donation Basket</h1>
            <p className="text-xs text-slate-400">Review your customized fund allocations before checkout</p>
          </div>
        </div>

        <Link
          href="/"
          className="text-xs text-slate-400 hover:text-white flex items-center gap-1 font-medium transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Explore More Causes</span>
        </Link>
      </div>

      {cartItems.length === 0 ? (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-12 sm:p-16 text-center space-y-5">
          <div className="w-16 h-16 bg-slate-800 rounded-2xl flex items-center justify-center mx-auto text-slate-500">
            <HeartHandshake className="w-8 h-8" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-white">Your Basket is Empty</h3>
            <p className="text-xs sm:text-sm text-slate-400 max-w-sm mx-auto mt-1">
              Select an initiative and choose your customized allocation to begin your transparent giving journey.
            </p>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-6 py-3 rounded-xl text-xs transition-all shadow-lg shadow-emerald-500/20"
          >
            <span>Discover Initiatives</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Cart Items List */}
          <div className="lg:col-span-2 space-y-6">
            {cartItems.map((item, idx) => {
              const pId = item.projectId || item.project?.id || `proj_${idx}`;
              const title = item.projectTitle || item.project?.title || 'Selected Initiative';
              const ngo = item.ngoName || item.project?.ngo?.name || 'Partner NGO';
              const category = item.project?.cause?.name || item.project?.category || 'Cause Initiative';

              return (
                <div key={pId} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider">
                        {category}
                      </span>
                      <h3 className="font-bold text-base text-white mt-0.5">{title}</h3>
                      <p className="text-xs text-slate-400">NGO: {ngo}</p>
                    </div>
                    <button
                      onClick={() => removeItem(pId)}
                      className="text-slate-500 hover:text-rose-400 p-1.5 rounded-lg hover:bg-slate-800 transition-colors"
                      title="Remove Project"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Allocation Breakdowns */}
                  <div className="space-y-3 pt-3 border-t border-slate-800/80">
                    <span className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block">
                      Allocated Line-Items:
                    </span>
                    {item.allocations.map((alloc, aIdx) => {
                      const allocId = alloc.fundingCategoryId || alloc.allocationCategoryId || `alloc_${aIdx}`;
                      return (
                        <div
                          key={allocId}
                          className="flex items-center justify-between bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-slate-200 block">{alloc.categoryName}</span>
                            {alloc.unitCost && alloc.unitLabel && (
                              <span className="text-[10px] text-emerald-400">
                                ≈ {Math.floor(alloc.amount / alloc.unitCost)} {alloc.unitLabel}s
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            <span className="text-slate-400 font-semibold">₹</span>
                            <input
                              type="number"
                              min="0"
                              value={alloc.amount}
                              onChange={(e) =>
                                updateItemAllocations(
                                  pId,
                                  allocId,
                                  parseInt(e.target.value, 10) || 0
                                )
                              }
                              className="w-24 bg-slate-900 border border-slate-700 rounded-lg py-1 px-2 text-right font-bold text-emerald-400 focus:outline-none focus:border-emerald-500"
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex justify-between items-baseline pt-2 border-t border-slate-800 text-xs">
                    <span className="text-slate-400">Project Total:</span>
                    <span className="text-base font-extrabold text-white">₹{item.totalAmount.toLocaleString('en-IN')}</span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Right Summary */}
          <div className="space-y-6">
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
              <h3 className="font-bold text-base text-white border-b border-slate-800 pb-3">Donation Summary</h3>

              <div className="space-y-3 text-xs">
                <div className="flex justify-between text-slate-300">
                  <span>Subtotal</span>
                  <span className="font-bold text-white">₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Platform Fee</span>
                  <span className="text-emerald-400 font-semibold">₹0 (100% to NGO)</span>
                </div>
                <div className="flex justify-between text-slate-300">
                  <span>Transparency Audit Guarantee</span>
                  <span className="text-emerald-400 font-semibold">Included</span>
                </div>
              </div>

              {/* Optional Platform Tip */}
              <div className="space-y-2 pt-3 border-t border-slate-800">
                <label className="text-[11px] font-semibold text-slate-300 flex items-center justify-between">
                  <span>Support ImpactTrack Platform</span>
                  <span className="text-emerald-400">₹{platformTip}</span>
                </label>
                <div className="grid grid-cols-4 gap-2">
                  {[0, 5, 10, 15].map((pct) => (
                    <button
                      key={pct}
                      type="button"
                      onClick={() => setTipPercentage(pct)}
                      className={`py-1.5 rounded-lg text-xs font-bold border transition-all ${
                        tipPercentage === pct
                          ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                          : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {pct === 0 ? '0%' : `${pct}%`}
                    </button>
                  ))}
                </div>
              </div>

              {/* Grand Total */}
              <div className="pt-3 border-t border-slate-800 flex justify-between items-baseline">
                <span className="font-bold text-sm text-white">Total Contribution:</span>
                <span className="text-2xl font-extrabold text-emerald-400">₹{grandTotal.toLocaleString('en-IN')}</span>
              </div>

              <button
                onClick={() => router.push('/checkout')}
                className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold py-3.5 rounded-xl text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all hover:scale-105"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <div className="flex items-center justify-center gap-1.5 text-[11px] text-slate-400">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Zero Deductions • Tax Exempt 80G Compliant</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
