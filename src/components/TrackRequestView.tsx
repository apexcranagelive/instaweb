import {
  AlertCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  Shield,
  XCircle,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import type { UnbanRequest } from '../types/unban.ts';
import { formatDateTime, normalizeRequestId } from '../utils/validation.ts';
import { StatusBadge } from './StatusBadge.tsx';

interface TrackRequestViewProps {
  initialRequestId?: string;
  recentRequestIds: string[];
  onStartNewRequest: () => void;
}

export function TrackRequestView({
  initialRequestId = '',
  recentRequestIds,
  onStartNewRequest,
}: TrackRequestViewProps) {
  const [queryId, setQueryId] = useState(initialRequestId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [record, setRecord] = useState<UnbanRequest | null>(null);
  const [hasSearched, setHasSearched] = useState(false);

  const performLookup = useCallback(async (rawId: string) => {
    const cleaned = normalizeRequestId(rawId);
    if (!cleaned) {
      setError('Please enter a Request ID (for example, FFU-2026-K9M4P2).');
      setRecord(null);
      setHasSearched(false);
      return;
    }

    setQueryId(cleaned);
    setLoading(true);
    setError(null);
    setHasSearched(true);

    try {
      const response = await fetch(`/api/requests/${encodeURIComponent(cleaned)}`);
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        setRecord(null);
        setError(data.error || 'No request found with that Request ID.');
        return;
      }
      setRecord(data.request as UnbanRequest);
    } catch {
      setRecord(null);
      setError('Unable to reach the tracking server. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialRequestId) {
      performLookup(initialRequestId);
    }
  }, [initialRequestId, performLookup]);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    performLookup(queryId);
  };

  const timelineSteps = record
    ? [
        {
          label: 'Request Submitted',
          done: true,
          active: record.status === 'Pending',
        },
        {
          label: 'Under Review',
          done:
            record.status === 'Under Review' ||
            record.status === 'Approved' ||
            record.status === 'Rejected',
          active: record.status === 'Under Review',
        },
        {
          label:
            record.status === 'Approved'
              ? 'Approved'
              : record.status === 'Rejected'
                ? 'Rejected'
                : 'Decision Recorded',
          done: record.status === 'Approved' || record.status === 'Rejected',
          active: record.status === 'Approved' || record.status === 'Rejected',
          rejected: record.status === 'Rejected',
        },
      ]
    : [];

  return (
    <section
      aria-labelledby="track-heading"
      className="mx-auto max-w-[960px] px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="mb-8">
        <h1
          id="track-heading"
          className="font-display text-4xl font-bold tracking-wide text-white uppercase sm:text-5xl"
        >
          Track Your Unban Request
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-zinc-400 sm:text-base">
          Enter the unique Request ID issued after submission to view your live portal review
          status. Only authorized portal administrators can update request statuses.
        </p>
      </div>

      {/* Search Bar */}
      <div className="glass-surface glass-gold-edge rounded-xl p-5 sm:p-6">
        <form onSubmit={handleSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <label htmlFor="track-request-id" className="sr-only">
              Request ID
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-zinc-500"
              aria-hidden="true"
            />
            <input
              id="track-request-id"
              type="text"
              value={queryId}
              onChange={(e) => setQueryId(e.target.value)}
              placeholder="Enter Request ID (e.g. FFU-2026-K9M4P2)"
              className="font-mono-tabular min-h-[46px] w-full rounded-lg border border-white/12 bg-[#090a0e] pr-4 pl-10 text-sm text-white uppercase placeholder-zinc-500 transition-colors focus:border-amber-400/70 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="cta-glow inline-flex min-h-[46px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-gradient-to-r from-red-700 via-red-600 to-amber-600 px-6 text-sm font-bold text-white transition-all hover:brightness-110 disabled:opacity-60"
          >
            <span>{loading ? 'Searching...' : 'Check Status'}</span>
          </button>
        </form>

        {/* Recent session IDs or sample demo ID helper */}
        <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-zinc-400">
          <span>
            {recentRequestIds.length > 0 ? 'Your recent submissions:' : 'Example Request IDs to preview:'}
          </span>
          {(recentRequestIds.length > 0
            ? recentRequestIds.slice(0, 3)
            : ['FFU-2026-K9M4P2', 'FFU-2026-R7X3V8']
          ).map((sampleId) => (
            <button
              key={sampleId}
              type="button"
              onClick={() => performLookup(sampleId)}
              className="font-mono-tabular rounded border border-white/10 bg-white/[0.03] px-2.5 py-1 text-xs text-amber-300 transition-colors hover:border-amber-400/50 hover:bg-amber-500/10"
            >
              {sampleId}
            </button>
          ))}
        </div>
      </div>

      {/* Error State */}
      {error && (
        <motion.div
          role="alert"
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mt-6 flex items-start gap-3 rounded-xl border border-red-500/35 bg-red-950/35 p-5 text-sm text-red-200"
        >
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-400" aria-hidden="true" />
          <div>
            <p className="font-semibold text-red-100">{error}</p>
            <p className="mt-1 text-xs text-red-300/80">
              Double-check your Request ID format (FFU-YYYY-XXXXXX) or submit a new unban request.
            </p>
          </div>
        </motion.div>
      )}

      {/* Found Record Card */}
      {record && (
        <motion.article
          data-testid="tracked-request-card"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="glass-surface glass-gold-edge mt-6 overflow-hidden rounded-xl"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] bg-white/[0.02] px-6 py-5">
            <div>
              <p className="text-xs font-medium text-zinc-400 uppercase">Request Reference</p>
              <p className="font-mono-tabular mt-0.5 text-2xl font-bold text-amber-300">
                {record.requestId}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <StatusBadge status={record.status} size="md" />
              <button
                type="button"
                onClick={() => performLookup(record.requestId)}
                aria-label="Refresh request status"
                className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/12 bg-white/[0.03] text-zinc-300 transition-colors hover:border-amber-400/50 hover:text-white"
              >
                <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              </button>
            </div>
          </div>

          {/* 3-Step Visual Review Timeline */}
          <div className="border-b border-white/[0.08] px-6 py-6">
            <ol className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {timelineSteps.map((step, index) => (
                <li
                  key={step.label}
                  className={`flex items-center gap-3 rounded-lg border p-3.5 ${
                    step.rejected
                      ? 'border-red-500/40 bg-red-500/10 text-red-200'
                      : step.done
                        ? 'border-amber-500/35 bg-amber-500/[0.08] text-amber-100'
                        : 'border-white/[0.06] bg-white/[0.02] text-zinc-500'
                  }`}
                >
                  {step.rejected ? (
                    <XCircle className="h-5 w-5 shrink-0 text-red-400" aria-hidden="true" />
                  ) : step.done ? (
                    <CheckCircle2 className="h-5 w-5 shrink-0 text-amber-400" aria-hidden="true" />
                  ) : (
                    <Clock className="h-5 w-5 shrink-0 text-zinc-600" aria-hidden="true" />
                  )}
                  <div>
                    <p className="text-[11px] font-medium text-zinc-400 uppercase">
                      Stage 0{index + 1}
                    </p>
                    <p className="text-sm font-semibold">{step.label}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>

          {/* Detailed Request Data */}
          <dl className="grid grid-cols-1 gap-x-8 gap-y-5 px-6 py-6 sm:grid-cols-2">
            <div>
              <dt className="text-xs font-medium text-zinc-500 uppercase">Free Fire UID</dt>
              <dd className="font-mono-tabular mt-1 text-base font-semibold text-white">
                {record.uid}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-zinc-500 uppercase">Player Nickname</dt>
              <dd className="mt-1 text-sm text-zinc-200">{record.nickname || 'Not provided'}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-zinc-500 uppercase">Server Region</dt>
              <dd className="mt-1 text-sm text-zinc-200">{record.region}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-zinc-500 uppercase">Account Issue</dt>
              <dd className="mt-1 text-sm text-zinc-200">{record.issueType}</dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-zinc-500 uppercase">Submitted On</dt>
              <dd className="font-mono-tabular mt-1 text-sm text-zinc-300">
                {formatDateTime(record.createdAt)}
              </dd>
            </div>
            <div>
              <dt className="text-xs font-medium text-zinc-500 uppercase">Last Updated</dt>
              <dd className="font-mono-tabular mt-1 text-sm text-zinc-300">
                {formatDateTime(record.updatedAt)}
              </dd>
            </div>

            {record.details && (
              <div className="sm:col-span-2">
                <dt className="text-xs font-medium text-zinc-500 uppercase">Submitted Appeal Context</dt>
                <dd className="mt-1.5 rounded-lg border border-white/[0.07] bg-[#090a0e] p-3.5 text-sm leading-relaxed text-zinc-300">
                  {record.details}
                </dd>
              </div>
            )}

            <div className="sm:col-span-2">
              <dt className="text-xs font-medium text-zinc-500 uppercase">Administrator Review Note</dt>
              <dd className="mt-1.5 rounded-lg border border-amber-500/20 bg-amber-500/[0.05] p-3.5 text-sm leading-relaxed text-zinc-200">
                {record.adminNote
                  ? record.adminNote
                  : 'Your request is queued for administrator review. Any status notes recorded by our portal team will appear here.'}
              </dd>
            </div>
          </dl>
        </motion.article>
      )}

      {/* Initial Empty State */}
      {!hasSearched && !record && !error && (
        <div className="mt-8 rounded-xl border border-white/[0.07] bg-white/[0.02] p-8 text-center">
          <Shield className="mx-auto h-10 w-10 text-amber-400/70" aria-hidden="true" />
          <h2 className="font-display mt-3 text-2xl font-bold text-white uppercase">
            Need a Request ID?
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-zinc-400">
            Submit your Free Fire UID through our intake form first to receive a unique Request ID
            for tracking.
          </p>
          <button
            type="button"
            onClick={onStartNewRequest}
            className="mt-5 inline-flex min-h-[42px] items-center justify-center rounded-lg border border-amber-400/40 bg-amber-500/10 px-5 text-sm font-semibold text-amber-200 transition-colors hover:bg-amber-500/20"
          >
            Submit New Unban Request
          </button>
        </div>
      )}
    </section>
  );
}
