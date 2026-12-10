import {
  ISSUE_TYPES,
  REGIONS,
  REQUEST_STATUSES,
  type RequestStatus,
  type SubmissionPayload,
  type UnbanRequest,
} from '../types/unban.ts';

export interface ValidationErrors {
  uid?: string;
  nickname?: string;
  region?: string;
  issueType?: string;
  details?: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationErrors;
  sanitized: {
    uid: string;
    nickname: string;
    region: string;
    issueType: string;
    details: string;
  };
}

const UID_REGEX = /^\d{6,15}$/;
const REQUEST_ID_REGEX = /^FFU-\d{4}-[A-Z0-9]{6}$/;
const ID_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function validateUid(rawUid: string): { valid: boolean; cleaned: string; error?: string } {
  const cleaned = (rawUid ?? '').trim();
  if (!cleaned) {
    return { valid: false, cleaned, error: 'Free Fire UID is required.' };
  }
  if (!/^\d+$/.test(cleaned)) {
    return { valid: false, cleaned, error: 'UID must contain numeric digits only (0-9).' };
  }
  if (!UID_REGEX.test(cleaned)) {
    return { valid: false, cleaned, error: 'UID must be between 6 and 15 digits long.' };
  }
  return { valid: true, cleaned };
}

export function validateSubmission(payload: SubmissionPayload): ValidationResult {
  const errors: ValidationErrors = {};

  const uidCheck = validateUid(payload.uid ?? '');
  if (!uidCheck.valid) {
    errors.uid = uidCheck.error;
  }

  const nickname = (payload.nickname ?? '').trim();
  if (nickname.length > 32) {
    errors.nickname = 'Player nickname cannot exceed 32 characters.';
  }

  const region = (payload.region ?? '').trim();
  if (!region) {
    errors.region = 'Please select your game region.';
  } else if (!(REGIONS as readonly string[]).includes(region)) {
    errors.region = 'Please select a valid region from the list.';
  }

  const issueType = (payload.issueType ?? '').trim();
  if (!issueType) {
    errors.issueType = 'Please select the account issue category.';
  } else if (!(ISSUE_TYPES as readonly string[]).includes(issueType)) {
    errors.issueType = 'Please select a valid account issue category.';
  }

  const details = (payload.details ?? '').trim();
  if (details.length > 500) {
    errors.details = 'Additional details cannot exceed 500 characters.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    sanitized: {
      uid: uidCheck.cleaned,
      nickname,
      region,
      issueType,
      details,
    },
  };
}

export function isValidStatus(value: unknown): value is RequestStatus {
  return typeof value === 'string' && (REQUEST_STATUSES as readonly string[]).includes(value);
}

export function normalizeRequestId(rawId: string): string {
  return (rawId ?? '').trim().toUpperCase();
}

export function isValidRequestId(rawId: string): boolean {
  return REQUEST_ID_REGEX.test(normalizeRequestId(rawId));
}

export function generateRequestId(now: Date = new Date(), randomBytes?: Uint8Array): string {
  const year = now.getUTCFullYear();
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    const byte = randomBytes
      ? randomBytes[i % randomBytes.length]
      : Math.floor(Math.random() * 256);
    code += ID_ALPHABET[byte % ID_ALPHABET.length];
  }
  return `FFU-${year}-${code}`;
}

export function findActiveDuplicateByUid(
  requests: readonly UnbanRequest[],
  uid: string,
): UnbanRequest | undefined {
  const cleaned = uid.trim();
  return requests.find(
    (req) => req.uid === cleaned && (req.status === 'Pending' || req.status === 'Under Review'),
  );
}

export function escapeCsvCell(value: unknown): string {
  const raw = value == null ? '' : String(value);
  // Prevent CSV formula injection in spreadsheet tools
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}

export function buildRequestsCsv(requests: readonly UnbanRequest[]): string {
  const headers = [
    'Request ID',
    'Free Fire UID',
    'Player Nickname',
    'Region',
    'Account Issue',
    'Status',
    'Additional Details',
    'Admin Note',
    'Submitted At',
    'Last Updated',
  ];

  const rows = requests.map((item) =>
    [
      item.requestId,
      item.uid,
      item.nickname || '—',
      item.region,
      item.issueType,
      item.status,
      item.details || '',
      item.adminNote || '',
      item.createdAt,
      item.updatedAt,
    ]
      .map(escapeCsvCell)
      .join(','),
  );

  return [headers.map(escapeCsvCell).join(','), ...rows].join('\r\n');
}

export function formatDateTime(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return isoString;
  }
  return new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  }).format(date);
}
