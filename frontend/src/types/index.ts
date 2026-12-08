export type UserRole = 'DONOR' | 'NGO_ADMIN' | 'ADMIN' | 'SUPER_ADMIN';

export type NGOVerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED' | 'SUSPENDED';

export type ProjectStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'ACTIVE' | 'PAUSED' | 'COMPLETED' | 'REJECTED';

export type DonationStatus = 'PENDING' | 'SUCCESS' | 'FAILED' | 'REFUNDED';

export type PaymentMethod = 'CASH' | 'UPI' | 'BANK_TRANSFER' | 'CHEQUE' | 'ONLINE' | 'OTHER';

export type ExpenseStatus = 'PENDING' | 'SUBMITTED' | 'VERIFIED' | 'REJECTED' | 'FLAGGED';

export type EvidenceType = 'INVOICE' | 'RECEIPT' | 'IMAGE' | 'VIDEO' | 'REPORT' | 'DOCUMENT';

export type EvidenceStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export type MilestoneStatus = 'PENDING' | 'IN_PROGRESS' | 'COMPLETED';

export type DonationEventType =
  | 'DONATION_RECEIVED'
  | 'PAYMENT_RECORDED'
  | 'FUNDS_ALLOCATED'
  | 'EXPENSE_RECORDED'
  | 'EVIDENCE_UPLOADED'
  | 'EXPENSE_VERIFIED'
  | 'MILESTONE_COMPLETED'
  | 'PROJECT_COMPLETED';

export type DonationLifecycleStep = 'RECEIVED' | 'ALLOCATED' | 'PROCUREMENT' | 'UTILIZED' | 'COMPLETED';

export interface User {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  phone?: string;
  profileImageUrl?: string;
}

export interface Cause {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  _count?: { projects: number };
}

export interface NGO {
  id: string;
  name: string;
  slug: string;
  description: string;
  registrationNumber: string;
  email: string;
  phone?: string;
  website?: string;
  address?: string;
  logoUrl?: string;
  bannerUrl?: string;
  verificationStatus: NGOVerificationStatus;
  transparencyScore?: number;
  location?: string;
  verificationDocuments?: string[];
  projects?: Project[];
}

export interface FundingCategory {
  id: string;
  projectId: string;
  name: string;
  description?: string;
  requiredAmount: number;
  allocatedAmount: number;
  utilizedAmount?: number;
  unitCost?: number;
  unitLabel?: string;
}

export interface Milestone {
  id: string;
  projectId: string;
  title: string;
  description?: string;
  targetDate?: string;
  status: MilestoneStatus;
  completedAt?: string;
}

export interface Evidence {
  id: string;
  expenseId: string;
  fileUrl: string;
  fileType: EvidenceType;
  title?: string;
  description?: string;
  verificationStatus: EvidenceStatus;
  createdAt: string;
}

export interface Expense {
  id: string;
  projectId: string;
  fundingCategoryId?: string;
  amount: number;
  description: string;
  category?: string;
  date?: string;
  expenseDate?: string;
  vendorName?: string;
  evidenceUrl?: string;
  evidenceType?: string;
  verificationStatus?: string;
  status?: ExpenseStatus;
  fundingCategory?: FundingCategory;
  evidence?: Evidence[];
  rejectionReason?: string;
  project?: { title?: string; ngo?: { name: string } };
  createdBy?: { id: string; name: string; email?: string };
}

export interface ProjectUpdate {
  id: string;
  projectId: string;
  title: string;
  content: string;
  mediaUrls: string[];
  milestoneTitle?: string;
  createdAt: string;
  createdBy?: { id: string; name: string; profileImageUrl?: string };
}

export interface Project {
  id: string;
  ngoId: string;
  causeId?: string;
  category?: string;
  title: string;
  slug: string;
  summary?: string;
  description: string;
  location: string;
  fundingGoal: number;
  amountRaised: number;
  amountUtilized?: number;
  transparencyScore?: number;
  status: ProjectStatus;
  coverImageUrl?: string;
  targetBeneficiaries?: string;
  startDate?: string;
  endDate?: string;
  ngo?: NGO;
  cause?: Cause;
  fundingCategories?: FundingCategory[];
  allocationCategories?: FundingCategory[];
  milestones?: Milestone[];
  updates?: ProjectUpdate[];
  expenses?: Expense[];
  utilizations?: Expense[];
  _count?: { donations: number; updates: number; followers: number };
}

export interface DonationEvent {
  id: string;
  donationId: string;
  eventType: DonationEventType;
  title: string;
  description?: string;
  metadata?: unknown;
  createdAt: string;
}

export interface DonationAllocation {
  id: string;
  donationId: string;
  projectId?: string;
  fundingCategoryId?: string;
  allocationCategoryId?: string;
  amount: number;
  impactQuantity?: number;
  project?: Project;
  fundingCategory?: FundingCategory;
  allocationCategory?: FundingCategory;
}

export interface Donation {
  id: string;
  donorId?: string;
  projectId?: string;
  ngoId?: string;
  receiptNumber?: string;
  trackingNumber?: string;
  totalAmount: number | string;
  status?: DonationStatus;
  paymentStatus?: string;
  paymentMethod?: PaymentMethod;
  paymentRef?: string;
  lifecycleStep?: DonationLifecycleStep;
  isAnonymous: boolean;
  donorName?: string;
  donorEmail?: string;
  notes?: string;
  createdAt: string;
  ngo?: NGO;
  donor?: User;
  project?: Project;
  allocations: DonationAllocation[];
  events?: DonationEvent[];
}

export interface CheckoutReceipt {
  id: string;
  receiptNumber: string;
  status: DonationStatus;
  totalAmount: string;
}

export interface CartItem {
  project?: Project;
  projectId: string;
  projectTitle: string;
  projectSlug: string;
  ngoId: string;
  ngoName: string;
  coverImageUrl?: string;
  allocations: {
    fundingCategoryId?: string;
    allocationCategoryId?: string;
    categoryName?: string;
    amount: number;
    impactQuantity?: number;
    unitCost?: number;
    unitLabel?: string;
  }[];
  totalAmount: number;
}

// Aliases for complete backwards compatibility
export type DonationCartItem = CartItem;
export type FundUtilization = Expense;
export type AllocationCategory = FundingCategory;
export type CauseCategory = string;
export type Role = UserRole;
