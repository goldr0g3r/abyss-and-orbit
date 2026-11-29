import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, SiteStats } from './api';

interface StatsCtx {
  stats: SiteStats | null;
  online: boolean | null;
  sendKudos: (projectId: string) => void;
  recordView: (postId: string) => void;
  bumpMessages: () => void;
}

const Ctx = createContext<StatsCtx | null>(null);

export const StatsProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [stats, setStats] = useState<SiteStats | null>(null);
  const [online, setOnline] = useState<boolean | null>(null);

  // Register the visit once, then pull live counters.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        await api.visit();
        const s = await api.stats();
        if (!cancelled) {
          setStats(s);
          setOnline(true);
        }
      } catch {
        if (!cancelled) setOnline(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const sendKudos = useCallback(async (id: string) => {
    setStats((s) =>
      s ? { ...s, kudos: { ...s.kudos, [id]: (s.kudos[id] ?? 0) + 1 }, myKudos: [...s.myKudos, id] } : s
    );
    try {
      const r = await api.kudos(id);
      setStats((s) => (s ? { ...s, kudos: { ...s.kudos, [id]: r.kudos } } : s));
    } catch {
      setStats((s) =>
        s
          ? {
              ...s,
              kudos: { ...s.kudos, [id]: Math.max(0, (s.kudos[id] ?? 1) - 1) },
              myKudos: s.myKudos.filter((k) => k !== id),
            }
          : s
      );
    }
  }, []);

  const recordView = useCallback((id: string) => {
    api
      .viewPost(id)
      .then((r) =>
        setStats((s) =>
          s ? { ...s, postViews: { ...s.postViews, [id]: r.views }, totalReads: s.totalReads + (r.views - (s.postViews[id] ?? 0)) } : s
        )
      )
      .catch(() => {});
  }, []);

  const bumpMessages = useCallback(() => setStats((s) => (s ? { ...s, messages: s.messages + 1 } : s)), []);

  return <Ctx.Provider value={{ stats, online, sendKudos, recordView, bumpMessages }}>{children}</Ctx.Provider>;
};

export function useStats() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useStats must be used inside <StatsProvider>');
  return v;
}
