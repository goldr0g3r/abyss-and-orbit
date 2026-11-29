# Anandhu Prakash: Portfolio

React + Vite + Tailwind frontend, with a zero-dependency Node backend (`node:http` + `node:sqlite`).

## Development

Run the API and the site in two terminals:

```bash
npm run server   # API on http://localhost:8787 (bundles server/ with esbuild first)
npm run dev      # Vite on http://localhost:5173, proxies /api -> :8787
```

The site still renders if the API is down: counters show "—", the terminal falls back to static commands, and the form shows an error with the email address.

## Production

```bash
npm run build    # type-check, build the frontend to dist/, bundle the server to server/dist/
npm start        # serves dist/ and /api on $PORT (default 8787)
```

Requires Node >= 22.13 (for `node:sqlite`). The database is created at `server/data/portfolio.db`.

| Env var              | Purpose                                                              |
| -------------------- | -------------------------------------------------------------------- |
| `PORT`               | HTTP port (default 8787)                                             |
| `DB_PATH`            | SQLite file location                                                 |
| `ADMIN_TOKEN`        | Enables `GET /api/admin/messages` with `Authorization: Bearer <token>` |
| `NOTIFY_WEBHOOK_URL` | Discord/Slack webhook pinged for every new contact message           |
| `TRUST_PROXY=1`      | Use `X-Forwarded-For` for the client IP when behind nginx/Caddy/etc. |

## API

| Method | Path                         | What it does                                           |
| ------ | ---------------------------- | ------------------------------------------------------ |
| GET    | `/api/health`                | Liveness check                                         |
| GET    | `/api/stats`                 | Visits, reads, kudos and message counts                |
| POST   | `/api/visit`                 | Counts a visit (at most once per visitor per 30 min)   |
| POST   | `/api/posts/:id/view`        | Counts a field-note read (once per visitor per 10 min) |
| POST   | `/api/projects/:id/kudos`    | One kudos per visitor per project                      |
| POST   | `/api/terminal`              | `{ cmd }` → `{ lines }` for the live console           |
| POST   | `/api/contact`               | `{ name, email, message }`, validated and rate-limited (5/hour) |
| GET    | `/api/admin/messages`        | List messages (needs `ADMIN_TOKEN`)                    |

Visitor IPs are never stored: only a salted SHA-256 hash, used for de-duplication and rate limits.

Read your messages:

```bash
curl -H "Authorization: Bearer $ADMIN_TOKEN" http://localhost:8787/api/admin/messages
```
