// Shared by the frontend and the server bundle: post types and pure helpers.
import type { LabPost } from '../data/portfolio';

export const DOMAINS = ['EMBEDDED', 'MARINE', 'SPACE'] as const;
export type PostDomain = (typeof DOMAINS)[number];
export type PostStatus = 'draft' | 'published';

/** What lists and cards need. */
export interface PostSummary {
  id: string;
  logCode: string;
  title: string;
  excerpt: string;
  domain: PostDomain;
  tags: string[];
  date: string; // YYYY-MM-DD
  readTime: string;
}

/** A full post; `body` is Markdown. */
export interface Post extends PostSummary {
  body: string;
  status: PostStatus;
  updatedAt?: string;
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);

export function readTimeFor(markdown: string) {
  const words = markdown.replace(/```[\s\S]*?```/g, ' ').split(/\s+/).filter(Boolean).length;
  return `${Math.max(1, Math.round(words / 200))} MIN READ`;
}

/** Converts the original structured posts into Markdown (used to seed the database). */
export function labPostToMarkdown(p: LabPost) {
  const out: string[] = [];
  for (const s of p.sections) {
    out.push(`## ${s.heading}`);
    out.push(...s.body);
    if (s.code) out.push('```' + s.code.lang + '\n' + s.code.content + '\n```');
    if (s.callout) out.push('> ' + s.callout);
  }
  return out.join('\n\n');
}

export function labPostToPost(p: LabPost): Post {
  return {
    id: p.id,
    logCode: p.logCode,
    title: p.title,
    excerpt: p.excerpt,
    domain: p.domain,
    tags: p.tags,
    date: p.date,
    readTime: p.readTime,
    body: labPostToMarkdown(p),
    status: 'published',
  };
}
