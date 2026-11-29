# Abyss & Orbit

Personal site and engineering blog of Anandhu Prakash: embedded systems, marine and space robotics.

- **Frontend:** React + Vite + Tailwind. Home page, projects, blog, live terminal, contact form. Works on phones.
- **Backend:** one zero-dependency Node file (`node:http` + `node:sqlite`). Stores blog posts, contact messages and counters in SQLite.
- **Blog studio:** write, preview, schedule and publish posts in the browser at `/admin`.

## Development

Run the API and the site in two terminals:

```bash
ADMIN_TOKEN=dev-token npm run server   # API on http://localhost:8787
```

```bash
npm run dev                            # site on http://localhost:5173, proxies /api to :8787
```

Open http://localhost:5173/admin and sign in with the token to write posts.

The site still renders if the API is down: the blog falls back to the built-in posts, counters show "—" and the terminal uses static commands.

## Writing posts

1. Go to `/admin` and sign in with your `ADMIN_TOKEN`.
2. Click **New post**, write in Markdown, check the **Preview**.
3. **Publish** puts it live. **Save draft** keeps it private. A future date schedules it: it goes live on that day.

Supported Markdown: `##` headings, **bold**, *italic*, `` `code` ``, links, images (`![alt](https://… "caption")`), `>` quotes, lists, fenced code blocks and `---` rules. Content is rendered as React elements, never raw HTML, so a post can't inject scripts.

On first start the database is seeded with the original four posts, which you can edit or delete like any other.

## Deploying

### Docker (recommended)

```bash
cp .env.example .env    # set ADMIN_TOKEN and SITE_URL
docker compose up -d --build
```

The site and API are served on port 8787. Posts and messages live in the `blog-data` volume. Put it behind a reverse proxy for HTTPS (Caddy: `reverse_proxy localhost:8787`) and keep `TRUST_PROXY=1`.

### Any Node host

Needs Node 22.13 or newer (for `node:sqlite`) and a persistent disk for the database.

```bash
npm ci
npm run build    # type-check, build the site to dist/, bundle the server to server/dist/
ADMIN_TOKEN=… SITE_URL=https://your.domain npm start
```

Back up `server/data/portfolio.db` (or the Docker volume): it holds every post.

| Env var              | Purpose                                                                    |
| -------------------- | -------------------------------------------------------------------------- |
| `ADMIN_TOKEN`        | Required to use `/admin`. Generate with `openssl rand -hex 24`             |
| `SITE_URL`           | Public origin for RSS, sitemap and link previews (default: request host)   |
| `PORT`               | HTTP port (default 8787)                                                   |
| `DB_PATH`            | SQLite file location (default `server/data/portfolio.db`)                  |
| `TRUST_PROXY=1`      | Use `X-Forwarded-For` / `X-Forwarded-Proto` behind nginx, Caddy, etc.      |
| `NOTIFY_WEBHOOK_URL` | Discord/Slack webhook pinged for every new contact message                 |

## What the server provides

- `/rss.xml` RSS feed, `/sitemap.xml`, `/robots.txt`
- Per-post `<title>`, description and Open Graph tags in the HTML, so shared links show the post
- A real 404 status for unknown or unpublished posts
- `noindex` on `/admin`

## API

| Method | Path                         | What it does                                            |
| ------ | ---------------------------- | ------------------------------------------------------- |
| GET    | `/api/posts`                 | Published posts (no body)                               |
| GET    | `/api/posts/:id`             | One published post with its Markdown body               |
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

Visitor IPs are never stored: only a salted SHA-256 hash, used for de-duplication and rate limits.
