import React from 'react';

// Small Markdown renderer that builds React elements (never raw HTML), so post
// content can't inject scripts. Supports: ## headings, paragraphs, **bold**,
// *italic*, `code`, [links](url), ![images](url), > quotes, - / 1. lists,
// ``` fenced code ```, and --- rules.

const safeUrl = (url: string) => (/^(https?:|mailto:|\/|#|\.{0,2}\/)/i.test(url.trim()) ? url.trim() : null);

const INLINE =
  /(`[^`]+`)|(!\[[^\]]*\]\([^)\s]+(?:\s+"[^"]*")?\))|(\[[^\]]+\]\([^)\s]+\))|(\*\*[^*]+\*\*|__[^_]+__)|(\*[^*\s][^*]*\*|_[^_\s][^_]*_)/g;

function inline(text: string, keyBase = ''): React.ReactNode[] {
  const out: React.ReactNode[] = [];
  let last = 0;
  let i = 0;
  for (const m of text.matchAll(INLINE)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push(text.slice(last, idx));
    const tok = m[0];
    const key = `${keyBase}-${i++}`;
    if (m[1]) {
      out.push(
        <code key={key} className="px-1.5 py-0.5 rounded-md bg-white/[0.06] border border-white/[0.06] font-whisper text-[0.88em] text-[#E2E8F0]">
          {tok.slice(1, -1)}
        </code>
      );
    } else if (m[2]) {
      const [, alt, src] = tok.match(/^!\[([^\]]*)\]\(([^)\s]+)/) ?? [];
      const url = safeUrl(src ?? '');
      out.push(url ? <img key={key} src={url} alt={alt} loading="lazy" className="inline-block max-w-full rounded-xl" /> : alt);
    } else if (m[3]) {
      const [, label, href] = tok.match(/^\[([^\]]+)\]\(([^)\s]+)\)/) ?? [];
      const url = safeUrl(href ?? '');
      const external = url != null && /^https?:/i.test(url);
      out.push(
        url ? (
          <a
            key={key}
            href={url}
            {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
            className="text-[#2DD4BF] underline decoration-[#2DD4BF]/40 underline-offset-4 hover:decoration-[#2DD4BF]"
          >
            {inline(label, key)}
          </a>
        ) : (
          label
        )
      );
    } else if (m[4]) {
      out.push(
        <strong key={key} className="font-semibold text-white">
          {inline(tok.slice(2, -2), key)}
        </strong>
      );
    } else if (m[5]) {
      out.push(<em key={key}>{inline(tok.slice(1, -1), key)}</em>);
    }
    last = idx + tok.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

type Block =
  | { t: 'h'; level: 2 | 3 | 4; text: string }
  | { t: 'p'; text: string }
  | { t: 'code'; lang: string; text: string }
  | { t: 'quote'; text: string }
  | { t: 'ul' | 'ol'; items: string[] }
  | { t: 'img'; alt: string; src: string; caption?: string }
  | { t: 'hr' };

export function parseBlocks(src: string): Block[] {
  const lines = src.replace(/\r\n/g, '\n').split('\n');
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) {
      i++;
      continue;
    }
    const fence = line.match(/^```\s*([\w+-]*)/);
    if (fence) {
      const body: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) body.push(lines[i++]);
      i++; // closing fence
      blocks.push({ t: 'code', lang: fence[1] || 'text', text: body.join('\n') });
      continue;
    }
    const h = line.match(/^(#{1,4})\s+(.*)$/);
    if (h) {
      blocks.push({ t: 'h', level: Math.max(2, h[1].length) as 2 | 3 | 4, text: h[2].trim() });
      i++;
      continue;
    }
    if (/^(-{3,}|\*{3,})\s*$/.test(line)) {
      blocks.push({ t: 'hr' });
      i++;
      continue;
    }
    const img = line.trim().match(/^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/);
    if (img) {
      blocks.push({ t: 'img', alt: img[1], src: img[2], caption: img[3] });
      i++;
      continue;
    }
    if (/^>\s?/.test(line)) {
      const body: string[] = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) body.push(lines[i++].replace(/^>\s?/, ''));
      blocks.push({ t: 'quote', text: body.join(' ') });
      continue;
    }
    const listRe = /^\s*([-*+]|\d+[.)])\s+/;
    if (listRe.test(line)) {
      const ordered = /^\s*\d/.test(line);
      const items: string[] = [];
      while (i < lines.length && lines[i].trim()) {
        if (listRe.test(lines[i])) items.push(lines[i].replace(listRe, ''));
        else items[items.length - 1] += ' ' + lines[i].trim(); // wrapped item
        i++;
      }
      blocks.push({ t: ordered ? 'ol' : 'ul', items });
      continue;
    }
    const body: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() &&
      !/^(```|#{1,4}\s|>|\s*([-*+]|\d+[.)])\s)/.test(lines[i])
    ) {
      body.push(lines[i++].trim());
    }
    if (body.length) blocks.push({ t: 'p', text: body.join(' ') });
    else i++;
  }
  return blocks;
}

export const Markdown: React.FC<{ source: string }> = ({ source }) => (
  <div className="space-y-6">
    {parseBlocks(source).map((b, i) => {
      const k = String(i);
      switch (b.t) {
        case 'h':
          return b.level === 2 ? (
            <h2 key={k} className="font-sculptural text-xl sm:text-2xl font-bold text-white pt-6 first:pt-0">
              {inline(b.text, k)}
            </h2>
          ) : (
            <h3 key={k} className="font-sculptural text-lg sm:text-xl font-semibold text-white pt-3">
              {inline(b.text, k)}
            </h3>
          );
        case 'p':
          return (
            <p key={k} className="text-[16px] sm:text-[17px] leading-[1.85] text-[#B4C0D0]">
              {inline(b.text, k)}
            </p>
          );
        case 'code':
          return (
            <div key={k} className="rounded-2xl overflow-hidden border border-white/[0.07] bg-[#03060C]">
              <div className="px-4 py-2 border-b border-white/[0.06] font-whisper text-[10px] uppercase tracking-widest text-[#64748B]">
                {b.lang}
              </div>
              <pre className="p-4 font-whisper text-[12px] sm:text-[13px] text-[#E2E8F0] overflow-x-auto leading-relaxed">
                <code>{b.text}</code>
              </pre>
            </div>
          );
        case 'quote':
          return (
            <blockquote key={k} className="pl-5 py-1 border-l-2 border-[#2DD4BF] text-[15px] text-[#E2E8F0] leading-relaxed italic">
              {inline(b.text, k)}
            </blockquote>
          );
        case 'ul':
        case 'ol': {
          const Tag = b.t;
          return (
            <Tag
              key={k}
              className={`pl-6 space-y-2 text-[16px] sm:text-[17px] leading-[1.75] text-[#B4C0D0] marker:text-[#2DD4BF] ${
                b.t === 'ul' ? 'list-disc' : 'list-decimal'
              }`}
            >
              {b.items.map((it, j) => (
                <li key={j}>{inline(it, `${k}-${j}`)}</li>
              ))}
            </Tag>
          );
        }
        case 'img': {
          const url = safeUrl(b.src);
          if (!url) return null;
          return (
            <figure key={k} className="space-y-2">
              <img src={url} alt={b.alt} loading="lazy" className="w-full rounded-2xl border border-white/[0.07]" />
              {(b.caption || b.alt) && (
                <figcaption className="font-whisper text-xs text-[#64748B] text-center">{b.caption || b.alt}</figcaption>
              )}
            </figure>
          );
        }
        case 'hr':
          return <hr key={k} className="border-white/[0.08]" />;
      }
    })}
  </div>
);
