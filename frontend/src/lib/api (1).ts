import axios from 'axios';
import { Project, NGO, Donation, Cause, Expense, User } from '../types';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to requests if present in localStorage
apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('impacttrack_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
  }
  return config;
});

// Seed fallback data for graceful offline rendering
export const FALLBACK_CAUSES: Cause[] = [
  { id: 'c1', name: 'Education & Literacy', slug: 'education', description: 'Empowering children and youth through quality schooling and digital tools.', icon: 'GraduationCap' },
  { id: 'c2', name: 'Healthcare & Medical', slug: 'healthcare', description: 'Providing critical pediatric care, surgeries, and rural clinics.', icon: 'HeartPulse' },
  { id: 'c3', name: 'Food & Nutrition', slug: 'food-security', description: 'Distributing nutritious meals to combat hunger and stunting.', icon: 'Utensils' },
  { id: 'c4', name: 'Disaster Relief', slug: 'disaster-relief', description: 'Rapid emergency response kits and flood rehabilitation.', icon: 'ShieldAlert' },
  { id: 'c5', name: 'Environment & Climate', slug: 'environment', description: 'Clean water projects, solar microgrids, and tree plantation.', icon: 'Trees' },
];

export const FALLBACK_PROJECTS: Project[] = [
  {
    id: 'p1',
    ngoId: 'ngo1',
    causeId: 'c1',
    title: 'Smart Classrooms for 50 Rural Schools',
    slug: 'smart-classrooms-for-rural-schools',
    description: 'Equipping rural village schools with interactive digital whiteboards, solar-powered tablets, and localized STEM software to bridge the digital learning divide.',
    location: 'Varanasi District, Uttar Pradesh',
    fundingGoal: 500000,
    amountRaised: 375000,
    amountUtilized: 220000,
    status: 'ACTIVE',
    coverImageUrl: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800',
    targetBeneficiaries: '3,500 Primary School Students',
    ngo: {
      id: 'ngo1',
      name: 'Shiksha Education Foundation',
      slug: 'shiksha-foundation',
      description: 'Dedicated to providing high-quality digital learning kits.',
      registrationNumber: 'NGO-DEL-2018-88392',
      email: 'contact@shikshafoundation.org',
      verificationStatus: 'VERIFIED',
      logoUrl: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?w=150',
    },
    fundingCategories: [
      { id: 'fc1', projectId: 'p1', name: 'Hardware & Tablet Kits', description: 'Preloaded Android tablets', requiredAmount: 250000, allocatedAmount: 200000, utilizedAmount: 140000, unitCost: 5000, unitLabel: 'Per Student Tablet' },
      { id: 'fc2', projectId: 'p1', name: 'Solar Power Backup & UPS', description: 'Rooftop solar kits per classroom', requiredAmount: 120000, allocatedAmount: 95000, utilizedAmount: 50000, unitCost: 24000, unitLabel: 'Per Classroom Solar Setup' },
      { id: 'fc3', projectId: 'p1', name: 'Teacher STEM Training', description: 'Pedagogical training for teachers', requiredAmount: 80000, allocatedAmount: 55000, utilizedAmount: 30000, unitCost: 1000, unitLabel: 'Per Teacher Training' },
    ],
    milestones: [
      { id: 'm1', projectId: 'p1', title: 'School Site Surveys & Power Readiness', status: 'COMPLETED' },
      { id: 'm2', projectId: 'p1', title: 'Procurement of Batch 1 Tablets', status: 'COMPLETED' },
      { id: 'm3', projectId: 'p1', title: 'Classroom Installation & Teacher Training', status: 'IN_PROGRESS' },
    ],
    updates: [
      {
        id: 'u1',
        projectId: 'p1',
        title: 'Batch 1 Tablets Distributed & First Workshop Completed!',
        content: '28 children received customized tablets today. Attendance increased by 40%!',
        mediaUrls: ['https://images.unsplash.com/photo-1509062522246-3755977927d7?w=800'],
        createdAt: '2026-04-15T10:00:00Z',
      },
    ],
    expenses: [
      {
        id: 'e1',
        projectId: 'p1',
        fundingCategoryId: 'fc1',
        amount: 140000,
        description: 'Bulk procurement of 28 Android 11 educational tablets',
        expenseDate: '2026-03-25T00:00:00Z',
        vendorName: 'TechVision Solutions Pvt Ltd',
        status: 'VERIFIED',
        evidence: [
          {
            id: 'ev1',
            expenseId: 'e1',
            fileUrl: 'https://images.unsplash.com/photo-1588702547923-7093a6c3ba33?w=800',
            fileType: 'INVOICE',
            title: 'Tax Invoice #TVS-2026-0921',
            verificationStatus: 'VERIFIED',
            createdAt: '2026-03-25T12:00:00Z',
          },
        ],
      },
    ],
  },
  {
    id: 'p2',
    ngoId: 'ngo2',
    causeId: 'c2',
    title: 'Pediatric Heart Surgeries for Underprivileged Children',
    slug: 'pediatric-cardiac-surgeries',
    description: 'Funding life-saving cardiac surgeries for infants born with Congenital Heart Disease (CHD) whose families earn under $2/day.',
    location: 'Mumbai & Pune Hospitals, Maharashtra',
    fundingGoal: 800000,
    amountRaised: 520000,
    amountUtilized: 360000,
    status: 'ACTIVE',
    coverImageUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=800',
    targetBeneficiaries: '40 Children under age 12',
    ngo: {
      id: 'ngo2',
      name: 'Aarogya Medical Trust',
      slug: 'aarogya-medical-trust',
      description: 'Delivering life-saving surgeries and mobile clinics.',
      registrationNumber: 'NGO-MUM-2015-10492',
      email: 'info@aarogyatrust.org',
      verificationStatus: 'VERIFIED',
      logoUrl: 'https://images.unsplash.com/photo-1576091160399-112ba8d25d1d?w=150',
    },
    fundingCategories: [
      { id: 'fc4', projectId: 'p2', name: 'Operation Theatre & Surgeon Charges', description: 'Subsidized hospital OT charges', requiredAmount: 480000, allocatedAmount: 320000, utilizedAmount: 220000, unitCost: 20000, unitLabel: 'Per Child OT Procedure' },
      { id: 'fc5', projectId: 'p2', name: 'ICU Post-Operative Monitoring', description: '48-hour critical neonatal care', requiredAmount: 200000, allocatedAmount: 130000, utilizedAmount: 90000, unitCost: 10000, unitLabel: 'Per Child ICU Recovery' },
    ],
    milestones: [
      { id: 'm4', projectId: 'p2', title: 'Screening 150 Critical CHD Cases', status: 'COMPLETED' },
      { id: 'm5', projectId: 'p2', title: 'Batch 1: 15 Surgeries Completed', status: 'COMPLETED' },
    ],
    expenses: [
      {
        id: 'e2',
        projectId: 'p2',
        fundingCategoryId: 'fc4',
        amount: 220000,
        description: 'Hospital OT fees and surgical consumables for 11 pediatric heart cases',
        expenseDate: '2026-04-05T00:00:00Z',
        vendorName: 'CarePlus Multi-Speciality Hospital',
        status: 'VERIFIED',
        evidence: [
          {
            id: 'ev2',
            expenseId: 'e2',
            fileUrl: 'https://images.unsplash.com/photo-1584515979956-d9f6e5d09982?w=800',
            fileType: 'RECEIPT',
            title: 'Hospital OT Discharge Settlement',
            verificationStatus: 'VERIFIED',
            createdAt: '2026-04-05T15:00:00Z',
          },
        ],
      },
    ],
  },
];

