import { useEffect, useState } from 'react';
import { api, ApiError } from './api';
import { LAB_POSTS } from '../data/portfolio';
import { labPostToPost, Post, PostSummary } from './posts-shared';

// Posts come from the API. If it is unreachable, the built-in posts keep the blog readable.
const FALLBACK: Post[] = LAB_POSTS.map(labPostToPost).sort((a, b) => b.date.localeCompare(a.date));

let listCache: Promise<PostSummary[]> | null = null;

const loadList = () =>
  (listCache ??= api
    .posts()
    .then((r) => r.posts)
    .catch(() => FALLBACK));

/** Call after publishing/editing so the public pages refetch. */
export function invalidatePosts() {
  listCache = null;
}

export function usePostList() {
  const [posts, setPosts] = useState<PostSummary[] | null>(null);
  useEffect(() => {
    let live = true;
    loadList().then((p) => live && setPosts(p));
    return () => {
      live = false;
    };
  }, []);
  return posts;
}

export type PostState = { status: 'loading' } | { status: 'missing' } | { status: 'ready'; post: Post };

export function usePost(id: string): PostState {
  const [state, setState] = useState<PostState>({ status: 'loading' });
  useEffect(() => {
    let live = true;
    if (!id) {
      setState({ status: 'missing' });
      return;
    }
    api
      .post(id)
      .then((r) => live && setState({ status: 'ready', post: r.post }))
      .catch((err) => {
        if (!live) return;
        // A real 404 means the post is gone; anything else means the API is down.
        const fb = !(err instanceof ApiError && err.status === 404) && FALLBACK.find((p) => p.id === id);
        setState(fb ? { status: 'ready', post: fb } : { status: 'missing' });
      });
    return () => {
      live = false;
    };
  }, [id]);
  return state;
}
