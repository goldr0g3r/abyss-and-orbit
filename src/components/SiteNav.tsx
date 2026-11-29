import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Menu, X } from 'lucide-react';
import { Link, usePath } from '../lib/router';
import { useStats } from '../lib/stats';
import { ENGINEER_PROFILE } from '../data/portfolio';

const LINKS: [string, string][] = [
  ['/#projects', 'Projects'],
  ['/blog', 'Blog'],
  ['/#skills', 'Skills'],
  ['/#terminal', 'Terminal'],
];

export const SiteNav: React.FC = () => {
  const path = usePath();
  const [open, setOpen] = useState(false);

  // Close the mobile menu on navigation, Escape, or when growing past the phone breakpoint.
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const mq = window.matchMedia('(min-width: 640px)');
    const onMq = () => mq.matches && setOpen(false);
    window.addEventListener('keydown', onKey);
    mq.addEventListener('change', onMq);
    return () => {
      window.removeEventListener('keydown', onKey);
      mq.removeEventListener('change', onMq);
    };
  }, [open]);

  const isActive = (to: string) => to === '/blog' && path.startsWith('/blog');

  return (
    <header className="fixed top-3 sm:top-5 inset-x-0 z-40 px-3 sm:px-4 flex flex-col items-center pointer-events-none">
      <nav
        aria-label="Main"
        className="pointer-events-auto glass-pill rounded-full pl-1.5 pr-1.5 py-1.5 flex items-center gap-1 sm:gap-2 w-full sm:w-auto justify-between sm:justify-start"
      >
        <Link
          to="/"
          className="px-3.5 py-2 sm:py-1.5 rounded-full font-sculptural text-sm sm:text-xs font-extrabold tracking-tight text-shimmer"
          aria-label="Home"
        >
          AP
        </Link>
        <div className="hidden sm:block h-3.5 w-px bg-white/10" />
        {LINKS.map(([to, label]) => (
          <Link
            key={to}
            to={to}
            aria-current={isActive(to) ? 'page' : undefined}
            className={`hidden sm:inline px-3 py-1.5 rounded-full text-xs font-medium transition-colors whitespace-nowrap ${
              isActive(to) ? 'text-white bg-white/10' : 'text-[#9AA8BC] hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            {label}
          </Link>
        ))}
        <div className="flex items-center gap-1.5">
          <Link
            to="/#contact"
            className="btn-glow inline-flex items-center gap-1 sm:ml-1 px-4 py-2.5 sm:py-1.5 rounded-full bg-[#2DD4BF] text-[#02040A] text-xs font-semibold hover:bg-[#5EEAD4] whitespace-nowrap"
          >
            <span>Contact</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls="mobile-menu"
            aria-label={open ? 'Close menu' : 'Open menu'}
            className="sm:hidden grid place-items-center w-10 h-10 rounded-full bg-white/[0.05] border border-white/10 text-white cursor-pointer"
          >
            {open ? <X className="w-4.5 h-4.5" /> : <Menu className="w-4.5 h-4.5" />}
          </button>
        </div>
      </nav>

      {open && (
        <>
          <div
            className="sm:hidden fixed inset-0 -z-10 bg-[#02040A]/70 backdrop-blur-sm pointer-events-auto"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            id="mobile-menu"
            className="sm:hidden pointer-events-auto mt-2 w-full glass-pill rounded-3xl p-2 animate-[fadein_0.2s_ease]"
          >
            {[['/', 'Home'] as [string, string], ...LINKS].map(([to, label]) => (
              <Link
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                aria-current={isActive(to) ? 'page' : undefined}
                className={`flex items-center justify-between px-4 py-3.5 rounded-2xl text-base font-medium transition-colors ${
                  isActive(to) ? 'bg-white/10 text-white' : 'text-[#CBD5E1] active:bg-white/[0.06]'
                }`}
              >
                {label}
                <ArrowUpRight className="w-4 h-4 text-[#64748B]" />
              </Link>
            ))}
          </div>
        </>
      )}
    </header>
  );
};

export const SiteFooter: React.FC = () => {
  const { online } = useStats();
  return (
    <footer className="max-w-6xl mx-auto px-5 sm:px-8 mt-10 pt-8 pb-8 flex flex-col sm:flex-row items-center justify-between gap-4 font-whisper text-xs text-[#64748B] border-t border-white/[0.05]">
      <span>
        © {new Date().getFullYear()} {ENGINEER_PROFILE.name}
      </span>
      <span className="inline-flex items-center gap-2">
        <span className={`w-1.5 h-1.5 rounded-full ${online ? 'bg-[#2DD4BF]' : 'bg-[#64748B]'}`} />
        {online ? 'All systems nominal' : online === false ? 'API offline' : 'Connecting…'}
      </span>
      <span>{ENGINEER_PROFILE.coordinates}</span>
    </footer>
  );
};