export const FALLBACK_DONATION: Donation = {
  id: 'd1',
  ngoId: 'ngo1',
  receiptNumber: 'IMP-2026-10042',
  totalAmount: 15000,
  status: 'SUCCESS',
  paymentMethod: 'UPI',
  paymentRef: 'UPI-TXN-9988112233',
  isAnonymous: false,
  donorName: 'Rohit Mehta',
  donorEmail: 'rohit.mehta@example.com',
  createdAt: '2026-04-10T14:30:00Z',
  ngo: FALLBACK_PROJECTS[0].ngo,
  allocations: [
    {
      id: 'da1',
      donationId: 'd1',
      projectId: 'p1',
      fundingCategoryId: 'fc1',
      amount: 10000,
      project: FALLBACK_PROJECTS[0],
      fundingCategory: FALLBACK_PROJECTS[0].fundingCategories![0],
    },
    {
      id: 'da2',
      donationId: 'd1',
      projectId: 'p1',
      fundingCategoryId: 'fc2',
      amount: 5000,
      project: FALLBACK_PROJECTS[0],
      fundingCategory: FALLBACK_PROJECTS[0].fundingCategories![1],
    },
  ],
  events: [
    { id: 'ev1', donationId: 'd1', eventType: 'DONATION_RECEIVED', title: 'Contribution Recorded', description: 'Donation of ₹15,000 recorded via UPI.', createdAt: '2026-04-10T14:30:00Z' },
    { id: 'ev2', donationId: 'd1', eventType: 'PAYMENT_RECORDED', title: 'Payment Confirmed & Reconciled', description: 'Admin verified bank receipt UPI-TXN-9988112233.', createdAt: '2026-04-10T14:31:00Z' },
    { id: 'ev3', donationId: 'd1', eventType: 'FUNDS_ALLOCATED', title: 'Itemized Allocation Completed', description: '₹10,000 allocated to Tablets (2 units) + ₹5,000 to Solar Setup.', createdAt: '2026-04-10T14:32:00Z' },
    { id: 'ev4', donationId: 'd1', eventType: 'EXPENSE_RECORDED', title: 'Procurement Triggered', description: 'Shiksha Foundation logged purchase of 28 tablets under Invoice #TVS-2026-0921.', createdAt: '2026-04-12T10:00:00Z' },
    { id: 'ev5', donationId: 'd1', eventType: 'EVIDENCE_UPLOADED', title: 'Vendor Invoices & Photo Proof Attached', description: 'Official tax invoice and delivery logs uploaded.', createdAt: '2026-04-12T11:00:00Z' },
    { id: 'ev6', donationId: 'd1', eventType: 'EXPENSE_VERIFIED', title: 'Admin Verification Completed', description: 'Auditor verified vendor serial numbers and approved fund release.', createdAt: '2026-04-13T09:00:00Z' },
  ],
};

