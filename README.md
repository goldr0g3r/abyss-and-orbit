# Abyss & Orbit

Personal site and engineering blog of Anandhu Prakash: embedded systems, marine and space robotics.

- **Frontend:** [Astro](https://astro.build) builds every page (home, blog, each post, RSS, sitemap) to static HTML. Interactive parts (project filters, kudos, terminal, contact form, admin) are React islands.
- **Backend:** one zero-dependency Node file (`node:http` + `node:sqlite`). Stores posts, contact messages and counters in SQLite, and serves the static site.
- **Publishing:** write in the `/admin` studio. Publishing, editing or deleting a post makes the server run `astro build` in a temp folder and swap it in. The post is live as plain HTML in about 5 seconds.

```
 /admin ──save──▶ API (SQLite) ──▶ posts.json ──▶ astro build ──▶ .dist-next ──swap──▶ dist/ ──▶ visitors
```

## Why static

Every page is pre-rendered HTML with its own title, description, canonical URL, Open Graph/Twitter tags and JSON-LD (`Person`, `Blog`, `BlogPosting`). Crawlers get the full article without running JavaScript, posts ship almost no JS, and unknown URLs return a real 404. Scroll-reveal effects are pure CSS, so nothing is hidden behind JavaScript.

## Development

```bash
ADMIN_TOKEN=dev-token npm run server   # API + static site on http://localhost:8787
npm run dev                            # Astro dev server on http://localhost:5173 (proxies /api)
```

Write posts at http://localhost:5173/admin. The dev server reads the posts the API exported to `server/data/posts.json`; without it, it uses the built-in posts in `src/data/portfolio.ts`.

To check the production output: `npm run build && npm start`, then open http://localhost:8787.

## Writing posts

1. Go to `/admin` and sign in with your `ADMIN_TOKEN`.
2. Click **New post**, write in Markdown, check the **Preview**.
3. **Publish** puts it live after a short rebuild (the header shows "Rebuilding site…" then "Site up to date"). **Save draft** keeps it private and doesn't rebuild. A future date schedules it: the server checks every 10 minutes and rebuilds when it's due.

If a build fails, the previous site stays live and the admin header shows **Build failed** with a Retry button; the error is in the server log.

Supported Markdown: `##` headings, **bold**, *italic*, `` `code` ``, links, images (`![alt](https://… "caption")`), `>` quotes, lists, fenced code blocks and `---` rules. It's rendered to HTML at build time from React elements, never raw HTML, so a post can't inject scripts. The first image in a post becomes its link-preview image.

On first start the database is seeded with the original four posts.

## Deploying

### Docker (recommended)

```bash
cp .env.example .env    # set ADMIN_TOKEN and SITE_URL
docker compose up -d --build
```

The site is served on port 8787. Posts and messages live in the `blog-data` volume. Put it behind a reverse proxy for HTTPS (Caddy: `reverse_proxy localhost:8787`) and keep `TRUST_PROXY=1`.

### Any Node host

Needs Node 22.13 or newer (for `node:sqlite`), a persistent disk, and the project's `node_modules` (the server runs `astro build` itself).

```bash
npm ci
npm run build
ADMIN_TOKEN=… SITE_URL=https://your.domain npm start
```

Back up `server/data/portfolio.db` (or the Docker volume): it holds every post.

| Env var              | Purpose                                                                     |
| -------------------- | --------------------------------------------------------------------------- |
| `ADMIN_TOKEN`        | Required to use `/admin`. Generate with `openssl rand -hex 24`              |
| `SITE_URL`           | Public origin baked into canonical, Open Graph, RSS and sitemap URLs        |
| `PORT`               | HTTP port (default 8787)                                                    |
| `DB_PATH`            | SQLite file location (default `server/data/portfolio.db`)                   |
| `TRUST_PROXY=1`      | Use `X-Forwarded-For` behind nginx, Caddy, etc.                             |
| `AUTO_BUILD=0`       | Don't rebuild automatically (rebuild from the admin or `POST /api/admin/build`) |
| `NOTIFY_WEBHOOK_URL` | Discord/Slack webhook pinged for every new contact message                  |

### Checking SEO scores

With the production server running:

```bash
npx lighthouse http://localhost:8787/ --view
```

## API

| Method | Path                         | What it does                                            |
| ------ | ---------------------------- | ------------------------------------------------------- |
| GET    | `/api/posts`                 | Published posts as JSON (no body)                       |
| POST   | `/api/posts/:id/view`        | Counts a read (once per visitor per 10 min)             |
| GET    | `/api/stats`                 | Visits, reads, kudos and message counts                 |
| POST   | `/api/visit`                 | Counts a visit (at most once per visitor per 30 min)    |
| POST   | `/api/projects/:id/kudos`    | One kudos per visitor per project                       |
| POST   | `/api/terminal`              | `{ cmd }` → `{ lines }` for the live terminal           |
| POST   | `/api/contact`               | `{ name, email, message }`, validated, 5/hour limit     |
| GET    | `/api/health`                | Liveness check                                          |

Admin endpoints need `Authorization: Bearer $ADMIN_TOKEN`. After 10 wrong tokens a visitor is locked out for 15 minutes.

| Method | Path                         | What it does                     |
| ------ | ---------------------------- | -------------------------------- |
| GET    | `/api/admin/posts`           | All posts, including drafts      |
| POST   | `/api/admin/posts`           | Create a post                    |
| GET    | `/api/admin/posts/:id`       | One post with body               |
| PUT    | `/api/admin/posts/:id`       | Update (can change the URL)      |
| DELETE | `/api/admin/posts/:id`       | Delete                           |
| GET    | `/api/admin/messages`        | Contact messages                 |
| GET    | `/api/admin/build`           | Static build status              |
| POST   | `/api/admin/build`           | Force a rebuild                  |

Visitor IPs are never stored: only a salted SHA-256 hash, used for de-duplication and rate limits.
