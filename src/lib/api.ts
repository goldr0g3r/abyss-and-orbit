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

export const api = {
  stats: () => request<SiteStats>('/stats'),
  visit: () => post<{ visits: number }>('/visit'),
  viewPost: (id: string) => post<{ id: string; views: number }>(`/posts/${id}/view`),
  kudos: (id: string) => post<{ id: string; kudos: number; added: boolean }>(`/projects/${id}/kudos`),
  terminal: (cmd: string) => post<{ lines: string[] }>('/terminal', { cmd }),
  contact: (payload: { name: string; email: string; message: string; company?: string }) =>
    post<{ ok: true; id?: number }>('/contact', payload),
};
