export interface LoginResponse {
  token: string;
  fullName: string;
  email: string;
  role: string;
}

export interface ApplicationResponse {
  id: string;
  trackingCode: string;
  fullName: string;
  email: string;
  phone: string;
  projectTitle: string;
  category: string;
  city: string;
  sector: string;
  tags: string[];
  plannedStartAt: string;
  targetEndDate: string;
  requestedBudget: number;
  approvedBudget: number | null;
  priorityLevel: number;
  readinessScore: number;
  supportType: string;
  isUrgent: boolean;
  acceptedTerms: boolean;
  summary: string;
  attachmentFileName: string | null;
  attachmentSizeBytes: number | null;
  status: 'Pending' | 'Approved' | 'Rejected';
  decisionReasonCode: string | null;
  reviewerNote: string | null;
  reviewedBy: string | null;
  notifyApplicant: boolean;
  createdAt: string;
  reviewedAt: string | null;
}

export interface SummaryStatsResponse {
  total: number;
  pending: number;
  approved: number;
  rejected: number;
  urgentCount: number;
  totalRequestedBudget: number;
  totalApprovedBudget: number;
}

export interface SelectOption {
  label: string;
  value: string;
}
