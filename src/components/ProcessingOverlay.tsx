import { CheckCircle2, Loader2, ShieldCheck } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { UnbanRequest } from '../types/unban.ts';

interface ProcessingOverlayProps {
  request: UnbanRequest;
  onComplete: () => void;
}

const PROCESSING_STAGES = [
  'Validating UID',
  'Checking submitted information',
  'Creating request',
  'Saving request status',
] as const;

export function ProcessingOverlay({ request, onComplete }: ProcessingOverlayProps) {
  const [progress, setProgress] = useState(0);
  const [crestLoaded, setCrestLoaded] = useState(true);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const totalDurationMs = prefersReduced ? 1200 : 3400;
    const startTime = performance.now();
    let frameId = 0;
    let completionTimer = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const ratio = Math.min(1, elapsed / totalDurationMs);
      // Smooth ease-out curve for realistic scanning progression
      const eased = 1 - Math.pow(1 - ratio, 2.1);
      const pct = Math.min(100, Math.round(eased * 100));
      setProgress(pct);

      if (ratio < 1) {
        frameId = window.requestAnimationFrame(tick);
      } else {
        completionTimer = window.setTimeout(() => {
          onComplete();
        }, 320);
      }
    };

    frameId = window.requestAnimationFrame(tick);

    return () => {
      if (frameId) window.cancelAnimationFrame(frameId);
      if (completionTimer) window.clearTimeout(completionTimer);
    };
  }, [onComplete]);

  const activeStageIndex =
    progress < 26 ? 0 : progress < 55 ? 1 : progress < 84 ? 2 : 3;

  return (
    <section
      aria-labelledby="processing-heading"
      aria-live="polite"
      data-testid="processing-screen"
      className="mx-auto flex min-h-[74vh] max-w-[820px] flex-col items-center justify-center px-4 py-12 sm:px-6"
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="glass-surface glass-gold-edge relative w-full overflow-hidden rounded-2xl p-6 sm:p-10"
      >
        {/* Top laser beam */}
        <div
          aria-hidden="true"
          className="animate-scan-beam pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-transparent via-red-500/15 to-transparent"
        />

        <div className="relative z-10 flex flex-col items-center text-center">
          {/* Rotating Gaming Hologram */}
          <div className="relative mb-7 flex h-44 w-44 items-center justify-center sm:h-52 sm:w-52">
            {/* Outer rotating golden dashed ring */}
            <svg
              viewBox="0 0 220 220"
              aria-hidden="true"
              className="animate-holo-spin absolute inset-0 h-full w-full"
            >
              <circle
                cx="110"
                cy="110"
                r="102"
                fill="none"
                stroke="rgba(245, 183, 59, 0.45)"
                strokeWidth="1.5"
                strokeDasharray="18 10 4 10"
              />
              <circle
                cx="110"
                cy="110"
                r="92"
                fill="none"
                stroke="rgba(220, 38, 38, 0.35)"
                strokeWidth="1"
              />
            </svg>

            {/* Inner counter-rotating crimson tactical arc */}
            <svg
              viewBox="0 0 180 180"
              aria-hidden="true"
              className="animate-holo-spin-reverse absolute h-[82%] w-[82%]"
            >
              <circle
                cx="90"
                cy="90"
                r="82"
                fill="none"
                stroke="rgba(239, 68, 68, 0.72)"
                strokeWidth="2.2"
                strokeDasharray="48 36 16 36"
              />
              <polygon
                points="90,14 156,52 156,128 90,166 24,128 24,52"
                fill="none"
                stroke="rgba(245, 183, 59, 0.35)"
                strokeWidth="1.2"
              />
            </svg>

            {/* Central Holographic Crest */}
            <div className="relative flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border border-amber-400/40 bg-[#0a0a0f] shadow-[0_0_32px_rgba(220,38,38,0.4)] sm:h-28 sm:w-28">
              {crestLoaded ? (
                <img
                  src="/src/assets/images/hologram_shield_crest_1796909170159.jpg"
                  alt="Tactical Shield Hologram Emblem"
                  referrerPolicy="no-referrer"
                  onError={() => setCrestLoaded(false)}
                  className="h-full w-full object-cover opacity-90 mix-blend-lighten"
                />
              ) : (
                <ShieldCheck className="h-12 w-12 text-amber-400" aria-hidden="true" />
              )}
            </div>
          </div>

          <h1
            id="processing-heading"
            className="font-display text-3xl font-bold tracking-wide text-white uppercase sm:text-4xl"
          >
            Processing Your Unban Request
          </h1>
          <p className="mt-2 font-mono-tabular text-sm text-zinc-400">
            UID {request.uid} <span aria-hidden="true">·</span> {request.region}
          </p>

          {/* Animated Progress Percentage & Bar */}
          <div className="mt-7 w-full max-w-md">
            <div className="mb-2 flex items-baseline justify-between">
              <span className="text-xs font-medium tracking-wider text-zinc-400 uppercase">
                Portal Intake Progress
              </span>
              <span
                data-testid="processing-percentage"
                className="font-mono-tabular text-2xl font-semibold text-amber-300"
              >
                {progress}%
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-red-700 via-red-500 to-amber-400 transition-[width] duration-100 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          {/* 4 Processing Stages */}
          <ol className="mt-8 grid w-full max-w-lg grid-cols-1 gap-2.5 text-left sm:grid-cols-2">
            {PROCESSING_STAGES.map((stage, index) => {
              const isCompleted = index < activeStageIndex || progress === 100;
              const isCurrent = index === activeStageIndex && progress < 100;

              return (
                <li
                  key={stage}
                  className={`flex items-center gap-3 rounded-lg border px-3.5 py-3 text-sm transition-colors ${
                    isCompleted
                      ? 'border-emerald-500/30 bg-emerald-500/[0.07] text-emerald-200'
                      : isCurrent
                        ? 'border-amber-400/45 bg-amber-500/[0.08] text-amber-100'
                        : 'border-white/[0.06] bg-white/[0.02] text-zinc-500'
                  }`}
                >
                  {isCompleted ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                  ) : isCurrent ? (
                    <Loader2 className="h-4 w-4 shrink-0 animate-spin text-amber-400" aria-hidden="true" />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-zinc-600 text-[10px] font-mono-tabular text-zinc-500"
                    >
                      {index + 1}
                    </span>
                  )}
                  <span className="font-medium">{stage}</span>
                </li>
              );
            })}
          </ol>

          <p className="mt-7 max-w-lg text-xs leading-relaxed text-zinc-500">
            Notice: This intake scan verifies your submission format and registers your ticket in
            our website portal only. It does not represent a Garena account review or unban decision.
          </p>
        </div>
      </motion.div>
    </section>
  );
}