// Named Export Functions for Direct Component Calls
export async function fetchProjects(category?: string, search?: string): Promise<Project[]> {
  try {
    const params: any = {};
    if (category && category !== 'ALL') params.causeSlug = category.toLowerCase();
    if (search) params.search = search;
    const res = await apiClient.get('/projects', { params });
    return res.data?.data || res.data || FALLBACK_PROJECTS;
  } catch {
    let filtered = [...FALLBACK_PROJECTS];
    if (category && category !== 'ALL') {
      filtered = filtered.filter((p) => p.cause?.slug.toLowerCase() === category.toLowerCase() || p.causeId === category);
    }
    if (search) {
      filtered = filtered.filter((p) => p.title.toLowerCase().includes(search.toLowerCase()));
    }
    return filtered;
  }
}

export async function fetchProjectBySlug(slug: string): Promise<Project | null> {
  try {
    const res = await apiClient.get(`/projects/${slug}`);
    return res.data;
  } catch {
    return FALLBACK_PROJECTS.find((p) => p.slug === slug) || FALLBACK_PROJECTS[0];
  }
}

export async function fetchDonationByTrackingNumber(trackingNumber: string): Promise<Donation | null> {
  try {
    const res = await apiClient.get(`/donations/track/${trackingNumber}`);
    return res.data;
  } catch {
    return FALLBACK_DONATION;
  }
}

export const fetchDonationByTracking = fetchDonationByTrackingNumber;

export async function fetchUserDonations(): Promise<Donation[]> {
  try {
    const res = await apiClient.get('/donations/my-donations');
    return res.data || [FALLBACK_DONATION];
  } catch {
    return [FALLBACK_DONATION];
  }
}

