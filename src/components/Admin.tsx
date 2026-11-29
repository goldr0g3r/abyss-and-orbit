import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bold,
  Code2,
  ExternalLink,
  Eye,
  Heading2,
  Image as ImageIcon,
  Italic,
  Link2,
  List,
  LogOut,
  Mail,
  PenLine,
  Plus,
  Quote,
  Trash2,
} from 'lucide-react';
import { admin, AdminMessage, AdminPost, ApiError, BuildState, PostInput } from '../lib/api';
import { DOMAINS, PostDomain, PostStatus, readTimeFor, slugify } from '../lib/posts-shared';
import { Link, navigate, useDocumentTitle, useSearch } from '../lib/router';
import { useStats } from '../lib/stats';
import { Markdown } from './Markdown';

// ---------------------------------------------------------------- token storage
const KEY = 'ap-admin-token';
const store = {
  get: () => {
    try {
      return sessionStorage.getItem(KEY) || localStorage.getItem(KEY) || '';
    } catch {
      return '';
    }
  },
  set: (t: string, remember: boolean) => {
    try {
      (remember ? localStorage : sessionStorage).setItem(KEY, t);
    } catch {
      /* storage blocked: stays signed in for this page view only */
    }
  },
  clear: () => {
    try {
      sessionStorage.removeItem(KEY);
      localStorage.removeItem(KEY);
    } catch {
      /* ignore */
    }
  },
};

// Survives the editor remount that follows saving a new post (its URL changes).
let flash: { kind: 'ok' | 'err'; text: string } | null = null;

const today = () => new Date().toISOString().slice(0, 10);
const errText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong.');

// ---------------------------------------------------------------- build status
// Saving a post makes the server rebuild the static site; this shows its progress.
const buildPings = new Set<() => void>();
const pingBuild = () => buildPings.forEach((fn) => fn());

