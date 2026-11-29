import type { Post } from './posts-shared';

// Thin client for the portfolio backend (server/index.mjs). Every call degrades
// gracefully: if the API is offline, the site still renders with static content.

export interface SiteStats {
  visits: number;
  messages: number;
  totalReads: number;
  totalKudos: number;
  postViews: Record<string, number>;
  kudos: Record<string, number>;
  myKudos: string[];
  uptimeSeconds: number;
}

export class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public fields?: Record<string, string>
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error ?? `Request failed (${res.status})`, res.status, data.fields);
  return data as T;
}

const post = <T>(path: string, body?: unknown) =>
  request<T>(path, { method: 'POST', body: body ? JSON.stringify(body) : undefined });

export interface AdminPost extends Omit<Post, 'body'> {
  body?: string;
}
export interface AdminMessage {
  id: number;
  name: string;
  email: string;
  message: string;
  created_at: string;
}
export interface BuildState {
  state: 'idle' | 'queued' | 'building' | 'failed';
  lastBuiltAt: string | null;
  durationMs: number | null;
  error: string | null;
}
export type PostInput = Pick<Post, 'title' | 'excerpt' | 'domain' | 'tags' | 'date' | 'body' | 'status'> & { id?: string };

const authed = (token: string, init: RequestInit = {}): RequestInit => ({
  ...init,
  headers: { Authorization: `Bearer ${token}` },
});

export const admin = {
  session: (t: string) => request<{ ok: true }>('/admin/session', authed(t)),
  posts: (t: string) => request<{ posts: AdminPost[] }>('/admin/posts', authed(t)),
  post: (t: string, id: string) => request<{ post: Post }>(`/admin/posts/${id}`, authed(t)),
  create: (t: string, body: PostInput) =>
    request<{ post: Post }>('/admin/posts', authed(t, { method: 'POST', body: JSON.stringify(body) })),
  update: (t: string, id: string, body: PostInput) =>
    request<{ post: Post }>(`/admin/posts/${id}`, authed(t, { method: 'PUT', body: JSON.stringify(body) })),
  remove: (t: string, id: string) => request<{ ok: true }>(`/admin/posts/${id}`, authed(t, { method: 'DELETE' })),
  build: (t: string) => request<BuildState>('/admin/build', authed(t)),
  rebuild: (t: string) => request<BuildState>('/admin/build', authed(t, { method: 'POST' })),
  messages: (t: string) => request<{ total: number; messages: AdminMessage[] }>('/admin/messages?limit=200', authed(t)),
};

export const api = {
  stats: () => request<SiteStats>('/stats'),
  visit: () => post<{ visits: number }>('/visit'),
  viewPost: (id: string) => post<{ id: string; views: number }>(`/posts/${id}/view`),
  kudos: (id: string) => post<{ id: string; kudos: number; added: boolean }>(`/projects/${id}/kudos`),
  terminal: (cmd: string) => post<{ lines: string[] }>('/terminal', { cmd }),
  contact: (payload: { name: string; email: string; message: string; company?: string }) =>
    post<{ ok: true; id?: number }>('/contact', payload),
};
