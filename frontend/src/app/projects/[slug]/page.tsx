'use client';

import React, { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { fetchProjectBySlug } from '@/lib/api';
import { Project, DonationCartItem } from '@/types';
import {
  ShieldCheck,
  CheckCircle2,
  HeartHandshake,
  FileText,
  Clock,
  MessageSquare,
  ChevronRight,
  MapPin,
  Users,
  Award,
  ShoppingCart,
  Send,
  Building,
  Eye,
  X,
  ExternalLink,
  PieChart as PieChartIcon,
  Sliders,
} from 'lucide-react';
import { io } from 'socket.io-client';

export default function ProjectDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug as string;

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'ALLOCATION' | 'UTILIZATION' | 'UPDATES' | 'CHAT'>('ALLOCATION');

  // Custom Allocation Engine State
  const [totalDonationAmount, setTotalDonationAmount] = useState<number>(2500);
  const [categoryAllocations, setCategoryAllocations] = useState<{ [catId: string]: number }>({});


  // Chat State
  const [messages, setMessages] = useState<any[]>([
    {
      id: 'm1',
      sender: { name: 'Dr. Sunita Sharma', role: 'NGO' },
      message: 'Welcome everyone! We are actively setting up interactive STEM displays across rural schools. Feel free to ask questions regarding procurement.',
      createdAt: '2026-04-12T10:00:00Z',
    },
    {
      id: 'm2',
      sender: { name: 'Rohit Mehta', role: 'DONOR' },
      message: 'Are tablet batteries covered under warranty for rural power outages?',
      createdAt: '2026-04-12T11:30:00Z',
    },
    {
      id: 'm3',
      sender: { name: 'Dr. Sunita Sharma', role: 'NGO' },
      message: 'Yes, all tablets include a 2-year replacement warranty and rooftop solar charging kits.',
      createdAt: '2026-04-12T12:00:00Z',
    },
  ]);
  const [chatInput, setChatInput] = useState('');
  const [socket, setSocket] = useState<any>(null);

  useEffect(() => {
    async function load() {
      if (!slug) return;
      setLoading(true);
      const data = await fetchProjectBySlug(slug);
      setProject(data);

      const cats = data?.fundingCategories || data?.allocationCategories || [];
      if (data && cats.length > 0) {
        const defaultTotal = 2500;
        setTotalDonationAmount(defaultTotal);
        const perCat = Math.floor(defaultTotal / cats.length);
        const initialMap: { [catId: string]: number } = {};
        cats.forEach((cat: any, idx: number) => {
          initialMap[cat.id] = idx === 0 ? perCat + (defaultTotal - perCat * cats.length) : perCat;
        });
        setCategoryAllocations(initialMap);
      }

      setLoading(false);
    }
    load();
  }, [slug]);

  // Connect Socket.IO for live chat
  useEffect(() => {
    if (!project) return;
    const newSocket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000');
    setSocket(newSocket);

    newSocket.emit('joinProjectRoom', { projectId: project.id });

    newSocket.on('newMessage', (msg: any) => {
      setMessages((prev) => [...prev, msg]);
    });

    return () => {
      newSocket.disconnect();
    };
  }, [project]);

  const categories = project?.fundingCategories || project?.allocationCategories || [];
  const utilizations = project?.expenses || project?.utilizations || [];

  const handleTotalAmountChange = (newTotal: number) => {
    setTotalDonationAmount(newTotal);
    if (!categories.length) return;

    const count = categories.length;
    const perCat = Math.floor(newTotal / count);
    const newMap: { [catId: string]: number } = {};
    categories.forEach((cat: any, idx: number) => {
      newMap[cat.id] = idx === 0 ? perCat + (newTotal - perCat * count) : perCat;
    });
    setCategoryAllocations(newMap);
  };

  const handleCategoryAmountChange = (catId: string, val: number) => {
    const updated = { ...categoryAllocations, [catId]: val };
    setCategoryAllocations(updated);
    const newSum = Object.values(updated).reduce((a, b) => a + (b || 0), 0);
    setTotalDonationAmount(newSum);
  };

  const handleAddToCart = () => {
    if (!project) return;

    const itemsToAdd = categories
      .map((cat: any) => ({
        fundingCategoryId: cat.id,
        allocationCategoryId: cat.id,
        categoryName: cat.name,
        amount: categoryAllocations[cat.id] || 0,
        unitCost: cat.unitCost || undefined,
        unitLabel: cat.unitLabel || undefined,
      }))
      .filter((item: any) => item.amount > 0);

    if (itemsToAdd.length === 0) {
      alert('Please allocate at least ₹1 to one of the project categories.');
      return;
    }

    const newItem: DonationCartItem = {
      project,
      projectId: project.id,
      projectTitle: project.title,
      projectSlug: project.slug,
      ngoId: project.ngoId || project.ngo?.id || '',
      ngoName: project.ngo?.name || 'Partner NGO',
      coverImageUrl: project.coverImageUrl,
      allocations: itemsToAdd,
      totalAmount: totalDonationAmount,
    };

    const savedCart = localStorage.getItem('ngo_impact_cart');
    let cartItems: DonationCartItem[] = savedCart ? JSON.parse(savedCart) : [];
    cartItems = cartItems.filter((i) => (i.projectId || i.project?.id) !== project.id);
    cartItems.push(newItem);
    localStorage.setItem('ngo_impact_cart', JSON.stringify(cartItems));
    window.dispatchEvent(new Event('storage'));

    router.push('/cart');
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim() || !socket || !project) return;

    const userRaw = localStorage.getItem('impacttrack_user') || localStorage.getItem('ngo_impact_user');
    const user = userRaw ? JSON.parse(userRaw) : { id: 'donor_temp', name: 'Rahul Sharma' };

    socket.emit('sendMessage', {
      projectId: project.id,
      senderId: user.id || 'donor_temp',
      content: chatInput,
    });

    setChatInput('');
  };

  if (loading || !project) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-slate-400">Loading transparent project data...</p>
      </div>
    );
  }

  const progressPct = Math.min(100, Math.round((project.amountRaised / project.fundingGoal) * 100));

  return (
    <div className="space-y-10 pb-20">
      {/* HEADER BANNER SECTION */}
      <section className="relative bg-slate-900 border-b border-slate-800 pt-8 pb-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs text-slate-400 mb-6">
            <button onClick={() => router.push('/')} className="hover:text-emerald-400">
              Home
            </button>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="capitalize">{project.cause?.name || project.category || 'Education'}</span>
            <ChevronRight className="w-3.5 h-3.5" />
            <span className="text-white font-medium truncate max-w-xs">{project.title}</span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Left 2 Cols: Info & Overview */}
            <div className="lg:col-span-2 space-y-6">
              <div className="flex flex-wrap items-center gap-3">
                <span className="bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                  {project.cause?.name || project.category || 'Cause Initiative'}
                </span>
                <span className="bg-slate-800 text-slate-300 text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {project.location}
                </span>
                {project.targetBeneficiaries && (
                  <span className="bg-teal-950/60 text-teal-300 border border-teal-800/40 text-xs font-semibold px-3 py-1 rounded-full flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-teal-400" />
                    {project.targetBeneficiaries}
                  </span>
                )}
              </div>

              <h1 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
                {project.title}
              </h1>

              {/* NGO Card Bar */}
              {project.ngo && (
                <div className="flex items-center gap-4 p-4 rounded-xl bg-slate-950 border border-slate-800">
                  <div className="w-12 h-12 rounded-xl bg-slate-800 overflow-hidden flex-shrink-0 border border-slate-700">
                    {project.ngo.logoUrl ? (
                      <img src={project.ngo.logoUrl} alt={project.ngo.name} className="w-full h-full object-cover" />
                    ) : (
                      <Building className="w-6 h-6 text-emerald-400 m-3" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <h4 className="text-sm font-bold text-white truncate">{project.ngo.name}</h4>
                      {project.ngo.verificationStatus === 'VERIFIED' && (
                        <span className="inline-flex items-center gap-1 bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-[10px] font-bold px-2 py-0.5 rounded-full">
                          <CheckCircle2 className="w-3 h-3" /> Verified NGO
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-400 truncate">{project.ngo.description}</p>
                  </div>
                </div>
              )}

              {/* Cover Image */}
              <div className="relative rounded-2xl overflow-hidden h-72 sm:h-96 border border-slate-800">
                <img
                  src={project.coverImageUrl || 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=80'}
                  alt={project.title}
                  className="w-full h-full object-cover"
                />
              </div>

              <div className="space-y-4">
                <h3 className="text-lg font-bold text-white">About the Initiative</h3>
                <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{project.description}</p>
              </div>
            </div>

            {/* Right Col: Score & Quick Donate Box */}
            <div className="space-y-6">
              {/* Transparency Score Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 font-bold">
                      <Award className="w-5 h-5" />
                    </div>
                    <div>
                      <div className="text-xs font-bold text-slate-300">Transparency Score</div>
                      <div className="text-[11px] text-slate-400">Audited via Invoices & Updates</div>
                    </div>
                  </div>
                  <div className="text-2xl font-extrabold text-white bg-slate-800 px-3 py-1 rounded-xl border border-slate-700">
                    {project.transparencyScore || 94}<span className="text-xs font-normal text-slate-400">/100</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-slate-800 pt-4">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Financial Reporting Consistency</span>
                    <span className="font-semibold text-emerald-400">95%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Evidence Submission Rate</span>
                    <span className="font-semibold text-emerald-400">92%</span>
                  </div>
                </div>
              </div>

              {/* Funding Progress Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
                <div>
                  <div className="flex items-baseline justify-between mb-1">
                    <span className="text-2xl font-extrabold text-white">₹{project.amountRaised.toLocaleString('en-IN')}</span>
                    <span className="text-xs text-slate-400 font-medium">Goal: ₹{project.fundingGoal.toLocaleString('en-IN')}</span>
                  </div>

                  <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden mb-2">
                    <div
                      className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-xs text-slate-400">
                    <span className="text-emerald-400 font-bold">{progressPct}% Funded</span>
                    <span>142 Transparent Donors</span>
                  </div>
                </div>

                <button
                  onClick={() => {
                    setActiveTab('ALLOCATION');
                    window.scrollTo({ top: 650, behavior: 'smooth' });
                  }}
                  className="w-full bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-extrabold py-3.5 rounded-xl text-sm shadow-lg shadow-emerald-500/20 flex items-center justify-center gap-2 transition-all hover:scale-105"
                >
                  <ShoppingCart className="w-4 h-4" />
                  <span>Customize Donation Allocation</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* INTERACTIVE NAVIGATION TABS */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex border-b border-slate-800 overflow-x-auto gap-4 scrollbar-none">
          {[
            { id: 'ALLOCATION', label: '1. Custom Allocation Engine', icon: PieChartIcon },
            { id: 'UTILIZATION', label: `2. Fund Utilization & Evidence (${utilizations.length || 2})`, icon: FileText },
            { id: 'UPDATES', label: `3. Project Updates (${project.updates?.length || 1})`, icon: Clock },
            { id: 'CHAT', label: '4. NGO Q&A Chat', icon: MessageSquare },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 py-4 px-3 border-b-2 text-xs sm:text-sm font-bold whitespace-nowrap transition-colors ${
                  activeTab === tab.id
                    ? 'border-emerald-500 text-emerald-400'
                    : 'border-transparent text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TAB CONTENTS */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* TAB 1: ALLOCATION ENGINE */}
        {activeTab === 'ALLOCATION' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Sliders className="w-5 h-5 text-emerald-400" />
                      Dynamic Donor Allocation Engine
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Choose exactly how your contribution is split across project budget line-items.
                    </p>
                  </div>
                </div>

                <div className="space-y-4 pt-4 border-t border-slate-800">
                  {categories.map((cat: any) => {
                    const currentAmt = categoryAllocations[cat.id] || 0;
                    return (
                      <div key={cat.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                        <div className="flex justify-between items-center text-sm">
                          <span className="font-bold text-white">{cat.name}</span>
                          <span className="text-emerald-400 font-extrabold">₹{currentAmt.toLocaleString()}</span>
                        </div>
                        <input
                          type="range"
                          min="0"
                          max={Math.max(totalDonationAmount * 2, 10000)}
                          step="100"
                          value={currentAmt}
                          onChange={(e) => handleCategoryAmountChange(cat.id, parseInt(e.target.value, 10))}
                          className="w-full accent-emerald-500"
                        />
                        {cat.unitCost && cat.unitLabel && (
                          <div className="text-[11px] text-slate-400">
                            Unit cost: ₹{cat.unitCost} / {cat.unitLabel}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Right Summary */}
            <div className="space-y-6">
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-4">
                <h4 className="font-bold text-white text-base">Allocation Summary</h4>
                <div className="space-y-2 text-xs">
                  {categories.map((cat: any) => (
                    <div key={cat.id} className="flex justify-between text-slate-300">
                      <span className="truncate max-w-[160px]">{cat.name}</span>
                      <span className="font-bold text-emerald-400">₹{(categoryAllocations[cat.id] || 0).toLocaleString()}</span>
                    </div>
                  ))}
                </div>

                <div className="pt-4 border-t border-slate-800 flex justify-between items-center">
                  <span className="font-bold text-white">Total Allocated:</span>
                  <span className="text-xl font-extrabold text-emerald-400">₹{totalDonationAmount.toLocaleString()}</span>
                </div>

                <button
                  onClick={handleAddToCart}
                  className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
                >
                  <ShoppingCart className="w-4 h-4" />
                  Proceed with Allocation
                </button>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: UTILIZATION & EVIDENCE */}
        {activeTab === 'UTILIZATION' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {utilizations.map((util: any) => (
                <div key={util.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-4">
                  <div className="flex justify-between items-start">
                    <div>
                      <span className="bg-slate-800 text-emerald-400 text-[10px] font-bold px-2.5 py-0.5 rounded-full border border-emerald-500/30">
                        {util.category || util.fundingCategory?.name || 'Verified Expense'}
                      </span>
                      <h4 className="font-bold text-sm text-white mt-2">{util.description}</h4>
                    </div>
                    <span className="text-base font-extrabold text-white">₹{Number(util.amount).toLocaleString('en-IN')}</span>
                  </div>

                  <div className="text-xs text-slate-400 space-y-1">
                    {util.vendorName && <p><strong>Vendor:</strong> {util.vendorName}</p>}
                    <p><strong>Date Logged:</strong> {new Date(util.date || util.expenseDate || Date.now()).toLocaleDateString()}</p>
                  </div>

                  {util.evidence && util.evidence.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
                      {util.evidence.map((ev: any) => (
                        <a
                          key={ev.id}
                          href={ev.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="px-3 py-1.5 rounded-lg bg-slate-950 border border-slate-700 text-xs text-slate-300 hover:text-white flex items-center gap-1.5"
                        >
                          <FileText className="w-3.5 h-3.5 text-emerald-400" />
                          {ev.title || 'View Invoice'}
                        </a>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* TAB 3: PROJECT UPDATES */}
        {activeTab === 'UPDATES' && (
          <div className="space-y-6">
            {project.updates && project.updates.length > 0 ? (
              project.updates.map((update: any) => (
                <div key={update.id} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-3">
                  <div className="flex justify-between items-center text-xs text-slate-400">
                    <span className="text-emerald-400 font-bold">{update.milestoneTitle || 'Milestone Update'}</span>
                    <span>{new Date(update.createdAt).toLocaleDateString()}</span>
                  </div>
                  <h3 className="text-lg font-bold text-white">{update.title}</h3>
                  <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{update.content}</p>
                </div>
              ))
            ) : (
              <p className="text-sm text-slate-400 text-center py-12">No project updates yet.</p>
            )}
          </div>
        )}

        {/* TAB 4: CHAT */}
        {activeTab === 'CHAT' && (
          <div className="max-w-3xl mx-auto bg-slate-900 border border-slate-800 rounded-2xl overflow-hidden flex flex-col h-[500px]">
            <div className="p-4 bg-slate-950 border-b border-slate-800 flex items-center gap-2">
              <MessageSquare className="w-4 h-4 text-emerald-400" />
              <h4 className="text-sm font-bold text-white">Project Q&A Discussion</h4>
            </div>
            <div className="flex-1 p-4 overflow-y-auto space-y-3 bg-slate-900/50">
              {messages.map((msg, idx) => (
                <div key={idx} className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs space-y-1">
                  <div className="flex justify-between text-slate-400">
                    <span className="font-bold text-emerald-400">{msg.sender?.name || 'Community Member'}</span>
                    <span>{msg.sender?.role || 'DONOR'}</span>
                  </div>
                  <p className="text-slate-200">{msg.message || msg.content}</p>
                </div>
              ))}
            </div>
            <form onSubmit={handleSendMessage} className="p-3 bg-slate-950 border-t border-slate-800 flex gap-2">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask project question..."
                className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
              <button type="submit" className="px-4 py-2 bg-emerald-500 text-slate-950 font-bold rounded-xl text-xs">
                Send
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
