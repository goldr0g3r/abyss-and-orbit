import React, { useEffect, useRef } from 'react';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  alpha: number;
  hue: 'aqua' | 'azure' | 'silver';
}

export const AbyssalField: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const mouseRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let raf = 0;
    const particles: Particle[] = Array.from({ length: 68 }, () => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.00025,
      vy: -0.00012 - Math.random() * 0.00025,
      r: 1 + Math.random() * 2.1,
      alpha: 0.16 + Math.random() * 0.45,
      hue: Math.random() > 0.65 ? 'aqua' : Math.random() > 0.35 ? 'azure' : 'silver',
    }));

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(canvas.clientWidth * dpr);
      canvas.height = Math.floor(canvas.clientHeight * dpr);
    };
    resize();
    window.addEventListener('resize', resize);

    let phase = 0;
    const draw = () => {
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Subtle curved orbital & sonar contour arcs
      ctx.save();
      ctx.strokeStyle = 'rgba(45,212,191, 0.055)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        const radius = Math.min(w, h) * (0.34 + i * 0.16);
        ctx.ellipse(
          w * 0.5,
          h * 0.52,
          radius * 1.35,
          radius * 0.58,
          -0.18 + Math.sin(phase * 0.25 + i) * 0.04,
          0,
          Math.PI * 2
        );
        ctx.stroke();
      }
      ctx.restore();

      // Drifting particles gently curving around cursor
      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -0.05) p.y = 1.05;
        if (p.x < -0.05) p.x = 1.05;
        if (p.x > 1.05) p.x = -0.05;

        let px = p.x * w;
        let py = p.y * h;

        if (mouseRef.current.active) {
          const dx = px - mouseRef.current.x;
          const dy = py - mouseRef.current.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < w * 0.16 && dist > 1) {
            const push = (1 - dist / (w * 0.16)) * 22;
            px += (dx / dist) * push;
            py += (dy / dist) * push;
          }
        }

        ctx.fillStyle =
          p.hue === 'aqua'
            ? `rgba(45,212,191, ${p.alpha})`
            : p.hue === 'azure'
            ? `rgba(56, 189, 248, ${p.alpha})`
            : `rgba(226, 232, 240, ${p.alpha * 0.7})`;

        ctx.beginPath();
        ctx.arc(px, py, p.r * (w / 1100 + 0.5), 0, Math.PI * 2);
        ctx.fill();
      });

      phase += 0.008;
      raf = requestAnimationFrame(draw);
    };

    draw();

    const onMove = (e: MouseEvent) => {
      const rect = canvas.getBoundingClientRect();
      const dpr = canvas.width / Math.max(1, rect.width);
      mouseRef.current = {
        x: (e.clientX - rect.left) * dpr,
        y: (e.clientY - rect.top) * dpr,
        active: true,
      };
    };

    window.addEventListener('mousemove', onMove);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      window.removeEventListener('mousemove', onMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="pointer-events-none absolute inset-0 w-full h-full opacity-60"
    />
  );
};
