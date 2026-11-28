export interface CatalogOption {
  label: string;
  value: string;
}

export interface CatalogOptionsResponse {
  categories: CatalogOption[];
  cities: CatalogOption[];
  sectors: string[];
  technologies: CatalogOption[];
  supportTypes: CatalogOption[];
  approvalReasons: CatalogOption[];
  rejectionReasons: CatalogOption[];
}

export interface CreateApplicationRequest {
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
  priorityLevel: number;
  readinessScore: number;
  supportType: string;
  isUrgent: boolean;
  acceptedTerms: boolean;
  summary: string;
  attachmentFileName: string | null;
  attachmentSizeBytes: number | null;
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

export interface PublicApplicationSummary {
  trackingCode: string;
  projectTitle: string;
  category: string;
  city: string;
  status: 'Pending' | 'Approved' | 'Rejected';
  isUrgent: boolean;
  createdAt: string;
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

export interface UploadResponse {
  fileName: string;
  sizeBytes: number;
  contentType: string;
  uploadedAt: string;
}
