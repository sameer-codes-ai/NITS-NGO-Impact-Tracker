import React from 'react';
import Link from 'next/link';
import { HeartHandshake, ShieldCheck, CheckCircle2, FileText, Lock } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-slate-950 border-t border-slate-800 text-slate-400 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
          <div className="space-y-4 md:col-span-1">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center text-slate-950 font-bold">
                <HeartHandshake className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-white text-lg tracking-tight">ImpactTrack</span>
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Transparent NGO Donation & Fund Transparency Platform. Donate → Allocate → Track → See Impact.
            </p>
            <div className="flex items-center gap-2 text-xs text-emerald-400 font-semibold bg-emerald-950/40 border border-emerald-800/40 px-3 py-1.5 rounded-lg w-fit">
              <ShieldCheck className="w-4 h-4" />
              <span>100% Verified Evidence & Audit Trails</span>
            </div>
          </div>

          <div>
            <h4 className="text-white text-xs font-bold uppercase tracking-wider mb-4">Core Modules</h4>
            <ul className="space-y-2 text-xs">
              <li>
                <Link href="/#causes" className="hover:text-emerald-400 transition-colors">
                  Cause Discovery
                </Link>
              </li>
              <li>
                <Link href="/track" className="hover:text-emerald-400 transition-colors">
                  Live Fund Lifecycle Tracker
                </Link>
              </li>
              <li>
                <Link href="/cart" className="hover:text-emerald-400 transition-colors">
                  Donation Cart & Allocation
                </Link>
              </li>
              <li>
                <Link href="/dashboard/donor" className="hover:text-emerald-400 transition-colors">
                  Donor Impact Dashboard
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-white text-xs font-bold uppercase tracking-wider mb-4">Transparency Score</h4>
            <p className="text-xs leading-relaxed text-slate-400 mb-3">
              Every NGO project receives a dynamic transparency score calculated from invoice evidence uploads, milestone updates, and prompt financial reporting.
            </p>
            <div className="flex items-center gap-1.5 text-xs text-slate-300">
              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
              <span>Bank Receipt & Invoice Auditability</span>
            </div>
          </div>

          <div>
            <h4 className="text-white text-xs font-bold uppercase tracking-wider mb-4">Tech & Security</h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-center gap-2 text-slate-300">
                <Lock className="w-3.5 h-3.5 text-teal-400" />
                <span>Next.js 14 + NestJS + Supabase PostgreSQL</span>
              </div>
              <div className="flex items-center gap-2 text-slate-300">
                <FileText className="w-3.5 h-3.5 text-emerald-400" />
                <span>Prisma ORM & Socket.IO Real-time</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-8 border-t border-slate-900 flex flex-col md:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© 2026 NITS-NGO-Impact-Tracker. All rights reserved.</p>
          <div className="flex items-center gap-6">
            <span>Privacy Policy</span>
            <span>NGO Verification Guidelines</span>
            <span>Terms of Service</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
