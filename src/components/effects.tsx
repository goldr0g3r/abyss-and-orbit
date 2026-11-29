import React, { useEffect, useRef, useState } from 'react';

/**
 * Fades/slides children in as they scroll into view. Pure CSS (see `.reveal` in
 * index.css), so it needs no JavaScript and never hides content from crawlers.
 */
export const Reveal: React.FC<{
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: 'div' | 'section' | 'article' | 'li';
}> = ({ children, delay = 0, className = '', as: Tag = 'div' }) => (
  <Tag className={`reveal ${className}`} style={{ '--delay': `${delay}ms` } as React.CSSProperties}>
    {children}
  </Tag>
);

/** Updates --mx / --my CSS vars so `.spotlight` gradients follow the cursor. */
export function useSpotlight<T extends HTMLElement>() {
  const ref = useRef<T | null>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const onMove = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${e.clientX - r.left}px`);
      el.style.setProperty('--my', `${e.clientY - r.top}px`);
    };
    el.addEventListener('pointermove', onMove);
    return () => el.removeEventListener('pointermove', onMove);
  }, []);
  return ref;
}

/** Counts up from 0 to `value` once it changes. */
export const CountUp: React.FC<{ value: number | null; className?: string }> = ({ value, className }) => {
  const [shown, setShown] = useState(0);
  useEffect(() => {
    if (value == null) return;
    const start = performance.now();
    const from = 0;
    const dur = 1200;
    let raf = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - start) / dur);
      const eased = 1 - Math.pow(1 - p, 3);
      setShown(Math.round(from + (value - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value]);
  return <span className={className}>{value == null ? '—' : shown.toLocaleString()}</span>;
};

/** Thin gradient bar at the very top showing scroll progress. */
export const ScrollProgress: React.FC = () => {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      setProgress(max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
    };
  }, []);
  return (
    <div className="fixed top-0 inset-x-0 z-[55] h-[3px] pointer-events-none">
      <div
        className="h-full bg-gradient-to-r from-[#2DD4BF] via-[#38BDF8] to-[#A78BFA] shadow-[0_0_14px_rgba(45,212,191,0.8)]"
        style={{ width: `${progress * 100}%` }}
      />
    </div>
  );
};
