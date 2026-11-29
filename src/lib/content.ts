// Build-time only: where the static pages get their posts.
//
// The server exports every live post to a JSON file and then runs `astro build`
// (see server/index.mjs). Without that file (fresh clone, CI, `astro dev` before
// the API has run) the built-in posts are used, so the site always builds.
import fs from 'node:fs';
import path from 'node:path';
import { LAB_POSTS } from '../data/portfolio';
import { labPostToPost, type Post, type PostSummary } from './posts-shared';

const FILE = process.env.POSTS_JSON || path.resolve('server/data/posts.json');

export function getPosts(): Post[] {
  let posts: Post[];
  try {
    posts = JSON.parse(fs.readFileSync(FILE, 'utf8')).posts;
  } catch {
    posts = LAB_POSTS.map(labPostToPost);
  }
  return posts.filter((p) => p.status === 'published').sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));
}

export const toSummary = ({ body: _b, status: _s, updatedAt: _u, ...rest }: Post): PostSummary => rest;
