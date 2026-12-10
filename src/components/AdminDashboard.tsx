import {
  Activity,
  AlertCircle,
  Download,
  Eye,
  KeyRound,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { createPortal } from 'react-dom';
import {
  REQUEST_STATUSES,
  type AdminActivityLog,
  type DashboardStats,
  type RequestStatus,
  type UnbanRequest,
} from '../types/unban.ts';
import { formatDateTime } from '../utils/validation.ts';
import { StatusBadge } from './StatusBadge.tsx';

interface AdminDashboardProps {
  token: string | null;
  adminUsername: string | null;
  onAuthenticated: (token: string, username: string) => void;
  onSignOut: () => void;
}

type StatusFilter = 'All' | RequestStatus;

export function AdminDashboard({
  token,
  adminUsername,
  onAuthenticated,
  onSignOut,
}: AdminDashboardProps) {
  // Auth state
  const [authStatusLoading, setAuthStatusLoading] = useState(!token);
  const [setupRequired, setSetupRequired] = useState(false);
  const [usernameInput, setUsernameInput] = useState('admin');
  const [passwordInput, setPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [authError, setAuthError] = useState<string | null>(null);
  const [authSubmitting, setAuthSubmitting] = useState(false);

  // Dashboard state
  const [activeTab, setActiveTab] = useState<'requests' | 'logs'>('requests');
  const [requests, setRequests] = useState<UnbanRequest[]>([]);
  const [stats, setStats] = useState<DashboardStats>({
    total: 0,
    pending: 0,
    underReview: 0,
    approved: 0,
    rejected: 0,
  });
  const [logs, setLogs] = useState<AdminActivityLog[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('All');
  const [loadingData, setLoadingData] = useState(false);
  const [dashboardError, setDashboardError] = useState<string | null>(null);
  const [feedbackBanner, setFeedbackBanner] = useState<string | null>(null);

  // Detail modal state
  const [selectedRequest, setSelectedRequest] = useState<UnbanRequest | null>(null);
  const [editStatus, setEditStatus] = useState<RequestStatus>('Pending');
  const [editAdminNote, setEditAdminNote] = useState('');
  const [savingUpdate, setSavingUpdate] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Check whether first-run setup or sign-in is required
  useEffect(() => {
    if (token) {
      setAuthStatusLoading(false);
      return;
    }

    let cancelled = false;
    setAuthStatusLoading(true);
    fetch('/api/admin/auth/status')
      .then((res) => res.json())
      .then((data) => {
        if (cancelled) return;
        setSetupRequired(Boolean(data.setupRequired));
        if (data.configuredUsernameHint) {
          setUsernameInput(data.configuredUsernameHint);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setAuthError('Could not check administrator authentication status.');
        }
      })
      .finally(() => {
        if (!cancelled) setAuthStatusLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const authHeaders = useCallback(
    (extra: Record<string, string> = {}) => ({
      Authorization: `Bearer ${token ?? ''}`,
      ...extra,
    }),
    [token],
  );

  const fetchRequests = useCallback(
    async (q: string = searchQuery, status: StatusFilter = statusFilter) => {
      if (!token) return;
      setLoadingData(true);
      setDashboardError(null);

      try {
        const params = new URLSearchParams();
        if (q.trim()) params.set('q', q.trim());
        if (status !== 'All') params.set('status', status);

        const response = await fetch(`/api/admin/requests?${params.toString()}`, {
          headers: authHeaders(),
        });

        if (response.status === 401) {
          onSignOut();
          return;
        }

        const data = await response.json().catch(() => ({}));
        if (!response.ok) {
          setDashboardError(data.error || 'Failed to load unban requests.');
          return;
        }

        setRequests(Array.isArray(data.requests) ? data.requests : []);
        if (data.stats) {
          setStats(data.stats as DashboardStats);
        }
      } catch {
        setDashboardError('Network error while fetching dashboard requests.');
      } finally {
        setLoadingData(false);
      }
    },
    [token, searchQuery, statusFilter, authHeaders, onSignOut],
  );

  const fetchLogs = useCallback(async () => {
    if (!token) return;
    try {
      const response = await fetch('/api/admin/logs', {
        headers: authHeaders(),
      });
      if (response.status === 401) {
        onSignOut();
        return;
      }
      const data = await response.json().catch(() => ({}));
      if (response.ok && Array.isArray(data.logs)) {
        setLogs(data.logs as AdminActivityLog[]);
      }
    } catch {
      // Non-fatal
    }
  }, [token, authHeaders, onSignOut]);

  useEffect(() => {
    if (token) {
      fetchRequests(searchQuery, statusFilter);
    }
  }, [token, statusFilter, searchQuery, fetchRequests]);

  useEffect(() => {
    if (token && activeTab === 'logs') {
      fetchLogs();
    }
  }, [token, activeTab, fetchLogs]);

  const handleSetupSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthError(null);

    if (passwordInput.length < 8) {
      setAuthError('Choose a password with at least 8 characters.');
      return;
    }
    if (passwordInput !== confirmPasswordInput) {
      setAuthError('Passwords do not match.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const response = await fetch('/api/admin/auth/setup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: usernameInput.trim(),
          password: passwordInput,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setAuthError(data.error || 'Could not initialize admin account.');
        return;
      }
      setPasswordInput('');
      setConfirmPasswordInput('');
      onAuthenticated(data.token, data.admin.username);
    } catch {
      setAuthError('Network error while initializing admin credentials.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setAuthError(null);

    if (!usernameInput.trim() || !passwordInput) {
      setAuthError('Enter both administrator username and password.');
      return;
    }

    setAuthSubmitting(true);
    try {
      const response = await fetch('/api/admin/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: usernameInput.trim(),
          password: passwordInput,
        }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        if (data.setupRequired) {
          setSetupRequired(true);
        }
        setAuthError(data.error || 'Invalid credentials.');
        return;
      }
      setPasswordInput('');
      onAuthenticated(data.token, data.admin.username);
    } catch {
      setAuthError('Network error while signing in.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const openDetails = (req: UnbanRequest) => {
    setSelectedRequest(req);
    setEditStatus(req.status);
    setEditAdminNote(req.adminNote || '');
    setDeleteTargetId(null);
  };

  const handleSaveStatusUpdate = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!selectedRequest || !token) return;
    setSavingUpdate(true);
    setDashboardError(null);

    try {
      const response = await fetch(
        `/api/admin/requests/${encodeURIComponent(selectedRequest.requestId)}`,
        {
          method: 'PATCH',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({
            status: editStatus,
            adminNote: editAdminNote,
          }),
        },
      );

      if (response.status === 401) {
        onSignOut();
        return;
      }

      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setDashboardError(data.error || 'Failed to update request.');
        return;
      }

      const updated = data.request as UnbanRequest;
      setRequests((prev) =>
        prev.map((item) => (item.requestId === updated.requestId ? updated : item)),
      );
      if (data.stats) setStats(data.stats as DashboardStats);
      setSelectedRequest(null);
      setFeedbackBanner(`Updated ${updated.requestId} to ${updated.status}.`);
      fetchLogs();
    } catch {
      setDashboardError('Network error while saving status update.');
    } finally {
      setSavingUpdate(false);
    }
  };

  const handleQuickStatusChange = async (requestId: string, newStatus: RequestStatus) => {
    if (!token) return;
    setDashboardError(null);
    try {
      const response = await fetch(
        `/api/admin/requests/${encodeURIComponent(requestId)}`,
        {
          method: 'PATCH',
          headers: authHeaders({ 'Content-Type': 'application/json' }),
          body: JSON.stringify({ status: newStatus }),
        },
      );
      if (response.status === 401) {
        onSignOut();
        return;
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setDashboardError(data.error || 'Failed to update status.');
        return;
      }
      const updated = data.request as UnbanRequest;
      setRequests((prev) =>
        prev.map((item) => (item.requestId === updated.requestId ? updated : item)),
      );
      if (data.stats) setStats(data.stats as DashboardStats);
      setFeedbackBanner(`Request ${updated.requestId} marked as ${updated.status}.`);
    } catch {
      setDashboardError('Network error while updating status.');
    }
  };

  const handleConfirmDelete = async (requestId: string) => {
    if (!token) return;
    setDeleting(true);
    setDashboardError(null);
    try {
      const response = await fetch(
        `/api/admin/requests/${encodeURIComponent(requestId)}`,
        {
          method: 'DELETE',
          headers: authHeaders(),
        },
      );
      if (response.status === 401) {
        onSignOut();
        return;
      }
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setDashboardError(data.error || 'Could not delete request.');
        return;
      }
      setRequests((prev) => prev.filter((item) => item.requestId !== requestId));
      if (data.stats) setStats(data.stats as DashboardStats);
      if (selectedRequest?.requestId === requestId) {
        setSelectedRequest(null);
      }
      setDeleteTargetId(null);
      setFeedbackBanner(`Deleted request ${requestId}.`);
      fetchLogs();
    } catch {
      setDashboardError('Network error while deleting request.');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = async () => {
    if (!token) return;
    setDashboardError(null);
    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) params.set('q', searchQuery.trim());
      if (statusFilter !== 'All') params.set('status', statusFilter);

      const response = await fetch(`/api/admin/export?${params.toString()}`, {
        headers: authHeaders(),
      });
      if (response.status === 401) {
        onSignOut();
        return;
      }
      if (!response.ok) {
        setDashboardError('Failed to export CSV records.');
        return;
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `freefire-unban-requests-${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);
      setFeedbackBanner('CSV export downloaded successfully.');
      fetchLogs();
    } catch {
      setDashboardError('Network error while exporting CSV.');
    }
  };

  // --- AUTHENTICATION GATE ---
  if (!token) {
    return (
      <section
        aria-labelledby="admin-auth-heading"
        className="mx-auto flex min-h-[72vh] max-w-[480px] flex-col justify-center px-4 py-12"
      >
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="glass-surface glass-gold-edge relative overflow-hidden rounded-2xl p-6 sm:p-8"
        >
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-red-600 via-amber-400 to-red-600"
          />

          <div className="mb-6 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-amber-500/35 bg-amber-500/10 text-amber-400">
              {setupRequired ? <ShieldCheck className="h-5 w-5" /> : <KeyRound className="h-5 w-5" />}
            </div>
            <div>
              <h1
                id="admin-auth-heading"
                className="font-display text-2xl font-bold tracking-wide text-white uppercase"
              >
                {setupRequired ? 'Initialize Admin Account' : 'Admin Dashboard Sign In'}
              </h1>
              <p className="text-xs text-zinc-400">
                {setupRequired
                  ? 'First-run setup: create a secure administrator password on the server.'
                  : 'Authorized personnel only. Session verified server-side.'}
              </p>
            </div>
          </div>

          {authStatusLoading ? (
            <div className="py-8 text-center text-sm text-zinc-400">
              Checking authentication configuration...
            </div>
          ) : (
            <>
              {authError && (
                <div
                  role="alert"
                  className="mb-4 flex items-start gap-2.5 rounded-lg border border-red-500/40 bg-red-950/45 p-3.5 text-xs text-red-200"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
                  <span>{authError}</span>
                </div>
              )}

              <form
                onSubmit={setupRequired ? handleSetupSubmit : handleLoginSubmit}
                className="space-y-4"
              >
                <div>
                  <label
                    htmlFor="admin-username"
                    className="mb-1.5 block text-sm font-medium text-zinc-200"
                  >
                    Administrator Username
                  </label>
                  <input
                    id="admin-username"
                    type="text"
                    required
                    autoComplete="username"
                    value={usernameInput}
                    onChange={(e) => setUsernameInput(e.target.value)}
                    className="w-full rounded-lg border border-white/12 bg-[#090a0e] px-3.5 py-2.5 text-sm text-white focus:border-amber-400/70 focus:outline-none"
                  />
                </div>

                <div>
                  <label
                    htmlFor="admin-password"
                    className="mb-1.5 block text-sm font-medium text-zinc-200"
                  >
                    {setupRequired ? 'Create Admin Password' : 'Password'}
                  </label>
                  <input
                    id="admin-password"
                    type="password"
                    required
                    autoComplete={setupRequired ? 'new-password' : 'current-password'}
                    placeholder={setupRequired ? 'Minimum 8 characters' : 'Enter password'}
                    value={passwordInput}
                    onChange={(e) => setPasswordInput(e.target.value)}
                    className="w-full rounded-lg border border-white/12 bg-[#090a0e] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-amber-400/70 focus:outline-none"
                  />
                </div>

                {setupRequired && (
                  <div>
                    <label
                      htmlFor="admin-confirm-password"
                      className="mb-1.5 block text-sm font-medium text-zinc-200"
                    >
                      Confirm Admin Password
                    </label>
                    <input
                      id="admin-confirm-password"
                      type="password"
                      required
                      autoComplete="new-password"
                      placeholder="Re-enter password"
                      value={confirmPasswordInput}
                      onChange={(e) => setConfirmPasswordInput(e.target.value)}
                      className="w-full rounded-lg border border-white/12 bg-[#090a0e] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-amber-400/70 focus:outline-none"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={authSubmitting}
                  className="cta-glow flex min-h-[46px] w-full items-center justify-center rounded-lg bg-gradient-to-r from-red-700 via-red-600 to-amber-600 px-5 text-sm font-bold text-white transition-all hover:brightness-110 disabled:opacity-60"
                >
                  {authSubmitting
                    ? 'Verifying...'
                    : setupRequired
                      ? 'Create Admin & Open Dashboard'
                      : 'Sign In to Dashboard'}
                </button>
              </form>

              <p className="mt-5 text-xs leading-relaxed text-zinc-500">
                Credentials are hashed with scrypt on the server and never exposed in frontend
                source code. In production, configure <code className="font-mono text-zinc-300">ADMIN_PASSWORD</code> in server environment variables.
              </p>
            </>
          )}
        </motion.div>
      </section>
    );
  }

  // --- AUTHENTICATED ADMIN DASHBOARD ---
  const filterOptions: StatusFilter[] = ['All', 'Pending', 'Under Review', 'Approved', 'Rejected'];

  return (
    <section
      aria-labelledby="admin-dashboard-heading"
      data-testid="admin-dashboard"
      className="mx-auto max-w-[1220px] px-4 py-10 sm:px-6 lg:px-8"
    >
      {/* Top Action Header */}
      <div className="mb-7 flex flex-col justify-between gap-4 border-b border-white/[0.08] pb-6 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-amber-400">
            Signed in as {adminUsername || 'admin'} <span aria-hidden="true">·</span> Authorized
            Portal Reviewer
          </p>
          <h1
            id="admin-dashboard-heading"
            className="font-display mt-1 text-3xl font-bold tracking-wide text-white uppercase sm:text-4xl"
          >
            Unban Request Management
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-amber-400/35 bg-amber-500/10 px-4 text-xs font-semibold text-amber-200 transition-colors hover:bg-amber-500/20"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
          <button
            type="button"
            onClick={() => fetchRequests(searchQuery, statusFilter)}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-white/12 bg-white/[0.03] px-3.5 text-xs font-semibold text-zinc-200 transition-colors hover:bg-white/[0.08]"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} aria-hidden="true" />
            <span>Refresh</span>
          </button>
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-red-500/30 bg-red-500/10 px-3.5 text-xs font-semibold text-red-200 transition-colors hover:bg-red-500/20"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="mb-7 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="glass-surface rounded-xl p-5">
          <p className="text-xs font-medium text-zinc-400 uppercase">Total Requests</p>
          <p
            data-testid="kpi-total"
            className="font-mono-tabular mt-2 text-3xl font-bold text-white"
          >
            {stats.total}
          </p>
          <p className="mt-1 text-xs text-zinc-500">
            {stats.underReview} currently under review
          </p>
        </div>

        <div className="glass-surface rounded-xl p-5">
          <p className="text-xs font-medium text-amber-300/90 uppercase">Pending Requests</p>
          <p
            data-testid="kpi-pending"
            className="font-mono-tabular mt-2 text-3xl font-bold text-amber-300"
          >
            {stats.pending}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Awaiting initial review</p>
        </div>

        <div className="glass-surface rounded-xl p-5">
          <p className="text-xs font-medium text-emerald-300/90 uppercase">Approved Requests</p>
          <p
            data-testid="kpi-approved"
            className="font-mono-tabular mt-2 text-3xl font-bold text-emerald-300"
          >
            {stats.approved}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Portal appeals approved</p>
        </div>

        <div className="glass-surface rounded-xl p-5">
          <p className="text-xs font-medium text-red-300/90 uppercase">Rejected Requests</p>
          <p
            data-testid="kpi-rejected"
            className="font-mono-tabular mt-2 text-3xl font-bold text-red-300"
          >
            {stats.rejected}
          </p>
          <p className="mt-1 text-xs text-zinc-500">Closed appeals</p>
        </div>
      </div>

      {feedbackBanner && (
        <div
          role="status"
          className="mb-5 flex items-center justify-between gap-3 rounded-lg border border-emerald-500/35 bg-emerald-950/35 px-4 py-3 text-sm text-emerald-200"
        >
          <span>{feedbackBanner}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => setFeedbackBanner(null)}
            className="text-emerald-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {dashboardError && (
        <div
          role="alert"
          className="mb-5 flex items-center gap-2.5 rounded-lg border border-red-500/40 bg-red-950/45 px-4 py-3 text-sm text-red-200"
        >
          <AlertCircle className="h-4 w-4 shrink-0 text-red-400" aria-hidden="true" />
          <span>{dashboardError}</span>
        </div>
      )}

      {/* View Switcher: Requests vs Activity Logs */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <div className="inline-flex rounded-lg border border-white/10 bg-[#0d0e13] p-1">
          <button
            type="button"
            onClick={() => setActiveTab('requests')}
            className={`whitespace-nowrap rounded-md px-4 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'requests'
                ? 'bg-red-600 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            Unban Requests ({stats.total})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-4 py-1.5 text-xs font-semibold transition-colors ${
              activeTab === 'logs'
                ? 'bg-red-600 text-white'
                : 'text-zinc-400 hover:text-white'
            }`}
          >
            <Activity className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Activity Logs</span>
          </button>
        </div>

        {activeTab === 'requests' && (
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
            <div className="relative w-full sm:max-w-xs">
              <label htmlFor="admin-search" className="sr-only">
                Search by UID or Request ID
              </label>
              <Search
                className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-zinc-500"
                aria-hidden="true"
              />
              <input
                id="admin-search"
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by UID or Request ID..."
                className="w-full rounded-lg border border-white/12 bg-[#090a0e] py-2 pr-3 pl-9 text-sm text-white placeholder-zinc-500 focus:border-amber-400/70 focus:outline-none"
              />
            </div>

            <div
              role="group"
              aria-label="Filter by status"
              className="flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#0d0e13] p-1"
            >
              {filterOptions.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setStatusFilter(option)}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors ${
                    statusFilter === option
                      ? 'bg-white/12 text-amber-300'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {option}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Main Content Table */}
      {activeTab === 'requests' ? (
        <div className="glass-surface overflow-hidden rounded-xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.02] text-xs font-semibold text-zinc-400 uppercase">
                  <th className="px-4 py-3.5">Request ID</th>
                  <th className="px-4 py-3.5">UID & Nickname</th>
                  <th className="px-4 py-3.5">Region</th>
                  <th className="px-4 py-3.5">Issue Category</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5">Submitted</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {requests.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-12 text-center text-sm text-zinc-400">
                      {loadingData
                        ? 'Loading unban requests...'
                        : 'No unban requests match your current search or status filter.'}
                    </td>
                  </tr>
                ) : (
                  requests.map((item) => (
                    <tr
                      key={item.requestId}
                      className="transition-colors hover:bg-white/[0.025]"
                    >
                      <td className="font-mono-tabular whitespace-nowrap px-4 py-3.5 font-semibold text-amber-300">
                        {item.requestId}
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="font-mono-tabular font-medium text-white">{item.uid}</div>
                        {item.nickname && (
                          <div className="text-xs text-zinc-400">{item.nickname}</div>
                        )}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-zinc-300">{item.region}</td>
                      <td className="max-w-[210px] truncate px-4 py-3.5 text-zinc-300">
                        {item.issueType}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5">
                        <div className="flex items-center gap-2">
                          <label htmlFor={`status-${item.requestId}`} className="sr-only">
                            Status for {item.requestId}
                          </label>
                          <select
                            id={`status-${item.requestId}`}
                            aria-label={`Change status for ${item.requestId}`}
                            value={item.status}
                            onChange={(e) =>
                              handleQuickStatusChange(
                                item.requestId,
                                e.target.value as RequestStatus,
                              )
                            }
                            className="rounded border border-white/12 bg-[#090a0e] px-2 py-1 text-xs font-medium text-zinc-100 focus:border-amber-400 focus:outline-none"
                          >
                            {REQUEST_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {st}
                              </option>
                            ))}
                          </select>
                        </div>
                      </td>
                      <td className="font-mono-tabular whitespace-nowrap px-4 py-3.5 text-xs text-zinc-400">
                        {formatDateTime(item.createdAt)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3.5 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openDetails(item)}
                            aria-label={`View details for ${item.requestId}`}
                            className="inline-flex h-8 items-center gap-1.5 rounded border border-white/12 bg-white/[0.03] px-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-amber-400/50 hover:text-white"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>View</span>
                          </button>
                          {deleteTargetId === item.requestId ? (
                            <button
                              type="button"
                              disabled={deleting}
                              onClick={() => handleConfirmDelete(item.requestId)}
                              aria-label={`Confirm delete ${item.requestId}`}
                              className="inline-flex h-8 items-center rounded border border-red-500 bg-red-600 px-2.5 text-xs font-semibold text-white hover:bg-red-500"
                            >
                              Confirm
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setDeleteTargetId(item.requestId)}
                              aria-label={`Delete ${item.requestId}`}
                              className="inline-flex h-8 w-8 items-center justify-center rounded border border-red-500/25 bg-red-500/10 text-red-300 transition-colors hover:bg-red-500/25"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div className="glass-surface overflow-hidden rounded-xl">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[680px] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.02] text-xs font-semibold text-zinc-400 uppercase">
                  <th className="px-4 py-3.5">Timestamp</th>
                  <th className="px-4 py-3.5">Administrator</th>
                  <th className="px-4 py-3.5">Action</th>
                  <th className="px-4 py-3.5">Target Request</th>
                  <th className="px-4 py-3.5">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.06]">
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-sm text-zinc-400">
                      No admin activity recorded yet.
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="hover:bg-white/[0.02]">
                      <td className="font-mono-tabular whitespace-nowrap px-4 py-3 text-xs text-zinc-400">
                        {formatDateTime(log.timestamp)}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 font-medium text-zinc-200">
                        {log.adminUsername}
                      </td>
                      <td className="font-mono-tabular whitespace-nowrap px-4 py-3 text-xs text-amber-300">
                        {log.action}
                      </td>
                      <td className="font-mono-tabular whitespace-nowrap px-4 py-3 text-xs text-zinc-300">
                        {log.targetRequestId || '—'}
                      </td>
                      <td className="px-4 py-3 text-xs text-zinc-300">{log.details}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Submission Details & Update Modal rendered via Portal above all stacking contexts */}
      {selectedRequest &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="detail-modal-title"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setSelectedRequest(null);
              }
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setSelectedRequest(null);
              }
            }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          >
            <div className="glass-surface glass-gold-edge relative max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl p-6">
              <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
                <div>
                  <p className="font-mono-tabular text-xs font-semibold text-amber-300">
                    {selectedRequest.requestId}
                  </p>
                  <h2
                    id="detail-modal-title"
                    className="font-display mt-0.5 text-2xl font-bold text-white uppercase"
                  >
                    Submission Details
                  </h2>
                </div>
                <button
                  type="button"
                  aria-label="Close submission details"
                  onClick={() => setSelectedRequest(null)}
                  className="flex h-9 w-9 items-center justify-center rounded-md border border-white/12 bg-white/[0.04] text-zinc-300 hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <dl className="mt-5 grid grid-cols-1 gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-zinc-500 uppercase">Free Fire UID</dt>
                  <dd className="font-mono-tabular mt-0.5 font-semibold text-white">
                    {selectedRequest.uid}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500 uppercase">Current Status</dt>
                  <dd className="mt-1">
                    <StatusBadge status={selectedRequest.status} />
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500 uppercase">Player Nickname</dt>
                  <dd className="mt-0.5 text-zinc-200">{selectedRequest.nickname || '—'}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500 uppercase">Region</dt>
                  <dd className="mt-0.5 text-zinc-200">{selectedRequest.region}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-zinc-500 uppercase">Account Issue</dt>
                  <dd className="mt-0.5 text-zinc-200">{selectedRequest.issueType}</dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500 uppercase">Submitted At</dt>
                  <dd className="font-mono-tabular mt-0.5 text-xs text-zinc-300">
                    {formatDateTime(selectedRequest.createdAt)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-zinc-500 uppercase">Last Updated</dt>
                  <dd className="font-mono-tabular mt-0.5 text-xs text-zinc-300">
                    {formatDateTime(selectedRequest.updatedAt)}
                  </dd>
                </div>
                {selectedRequest.details && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-zinc-500 uppercase">Player Appeal Context</dt>
                    <dd className="mt-1 rounded-lg border border-white/[0.08] bg-[#090a0e] p-3 text-xs leading-relaxed text-zinc-300">
                      {selectedRequest.details}
                    </dd>
                  </div>
                )}
              </dl>

              <form
                onSubmit={handleSaveStatusUpdate}
                className="mt-6 space-y-4 border-t border-white/[0.08] pt-5"
              >
                <div>
                  <label
                    htmlFor="modal-status-select"
                    className="mb-1.5 block text-xs font-semibold text-zinc-300 uppercase"
                  >
                    Update Request Status
                  </label>
                  <select
                    id="modal-status-select"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value as RequestStatus)}
                    className="w-full rounded-lg border border-white/15 bg-[#090a0e] px-3.5 py-2.5 text-sm text-white focus:border-amber-400 focus:outline-none"
                  >
                    {REQUEST_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="modal-admin-note"
                    className="mb-1.5 block text-xs font-semibold text-zinc-300 uppercase"
                  >
                    Administrator Review Note (Visible on Tracker)
                  </label>
                  <textarea
                    id="modal-admin-note"
                    rows={3}
                    maxLength={500}
                    value={editAdminNote}
                    onChange={(e) => setEditAdminNote(e.target.value)}
                    placeholder="Enter review notes or decision explanation..."
                    className="w-full resize-none rounded-lg border border-white/15 bg-[#090a0e] px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 focus:border-amber-400 focus:outline-none"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => handleConfirmDelete(selectedRequest.requestId)}
                    className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-red-500/35 bg-red-500/10 px-4 text-xs font-semibold text-red-200 transition-colors hover:bg-red-500/20"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Delete Request</span>
                  </button>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedRequest(null)}
                      className="min-h-[42px] rounded-lg border border-white/12 bg-white/[0.03] px-4 text-xs font-semibold text-zinc-300 hover:bg-white/[0.08]"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={savingUpdate}
                      className="cta-glow min-h-[42px] rounded-lg bg-gradient-to-r from-red-700 via-red-600 to-amber-600 px-5 text-xs font-bold text-white transition-all hover:brightness-110 disabled:opacity-60"
                    >
                      {savingUpdate ? 'Saving...' : 'Save Changes'}
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>,
          document.body,
        )}
    </section>
  );
}
