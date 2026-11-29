import React, { useState } from 'react';
import { Rss } from 'lucide-react';
import { DomainCategory } from '../data/portfolio';
import { usePostList } from '../lib/posts';
import { PostCard } from '../components/PostCard';
import { Reveal } from '../components/effects';
import { useDocumentTitle } from '../lib/router';

export const BlogIndex: React.FC = () => {
  useDocumentTitle('Blog · Anandhu Prakash');
  const [filter, setFilter] = useState<DomainCategory>('ALL');
  const all = usePostList();
  const posts = all ? (filter === 'ALL' ? all : all.filter((p) => p.domain === filter)) : [];

  return (
    <main className="relative max-w-5xl mx-auto px-4 sm:px-8 pt-28 sm:pt-36 pb-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[min(700px,100%)] h-[320px] rounded-full bg-[#0E7490]/15 blur-[100px]"
      />
      <Reveal className="relative space-y-4 mb-12">
        <div className="font-whisper text-xs uppercase tracking-[0.3em] text-[#38BDF8]">Blog</div>
        <h1 className="font-sculptural text-4xl sm:text-6xl font-extrabold tracking-tight text-white">
          Notes from the <span className="text-shimmer">bench.</span>
        </h1>
        <p className="text-base text-[#8492A6] max-w-2xl">
          Long-form write-ups on firmware determinism, power electronics, subsea sealing and attitude control:
          what worked, what failed, and the numbers behind both.
        </p>
        <a
          href="/rss.xml"
          className="inline-flex items-center gap-2 py-2 font-whisper text-xs text-[#8492A6] hover:text-[#FBBF24] transition-colors"
        >
          <Rss className="w-3.5 h-3.5" /> Subscribe via RSS
        </a>
      </Reveal>

      <Reveal delay={100} className="mb-8">
        <div className="inline-flex max-w-full overflow-x-auto gap-1 p-1.5 rounded-full bg-white/[0.02] border border-white/[0.06]">
          {(
            [
              ['ALL', 'All'],
              ['EMBEDDED', 'Embedded'],
              ['MARINE', 'Marine'],
              ['SPACE', 'Space'],
            ] as [DomainCategory, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setFilter(id)}
              className={`px-3 min-[380px]:px-4 py-2.5 sm:py-2 shrink-0 whitespace-nowrap rounded-full text-xs font-medium transition-all cursor-pointer ${
                filter === id
                  ? 'bg-[#2DD4BF] text-[#02040A] font-semibold'
                  : 'text-[#8492A6] hover:text-white hover:bg-white/[0.05]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </Reveal>

      <div className="space-y-4">
        {posts.map((post, i) => (
          <Reveal key={post.id} delay={i * 70}>
            <PostCard post={post} />
          </Reveal>
        ))}
        {!all &&
          [0, 1, 2].map((i) => <div key={i} className="h-36 rounded-3xl border border-white/[0.05] bg-white/[0.02] animate-pulse" />)}
        {all && posts.length === 0 && <p className="text-sm text-[#64748B] py-10 text-center">No posts in this category yet.</p>}
      </div>
    </main>
  );
};
