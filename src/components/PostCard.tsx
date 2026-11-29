import React from 'react';
import { ArrowUpRight, Eye } from 'lucide-react';
import type { PostSummary } from '../lib/posts-shared';
import { Link } from '../lib/router';
import { useStats } from '../lib/stats';

export const PostCard: React.FC<{ post: PostSummary }> = ({ post }) => {
  const { stats } = useStats();
  return (
    <Link
      to={`/blog/${post.id}`}
      className="group relative p-5 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-5 rounded-3xl border border-white/[0.06] bg-[#070B14] hover:bg-[#0A101C] hover:border-[#38BDF8]/35 hover:-translate-y-0.5 transition-all duration-300 overflow-hidden focus-visible:outline-2 focus-visible:outline-[#2DD4BF]"
    >
      <div className="absolute left-0 top-0 bottom-0 w-1 bg-gradient-to-b from-[#2DD4BF] to-[#38BDF8] scale-y-0 group-hover:scale-y-100 origin-top transition-transform duration-300" />
      <div className="space-y-2 max-w-2xl">
        <div className="flex flex-wrap items-center gap-2.5 font-whisper text-xs text-[#64748B]">
          <span className="px-2.5 py-0.5 rounded-full bg-[#38BDF8]/10 text-[#38BDF8]">{post.domain}</span>
          <span>{post.date}</span>
          <span>·</span>
          <span>{post.readTime}</span>
          {stats && (
            <span className="inline-flex items-center gap-1">
              · <Eye className="w-3 h-3" /> {stats.postViews[post.id] ?? 0}
            </span>
          )}
        </div>
        <h3 className="font-sculptural text-xl sm:text-2xl font-semibold text-white group-hover:text-[#2DD4BF] transition-colors">
          {post.title}
        </h3>
        <p className="text-sm text-[#8492A6] leading-relaxed">{post.excerpt}</p>
      </div>
      <div className="shrink-0 grid place-items-center w-12 h-12 rounded-full bg-white/[0.03] border border-white/10 text-[#E2E8F0] group-hover:bg-[#2DD4BF] group-hover:text-[#02040A] group-hover:rotate-45 transition-all duration-300 self-start md:self-center">
        <ArrowUpRight className="w-5 h-5" />
      </div>
    </Link>
  );
};
