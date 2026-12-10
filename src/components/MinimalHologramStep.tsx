import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import {
  ANIMATION_DURATION_MS,
  TIMELINE_STAGES,
  generateHexRow,
  generateTerminalLine,
  getProgressPercent,
  getTimelineStage,
} from '../utils/timeline.ts';

interface MinimalHologramStepProps {
  uid: string;
  onComplete: () => void;
}

function resolveDurationMs(): number {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    const override = Number(params.get('simMs'));
    if (Number.isFinite(override) && override >= 1000 && override <= 60_000) {
      return override;
    }
  }
  return ANIMATION_DURATION_MS;
}

export function MinimalHologramStep({ uid, onComplete }: MinimalHologramStepProps) {
  const totalDurationMs = useMemo(() => resolveDurationMs(), []);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [streamTick, setStreamTick] = useState(0);
  const [typedChars, setTypedChars] = useState(0);

  const currentStage = getTimelineStage(elapsedMs, totalDurationMs);
  const progress = getProgressPercent(elapsedMs, totalDurationMs);

  // Exact 60-second monotonic clock using lightweight 150ms UI ticks + exact completion timer
  useEffect(() => {
    const start = Date.now();
    let completed = false;

    const finish = () => {
      if (completed) return;
      completed = true;
      setElapsedMs(totalDurationMs);
      onComplete();
    };

    const completionTimer = window.setTimeout(finish, totalDurationMs);

    const uiInterval = window.setInterval(() => {
      const delta = Date.now() - start;
      setStreamTick((prev) => prev + 1);
      if (delta >= totalDurationMs) {
        window.clearInterval(uiInterval);
        finish();
      } else {
        setElapsedMs(delta);
      }
    }, 150);

    return () => {
      window.clearTimeout(completionTimer);
      window.clearInterval(uiInterval);
    };
  }, [onComplete, totalDurationMs]);

  // Smooth character-by-character typing animation whenever timeline stage changes
  useEffect(() => {
    setTypedChars(0);
    const fullLength = currentStage.label.length;
    const typingInterval = window.setInterval(() => {
      setTypedChars((prev) => {
        if (prev >= fullLength) {
          window.clearInterval(typingInterval);
          return fullLength;
        }
        return prev + 1;
      });
    }, 34);

    return () => window.clearInterval(typingInterval);
  }, [currentStage.label]);

  const typedStageLabel = currentStage.label.slice(0, typedChars);

  const bgLeftCode = useMemo(
    () =>
      Array.from({ length: 24 }, (_, idx) =>
        generateTerminalLine(uid, streamTick + idx, currentStage.index),
      ),
    [uid, streamTick, currentStage.index],
  );

  const bgRightHex = useMemo(
    () => Array.from({ length: 24 }, (_, idx) => generateHexRow(streamTick + idx * 3 + 11)),
    [streamTick],
  );

  const terminalLogs = useMemo(
    () =>
      Array.from({ length: 9 }, (_, idx) =>
        generateTerminalLine(uid, streamTick + idx + 100, currentStage.index),
      ),
    [uid, streamTick, currentStage.index],
  );

  const remainingSec = Math.max(0, Math.ceil((totalDurationMs - elapsedMs) / 1000));
  const formattedRemaining = `00:${String(remainingSec).padStart(2, '0')}`;

  return (
    <motion.div
      key="animation-step"
      data-testid="animation-step"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, scale: 1.02 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="fixed inset-0 z-20 flex items-center justify-center overflow-hidden bg-black px-3 py-4 sm:px-6"
    >
      {/* Subtle CRT Grid + Digital Scan Texture */}
      <div
        aria-hidden="true"
        className="crt-scanlines pointer-events-none absolute inset-0 opacity-35"
      />

      {/* Full-Screen Continuously Scrolling Code & Hex Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 grid grid-cols-1 gap-6 overflow-hidden p-4 opacity-65 select-none lg:grid-cols-12 lg:p-6"
      >
        <div className="flex flex-col justify-between font-mono-tabular text-[11px] leading-5 lg:col-span-8">
          {bgLeftCode.map((line) => (
            <div
              key={line.id}
              className={`truncate ${
                line.tone === 'red'
                  ? 'text-red-500/85'
                  : line.tone === 'white'
                    ? 'text-emerald-200/80'
                    : 'text-emerald-400/90'
              }`}
            >
              <span>{line.prefix}</span> <span>{line.content}</span>
            </div>
          ))}
        </div>

        <div className="hidden flex-col justify-between text-right font-mono-tabular text-[11px] leading-5 text-emerald-400/80 lg:col-span-4 lg:flex">
          {bgRightHex.map((hex, i) => (
            <div key={`${streamTick}-${i}`} className="truncate">
              {hex}
            </div>
          ))}
        </div>
      </div>

      {/* Focused Center Vignette for High-Contrast Terminal Window */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,0,0,0.42)_0%,rgba(0,0,0,0.62)_85%)]"
      />

      {/* Full-Viewport Red & Green Laser Scanning Beams */}
      <div
        aria-hidden="true"
        className="animate-scan-red pointer-events-none absolute inset-x-0 top-0 h-[3px] bg-red-500 shadow-[0_0_24px_5px_rgba(239,68,68,0.85)]"
      />
      <div
        aria-hidden="true"
        className="animate-scan-green pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-emerald-400 shadow-[0_0_24px_5px_rgba(52,211,153,0.9)]"
      />

      {/* Glowing Futuristic Hacker Terminal Window */}
      <div className="relative z-10 w-full max-w-[760px] overflow-hidden rounded-xl border border-emerald-400/45 bg-black/90 shadow-[0_0_70px_-10px_rgba(16,185,129,0.4),0_0_40px_-12px_rgba(239,68,68,0.35)] backdrop-blur-md">
        {/* Top Glowing Neon Bar */}
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-gradient-to-r from-emerald-400 via-red-500 to-emerald-400"
        />

        {/* Minimal Terminal Header Strip */}
        <div className="flex items-center justify-between border-b border-emerald-500/20 bg-emerald-950/20 px-4 py-2.5 font-mono-tabular text-xs">
          <div className="flex items-center gap-3">
            <span className="font-semibold tracking-wider text-emerald-400">
              UID::{uid}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span data-testid="countdown-timer" className="text-red-400">
              {formattedRemaining}
            </span>
            <span
              data-testid="progress-percentage"
              className="text-base font-bold text-white"
            >
              {progress}%
            </span>
          </div>
        </div>

        {/* Center Scanner + Active Typing Stage + Progress Bar */}
        <div className="grid grid-cols-1 items-center gap-6 border-b border-emerald-500/15 p-5 sm:grid-cols-12 sm:p-6">
          {/* Rotating Digital Hologram Scanner */}
          <div className="flex justify-center sm:col-span-4">
            <div className="relative flex h-36 w-36 items-center justify-center sm:h-40 sm:w-40">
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
                  stroke="rgba(52, 211, 153, 0.8)"
                  strokeWidth="1.8"
                  strokeDasharray="20 8 5 8"
                />
                <circle
                  cx="110"
                  cy="110"
                  r="88"
                  fill="none"
                  stroke="rgba(239, 68, 68, 0.7)"
                  strokeWidth="1.4"
                  strokeDasharray="36 20"
                />
              </svg>

              <svg
                viewBox="0 0 180 180"
                aria-hidden="true"
                className="animate-holo-spin-reverse absolute h-[74%] w-[74%]"
              >
                <polygon
                  points="90,14 156,52 156,128 90,166 24,128 24,52"
                  fill="none"
                  stroke="rgba(255, 255, 255, 0.65)"
                  strokeWidth="1.2"
                />
                <circle
                  cx="90"
                  cy="90"
                  r="58"
                  fill="none"
                  stroke="rgba(52, 211, 153, 0.55)"
                  strokeWidth="1"
                  strokeDasharray="6 6"
                />
              </svg>

              <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-red-500/60 bg-black/95 shadow-[0_0_32px_rgba(239,68,68,0.45)]">
                <span className="font-mono-tabular neon-white-text text-2xl font-bold text-white">
                  {progress}%
                </span>
              </div>
            </div>
          </div>

          {/* Typing Active Timeline Stage + 5-Stage Indicators + Neon Bar */}
          <div className="sm:col-span-8">
            <div className="min-h-[36px] font-mono-tabular text-lg font-bold tracking-wide text-emerald-300 sm:text-xl">
              <span data-testid="active-stage-label">{typedStageLabel}</span>
              <span
                aria-hidden="true"
                className="animate-terminal-cursor ml-1 inline-block h-5 w-2.5 translate-y-0.5 bg-red-500"
              />
            </div>

            {/* Neon Progress Bar */}
            <div
              role="progressbar"
              aria-label="Processing Progress"
              aria-valuenow={progress}
              aria-valuemin={0}
              aria-valuemax={100}
              className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-white/10"
            >
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-400 via-red-500 to-white shadow-[0_0_18px_rgba(52,211,153,0.9)] transition-[width] duration-100 ease-linear"
                style={{ width: `${progress}%` }}
              />
            </div>

            {/* 5-Stage Timeline Tracker */}
            <ol className="mt-5 grid grid-cols-1 gap-1.5 font-mono-tabular text-[11px] sm:text-xs">
              {TIMELINE_STAGES.map((stage) => {
                const isDone = stage.index < currentStage.index || progress === 100;
                const isActive = stage.index === currentStage.index && progress < 100;
                return (
                  <li
                    key={stage.label}
                    className={`flex items-center justify-between rounded border px-2.5 py-1.5 transition-colors ${
                      isActive
                        ? 'border-red-500/60 bg-red-950/35 text-white'
                        : isDone
                          ? 'border-emerald-500/35 bg-emerald-950/25 text-emerald-300'
                          : 'border-white/[0.06] bg-white/[0.02] text-zinc-500'
                    }`}
                  >
                    <span className="truncate">
                      {isDone ? '[OK] ' : isActive ? '[>>] ' : '[..] '}
                      {stage.label}
                    </span>
                    <span className="ml-2 shrink-0 text-[10px] opacity-75">
                      {stage.startSec}–{stage.endSec}s
                    </span>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>

        {/* Live Scrolling Code + Hex Console Window */}
        <div className="relative h-44 overflow-hidden bg-[#020503] px-4 py-3 font-mono-tabular text-[11px] leading-5 sm:h-48 sm:text-xs">
          <div className="space-y-1">
            {terminalLogs.map((log) => (
              <div
                key={log.id}
                className={`truncate ${
                  log.tone === 'red'
                    ? 'text-red-400'
                    : log.tone === 'white'
                      ? 'text-zinc-200'
                      : 'text-emerald-400'
                }`}
              >
                <span className="opacity-70">{log.prefix}</span> {log.content}
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  );
}
