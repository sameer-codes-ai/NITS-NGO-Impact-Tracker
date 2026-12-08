'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { apiClient, apiError, fetchProjectBySlug } from '@/lib/api';
import { formatINR } from '@/lib/money';
import { ProjectImage } from '@/components/ui/ProjectImage';
import { EvidenceAttachment } from '@/components/EvidenceAttachment';
import { useAuth } from '@/lib/useAuth';
import { Project, DonationCartItem } from '@/types';
import {
  CheckCircle2,
  FileText,
  Clock,
  MessageSquare,
  ChevronRight,
  MapPin,
  Users,
  Award,
  ShoppingCart,
  Building,
  PieChart as PieChartIcon,
  Sliders,
} from 'lucide-react';
import { io, type Socket } from 'socket.io-client';

interface ChatMessage { id: string; sender?: { name: string; role: string }; content: string }
type ProjectTab = 'ALLOCATION' | 'UTILIZATION' | 'UPDATES' | 'CHAT';

export default function ProjectDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const slug = params?.slug as string;
  const { user } = useAuth();
  const isNgoRole = user?.role === 'NGO_ADMIN';

  const [project, setProject] = useState<Project | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState<ProjectTab>('ALLOCATION');

  // Custom Allocation Engine State
  const [totalDonationAmount, setTotalDonationAmount] = useState<number>(2500);
  const [categoryAllocations, setCategoryAllocations] = useState<{ [catId: string]: number }>({});


  // Chat State
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [socket, setSocket] = useState<Socket | null>(null);
  const [chatError, setChatError] = useState('');
  const [sending, setSending] = useState(false);

  useEffect(() => {
    async function load() {
      if (!slug) return;
      setLoading(true);
      let data: Project | null = null;
      try {
        data = await fetchProjectBySlug(slug);
        setProject(data);
        setLoadError(false);
      } catch {
        setLoadError(true);
      }

      const cats = data?.fundingCategories || data?.allocationCategories || [];
      if (data && cats.length > 0) {
        const defaultTotal = 2500;
        const perCat = Math.floor(defaultTotal / cats.length);
        const initialMap: { [catId: string]: number } = {};
        cats.forEach((cat, idx) => {
          const req = Number(cat.requiredAmount || 0);
          const alloc = Number(cat.allocatedAmount || 0);
          const cap = Math.max(0, req - alloc);
          const limit = cap > 0 ? cap : 100000;
          const initialVal = idx === 0 ? perCat + (defaultTotal - perCat * cats.length) : perCat;
          initialMap[cat.id] = Math.min(initialVal, limit);
        });
        setCategoryAllocations(initialMap);
        const initialSum = Object.values(initialMap).reduce((a, b) => a + (b || 0), 0);
        setTotalDonationAmount(initialSum);
      }

      setLoading(false);
    }
    load();
  }, [slug]);

  // Connect Socket.IO for live chat
  useEffect(() => {
    if (!project || activeTab !== 'CHAT') return;
    const controller = new AbortController();
    const projectId = project.id;
    apiClient.get<ChatMessage[]>(`/chat/project/${encodeURIComponent(projectId)}/messages`, { signal: controller.signal })
      .then(({ data }) => {
        if (!controller.signal.aborted) {
          setMessages(data);
          setChatError('');
        }
      }).catch(() => {
        if (!controller.signal.aborted) setChatError('Could not load the discussion.');
      });
    const token = localStorage.getItem('impacttrack_token');
    if (!token) return () => controller.abort();
    const newSocket = io(process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000', {
      auth: { token },
    });
    newSocket.on('connect', () => {
      newSocket.timeout(5000).emit('joinProjectRoom', { projectId }, (error: Error | null, result: { ok: boolean }) => {
        if (controller.signal.aborted) return;
        if (error || !result?.ok) setChatError('Could not join the live discussion.');
        else setSocket(newSocket);
      });
    });
    newSocket.on('disconnect', () => { if (!controller.signal.aborted) setSocket(null); });
    newSocket.on('connect_error', () => setChatError('Live discussion is unavailable.'));

    newSocket.on('newMessage', (msg: ChatMessage) => {
      setMessages((prev) => prev.some((item) => item.id === msg.id) ? prev : [...prev, msg]);
    });

    return () => {
      controller.abort();
      newSocket.disconnect();
    };
  }, [project, activeTab, user]);

  const categories = project?.fundingCategories || project?.allocationCategories || [];
  const utilizations = project?.expenses || project?.utilizations || [];

  const applyPreset = (presetTotal: number) => {
    if (!categories.length) return;
    if (presetTotal <= 0) {
      const zeroMap: { [catId: string]: number } = {};
      categories.forEach((cat) => {
        zeroMap[cat.id] = 0;
      });
      setCategoryAllocations(zeroMap);
      setTotalDonationAmount(0);
      return;
    }

    let remaining = presetTotal;
    const newMap: { [catId: string]: number } = {};
    const basePerCat = Math.floor(presetTotal / categories.length);

    categories.forEach((cat) => {
      const req = Number(cat.requiredAmount || 0);
      const alloc = Number(cat.allocatedAmount || 0);
      const cap = Math.max(0, req - alloc);
      const limit = cap > 0 ? cap : 100000;
      const amt = Math.min(basePerCat, limit);
      newMap[cat.id] = amt;
      remaining -= amt;
    });

    if (remaining > 0) {
      for (const cat of categories) {
        const req = Number(cat.requiredAmount || 0);
        const alloc = Number(cat.allocatedAmount || 0);
        const cap = Math.max(0, req - alloc);
        const limit = cap > 0 ? cap : 100000;
        const availableSpace = limit - (newMap[cat.id] || 0);
        if (availableSpace > 0) {
          const add = Math.min(remaining, availableSpace);
          newMap[cat.id] += add;
          remaining -= add;
          if (remaining <= 0) break;
        }
      }
    }

    setCategoryAllocations(newMap);
    const newSum = Object.values(newMap).reduce((a, b) => a + (b || 0), 0);
    setTotalDonationAmount(newSum);
  };

  const handleCategoryAmountChange = (catId: string, val: number) => {
    const cat = categories.find((category) => category.id === catId);
    const req = Number(cat?.requiredAmount || 0);
    const alloc = Number(cat?.allocatedAmount || 0);
    const cap = Math.max(0, req - alloc);
    const maxLimit = cap > 0 ? cap : 100000;

    const clampedVal = Math.min(Math.max(0, isNaN(val) ? 0 : val), maxLimit);
    const updated = { ...categoryAllocations, [catId]: clampedVal };
    setCategoryAllocations(updated);
    const newSum = Object.values(updated).reduce((a, b) => a + (b || 0), 0);
    setTotalDonationAmount(newSum);
  };

  const handleAddToCart = () => {
    if (!project || project.status !== 'ACTIVE') return;

    if (isNgoRole) {
      alert('NGO partner accounts cannot make donations. Please sign in with a Donor account to support initiatives.');
      return;
    }

    const itemsToAdd = categories
      .map((cat) => ({
        fundingCategoryId: cat.id,
        allocationCategoryId: cat.id,
        categoryName: cat.name,
        amount: categoryAllocations[cat.id] || 0,
        unitCost: cat.unitCost || undefined,
        unitLabel: cat.unitLabel || undefined,
      }))
      .filter((item) => item.amount > 0);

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
    if (!chatInput.trim() || !socket?.connected || !project || sending) return;
    setSending(true);
    setChatError('');
    socket.timeout(5000).emit('sendMessage', { projectId: project.id, content: chatInput },
      (error: Error | null, result: { ok: boolean }) => {
      setSending(false);
      if (error || !result?.ok) setChatError('Your message could not be confirmed.');
      else setChatInput('');
    });
  };

  const saveProject = async () => {
    if (!project || !user || saving) return;
    setSaving(true);
    setSaveMessage('');
    try {
      await apiClient.post(`/projects/${encodeURIComponent(project.id)}/save`);
      setSaveMessage('Saved to your projects.');
    } catch (cause) {
      setSaveMessage(apiError(cause, 'Project could not be saved.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto px-4 py-20 text-center">
        <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
        <p className="text-sm text-slate-400">Loading transparent project data...</p>
      </div>
    );
  }

  if (loadError || !project) {
    return <div className="max-w-3xl mx-auto px-4 py-20 text-center text-slate-300">We couldn’t load this project. Please return to the projects page and try again.</div>;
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
                  <div className="relative w-12 h-12 rounded-xl bg-slate-800 overflow-hidden flex-shrink-0 border border-slate-700">
                    {project.ngo.logoUrl ? (
                      <ProjectImage src={project.ngo.logoUrl} alt="" sizes="48px" />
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
              <div className="relative rounded-2xl overflow-hidden h-72 sm:h-96 border border-slate-800 bg-slate-800">
                <ProjectImage
                  src={project.coverImageUrl || 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=80'}
                  alt={project.title}
                  sizes="(min-width: 1024px) 65vw, 100vw"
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
                      <div className="text-xs font-bold text-slate-300">Verified expenses</div>
                      <div className="text-[11px] text-slate-400">Published evidence and progress</div>
                    </div>
                  </div>
                  <div className="text-2xl font-extrabold text-white bg-slate-800 px-3 py-1 rounded-xl border border-slate-700">
                    {utilizations.length}
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-slate-800 pt-4">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Verified spending</span>
                    <span className="font-semibold text-emerald-400">{formatINR(project.amountUtilized ?? 0)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Completed milestones</span>
                    <span className="font-semibold text-emerald-400">{project.milestones?.filter((milestone) => milestone.status === 'COMPLETED').length ?? 0}</span>
                  </div>
                </div>
              </div>

              {/* Funding Progress Card */}
              <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 space-y-5">
                <div>
                  <div className="flex items-baseline justify-between mb-1">
                    <span className="text-2xl font-extrabold text-white">{formatINR(project.amountRaised)}</span>
                    <span className="text-xs text-slate-400 font-medium">Goal: {formatINR(project.fundingGoal)}</span>
                  </div>

                  <div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden mb-2">
                    <div
                      className="bg-gradient-to-r from-emerald-500 to-teal-400 h-full rounded-full transition-all duration-500"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>

                  <div className="flex justify-between text-xs text-slate-400">
                    <span className="text-emerald-400 font-bold">{progressPct}% Funded</span>
                    <span>{project.status === 'ACTIVE' ? 'Accepting allocations' : project.status}</span>
                  </div>
                </div>

                {user && <button type="button" disabled={saving} onClick={() => void saveProject()} className="w-full rounded-lg border border-slate-700 px-3 py-2 text-sm font-medium">
                  {saving ? 'Saving…' : 'Save project'}
                </button>}
                {saveMessage && <p role="status" className="text-sm text-slate-300">{saveMessage}</p>}
                <button
                  disabled={project.status !== 'ACTIVE'}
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
                onClick={() => setActiveTab(tab.id as ProjectTab)}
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

                {/* Quick Contribution Presets */}
                <div className="pt-3 border-t border-slate-800 flex items-center justify-between flex-wrap gap-2">
                  <span className="text-xs text-slate-400 font-semibold">Quick Contribution Presets:</span>
                  <div className="flex items-center gap-2 flex-wrap">
                    {[1000, 2500, 5000, 10000].map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => applyPreset(amt)}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                          totalDonationAmount === amt
                            ? 'bg-emerald-500/20 border-emerald-500 text-emerald-400'
                            : 'bg-slate-950 border-slate-800 text-slate-400 hover:text-white hover:border-slate-700'
                        }`}
                      >
                        ₹{amt.toLocaleString('en-IN')}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => applyPreset(0)}
                      className="px-2.5 py-1.5 rounded-lg text-xs text-slate-500 hover:text-slate-300 border border-slate-800 hover:border-slate-700 transition-colors"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                <div className="space-y-4 pt-3">
                  {categories.map((cat) => {
                    const currentAmt = categoryAllocations[cat.id] || 0;
                    const req = Number(cat.requiredAmount || 0);
                    const alloc = Number(cat.allocatedAmount || 0);
                    const remainingNeeded = Math.max(0, req - alloc);
                    const sliderMax = remainingNeeded > 0 ? remainingNeeded : 100000;
                    const isFullyFunded = remainingNeeded === 0;

                    return (
                      <div key={cat.id} className="p-4 rounded-xl bg-slate-950 border border-slate-800 space-y-3">
                        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-white text-sm">{cat.name}</span>
                              {isFullyFunded && (
                                <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-bold">
                                  Fully Funded
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-400 mt-0.5">
                              Needed: <strong className="text-slate-200">₹{remainingNeeded.toLocaleString('en-IN')}</strong> remaining of ₹{req.toLocaleString('en-IN')} goal
                            </div>
                          </div>

                          {/* Editable Rupee Input */}
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-xs text-slate-400">₹</span>
                            <input
                              type="number"
                              min="0"
                              max={sliderMax}
                              step="100"
                              value={currentAmt || ''}
                              placeholder="0"
                              disabled={isFullyFunded}
                              onChange={(e) => {
                                const parsed = parseInt(e.target.value, 10);
                                handleCategoryAmountChange(cat.id, isNaN(parsed) ? 0 : parsed);
                              }}
                              className="w-28 bg-slate-900 border border-slate-800 rounded-lg px-2.5 py-1 text-sm font-bold text-emerald-400 text-right focus:outline-none focus:border-emerald-500 disabled:opacity-50"
                            />
                          </div>
                        </div>

                        {/* Stable Fixed-Max Slider */}
                        <div className="space-y-1">
                          <input
                            type="range"
                            min="0"
                            max={sliderMax}
                            step={sliderMax > 50000 ? 500 : 100}
                            value={currentAmt}
                            disabled={isFullyFunded}
                            onChange={(e) => handleCategoryAmountChange(cat.id, parseInt(e.target.value, 10))}
                            className="w-full accent-emerald-500 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                          />
                          <div className="flex justify-between text-[10px] text-slate-500">
                            <span>₹0</span>
                            <span className="text-slate-400">Category Cap: ₹{sliderMax.toLocaleString('en-IN')}</span>
                          </div>
                        </div>

                        {cat.unitCost && cat.unitLabel && (
                          <div className="text-[11px] text-slate-400 flex items-center justify-between pt-1 border-t border-slate-800/60">
                            <span>Unit cost: ₹{Number(cat.unitCost).toLocaleString('en-IN')} / {cat.unitLabel}</span>
                            {currentAmt > 0 && Number(cat.unitCost) > 0 && (
                              <span className="text-emerald-400 font-semibold">
                                ≈ {Math.floor(currentAmt / Number(cat.unitCost))} {cat.unitLabel} funded
                              </span>
                            )}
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
                  {categories.map((cat) => (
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

                {isNgoRole ? (
                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs space-y-1.5">
                    <div className="font-bold flex items-center gap-1.5 text-amber-400">
                      <Building className="w-4 h-4" />
                      <span>Partner NGO Account</span>
                    </div>
                    <p className="text-slate-300 leading-relaxed">
                      You are signed in with an NGO organization account. Contributions are reserved for Donor accounts. To test making contributions, please sign in with a Donor profile.
                    </p>
                  </div>
                ) : (
                  <button
                    onClick={handleAddToCart}
                    className="w-full py-3.5 bg-emerald-500 hover:bg-emerald-600 text-slate-950 font-bold rounded-xl text-sm transition-colors flex items-center justify-center gap-2"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    Proceed with Allocation
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: UTILIZATION & EVIDENCE */}
        {activeTab === 'UTILIZATION' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {utilizations.map((util) => (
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
                    {(util.expenseDate || util.date) && <p><strong>Expense date:</strong> {new Date(util.expenseDate || util.date!).toLocaleDateString('en-IN')}</p>}
                  </div>

                  {util.evidence && util.evidence.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2 border-t border-slate-800">
                      {util.evidence.map((item) => <EvidenceAttachment item={item} key={item.id} />)}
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
              project.updates.map((update) => (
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
              {!messages.length && <p className="text-sm text-slate-300">No discussion messages yet.</p>}
              {messages.map((msg) => (
                <div key={msg.id} className="p-3 bg-slate-950 border border-slate-800 rounded-xl text-xs space-y-1">
                  <div className="flex justify-between text-slate-400">
                    <span className="font-bold text-emerald-400">{msg.sender?.name || 'Community Member'}</span>
                    <span>{msg.sender?.role || 'DONOR'}</span>
                  </div>
                  <p className="text-slate-200">{msg.content}</p>
                </div>
              ))}
            </div>
            {chatError && <p role="alert" className="px-3 pb-2 text-sm text-rose-300">{chatError}</p>}
            {!user ? <Link href="/login" className="px-3 py-2 text-sm text-emerald-300 underline">Sign in to join the discussion</Link>
            : <form onSubmit={handleSendMessage} className="p-3 bg-slate-950 border-t border-slate-800 flex gap-2">
              <input
                type="text"
                aria-label="Message"
                maxLength={1000}
                disabled={sending || !socket?.connected}
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="Ask project question..."
                className="flex-1 bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500"
              />
              <button disabled={sending || !socket?.connected || !chatInput.trim()} type="submit" className="px-4 py-2 bg-emerald-500 text-slate-950 font-bold rounded-xl text-xs disabled:opacity-50">
                Send
              </button>
            </form>}
          </div>
        )}
      </div>
    </div>
  );
}