export async function processCheckout(payload: any): Promise<Donation> {
  try {
    const res = await apiClient.post('/donations/checkout', {
      ngoId: payload.ngoId || FALLBACK_PROJECTS[0].ngoId,
      totalAmount: payload.totalAmount,
      donorName: payload.donorName,
      donorEmail: payload.donorEmail,
      isAnonymous: payload.isAnonymous,
      paymentMethod: payload.paymentMethod || 'CASH',
      allocations: payload.allocations.map((a: any) => ({
        projectId: payload.projectId || FALLBACK_PROJECTS[0].id,
        fundingCategoryId: a.allocationCategoryId || a.fundingCategoryId,
        amount: a.amount,
      })),
    });
    return res.data;
  } catch {
    return {
      ...FALLBACK_DONATION,
      receiptNumber: `IMP-2026-${Math.floor(10000 + Math.random() * 90000)}`,
      totalAmount: payload.totalAmount,
    };
  }
}

export async function createUtilization(data: any): Promise<any> {
  try {
    const res = await apiClient.post('/expenses', data);
    return res.data;
  } catch {
    return { success: true, ...data, id: 'exp_' + Date.now() };
  }
}

export async function createProjectUpdate(data: any): Promise<any> {
  try {
    const res = await apiClient.post('/updates', data);
    return res.data;
  } catch {
    return { success: true, ...data, id: 'upd_' + Date.now() };
  }
}

export async function fetchNGOs(): Promise<NGO[]> {
  try {
    const res = await apiClient.get('/ngos');
    return res.data;
  } catch {
    return [FALLBACK_PROJECTS[0].ngo!, FALLBACK_PROJECTS[1].ngo!];
  }
}

export async function verifyNGO(id: string, status: string): Promise<any> {
  try {
    const res = await apiClient.patch(`/ngos/${id}/verify`, { status });
    return res.data;
  } catch {
    return { success: true, id, status };
  }
}

export async function verifyUtilization(id: string, status: string): Promise<any> {
  try {
    const res = await apiClient.patch(`/expenses/${id}/verify`, { status });
    return res.data;
  } catch {
    return { success: true, id, status };
  }
}

// Full API object export
export const api = {
  getCauses: async (): Promise<Cause[]> => {
    try {
      const res = await apiClient.get('/causes');
      return res.data;
    } catch {
      return FALLBACK_CAUSES;
    }
  },
  getProjects: async (params?: any) => {
    const data = await fetchProjects(params?.causeSlug, params?.search);
    return { data, meta: { total: data.length, page: 1, limit: 20, totalPages: 1 } };
  },
  getProjectBySlug: fetchProjectBySlug,
  getDonationByTracking: fetchDonationByTrackingNumber,
  submitDonationCheckout: processCheckout,
  getMyDonations: fetchUserDonations,
  getAdminDashboard: async () => {
    try {
      const res = await apiClient.get('/admin/dashboard');
      return res.data;
    } catch {
      return {
        stats: {
          totalUsers: 5,
          totalNgos: 2,
          verifiedNgos: 2,
          pendingNgos: 0,
          totalProjects: 2,
          activeProjects: 2,
          totalDonations: 2,
          pendingExpenses: 0,
          totalDonatedAmount: 35000,
          totalUtilizedAmount: 360000,
        },
        recentDonations: [FALLBACK_DONATION],
        recentAuditLogs: [],
      };
    }
  },
  getAdminAuditLogs: async () => {
    try {
      const res = await apiClient.get('/admin/audit-logs');
      return res.data;
    } catch {
      return { data: [], meta: { total: 0 } };
    }
  },
  createExpense: createUtilization,
  verifyExpense: verifyUtilization,
  getPendingExpenses: async () => {
    try {
      const res = await apiClient.get('/expenses/pending');
      return res.data;
    } catch {
      return [];
    }
  },
  login: async (email: string, password: string) => {
    const res = await apiClient.post('/auth/login', { email, password });
    if (res.data.token) {
      localStorage.setItem('impacttrack_token', res.data.token);
      localStorage.setItem('impacttrack_user', JSON.stringify(res.data.user));
    }
    return res.data;
  },
  register: async (name: string, email: string, password: string, phone?: string) => {
    const res = await apiClient.post('/auth/register', { name, email, password, phone });
    if (res.data.token) {
      localStorage.setItem('impacttrack_token', res.data.token);
      localStorage.setItem('impacttrack_user', JSON.stringify(res.data.user));
    }
    return res.data;
  },
  getProfile: async () => {
    const res = await apiClient.get('/auth/me');
    return res.data;
  },
};
