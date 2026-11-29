import { useSyncExternalStore } from 'react';
import { api, SiteStats } from './api';

// Live counters shared by every React island on the page (nav, footer, home page,
// post view counter). A module-level store, because islands don't share React context.

interface State {
  stats: SiteStats | null;
  online: boolean | null;
}

let state: State = { stats: null, online: null };
const SERVER_STATE: State = { stats: null, online: null };
const listeners = new Set<() => void>();
let started = false;

const setState = (next: Partial<State> | ((s: State) => Partial<State>)) => {
  state = { ...state, ...(typeof next === 'function' ? next(state) : next) };
  listeners.forEach((fn) => fn());
};
const setStats = (fn: (s: SiteStats) => SiteStats) => setState((s) => ({ stats: s.stats ? fn(s.stats) : s.stats }));

function start() {
  if (started) return;
  started = true;
  // Register the visit once per page load, then pull live counters.
  api
    .visit()
    .then(() => api.stats())
    .then((stats) => setState({ stats, online: true }))
    .catch(() => setState({ online: false }));
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  start();
  return () => listeners.delete(fn);
};

async function sendKudos(id: string) {
  setStats((s) => ({ ...s, kudos: { ...s.kudos, [id]: (s.kudos[id] ?? 0) + 1 }, myKudos: [...s.myKudos, id] }));
  try {
    const r = await api.kudos(id);
    setStats((s) => ({ ...s, kudos: { ...s.kudos, [id]: r.kudos } }));
  } catch {
    setStats((s) => ({
      ...s,
      kudos: { ...s.kudos, [id]: Math.max(0, (s.kudos[id] ?? 1) - 1) },
      myKudos: s.myKudos.filter((k) => k !== id),
    }));
  }
}

const recorded = new Set<string>();
function recordView(id: string) {
  if (recorded.has(id)) return;
  recorded.add(id);
  api
    .viewPost(id)
    .then((r) =>
      setStats((s) => ({
        ...s,
        postViews: { ...s.postViews, [id]: r.views },
        totalReads: s.totalReads + (r.views - (s.postViews[id] ?? 0)),
      }))
    )
    .catch(() => {});
}

const bumpMessages = () => setStats((s) => ({ ...s, messages: s.messages + 1 }));

export function useStats() {
  const s = useSyncExternalStore(subscribe, () => state, () => SERVER_STATE);
  return { ...s, sendKudos, recordView, bumpMessages };
}
