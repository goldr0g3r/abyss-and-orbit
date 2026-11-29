import React, { useSyncExternalStore } from 'react';

// Pages are separate static HTML files now, so ordinary links do full page loads.
// This tiny client router only powers in-page views (the /admin studio uses ?query views).

const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  window.addEventListener('popstate', fn);
  return () => {
    listeners.delete(fn);
    window.removeEventListener('popstate', fn);
  };
};

/** Current `location.search` ("" during server rendering). */
export function useSearch() {
  return useSyncExternalStore(
    subscribe,
    () => window.location.search,
    () => ''
  );
}

export function navigate(to: string) {
  const url = new URL(to, window.location.href);
  if (url.pathname !== window.location.pathname) {
    window.location.assign(url.href);
    return;
  }
  history.pushState(null, '', url.pathname + url.search + url.hash);
  listeners.forEach((fn) => fn());
  window.scrollTo({ top: 0 });
}

type LinkProps = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href'> & { to: string };

/** Anchor that switches views without a reload when the target is this same page. */
export const Link: React.FC<LinkProps> = ({ to, onClick, children, ...rest }) => (
  <a
    href={to}
    onClick={(e) => {
      onClick?.(e);
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const url = new URL(to, window.location.href);
      if (url.pathname !== window.location.pathname || (url.hash && !url.search)) return; // normal navigation
      e.preventDefault();
      navigate(to);
    }}
    {...rest}
  >
    {children}
  </a>
);

export function useDocumentTitle(title: string) {
  React.useEffect(() => {
    document.title = title;
  }, [title]);
}
