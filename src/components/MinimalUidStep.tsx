import { motion } from 'motion/react';
import { useState, type FormEvent } from 'react';
import { validateUid } from '../utils/validation.ts';

interface MinimalUidStepProps {
  onSubmitUid: (uid: string) => Promise<void>;
}

export function MinimalUidStep({ onSubmitUid }: MinimalUidStepProps) {
  const [uid, setUid] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    const check = validateUid(uid);
    if (!check.valid) {
      setError(check.error || 'Enter a valid numeric Free Fire UID.');
      return;
    }

    setSubmitting(true);
    try {
      await onSubmitUid(check.cleaned);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit UID. Try again.');
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      key="uid-step"
      data-testid="uid-step"
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.94, filter: 'blur(6px)' }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="relative z-10 flex min-h-screen w-full items-center justify-center px-5"
    >
      {/* Subtle atmospheric red + white radial halo behind the center console */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(220,38,38,0.22)_0%,rgba(255,255,255,0.04)_42%,transparent_72%)] blur-2xl sm:h-[480px] sm:w-[480px]"
      />

      <form
        onSubmit={handleSubmit}
        noValidate
        className="relative w-full max-w-[440px]"
      >
        {/* Minimalist neon corner brackets */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-4 -left-4 h-5 w-5 border-t-2 border-l-2 border-red-500/80"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-4 -right-4 h-5 w-5 border-t-2 border-r-2 border-white/60"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-4 -left-4 h-5 w-5 border-b-2 border-l-2 border-white/60"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-4 -right-4 h-5 w-5 border-b-2 border-r-2 border-red-500/80"
        />

        <div className="flex flex-col gap-4 rounded-xl border border-white/15 bg-black/85 p-6 shadow-[0_0_60px_-12px_rgba(220,38,38,0.35)] backdrop-blur-md sm:p-7">
          <label htmlFor="uid-input" className="sr-only">
            Enter Free Fire UID
          </label>
          <input
            id="uid-input"
            name="uid"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            autoFocus
            placeholder="Enter Free Fire UID"
            value={uid}
            onChange={(e) => {
              setUid(e.target.value);
              if (error) setError(null);
            }}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'uid-error' : undefined}
            className={`font-mono-tabular neon-input-glow min-h-[56px] w-full rounded-lg border bg-[#060608] px-4 text-center text-lg tracking-widest text-white placeholder-zinc-500 transition-all duration-150 focus:outline-none ${
              error ? 'border-red-500' : 'border-white/20 hover:border-white/35 focus:border-red-500'
            }`}
          />

          {error && (
            <p
              id="uid-error"
              role="alert"
              className="text-center font-mono-tabular text-xs font-medium tracking-wide text-red-400"
            >
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="neon-red-button min-h-[54px] w-full cursor-pointer rounded-lg border border-red-400/60 bg-gradient-to-r from-red-700 via-red-600 to-red-700 px-6 font-display text-xl font-bold tracking-[0.22em] text-white uppercase transition-all duration-150 hover:brightness-110 active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? '...' : 'SUBMIT'}
          </button>
        </div>
      </form>
    </motion.div>
  );
}
