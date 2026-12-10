import { ArrowRight, Check, CheckCircle2, Copy, PlusCircle } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import type { UnbanRequest } from '../types/unban.ts';
import { formatDateTime } from '../utils/validation.ts';
import { StatusBadge } from './StatusBadge.tsx';

interface ResultViewProps {
  request: UnbanRequest;
  onTrackRequest: (requestId: string) => void;
  onSubmitAnother: () => void;
}

export function ResultView({
  request,
  onTrackRequest,
  onSubmitAnother,
}: ResultViewProps) {
  const [copied, setCopied] = useState(false);

  const handleCopyId = async () => {
    try {
      await navigator.clipboard.writeText(request.requestId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <section
      aria-labelledby="result-heading"
      data-testid="result-screen"
      className="mx-auto max-w-[780px] px-4 py-12 sm:px-6 sm:py-16"
    >
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="glass-surface glass-gold-edge relative overflow-hidden rounded-2xl p-6 sm:p-10"
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-emerald-500 via-amber-400 to-red-600"
        />

        <div className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-emerald-500/40 bg-emerald-500/15 text-emerald-400">
            <CheckCircle2 className="h-7 w-7" aria-hidden="true" />
          </div>

          <h1
            id="result-heading"
            className="font-display text-3xl font-bold tracking-wide text-white uppercase sm:text-4xl"
          >
            Request Submitted Successfully
          </h1>
          <p className="mt-2 max-w-lg text-sm text-zinc-400">
            Save your unique Request ID below. Use it anytime on the Track Request page to check
            status updates recorded by our portal administrators.
          </p>
        </div>

        {/* Highlighted Unique Request ID */}
        <div className="mt-7 flex flex-col items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-[#090a0e] px-5 py-4 sm:flex-row">
          <div>
            <p className="text-xs font-medium tracking-wider text-zinc-400 uppercase">
              Unique Request ID
            </p>
            <p
              data-testid="result-request-id"
              className="font-mono-tabular mt-1 text-2xl font-bold tracking-wider text-amber-300"
            >
              {request.requestId}
            </p>
          </div>
          <button
            type="button"
            onClick={handleCopyId}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-semibold text-zinc-100 transition-colors hover:border-amber-400/50 hover:bg-amber-500/10"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                <span>Copied ID</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-amber-300" aria-hidden="true" />
                <span>Copy Request ID</span>
              </>
            )}
          </button>
        </div>

        {/* Structured Details List */}
        <dl className="mt-6 grid grid-cols-1 gap-y-4 divide-y divide-white/[0.06] border-t border-white/[0.08] pt-5 sm:grid-cols-2 sm:gap-x-8 sm:divide-y-0">
          <div>
            <dt className="text-xs font-medium text-zinc-500 uppercase">Submitted UID</dt>
            <dd className="font-mono-tabular mt-1 text-base font-semibold text-white">
              {request.uid}
            </dd>
          </div>

          <div>
            <dt className="text-xs font-medium text-zinc-500 uppercase">Current Request Status</dt>
            <dd className="mt-1.5">
              <StatusBadge status={request.status} size="md" />
            </dd>
          </div>

          <div className="pt-3 sm:pt-0">
            <dt className="text-xs font-medium text-zinc-500 uppercase">Submission Date & Time</dt>
            <dd className="font-mono-tabular mt-1 text-sm text-zinc-200">
              {formatDateTime(request.createdAt)}
            </dd>
          </div>

          <div className="pt-3 sm:pt-0">
            <dt className="text-xs font-medium text-zinc-500 uppercase">Region & Issue</dt>
            <dd className="mt-1 text-sm text-zinc-200">
              {request.region} <span aria-hidden="true">·</span> {request.issueType}
            </dd>
          </div>

          {request.nickname && (
            <div className="pt-3 sm:pt-0">
              <dt className="text-xs font-medium text-zinc-500 uppercase">Player Nickname</dt>
              <dd className="mt-1 text-sm text-zinc-200">{request.nickname}</dd>
            </div>
          )}
        </dl>

        {/* Actions */}
        <div className="mt-8 flex flex-col gap-3 border-t border-white/[0.08] pt-6 sm:flex-row">
          <button
            type="button"
            onClick={() => onTrackRequest(request.requestId)}
            className="cta-glow flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-red-700 via-red-600 to-amber-600 px-5 py-3 text-sm font-bold text-white transition-all hover:brightness-110"
          >
            <span>Track Request</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onSubmitAnother}
            className="flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/[0.03] px-5 py-3 text-sm font-semibold text-zinc-200 transition-colors hover:bg-white/[0.08]"
          >
            <PlusCircle className="h-4 w-4" aria-hidden="true" />
            <span>Submit Another Request</span>
          </button>
        </div>
      </motion.div>
    </section>
  );
}
