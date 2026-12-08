import axios from 'axios';
import type { EvidenceType, Expense, Project, ProjectUpdate, User } from '@/types';

export interface AdminStats {
  totalDonatedAmount: number | string;
  totalUtilizedAmount: number | string;
  verifiedNgos: number;
  activeProjects: number;
  pendingExpenses: number;
}

export interface AuditEntry {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  createdAt: string;
  actor?: { name: string } | null;
}

export const apiClient = axios.create({
  baseURL: process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api',
  timeout: 15000,
});

apiClient.interceptors.request.use((config) => {
  if (typeof window !== 'undefined') {
    const token = window.localStorage.getItem('impacttrack_token');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export function apiError(error: unknown, fallback: string): string {
  if (!axios.isAxiosError(error) || !error.response || error.response.status >= 500) return fallback;
  const response = error.response.data;
  if (Array.isArray(response?.errors) && response.errors.every((item: unknown) => typeof item === 'string')) {
    return response.errors.join(' ');
  }
  return typeof response?.message === 'string' ? response.message : fallback;
}

export async function fetchProjects(causeSlug?: string, search?: string, signal?: AbortSignal): Promise<Project[]> {
  const { data } = await apiClient.get<{ data: Project[] }>('/projects', { params: { causeSlug, search }, signal });
  return data.data;
}

export async function fetchProjectBySlug(slug: string, signal?: AbortSignal): Promise<Project> {
  const { data } = await apiClient.get<Project>(`/projects/${encodeURIComponent(slug)}`, { signal });
  return data;
}

interface ExpenseInput {
  projectId: string;
  fundingCategoryId: string;
  description: string;
  amount: number;
  expenseDate: string;
  vendorName?: string;
  evidence?: { fileUrl: string; fileType: EvidenceType; title?: string }[];
}

export async function createUtilization(input: ExpenseInput): Promise<Expense> {
  return (await apiClient.post<Expense>('/expenses', input)).data;
}

export async function createProjectUpdate(input: {
  projectId: string; title: string; content: string; mediaUrls?: string[];
}): Promise<ProjectUpdate> {
  return (await apiClient.post<ProjectUpdate>('/updates', input)).data;
}

interface AuthResponse { user: User; token: string }

export const api = {
  getAdminDashboard: async () => (await apiClient.get<{ stats: AdminStats }>('/admin/dashboard')).data,
  getAdminAuditLogs: async () => (await apiClient.get<{ data: AuditEntry[] }>('/admin/audit-logs')).data,
  getPendingExpenses: async () => (await apiClient.get<Expense[]>('/expenses/pending')).data,
  verifyExpense: async (id: string, status: 'VERIFIED' | 'REJECTED', reason?: string) =>
    (await apiClient.patch(`/expenses/${encodeURIComponent(id)}/verify`, { status, reason })).data,
  login: async (email: string, password: string) =>
    (await apiClient.post<AuthResponse>('/auth/login', { email, password })).data,
  register: async (name: string, email: string, password: string, phone?: string) =>
    (await apiClient.post<AuthResponse>('/auth/register', { name, email, password, phone })).data,
  getProfile: async () => (await apiClient.get<User>('/auth/me')).data,
};
