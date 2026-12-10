import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  AdminActivityLog,
  DashboardStats,
  RequestStatus,
  UnbanRequest,
} from '../src/types/unban.ts';
import {
  findActiveDuplicateByUid,
  generateRequestId,
  normalizeRequestId,
} from '../src/utils/validation.ts';

export interface AdminAccountRecord {
  username: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

interface DatabaseSchema {
  requests: UnbanRequest[];
  adminAccount: AdminAccountRecord | null;
  activityLogs: AdminActivityLog[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'unban-db.json');

function createSeedData(): DatabaseSchema {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 60 * 60 * 1000).toISOString();

  const requests: UnbanRequest[] = [
    {
      id: crypto.randomUUID(),
      requestId: 'FFU-2026-K9M4P2',
      uid: '2048193756',
      nickname: 'CrimsonWolf',
      region: 'India',
      issueType: 'False / Mistaken Suspension',
      details: 'Account was flagged immediately after switching from my old Android handset to a new device.',
      status: 'Under Review',
      adminNote: 'Device change logs submitted; queued for tier-2 appeal verification.',
      createdAt: hoursAgo(18),
      updatedAt: hoursAgo(6),
    },
    {
      id: crypto.randomUUID(),
      requestId: 'FFU-2026-R7X3V8',
      uid: '3194857201',
      nickname: 'GoldSniperBR',
      region: 'Brazil',
      issueType: 'Hacked or Compromised Account',
      details: 'Linked social account was compromised on Dec 4. I have recovered login access and enabled 2FA.',
      status: 'Approved',
      adminNote: 'Ownership and compromise timeline verified in portal appeal queue.',
      createdAt: hoursAgo(52),
      updatedAt: hoursAgo(14),
    },
    {
      id: crypto.randomUUID(),
      requestId: 'FFU-2026-N4Q8D5',
      uid: '1857392044',
      nickname: 'PhantomID',
      region: 'Indonesia',
      issueType: 'Third-Party App / Emulator Flag',
      details: 'Used a built-in phone game booster overlay that may have triggered a security alert.',
      status: 'Pending',
      adminNote: '',
      createdAt: hoursAgo(5),
      updatedAt: hoursAgo(5),
    },
    {
      id: crypto.randomUUID(),
      requestId: 'FFU-2026-T2W6H9',
      uid: '4092817365',
      nickname: 'DesertHawk',
      region: 'MENA',
      issueType: 'Payment or Diamond Chargeback Issue',
      details: 'Bank reversed a top-up transaction by mistake. Receipt proof is ready for review.',
      status: 'Pending',
      adminNote: '',
      createdAt: hoursAgo(9),
      updatedAt: hoursAgo(9),
    },
    {
      id: crypto.randomUUID(),
      requestId: 'FFU-2026-C5J9L3',
      uid: '5182930471',
      nickname: 'ZeroRecoil99',
      region: 'Singapore / SEA',
      issueType: 'Third-Party App / Emulator Flag',
      details: 'Requesting appeal review for modified game files warning.',
      status: 'Rejected',
      adminNote: 'Portal appeal closed: submitted evidence did not support an unintentional flag.',
      createdAt: hoursAgo(74),
      updatedAt: hoursAgo(30),
    },
    {
      id: crypto.randomUUID(),
      requestId: 'FFU-2026-M8B2F6',
      uid: '6291048572',
      nickname: 'ValkyrieVN',
      region: 'Vietnam',
      issueType: 'Behavioral / Voice & Chat Penalty',
      details: 'Squad voice chat dispute resulted in automated restriction.',
      status: 'Approved',
      adminNote: 'Appeal documentation reviewed and approved in portal tracker.',
      createdAt: hoursAgo(96),
      updatedAt: hoursAgo(40),
    },
  ];

  const activityLogs: AdminActivityLog[] = [
    {
      id: crypto.randomUUID(),
      timestamp: hoursAgo(6),
      adminUsername: 'portal-system',
      action: 'STATUS_UPDATED',
      targetRequestId: 'FFU-2026-K9M4P2',
      details: 'Moved request to Under Review after intake verification.',
    },
    {
      id: crypto.randomUUID(),
      timestamp: hoursAgo(14),
      adminUsername: 'portal-system',
      action: 'STATUS_UPDATED',
      targetRequestId: 'FFU-2026-R7X3V8',
      details: 'Marked portal appeal request Approved.',
    },
    {
      id: crypto.randomUUID(),
      timestamp: hoursAgo(30),
      adminUsername: 'portal-system',
      action: 'STATUS_UPDATED',
      targetRequestId: 'FFU-2026-C5J9L3',
      details: 'Marked portal appeal request Rejected.',
    },
  ];

  return {
    requests,
    adminAccount: null,
    activityLogs,
  };
}

class PersistentStore {
  private state: DatabaseSchema;

  constructor() {
    this.state = this.loadFromDisk();
  }

