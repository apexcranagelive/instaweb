import { AnimatePresence } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { MinimalFinalStep } from './components/MinimalFinalStep.tsx';
import { MinimalHologramStep } from './components/MinimalHologramStep.tsx';
import { MinimalUidStep } from './components/MinimalUidStep.tsx';

type FlowStep = 'uid' | 'animating' | 'final';

function NeonAmbientCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let frameId = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();

    const particles = Array.from({ length: 34 }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      vx: (Math.random() - 0.5) * 0.24,
      vy: -(0.16 + Math.random() * 0.4),
      r: 0.9 + Math.random() * 1.8,
      alpha: 0.14 + Math.random() * 0.36,
      isWhite: idx % 3 === 0,
    }));

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        if (!prefersReduced) {
          p.x += p.vx;
          p.y += p.vy;
          if (p.y < -10) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;
        }
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = p.isWhite
          ? `rgba(255, 255, 255, ${p.alpha})`
          : `rgba(239, 68, 68, ${p.alpha})`;
        ctx.fill();
      }
      if (!prefersReduced) {
        frameId = window.requestAnimationFrame(draw);
      }
    };

    draw();
    window.addEventListener('resize', resize, { passive: true });
    return () => {
      window.removeEventListener('resize', resize);
      if (frameId) window.cancelAnimationFrame(frameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 opacity-75"
    />
  );
}

export default function App() {
  const [step, setStep] = useState<FlowStep>('uid');
  const [submittedUid, setSubmittedUid] = useState('');

  const handleSubmitUid = useCallback(async (cleanedUid: string) => {
    const response = await fetch('/api/submissions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid: cleanedUid }),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(data.error || 'Enter a valid numeric Free Fire UID.');
    }

    setSubmittedUid(cleanedUid);
    setStep('animating');
  }, []);

  const handleAnimationComplete = useCallback(() => {
    setStep('final');
  }, []);

  return (
    <main className="relative min-h-screen w-full overflow-hidden bg-black text-white">
      <NeonAmbientCanvas />

      <AnimatePresence mode="wait">
        {step === 'uid' && <MinimalUidStep onSubmitUid={handleSubmitUid} />}
        {step === 'animating' && (
          <MinimalHologramStep
            uid={submittedUid}
            onComplete={handleAnimationComplete}
          />
        )}
        {step === 'final' && <MinimalFinalStep uid={submittedUid} />}
      </AnimatePresence>
    </main>
  );
}
