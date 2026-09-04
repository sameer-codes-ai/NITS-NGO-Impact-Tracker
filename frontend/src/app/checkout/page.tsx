'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { processCheckout } from '@/lib/api';
import { DonationCartItem, Donation } from '@/types';
import { ShieldCheck, CheckCircle2, CreditCard, QrCode, Lock, ArrowRight, Sparkles, Copy, ExternalLink, HeartHandshake, ChevronLeft } from 'lucide-react';

export default function CheckoutPage() {
  const router = useRouter();
  const [cartItems, setCartItems] = useState<DonationCartItem[]>([]);
  const [step, setStep] = useState<1 | 2 | 3 | 4>(1); // 1: Review, 2: Donor Info, 3: Payment, 4: Success

  // Form State
  const [donorName, setDonorName] = useState('');
  const [donorEmail, setDonorEmail] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'UPI' | 'CARD' | 'NETBANKING' | 'CASH'>('UPI');
  const [isProcessing, setIsProcessing] = useState(false);
  const [completedDonation, setCompletedDonation] = useState<Donation | null>(null);

  useEffect(() => {
    const savedCart = localStorage.getItem('ngo_impact_cart');
    if (savedCart) {
      try {
        const parsed = JSON.parse(savedCart);
        if (!parsed.length) router.push('/cart');
        setCartItems(parsed);
      } catch (e) {
        router.push('/cart');
      }
    } else {
      router.push('/cart');
    }

    const savedUser = localStorage.getItem('impacttrack_user') || localStorage.getItem('ngo_impact_user');
    if (savedUser) {
      try {
        const u = JSON.parse(savedUser);
        setDonorName(u.name || '');
        setDonorEmail(u.email || '');
      } catch (e) {}
    }
  }, [router]);

  const subtotal = cartItems.reduce((sum, item) => sum + item.totalAmount, 0);

  const handlePayNow = async () => {
    setIsProcessing(true);

    try {
      const methodMap: Record<string, string> = { CARD: 'ONLINE', NETBANKING: 'BANK_TRANSFER', UPI: 'UPI', CASH: 'CASH' };
      let lastResult = null;

      for (const item of cartItems) {
        const pId = item.projectId || item.project?.id || 'p1';
        const nId = item.ngoId || item.project?.ngoId || 'ngo1';

        const payload = {
          projectId: pId,
          ngoId: nId,
          allocations: item.allocations.map((a) => ({
            allocationCategoryId: a.fundingCategoryId || a.allocationCategoryId,
            amount: a.amount,
          })),
          totalAmount: item.totalAmount,
          donorName: isAnonymous ? 'Anonymous Donor' : donorName || 'Valued Supporter',
          donorEmail: donorEmail || 'donor@example.com',
          isAnonymous,
          paymentMethod: methodMap[paymentMethod] || paymentMethod,
        };

        lastResult = await processCheckout(payload);
      }

      setCompletedDonation(lastResult);

      // Clear Cart
      localStorage.removeItem('ngo_impact_cart');
      window.dispatchEvent(new Event('storage'));

      setIsProcessing(false);
      setStep(4);
    } catch (err) {
      setIsProcessing(false);
      alert('Payment execution failed. Please try again.');
    }
  };

  const receiptCode = completedDonation?.receiptNumber || completedDonation?.trackingNumber || 'IMP-2026-10042';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      {/* Step Header Indicator */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-6">
        {[
          { num: 1, label: 'Review Allocation' },
          { num: 2, label: 'Donor Details' },
          { num: 3, label: 'Payment Method' },
        ].map((s) => (
          <div key={s.num} className="flex items-center gap-2">
            <div
              className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${
                step === s.num
                  ? 'bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20'
                  : step > s.num
                  ? 'bg-emerald-950 text-emerald-400 border border-emerald-800'
                  : 'bg-slate-900 text-slate-500 border border-slate-800'
              }`}
            >
              {step > s.num ? <CheckCircle2 className="w-4 h-4" /> : s.num}
            </div>
            <span className={`text-xs font-semibold hidden sm:inline ${step === s.num ? 'text-white' : 'text-slate-400'}`}>
              {s.label}
            </span>
          </div>
        ))}
      </div>

      {/* STEP 1: REVIEW */}
      {step === 1 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-6">
          <h2 className="text-xl font-bold text-white">Step 1: Review Donation Allocation</h2>

          <div className="space-y-4">
            {cartItems.map((item, idx) => {
              const pId = item.projectId || item.project?.id || `proj_${idx}`;
              const title = item.projectTitle || item.project?.title || 'Selected Initiative';
              const ngo = item.ngoName || item.project?.ngo?.name || 'Partner NGO';

              return (
                <div key={pId} className="bg-slate-950 border border-slate-800 rounded-xl p-4 space-y-3">
                  <div className="flex justify-between items-start">
                    <div>
                      <h4 className="font-bold text-sm text-white">{title}</h4>
                      <p className="text-xs text-slate-400">NGO: {ngo}</p>
                    </div>
                    <span className="text-base font-extrabold text-emerald-400">₹{item.totalAmount.toLocaleString('en-IN')}</span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-300">
                    {item.allocations.map((a, aIdx) => (
                      <div key={a.allocationCategoryId || a.fundingCategoryId || aIdx} className="flex justify-between">
                        <span>• {a.categoryName}:</span>
                        <span className="font-semibold text-white">₹{a.amount.toLocaleString('en-IN')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="flex justify-between items-baseline pt-4 border-t border-slate-800">
            <span className="font-bold text-sm text-white">Total Contribution:</span>
            <span className="text-2xl font-extrabold text-emerald-400">₹{subtotal.toLocaleString('en-IN')}</span>
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Link
              href="/cart"
              className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white transition-colors"
            >
              Edit Basket
            </Link>
            <button
              onClick={() => setStep(2)}
              className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition-all flex items-center gap-1.5"
            >
              <span>Continue to Details</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 2: DONOR DETAILS */}
      {step === 2 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
          <h2 className="text-xl font-bold text-white">Step 2: Donor & Tax Exemption Details</h2>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Full Name (for 80G Tax Receipt)
              </label>
              <input
                type="text"
                disabled={isAnonymous}
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder="e.g. Rahul Sharma"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500 disabled:opacity-50"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">
                Email Address (Receipt & Tracking Updates)
              </label>
              <input
                type="email"
                value={donorEmail}
                onChange={(e) => setDonorEmail(e.target.value)}
                placeholder="rahul@example.com"
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-emerald-500"
              />
            </div>

            <div className="pt-2">
              <label className="flex items-center gap-2.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-700 text-emerald-500 focus:ring-emerald-500 bg-slate-950"
                />
                <span className="text-xs text-slate-300">Donate anonymously (Your name will not be shown publicly)</span>
              </label>
            </div>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-800">
            <button
              onClick={() => setStep(1)}
              className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white transition-colors"
            >
              Back
            </button>
            <button
              onClick={() => setStep(3)}
              className="px-6 py-3 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold rounded-xl text-xs transition-all flex items-center gap-1.5"
            >
              <span>Continue to Payment</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: PAYMENT METHOD */}
      {step === 3 && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 sm:p-8 space-y-6">
          <h2 className="text-xl font-bold text-white">Step 3: Select Payment Method</h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {[
              { id: 'UPI', label: 'Instant UPI / QR Code', icon: QrCode, desc: 'Google Pay, PhonePe, Paytm' },
              { id: 'CARD', label: 'Credit / Debit Card', icon: CreditCard, desc: 'Visa, MasterCard, RuPay' },
              { id: 'NETBANKING', label: 'Net Banking', icon: Lock, desc: 'All Indian Major Banks' },
              { id: 'CASH', label: 'Physical Cash / Offline Settlement', icon: HeartHandshake, desc: 'Admin cash collection & receipt' },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setPaymentMethod(m.id as any)}
                  className={`p-4 rounded-xl border text-left flex items-start gap-3 transition-all ${
                    paymentMethod === m.id
                      ? 'bg-emerald-950/40 border-emerald-500 text-white'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Icon className="w-5 h-5 text-emerald-400 mt-0.5" />
                  <div>
                    <div className="font-bold text-xs text-white">{m.label}</div>
                    <div className="text-[11px] text-slate-400 mt-0.5">{m.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl flex items-center justify-between text-xs">
            <span className="text-slate-400">Total Contribution:</span>
            <span className="text-lg font-bold text-emerald-400">₹{subtotal.toLocaleString('en-IN')}</span>
          </div>

          <div className="flex justify-between pt-4 border-t border-slate-800">
            <button
              onClick={() => setStep(2)}
              className="px-5 py-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-white transition-colors"
            >
              Back
            </button>
            <button
              onClick={handlePayNow}
              disabled={isProcessing}
              className="px-8 py-3.5 bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-bold rounded-xl text-xs transition-all flex items-center gap-2"
            >
              <Lock className="w-4 h-4" />
              <span>{isProcessing ? 'Processing Donation...' : `Pay ₹${subtotal.toLocaleString('en-IN')} Securely`}</span>
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: SUCCESS CONFIRMATION */}
      {step === 4 && completedDonation && (
        <div className="bg-slate-900 border border-emerald-500/30 rounded-3xl p-8 sm:p-12 text-center space-y-6">
          <div className="w-16 h-16 bg-emerald-500/10 border border-emerald-500/30 rounded-2xl flex items-center justify-center mx-auto text-emerald-400">
            <Sparkles className="w-8 h-8" />
          </div>

          <div>
            <span className="text-xs font-bold text-emerald-400 uppercase tracking-wider">Donation Successfully Received</span>
            <h2 className="text-2xl font-extrabold text-white mt-1">Thank You, {completedDonation.donorName || 'Generous Donor'}!</h2>
            <p className="text-xs text-slate-400 max-w-md mx-auto mt-2">
              Your contribution of <strong className="text-white">₹{completedDonation.totalAmount.toLocaleString('en-IN')}</strong> has been allocated to the project.
            </p>
          </div>

          {/* Tracking Box */}
          <div className="bg-slate-950 border border-emerald-500/30 rounded-2xl p-6 max-w-md mx-auto space-y-3 text-left">
            <div className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Unique Audit Tracking ID:</div>
            <div className="flex items-center justify-between bg-slate-900 p-3 rounded-xl border border-slate-800">
              <span className="font-mono text-lg font-bold text-emerald-400">{receiptCode}</span>
              <button
                onClick={() => navigator.clipboard.writeText(receiptCode)}
                className="text-slate-400 hover:text-white p-1.5 rounded-lg bg-slate-800 text-xs flex items-center gap-1"
                title="Copy ID"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy</span>
              </button>
            </div>
            <p className="text-[11px] text-slate-400">
              Use this tracking code anytime to inspect fund procurement, verified invoices, and milestone releases.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4 pt-4">
            <Link
              href={`/track/${receiptCode}`}
              className="bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold px-6 py-3.5 rounded-xl text-xs shadow-md shadow-emerald-500/20 flex items-center gap-2"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Open Live Fund Tracker</span>
            </Link>
            <Link
              href="/#causes"
              className="bg-slate-800 hover:bg-slate-700 text-white font-semibold px-6 py-3.5 rounded-xl border border-slate-700 text-xs"
            >
              Return to Homepage
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