const BuildBadge: React.FC<{ token: string }> = ({ token }) => {
  const [b, setB] = useState<BuildState | null>(null);
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const fn = () => setTick((t) => t + 1);
    buildPings.add(fn);
    return () => void buildPings.delete(fn);
  }, []);

  useEffect(() => {
    let live = true;
    let timer = 0;
    const poll = async () => {
      try {
        const s = await admin.build(token);
        if (!live) return;
        setB(s);
        if (s.state === 'building' || s.state === 'queued') timer = window.setTimeout(poll, 1500);
      } catch {
        /* offline: leave the last known state */
      }
    };
    // Give the server a moment to queue the build after a save.
    timer = window.setTimeout(poll, tick ? 400 : 0);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [token, tick]);

  if (!b) return null;
  const busy = b.state === 'building' || b.state === 'queued';
  const time = b.lastBuiltAt ? new Date(b.lastBuiltAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null;
  return (
    <div role="status" className="inline-flex items-center gap-2 font-whisper text-[11px]">
      <span
        className={`w-2 h-2 rounded-full ${busy ? 'bg-[#FBBF24] animate-pulse' : b.state === 'failed' ? 'bg-[#FB7185]' : 'bg-[#2DD4BF]'}`}
      />
      {busy ? (
        <span className="text-[#FBBF24]">Rebuilding site…</span>
      ) : b.state === 'failed' ? (
        <>
          <span className="text-[#FB7185]" title={b.error ?? ''}>
            Build failed, live site unchanged
          </span>
          <button
            type="button"
            onClick={() => admin.rebuild(token).then(setB).then(pingBuild).catch(() => {})}
            className="underline text-[#CBD5E1] cursor-pointer"
          >
            Retry
          </button>
        </>
      ) : (
        <span className="text-[#64748B]">Site up to date{time ? ` · built ${time}` : ''}</span>
      )}
    </div>
  );
};

// ---------------------------------------------------------------- page shell
export const AdminPage: React.FC = () => {
  useDocumentTitle('Admin · Anandhu Prakash');
  const params = new URLSearchParams(useSearch());
  const [token, setToken] = useState(store.get);
  const [checked, setChecked] = useState(false);

  // Re-check a stored token once; drop it if the server rejects it.
  useEffect(() => {
    if (!token) return setChecked(true);
    admin
      .session(token)
      .catch((e) => {
        if (e instanceof ApiError && e.status === 401) {
          store.clear();
          setToken('');
        }
      })
      .finally(() => setChecked(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const signOut = () => {
    store.clear();
    setToken('');
    navigate('/admin');
  };

  // Any 401 from a child view signs out.
  const onAuthError = useCallback((e: unknown) => {
    if (e instanceof ApiError && e.status === 401) {
      store.clear();
      setToken('');
      return true;
    }
    return false;
  }, []);

  if (!checked) return <main className="min-h-screen" />;
  if (!token) return <Login onToken={setToken} />;

  const edit = params.get('edit');
  let view: React.ReactNode;
  if (params.get('view') === 'new') view = <Editor token={token} onAuthError={onAuthError} />;
  else if (edit) view = <Editor key={edit} token={token} id={edit} onAuthError={onAuthError} />;
  else view = <Dashboard token={token} tab={params.get('view') === 'messages' ? 'messages' : 'posts'} onAuthError={onAuthError} />;

  return (
    <main className="relative max-w-6xl mx-auto px-4 sm:px-8 pt-24 sm:pt-32 pb-20">
      <div className="flex items-center justify-between gap-3 mb-8">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <div className="font-whisper text-xs uppercase tracking-[0.3em] text-[#2DD4BF]">Admin · Blog studio</div>
          <BuildBadge token={token} />
        </div>
        <button
          type="button"
          onClick={signOut}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs text-[#8492A6] border border-white/10 hover:text-white hover:border-white/25 transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign out
        </button>
      </div>
      {view}
    </main>
  );
};

// ---------------------------------------------------------------- login
const Login: React.FC<{ onToken: (t: string) => void }> = ({ onToken }) => {
  const [value, setValue] = useState('');
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!value.trim()) return setError('Enter your admin token.');
    setBusy(true);
    setError('');
    try {
      await admin.session(value.trim());
      store.set(value.trim(), remember);
      onToken(value.trim());
    } catch (err) {
      setError(
        err instanceof ApiError && err.status === 401
          ? 'That token isn’t right (or ADMIN_TOKEN isn’t set on the server).'
          : 'Can’t reach the API. Is the server running?'
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 pt-36 sm:pt-44 pb-32">
      <form onSubmit={submit} className="glass-card rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="space-y-2">
          <div className="font-whisper text-xs uppercase tracking-[0.3em] text-[#2DD4BF]">Admin</div>
          <h1 className="font-sculptural text-3xl font-bold text-white">Sign in to write</h1>
          <p className="text-sm text-[#8492A6]">Use the ADMIN_TOKEN value the server was started with.</p>
        </div>
        <div className="space-y-2">
          <label htmlFor="admin-token" className="text-xs font-medium text-[#CBD5E1]">
            Admin token
          </label>
          <input
            id="admin-token"
            type="password"
            autoComplete="current-password"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            aria-invalid={!!error}
            className="field"
          />
        </div>
        <label className="flex items-center gap-2.5 text-sm text-[#8492A6] cursor-pointer">
          <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="w-4 h-4 accent-[#2DD4BF]" />
          Keep me signed in on this device
        </label>
        {error && <p className="text-sm text-[#FB7185]">{error}</p>}
        <button
          type="submit"
          disabled={busy}
          className="btn-glow w-full py-3 rounded-full bg-[#2DD4BF] text-[#02040A] text-sm font-semibold hover:bg-[#5EEAD4] disabled:opacity-60 cursor-pointer"
        >
          {busy ? 'Checking…' : 'Sign in'}
        </button>
      </form>
    </main>
  );
};

// ---------------------------------------------------------------- dashboard
const StatusBadge: React.FC<{ status: PostStatus; date: string }> = ({ status, date }) => {
  const [label, cls] =
    status === 'draft'
      ? ['Draft', 'bg-white/[0.06] text-[#CBD5E1] border-white/10']
      : date > today()
        ? ['Scheduled', 'bg-[#FBBF24]/10 text-[#FBBF24] border-[#FBBF24]/25']
        : ['Published', 'bg-[#2DD4BF]/10 text-[#2DD4BF] border-[#2DD4BF]/25'];
  return <span className={`px-2.5 py-0.5 rounded-full border font-whisper text-[10px] uppercase tracking-wider ${cls}`}>{label}</span>;
};

const Dashboard: React.FC<{ token: string; tab: 'posts' | 'messages'; onAuthError: (e: unknown) => boolean }> = ({
  token,
  tab,
  onAuthError,
}) => {
  const { stats } = useStats();
  const [posts, setPosts] = useState<AdminPost[] | null>(null);
  const [messages, setMessages] = useState<AdminMessage[] | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    setError('');
    const p = tab === 'posts' ? admin.posts(token).then((r) => setPosts(r.posts)) : admin.messages(token).then((r) => setMessages(r.messages));
    p.catch((e) => !onAuthError(e) && setError(errText(e)));
  }, [tab, token, onAuthError]);

  const tabCls = (on: boolean) =>
    `px-4 py-2.5 sm:py-2 rounded-full text-xs font-medium transition-all ${on ? 'bg-[#2DD4BF] text-[#02040A] font-semibold' : 'text-[#8492A6] hover:text-white'}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex gap-1 p-1.5 rounded-full bg-white/[0.02] border border-white/[0.06]">
          <Link to="/admin" className={tabCls(tab === 'posts')}>
            Posts
          </Link>
          <Link to="/admin?view=messages" className={tabCls(tab === 'messages')}>
            Messages
          </Link>
        </div>
        {tab === 'posts' && (
          <Link
            to="/admin?view=new"
            className="btn-glow inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#2DD4BF] text-[#02040A] text-sm font-semibold hover:bg-[#5EEAD4]"
          >
            <Plus className="w-4 h-4" /> New post
          </Link>
        )}
      </div>

      {error && <p className="text-sm text-[#FB7185]">{error}</p>}

      {tab === 'posts' && (
        <ul className="space-y-3">
          {!posts && !error && [0, 1, 2].map((i) => <li key={i} className="h-20 rounded-2xl bg-white/[0.02] animate-pulse" />)}
          {posts?.length === 0 && <li className="py-12 text-center text-sm text-[#64748B]">No posts yet. Write your first one.</li>}
          {posts?.map((p) => (
            <li
              key={p.id}
              className="p-4 sm:p-5 rounded-2xl border border-white/[0.06] bg-[#070B14] flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5"
            >
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 font-whisper text-[11px] text-[#64748B]">
                  <StatusBadge status={p.status} date={p.date} />
                  <span>{p.date}</span>
                  <span>· {p.domain}</span>
                  <span className="inline-flex items-center gap-1">
                    · <Eye className="w-3 h-3" /> {stats?.postViews[p.id] ?? 0}
                  </span>
                </div>
                <Link to={`/admin?edit=${p.id}`} className="block font-semibold text-white hover:text-[#2DD4BF] transition-colors truncate">
                  {p.title}
                </Link>
                <div className="font-whisper text-[11px] text-[#64748B] truncate">/blog/{p.id}</div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {p.status === 'published' && p.date <= today() && (
                  <Link
                    to={`/blog/${p.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs text-[#CBD5E1] border border-white/10 hover:border-white/25"
                  >
                    <ExternalLink className="w-3.5 h-3.5" /> View
                  </Link>
                )}
                <Link
                  to={`/admin?edit=${p.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs text-[#02040A] bg-white hover:bg-[#5EEAD4]"
                >
                  <PenLine className="w-3.5 h-3.5" /> Edit
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      {tab === 'messages' && (
        <ul className="space-y-3">
          {!messages && !error && [0, 1].map((i) => <li key={i} className="h-28 rounded-2xl bg-white/[0.02] animate-pulse" />)}
          {messages?.length === 0 && <li className="py-12 text-center text-sm text-[#64748B]">No messages yet.</li>}
          {messages?.map((m) => (
            <li key={m.id} className="p-4 sm:p-5 rounded-2xl border border-white/[0.06] bg-[#070B14] space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="font-semibold text-white">{m.name}</div>
                <div className="font-whisper text-[11px] text-[#64748B]">{m.created_at} UTC</div>
              </div>
              <a href={`mailto:${m.email}`} className="inline-flex items-center gap-1.5 text-sm text-[#2DD4BF] hover:underline break-all">
                <Mail className="w-3.5 h-3.5 shrink-0" /> {m.email}
              </a>
              <p className="text-sm text-[#B4C0D0] whitespace-pre-wrap break-words leading-relaxed">{m.message}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

// ---------------------------------------------------------------- editor
interface Form {
  title: string;
  id: string;
  domain: PostDomain;
  date: string;
  tags: string;
  excerpt: string;
  body: string;
  status: PostStatus;
}

const EMPTY: Form = { title: '', id: '', domain: 'EMBEDDED', date: today(), tags: '', excerpt: '', body: '', status: 'draft' };

const TOOLS: { icon: React.ElementType; label: string; before: string; after?: string; placeholder: string; block?: boolean }[] = [
  { icon: Heading2, label: 'Heading', before: '## ', placeholder: 'Section heading', block: true },
  { icon: Bold, label: 'Bold', before: '**', after: '**', placeholder: 'bold text' },
  { icon: Italic, label: 'Italic', before: '*', after: '*', placeholder: 'italic text' },
  { icon: Link2, label: 'Link', before: '[', after: '](https://)', placeholder: 'link text' },
  { icon: Quote, label: 'Quote', before: '> ', placeholder: 'A callout worth remembering', block: true },
  { icon: List, label: 'List', before: '- ', placeholder: 'List item', block: true },
  { icon: Code2, label: 'Code block', before: '```c\n', after: '\n```', placeholder: '// code', block: true },
  { icon: ImageIcon, label: 'Image', before: '![', after: '](https://example.com/image.png "Caption")', placeholder: 'Alt text', block: true },
];

const Editor: React.FC<{ token: string; id?: string; onAuthError: (e: unknown) => boolean }> = ({ token, id, onAuthError }) => {
  const [form, setForm] = useState<Form | null>(id ? null : EMPTY);
  const [saved, setSaved] = useState<Form | null>(id ? null : EMPTY);
  const [slugTouched, setSlugTouched] = useState(!!id);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState<{ kind: 'ok' | 'err'; text: string } | null>(() => flash);
  useEffect(() => {
    flash = null;
  }, []);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState<'write' | 'preview'>('write');
  const [logCode, setLogCode] = useState('');
  const bodyRef = useRef<HTMLTextAreaElement | null>(null);

  useDocumentTitle(id ? 'Edit post · Admin' : 'New post · Admin');

  useEffect(() => {
    if (!id) return;
    admin
      .post(token, id)
      .then(({ post }) => {
        const f: Form = {
          title: post.title,
          id: post.id,
          domain: post.domain,
          date: post.date,
          tags: post.tags.join(', '),
          excerpt: post.excerpt,
          body: post.body,
          status: post.status,
        };
        setForm(f);
        setSaved(f);
        setLogCode(post.logCode);
      })
      .catch((e) => !onAuthError(e) && setNotice({ kind: 'err', text: errText(e) }));
  }, [id, token, onAuthError]);

  const dirty = useMemo(() => JSON.stringify(form) !== JSON.stringify(saved), [form, saved]);

  // Warn before closing the tab with unsaved work.
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', h);
    return () => window.removeEventListener('beforeunload', h);
  }, [dirty]);

  const set = <K extends keyof Form>(k: K, v: Form[K]) =>
    setForm((f) => {
      if (!f) return f;
      const next = { ...f, [k]: v };
      if (k === 'title' && !slugTouched) next.id = slugify(String(v));
      return next;
    });

  const save = useCallback(
    async (status: PostStatus) => {
      if (!form || busy) return;
      setBusy(true);
      setNotice(null);
      setFields({});
      const payload: PostInput = {
        id: form.id,
        title: form.title,
        excerpt: form.excerpt,
        domain: form.domain,
        date: form.date,
        tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean),
        body: form.body,
        status,
      };
      try {
        const { post } = id ? await admin.update(token, id, payload) : await admin.create(token, payload);
        const f: Form = { ...form, id: post.id, excerpt: post.excerpt, tags: post.tags.join(', '), date: post.date, status: post.status };
        setForm(f);
        setSaved(f);
        setLogCode(post.logCode);
        pingBuild();
        const live = post.status === 'published';
        const msg = {
          kind: 'ok' as const,
          text: live
            ? post.date > today()
              ? `Scheduled for ${post.date}. It goes live that day.`
              : 'Published. The site is rebuilding; the post is live in a few seconds.'
            : 'Draft saved.',
        };
        if (post.id !== id) {
          flash = msg;
          navigate(`/admin?edit=${post.id}`);
        } else setNotice(msg);
      } catch (e) {
        if (onAuthError(e)) return;
        if (e instanceof ApiError && e.fields) setFields(e.fields);
        setNotice({ kind: 'err', text: e instanceof ApiError && e.fields ? 'Fix the highlighted fields.' : errText(e) });
      } finally {
        setBusy(false);
      }
    },
    [form, busy, id, token, onAuthError]
  );

  // Ctrl/Cmd+S saves without changing the status.
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        if (form) save(form.status);
      }
    };
    window.addEventListener('keydown', h);
    return () => window.removeEventListener('keydown', h);
  }, [form, save]);

  const remove = async () => {
    if (!id || !form) return;
    if (!window.confirm(`Delete “${form.title}”? This can’t be undone.`)) return;
    try {
      await admin.remove(token, id);
      pingBuild();
      setSaved(form); // nothing left to warn about
      navigate('/admin');
    } catch (e) {
      if (!onAuthError(e)) setNotice({ kind: 'err', text: errText(e) });
    }
  };

  const back = () => {
    if (dirty && !window.confirm('Leave without saving your changes?')) return;
    navigate('/admin');
  };

  const insert = (t: (typeof TOOLS)[number]) => {
    const el = bodyRef.current;
    if (!el || !form) return;
    const { selectionStart: a, selectionEnd: b, value } = el;
    const selected = value.slice(a, b) || t.placeholder;
    const lead = t.block && a > 0 && value[a - 1] !== '\n' ? '\n\n' : '';
    const text = lead + t.before + selected + (t.after ?? '');
    const next = value.slice(0, a) + text + value.slice(b);
    set('body', next);
    requestAnimationFrame(() => {
      el.focus();
      const start = a + lead.length + t.before.length;
      el.setSelectionRange(start, start + selected.length);
    });
  };

  if (!form) {
    return notice ? (
      <div className="space-y-4">
        <p className="text-sm text-[#FB7185]">{notice.text}</p>
        <Link to="/admin" className="text-sm text-[#2DD4BF]">
          Back to posts
        </Link>
      </div>
    ) : (
      <div className="h-96 rounded-3xl bg-white/[0.02] animate-pulse" />
    );
  }

  const isLive = saved?.status === 'published';
  const err = (k: string) =>
    fields[k] ? (
      <p id={`${k}-err`} className="text-xs text-[#FB7185]">
        {fields[k]}
      </p>
    ) : null;
  const label = 'text-xs font-medium text-[#CBD5E1]';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={back}
          className="inline-flex items-center gap-2 py-2 font-whisper text-xs text-[#8492A6] hover:text-[#2DD4BF] cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> All posts
        </button>
        <div className="flex items-center gap-2 font-whisper text-[11px] text-[#64748B]">
          {logCode && <span>{logCode}</span>}
          {saved && id && <StatusBadge status={saved.status} date={saved.date} />}
          <span>{dirty ? 'Unsaved changes' : id ? 'All changes saved' : 'Not saved yet'}</span>
        </div>
      </div>

      <div className="grid lg:grid-cols-[1fr_300px] gap-6 items-start">
        <div className="space-y-5 min-w-0">
          <div className="space-y-2">
            <label htmlFor="p-title" className={label}>
              Title
            </label>
            <input
              id="p-title"
              value={form.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="What did you build, break or learn?"
              aria-invalid={!!fields.title}
              aria-describedby={fields.title ? 'title-err' : undefined}
              className="field !text-lg sm:!text-xl font-semibold"
            />
            {err('title')}
          </div>

          <div className="rounded-3xl border border-white/[0.07] bg-[#03060C] overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-2 border-b border-white/[0.06]">
              <div className="flex flex-wrap items-center gap-0.5">
                {TOOLS.map((t) => (
                  <button
                    key={t.label}
                    type="button"
                    title={t.label}
                    aria-label={t.label}
                    onClick={() => {
                      setView('write');
                      insert(t);
                    }}
                    className="grid place-items-center w-9 h-9 rounded-lg text-[#8492A6] hover:text-white hover:bg-white/[0.06] cursor-pointer"
                  >
                    <t.icon className="w-4 h-4" />
                  </button>
                ))}
              </div>
              <div className="inline-flex gap-1 p-1 rounded-full bg-white/[0.03] lg:hidden">
                {(['write', 'preview'] as const).map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setView(v)}
                    className={`px-3.5 py-1.5 rounded-full text-xs capitalize cursor-pointer ${
                      view === v ? 'bg-white text-[#02040A] font-semibold' : 'text-[#8492A6]'
                    }`}
                  >
                    {v}
                  </button>
                ))}
              </div>
              <span className="hidden lg:inline pr-2 font-whisper text-[10px] uppercase tracking-widest text-[#64748B]">
                Markdown · {readTimeFor(form.body)}
              </span>
            </div>
            <div className="grid lg:grid-cols-2 lg:divide-x divide-white/[0.06]">
              <div className={view === 'preview' ? 'hidden lg:block' : ''}>
                <label htmlFor="p-body" className="sr-only">
                  Post body (Markdown)
                </label>
                <textarea
                  id="p-body"
                  ref={bodyRef}
                  value={form.body}
                  onChange={(e) => set('body', e.target.value)}
                  placeholder={'## The problem\n\nStart writing. Markdown works: **bold**, `code`, [links](https://…), > quotes, ``` code blocks ```.'}
                  aria-invalid={!!fields.body}
                  spellCheck
                  className="block w-full min-h-[55vh] p-4 sm:p-5 bg-transparent outline-none resize-y font-whisper text-base sm:text-[13px] leading-relaxed text-[#E2E8F0] placeholder:text-[#64748B]"
                />
              </div>
              <div className={`p-4 sm:p-6 min-h-[55vh] max-h-[75vh] overflow-y-auto ${view === 'write' ? 'hidden lg:block' : ''}`}>
                {form.body.trim() ? (
                  <Markdown source={form.body} />
                ) : (
                  <p className="text-sm text-[#64748B]">The preview shows up here as you write.</p>
                )}
              </div>
            </div>
          </div>
          {err('body')}
        </div>

        <aside className="space-y-5 lg:sticky lg:top-28">
          <div className="glass-card rounded-3xl p-5 space-y-4">
            <div className="flex flex-col gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => save('published')}
                className="btn-glow w-full py-3 rounded-full bg-[#2DD4BF] text-[#02040A] text-sm font-semibold hover:bg-[#5EEAD4] disabled:opacity-60 cursor-pointer"
              >
                {busy ? 'Saving…' : isLive ? 'Update post' : form.date > today() ? 'Schedule' : 'Publish'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => save('draft')}
                className="w-full py-3 rounded-full border border-white/12 text-sm font-medium text-white hover:border-white/30 disabled:opacity-60 cursor-pointer"
              >
                {isLive ? 'Unpublish (move to drafts)' : 'Save draft'}
              </button>
              {isLive && saved && saved.date <= today() && (
                <Link to={`/blog/${saved.id}`} className="inline-flex justify-center items-center gap-1.5 py-2 text-xs text-[#8492A6] hover:text-[#2DD4BF]">
                  <ExternalLink className="w-3.5 h-3.5" /> View live post
                </Link>
              )}
            </div>
            {notice && (
              <p role="status" className={`text-sm ${notice.kind === 'ok' ? 'text-[#2DD4BF]' : 'text-[#FB7185]'}`}>
                {notice.text}
              </p>
            )}
            <p className="font-whisper text-[10px] text-[#64748B]">Tip: Ctrl/⌘ + S saves.</p>
          </div>

          <div className="glass-card rounded-3xl p-5 space-y-4">
            <div className="space-y-2">
              <label htmlFor="p-slug" className={label}>
                URL
              </label>
              <div className="flex items-center gap-1 font-whisper text-xs text-[#64748B]">
                /blog/
                <input
                  id="p-slug"
                  value={form.id}
                  onChange={(e) => {
                    setSlugTouched(true);
                    set('id', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'));
                  }}
                  aria-invalid={!!fields.id}
                  className="field !py-2 !px-3 font-whisper"
                />
              </div>
              {err('id')}
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <label htmlFor="p-domain" className={label}>
                  Category
                </label>
                <select id="p-domain" value={form.domain} onChange={(e) => set('domain', e.target.value as PostDomain)} className="field !py-2.5">
                  {DOMAINS.map((d) => (
                    <option key={d} value={d}>
                      {d[0] + d.slice(1).toLowerCase()}
                    </option>
                  ))}
                </select>
                {err('domain')}
              </div>
              <div className="space-y-2">
                <label htmlFor="p-date" className={label}>
                  Date
                </label>
                <input
                  id="p-date"
                  type="date"
                  value={form.date}
                  onChange={(e) => set('date', e.target.value)}
                  aria-invalid={!!fields.date}
                  className="field !py-2.5 !px-3 [color-scheme:dark]"
                />
                {err('date')}
              </div>
            </div>
            <div className="space-y-2">
              <label htmlFor="p-tags" className={label}>
                Tags <span className="text-[#64748B] font-normal">(comma separated)</span>
              </label>
              <input id="p-tags" value={form.tags} onChange={(e) => set('tags', e.target.value)} placeholder="STM32, FreeRTOS" className="field !py-2.5" />
            </div>
            <div className="space-y-2">
              <label htmlFor="p-excerpt" className={label}>
                Summary <span className="text-[#64748B] font-normal">(optional)</span>
              </label>
              <textarea
                id="p-excerpt"
                rows={3}
                maxLength={400}
                value={form.excerpt}
                onChange={(e) => set('excerpt', e.target.value)}
                placeholder="Shown on cards and link previews. Left empty, the first paragraph is used."
                className="field resize-none"
              />
            </div>
          </div>

          {id && (
            <button
              type="button"
              onClick={remove}
              className="w-full inline-flex justify-center items-center gap-2 py-3 rounded-full text-sm text-[#FB7185] border border-[#FB7185]/25 hover:bg-[#FB7185]/10 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" /> Delete post
            </button>
          )}
        </aside>
      </div>
    </div>
  );
};
