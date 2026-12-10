export type RequestStatus = 'Pending' | 'Under Review' | 'Approved' | 'Rejected';

export const REQUEST_STATUSES: readonly RequestStatus[] = [
  'Pending',
  'Under Review',
  'Approved',
  'Rejected',
] as const;

export const REGIONS = [
  'India',
  'Indonesia',
  'Brazil',
  'MENA',
  'Singapore / SEA',
  'Thailand',
  'Vietnam',
  'Bangladesh',
  'Pakistan',
  'Europe',
  'North America',
  'LATAM',
  'Global / Other',
] as const;

export type RegionOption = (typeof REGIONS)[number];

export const ISSUE_TYPES = [
  'False / Mistaken Suspension',
  'Hacked or Compromised Account',
  'Third-Party App / Emulator Flag',
  'Payment or Diamond Chargeback Issue',
  'Behavioral / Voice & Chat Penalty',
  'Unspecified Suspension / Other',
] as const;

export type IssueTypeOption = (typeof ISSUE_TYPES)[number];

export interface UnbanRequest {
  id: string;
  requestId: string;
  uid: string;
  nickname: string;
  region: string;
  issueType: string;
  details: string;
  status: RequestStatus;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface SubmissionPayload {
  uid: string;
  nickname?: string;
  region: string;
  issueType: string;
  details?: string;
}

export interface AdminActivityLog {
  id: string;
  timestamp: string;
  adminUsername: string;
  action: 'ADMIN_SETUP' | 'ADMIN_LOGIN' | 'STATUS_UPDATED' | 'REQUEST_DELETED' | 'CSV_EXPORTED';
  targetRequestId: string | null;
  details: string;
}

export interface DashboardStats {
  total: number;
  pending: number;
  underReview: number;
  approved: number;
  rejected: number;
}

export interface PublicPortalStats {
  totalRequests: number;
  reviewedCount: number;
  activeRegions: number;
}