  private loadFromDisk(): DatabaseSchema {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      if (fs.existsSync(DB_FILE)) {
        const raw = fs.readFileSync(DB_FILE, 'utf8');
        const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
        return {
          requests: Array.isArray(parsed.requests) ? parsed.requests : [],
          adminAccount: parsed.adminAccount ?? null,
          activityLogs: Array.isArray(parsed.activityLogs) ? parsed.activityLogs : [],
        };
      }
    } catch (error) {
      console.error('Failed to read local database file, initializing fresh store:', error);
    }

    const seeded = createSeedData();
    this.persist(seeded);
    return seeded;
  }

  private persist(data: DatabaseSchema = this.state): void {
    try {
      if (!fs.existsSync(DATA_DIR)) {
        fs.mkdirSync(DATA_DIR, { recursive: true });
      }
      const tempPath = `${DB_FILE}.${process.pid}.tmp`;
      fs.writeFileSync(tempPath, JSON.stringify(data, null, 2), 'utf8');
      fs.renameSync(tempPath, DB_FILE);
    } catch (error) {
      console.error('Failed to persist store to disk:', error);
    }
  }

  getAllRequests(): UnbanRequest[] {
    return [...this.state.requests].sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );
  }

  getRequestByRequestId(requestId: string): UnbanRequest | undefined {
    const normalized = normalizeRequestId(requestId);
    return this.state.requests.find((item) => item.requestId === normalized);
  }

  findActiveDuplicate(uid: string): UnbanRequest | undefined {
    return findActiveDuplicateByUid(this.state.requests, uid);
  }

  createRequest(input: {
    uid: string;
    nickname: string;
    region: string;
    issueType: string;
    details: string;
  }): UnbanRequest {
    let requestId = generateRequestId(new Date(), crypto.randomBytes(6));
    while (this.state.requests.some((r) => r.requestId === requestId)) {
      requestId = generateRequestId(new Date(), crypto.randomBytes(6));
    }

    const now = new Date().toISOString();
    const record: UnbanRequest = {
      id: crypto.randomUUID(),
      requestId,
      uid: input.uid,
      nickname: input.nickname,
      region: input.region,
      issueType: input.issueType,
      details: input.details,
      status: 'Pending',
      adminNote: '',
      createdAt: now,
      updatedAt: now,
    };

    this.state.requests.unshift(record);
    this.persist();
    return record;
  }

  updateRequestStatus(
    requestId: string,
    updates: { status: RequestStatus; adminNote?: string },
  ): UnbanRequest | null {
    const normalized = normalizeRequestId(requestId);
    const target = this.state.requests.find((item) => item.requestId === normalized);
    if (!target) {
      return null;
    }
    target.status = updates.status;
    if (typeof updates.adminNote === 'string') {
      target.adminNote = updates.adminNote.trim().slice(0, 500);
    }
    target.updatedAt = new Date().toISOString();
    this.persist();
    return { ...target };
  }

  deleteRequest(requestId: string): UnbanRequest | null {
    const normalized = normalizeRequestId(requestId);
    const index = this.state.requests.findIndex((item) => item.requestId === normalized);
    if (index === -1) {
      return null;
    }
    const [removed] = this.state.requests.splice(index, 1);
    this.persist();
    return removed;
  }

  getDashboardStats(): DashboardStats {
    const stats: DashboardStats = {
      total: this.state.requests.length,
      pending: 0,
      underReview: 0,
      approved: 0,
      rejected: 0,
    };
    for (const req of this.state.requests) {
      if (req.status === 'Pending') stats.pending += 1;
      else if (req.status === 'Under Review') stats.underReview += 1;
      else if (req.status === 'Approved') stats.approved += 1;
      else if (req.status === 'Rejected') stats.rejected += 1;
    }
    return stats;
  }

  getPublicStats() {
    const regions = new Set(this.state.requests.map((r) => r.region));
    const reviewedCount = this.state.requests.filter((r) => r.status !== 'Pending').length;
    return {
      totalRequests: this.state.requests.length,
      reviewedCount,
      activeRegions: Math.max(regions.size, 1),
    };
  }

  getAdminAccount(): AdminAccountRecord | null {
    return this.state.adminAccount;
  }

  setAdminAccountOnce(account: AdminAccountRecord): boolean {
    if (this.state.adminAccount) {
      return false;
    }
    this.state.adminAccount = account;
    this.persist();
    return true;
  }

  addActivityLog(entry: Omit<AdminActivityLog, 'id' | 'timestamp'>): AdminActivityLog {
    const record: AdminActivityLog = {
      id: crypto.randomUUID(),
      timestamp: new Date().toISOString(),
      ...entry,
    };
    this.state.activityLogs.unshift(record);
    if (this.state.activityLogs.length > 250) {
      this.state.activityLogs = this.state.activityLogs.slice(0, 250);
    }
    this.persist();
    return record;
  }

  getActivityLogs(limitCount = 50): AdminActivityLog[] {
    return this.state.activityLogs.slice(0, limitCount);
  }
}

export const store = new PersistentStore();
