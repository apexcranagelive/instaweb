import { motion } from 'motion/react';

interface MinimalFinalStepProps {
  uid: string;
}

export function MinimalFinalStep({ uid }: MinimalFinalStepProps) {
  return (
    <motion.div
      key="final-step"
      data-testid="final-step"
      initial={{ opacity: 0, scale: 0.94 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      className="relative z-10 flex min-h-screen w-full flex-col items-center justify-center px-6 text-center"
    >
      {/* Subtle neon red/white aura behind final display */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-[380px] w-[380px] rounded-full bg-[radial-gradient(circle,rgba(239,68,68,0.22)_0%,rgba(255,255,255,0.05)_42%,transparent_72%)] blur-2xl sm:h-[520px] sm:w-[520px]"
      />

      <div className="relative flex flex-col items-center">
        {/* Checkmark Symbol */}
        <motion.div
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
          className="neon-check-ring mb-7 flex h-24 w-24 items-center justify-center rounded-full border-2 border-white/80 bg-black/80 text-5xl font-bold text-white sm:h-28 sm:w-28 sm:text-6xl"
        >
          ✓
        </motion.div>

        {/* Main Result Title */}
        <h1
          className="font-display neon-white-text font-extrabold tracking-[0.08em] text-white uppercase"
          style={{
            fontSize: 'clamp(2.4rem, 6vw, 4.75rem)',
            lineHeight: 1.05,
            textWrap: 'balance',
          }}
        >
          FREE FIRE ID UNBANNED
        </h1>

        {/* Submitted UID */}
        <p
          data-testid="final-uid"
          className="font-mono-tabular mt-6 text-lg font-medium tracking-[0.1em] text-white/90 sm:text-2xl"
        >
          UID: <span className="text-red-400">{uid}</span>
        </p>
      </div>
    </motion.div>
  );
}
