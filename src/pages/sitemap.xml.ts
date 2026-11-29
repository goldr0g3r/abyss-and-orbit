import type { APIRoute } from 'astro';
import { getPosts } from '../lib/content';

export const GET: APIRoute = ({ site }) => {
  const posts = getPosts();
  const u = (p: string) => new URL(p, site).href;
  const entries = [
    { loc: u('/'), lastmod: posts[0]?.date },
    { loc: u('/blog'), lastmod: posts[0]?.date },
    ...posts.map((p) => ({ loc: u(`/blog/${p.id}`), lastmod: (p.updatedAt ?? p.date).slice(0, 10) })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${entries.map((e) => `  <url><loc>${e.loc}</loc>${e.lastmod ? `<lastmod>${e.lastmod}</lastmod>` : ''}</url>`).join('\n')}
</urlset>
`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
