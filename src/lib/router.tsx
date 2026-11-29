import React, { useEffect, useSyncExternalStore } from 'react';

// Minimal History-API router: enough for "/", "/blog" and "/blog/:id".

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener('popstate', fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('popstate', fn);
  };
};
const getPath = () => window.location.pathname;

export function usePath() {
  return useSyncExternalStore(subscribe, getPath);
}

function scrollToHash(hash: string) {
  if (!hash) return window.scrollTo({ top: 0 });
  // Wait a frame so the destination page has rendered.
  requestAnimationFrame(() => {
    document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'smooth' });
  });
}

export function navigate(to: string) {
  const url = new URL(to, window.location.origin);
  const samePath = url.pathname === window.location.pathname;
  if (samePath && url.hash) {
    history.pushState(null, '', url.pathname + url.hash);
    return scrollToHash(url.hash);
  }
  history.pushState(null, '', url.pathname + url.search + url.hash);
  listeners.forEach((fn) => fn());
  scrollToHash(url.hash);
}

type LinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: string };

export const Link: React.FC<LinkProps> = ({ to, onClick, children, ...rest }) => (
  <a
    href={to}
    onClick={(e) => {
      onClick?.(e);
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      navigate(to);
    }}
    {...rest}
  >
    {children}
  </a>
);

/** On first load with a hash (e.g. /#projects from another page), scroll to it. */
export function useInitialHashScroll() {
  useEffect(() => {
    if (window.location.hash) setTimeout(() => scrollToHash(window.location.hash), 50);
  }, []);
}

export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
