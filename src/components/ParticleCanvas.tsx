import React, { useEffect, useImperativeHandle, useRef } from 'react';

export interface ParticleCanvasHandle {
  spawnTapBurst: (x: number, y: number, cps: number) => void;
  spawnFireworks: () => void;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  color: string;
  alpha: number;
  decay: number;
  gravity: number;
  isConfetti?: boolean;
  rotation?: number;
  rotSpeed?: number;
}

interface Shockwave {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  color: string;
  alpha: number;
  lineWidth: number;
}

const NEON_COLORS = ['#00f3ff', '#ff2a85', '#f5ff00', '#c084fc', '#ffffff'];

/**
 * Full-screen requestAnimationFrame canvas for tap spark bursts,
 * shockwave rings, and New High Score fireworks/confetti.
 */
export const ParticleCanvas = React.forwardRef<ParticleCanvasHandle>((_, ref) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sparksRef = useRef<Spark[]>([]);
  const wavesRef = useRef<Shockwave[]>([]);

  useImperativeHandle(ref, () => ({
    spawnTapBurst(x: number, y: number, cps: number) {
      const intensity = Math.min(1, cps / 12);
      const count = Math.round(10 + intensity * 14);

      for (let i = 0; i < count; i++) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
        const speed = 2.5 + Math.random() * (6 + intensity * 6);
        const color = NEON_COLORS[Math.floor(Math.random() * NEON_COLORS.length)];
        sparksRef.current.push({
          x,
          y,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          radius: 2 + Math.random() * 2.8,
          color,
          alpha: 1,
          decay: 0.032 + Math.random() * 0.025,
          gravity: 0.14,
        });
      }

      wavesRef.current.push({
        x,
        y,
        radius: 24,
        maxRadius: 115 + intensity * 95,
        color: cps >= 8 ? '#f5ff00' : cps >= 5 ? '#ff2a85' : '#00f3ff',
        alpha: 0.85,
        lineWidth: 2.5 + intensity * 2.5,
      });
    },

    spawnFireworks() {
      const w = window.innerWidth;
      const h = window.innerHeight;
      const bursts = 5;

      for (let b = 0; b < bursts; b++) {
        const cx = w * (0.18 + Math.random() * 0.64);
        const cy = h * (0.15 + Math.random() * 0.42);
        const burstColor = NEON_COLORS[b % NEON_COLORS.length];

        wavesRef.current.push({
          x: cx,
          y: cy,
          radius: 10,
          maxRadius: 160,
          color: burstColor,
          alpha: 0.9,
          lineWidth: 3,
        });

        for (let i = 0; i < 36; i++) {
          const angle = Math.random() * Math.PI * 2;
          const speed = 2 + Math.random() * 8.5;
          sparksRef.current.push({
            x: cx,
            y: cy,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed - 1.5,
            radius: 3.5 + Math.random() * 3.5,
            color: NEON_COLORS[Math.floor(Math.random() * NEON_COLORS.length)],
            alpha: 1,
            decay: 0.011 + Math.random() * 0.012,
            gravity: 0.12,
            isConfetti: true,
            rotation: Math.random() * Math.PI * 2,
            rotSpeed: (Math.random() - 0.5) * 0.25,
          });
        }
      }
    },
  }));

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = window.innerWidth * dpr;
      canvas.height = window.innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    let rafId = 0;
    const render = () => {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);

      // Update & draw shockwaves
      const waves = wavesRef.current;
      for (let i = waves.length - 1; i >= 0; i--) {
        const w = waves[i];
        w.radius += (w.maxRadius - w.radius) * 0.18 + 2.2;
        w.alpha *= 0.89;

        if (w.alpha <= 0.03 || w.radius >= w.maxRadius) {
          waves.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.beginPath();
        ctx.arc(w.x, w.y, w.radius, 0, Math.PI * 2);
        ctx.strokeStyle = w.color;
        ctx.globalAlpha = w.alpha;
        ctx.lineWidth = w.lineWidth;
        ctx.shadowBlur = 14;
        ctx.shadowColor = w.color;
        ctx.stroke();
        ctx.restore();
      }

      // Update & draw sparks / confetti
      const sparks = sparksRef.current;
      for (let i = sparks.length - 1; i >= 0; i--) {
        const s = sparks[i];
        s.x += s.vx;
        s.y += s.vy;
        s.vy += s.gravity;
        s.vx *= 0.985;
        s.alpha -= s.decay;

        if (s.alpha <= 0.02) {
          sparks.splice(i, 1);
          continue;
        }

        ctx.save();
        ctx.globalAlpha = s.alpha;
        ctx.fillStyle = s.color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = s.color;

        if (s.isConfetti) {
          s.rotation = (s.rotation ?? 0) + (s.rotSpeed ?? 0);
          ctx.translate(s.x, s.y);
          ctx.rotate(s.rotation);
          ctx.fillRect(-s.radius, -s.radius * 0.45, s.radius * 2, s.radius * 0.9);
        } else {
          ctx.beginPath();
          ctx.arc(s.x, s.y, s.radius, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none fixed inset-0 z-30 h-full w-full"
      aria-hidden="true"
    />
  );
});

ParticleCanvas.displayName = 'ParticleCanvas';
