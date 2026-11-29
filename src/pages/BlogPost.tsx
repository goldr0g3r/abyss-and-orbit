import React, { useEffect } from 'react';
import { ArrowLeft, ArrowRight, Eye } from 'lucide-react';
import { LAB_POSTS } from '../data/portfolio';
import { Link, useDocumentTitle } from '../lib/router';
import { useStats } from '../lib/stats';

export const BlogPost: React.FC<{ id: string }> = ({ id }) => {
  const idx = LAB_POSTS.findIndex((p) => p.id === id);
  const post = idx >= 0 ? LAB_POSTS[idx] : null;
  const { stats, recordView } = useStats();

  useDocumentTitle(post ? `${post.title} · Anandhu Prakash` : 'Post not found · Anandhu Prakash');

  useEffect(() => {
    if (post) recordView(post.id);
  }, [post, recordView]);

  if (!post) {
    return (
      <main className="max-w-3xl mx-auto px-5 sm:px-8 pt-40 pb-32 text-center space-y-6">
        <div className="font-whisper text-xs tracking-[0.3em] text-[#FB7185]">404 · SIGNAL LOST</div>
        <h1 className="font-sculptural text-4xl font-bold text-white">That post doesn’t exist.</h1>
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#2DD4BF] text-[#02040A] text-sm font-semibold"
        >
          <ArrowLeft className="w-4 h-4" /> Back to the blog
        </Link>
      </main>
    );
  }

  const prev = LAB_POSTS[idx - 1];
  const next = LAB_POSTS[idx + 1];

  return (
    <main className="relative">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[min(760px,100%)] h-[360px] rounded-full bg-[#0E7490]/15 blur-[110px]"
      />
      <article className="relative max-w-3xl mx-auto px-4 sm:px-8 pt-28 sm:pt-32 pb-16">
        <Link
          to="/blog"
          className="inline-flex items-center gap-2 py-3 font-whisper text-xs text-[#8492A6] hover:text-[#2DD4BF] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> All posts
        </Link>

        <header className="mt-8 space-y-5 pb-10 border-b border-white/[0.06]">
          <div className="flex flex-wrap items-center gap-3 font-whisper text-xs text-[#64748B]">
            <span className="px-3 py-1 rounded-full bg-[#38BDF8]/10 text-[#38BDF8] border border-[#38BDF8]/20">
              {post.domain}
            </span>
            <span>{post.logCode}</span>
            <span>·</span>
            <span>{post.date}</span>
            <span>·</span>
            <span>{post.readTime}</span>
            {stats && (
              <span className="inline-flex items-center gap-1">
                · <Eye className="w-3 h-3" /> {stats.postViews[post.id] ?? 0} {(stats.postViews[post.id] ?? 0) === 1 ? 'read' : 'reads'}
              </span>
            )}
          </div>
          <h1 className="font-sculptural text-[1.75rem] sm:text-[2.6rem] font-extrabold leading-[1.12] tracking-tight text-white">
            {post.title}
          </h1>
          <p className="text-lg text-[#8492A6] leading-relaxed">{post.excerpt}</p>
        </header>

        <div className="pt-10 space-y-12">
          {post.sections.map((section) => (
            <section key={section.heading} className="space-y-4">
              <h2 className="font-sculptural text-xl sm:text-2xl font-bold text-white">{section.heading}</h2>
              {section.body.map((para, i) => (
                <p key={i} className="text-[16px] sm:text-[17px] leading-[1.85] text-[#B4C0D0]">
                  {para}
                </p>
              ))}
              {section.code && (
                <div className="rounded-2xl overflow-hidden border border-white/[0.07] bg-[#03060C]">
                  <div className="px-4 py-2 border-b border-white/[0.06] font-whisper text-[10px] uppercase tracking-widest text-[#64748B]">
                    {section.code.lang}
                  </div>
                  <pre className="p-4 font-whisper text-[12px] sm:text-[13px] text-[#E2E8F0] overflow-x-auto leading-relaxed">
                    <code>{section.code.content}</code>
                  </pre>
                </div>
              )}
              {section.callout && (
                <blockquote className="pl-5 py-1 border-l-2 border-[#2DD4BF] text-[15px] text-[#E2E8F0] leading-relaxed italic">
                  {section.callout}
                </blockquote>
              )}
            </section>
          ))}
        </div>

        <footer className="mt-14 pt-8 border-t border-white/[0.06] space-y-10">
          <div className="flex flex-wrap gap-2">
            {post.tags.map((tag) => (
              <span
                key={tag}
                className="px-3 py-1 rounded-full font-whisper text-[11px] bg-white/[0.03] border border-white/[0.07] text-[#8492A6]"
              >
                #{tag}
              </span>
            ))}
          </div>

          <nav aria-label="More posts" className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {prev ? (
              <Link
                to={`/blog/${prev.id}`}
                className="group p-5 rounded-2xl border border-white/[0.06] bg-[#070B14] hover:border-[#2DD4BF]/40 transition-colors"
              >
                <div className="flex items-center gap-1.5 font-whisper text-[10px] tracking-widest text-[#64748B]">
                  <ArrowLeft className="w-3 h-3" /> PREVIOUS
                </div>
                <div className="mt-2 text-sm font-semibold text-white group-hover:text-[#2DD4BF] transition-colors">
                  {prev.title}
                </div>
              </Link>
            ) : (
              <span className="hidden sm:block" />
            )}
            {next && (
              <Link
                to={`/blog/${next.id}`}
                className="group p-5 rounded-2xl border border-white/[0.06] bg-[#070B14] hover:border-[#2DD4BF]/40 transition-colors sm:text-right"
              >
                <div className="flex sm:justify-end items-center gap-1.5 font-whisper text-[10px] tracking-widest text-[#64748B]">
                  NEXT <ArrowRight className="w-3 h-3" />
                </div>
                <div className="mt-2 text-sm font-semibold text-white group-hover:text-[#2DD4BF] transition-colors">
                  {next.title}
                </div>
              </Link>
            )}
          </nav>
        </footer>
      </article>
    </main>
  );
};
