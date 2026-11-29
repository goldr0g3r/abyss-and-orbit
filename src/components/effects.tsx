import React, { useEffect, useRef, useState } from 'react';

/** Fades/slides children in when they enter the viewport. */
export const Reveal: React.FC<{
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: 'div' | 'section' | 'article' | 'li';
}> = ({ children, delay = 0, className = '', as: Tag = 'div' }) => {
  const ref = useRef<HTMLElement | null>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          io.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag
      ref={ref as React.Ref<never>}
      className={`reveal ${visible ? 'is-visible' : ''} ${className}`}
      style={{ '--delay': `${delay}ms` } as React.CSSProperties}
    >
      {children}
    </Tag>
  );
};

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
export const ScrollProgress: React.FC<{ progress: number }> = ({ progress }) => (
  <div className="fixed top-0 inset-x-0 z-[55] h-[3px] pointer-events-none">
    <div
      className="h-full bg-gradient-to-r from-[#2DD4BF] via-[#38BDF8] to-[#A78BFA] shadow-[0_0_14px_rgba(45,212,191,0.8)]"
      style={{ width: `${progress * 100}%` }}
    />
  </div>
);
