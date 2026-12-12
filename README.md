# KnowMe — "How well do you know me?" quiz (MVP)

A mobile-first viral quiz. A creator answers 10 questions about themselves and shares a link. Friends guess the answers, get a score and join a leaderboard, and are then invited to create their own quiz. There is no sign-up, email or payment.

> **KnowMe** is a temporary working brand. Change it in [`client/src/config/brand.js`](client/src/config/brand.js) (it is also injected into `index.html`). Domain and trademark availability have **not** been verified.

## Stack

| Part | Tech |
| --- | --- |
| Client | React 19, Vite, Tailwind CSS v4, React Router (SPA) |
| Server | Node.js 22+ (LTS), Express 5, Mongoose 9, Helmet, CORS, express-rate-limit |
| Database | MongoDB Atlas (in-memory MongoDB for local dev and tests) |
| Tests | Vitest + Supertest + mongodb-memory-server (API), Vitest (client utils), Playwright (browser E2E) |

```
client/src/{pages,components,api,hooks,config,lib}/
server/src/{routes,controllers,services,models,middleware,config,utils}/
server/data/questions.json        # 500 original questions (version-controlled)
server/scripts/seed-questions.js  # one-time / on-demand seed
server/scripts/validate-questions.js
server/tests/                     # API + unit tests
e2e/                              # Playwright create → share → attempt flow
```

## Quick start (local)

Requirements: Node.js 22.12+ (see `.nvmrc`) and npm 10+.

```bash
npm install                       # installs all workspaces from the root lockfile
cp server/.env.example server/.env
cp client/.env.example client/.env
npm run dev                       # API on :3900, web on :5173
```

If `MONGODB_URI` is empty and `NODE_ENV` is not `production`, the API starts an **in-memory MongoDB** and seeds the question bank automatically. Data is lost when the server restarts. The first run downloads a MongoDB binary (about 900 MB, cached afterwards). To use a real database, set `MONGODB_URI` and run `npm run seed` once.

## Scripts (from the repo root)

| Command | What it does |
| --- | --- |
| `npm install` | Install everything |
| `npm run dev` | Run API and client with reload |
| `npm test` | Server API/unit tests and client unit tests |
| `npm run test:e2e` | Playwright browser flow at 360 px mobile and desktop (uses installed Chrome; `PW_CHANNEL=msedge` for Edge) |
| `npm run lint` | ESLint (whole repo) |
| `npm run build` | Production build of the client into `client/dist` |
| `npm start` | Start the API (production) |
| `npm run validate:questions` | Validate the question bank (ids, duplicates, categories, counts, options) |
| `npm run seed` | Upsert the question bank into `MONGODB_URI` (idempotent; never runs on boot) |

`E2E_SCREENSHOTS=1 npm run test:e2e` saves screenshots to `test-results/screens/`. The E2E servers use ports 3911/5181 so they don't clash with a running dev server.

## Environment variables

**server/.env**

| Variable | Required | Example | Notes |
| --- | --- | --- | --- |
| `PORT` | no | `3900` | |
| `MONGODB_URI` | **prod** | `mongodb+srv://…` | Empty in dev → in-memory DB |
| `CLIENT_ORIGIN` | **prod** | `https://knowme.example` | Comma-separated CORS allow-list (exact origins) |
| `PUBLIC_BASE_URL` | **prod** | `https://knowme.example` | Used to build share URLs |
| `NODE_ENV` | **prod** | `production` | |
| `TRUST_PROXY` | behind proxy | `1` | Needed for correct per-IP rate limits on Render/Railway |
| `RATE_LIMIT_CREATE_PER_HOUR` | no | `20` | Quiz creations per IP per hour |
| `RATE_LIMIT_ATTEMPTS_PER_10_MIN` | no | `40` | Attempt submissions per IP per 10 min |
| `RATE_LIMIT_GENERAL_PER_15_MIN` | no | `600` | All API requests per IP per 15 min |

**client/.env**

| Variable | Required | Example |
| --- | --- | --- |
| `VITE_API_BASE_URL` | **prod** | `https://api.knowme.example/api/v1` |
| `VITE_GA_MEASUREMENT_ID` | no | `G-XXXXXXX`. Analytics is a no-op when empty. |

Never commit `.env` files (they are git-ignored).

## API (`/api/v1`)

Errors always use the shape `{ "error": { "code", "message" } }` with status 400/401/403/404/409/413/429/500.

| Method & path | Notes |
| --- | --- |
| `GET /healthz` | `{status:"ok"}` (outside `/api/v1`). `GET /readyz` also pings the DB. |
| `GET /questions?category=&limit=&exclude=` | Random active questions (no answer keys). `GET /questions/categories` lists categories. |
| `POST /quizzes` | `{creatorName, questions:[{questionId, correctOptionId} \| {text, options:[{id,text}], correctOptionId}]}` → `201 {slug, shareUrl, ownerToken}` |
| `GET /quizzes/:slug` | Public: creator name and question/option snapshot. No answers or secrets. |
| `POST /quizzes/:slug/attempts` | `{nickname, answers:[{questionId, optionId}], idempotencyKey}` → `201 {attemptId, score, total, percentage, rank, …}`. Retrying with the same key returns `200` with the same result. |
| `GET /quizzes/:slug/attempts/:id` | Public result summary |
| `GET /quizzes/:slug/leaderboard?offset=&limit=` | Top 20 by default (max 50). Sorted by score desc, submittedAt asc, then id. |
| `GET /quizzes/:slug/manage` | `Authorization: Bearer <ownerToken>`. Creator summary and attempts. |
| `DELETE /quizzes/:slug` | Owner only. Deletes the quiz and all attempts → `204`. |

### Security and privacy design
- Slugs (72-bit), owner tokens (256-bit) and attempt ids (96-bit) come from `crypto.randomBytes`. Only a SHA-256 hash of the owner token is stored, and it is compared in constant time.
- Scoring happens only on the server, using the stored answer snapshot. Client scores, question text and options are ignored. Unknown, duplicate or missing answers are rejected.
- Quizzes store **immutable snapshots**, so editing the bank never changes a published quiz.
- The private management link carries the token in the URL **fragment** (`#token=…`), which is never sent to servers or analytics. The page moves it into `sessionStorage` and removes it from the address bar.
- Security controls: Helmet, a strict CORS allow-list, a 16 KB JSON body limit, rate limits on creation and attempts, control-character stripping, and React text rendering only (no raw HTML).
- Errors are logged without request bodies, tokens or answers. Individual answers of players are not stored at all.
- Analytics events (`landing_view`, `create_started`, `quiz_created`, `share_clicked`, `attempt_started`, `attempt_completed`, `create_from_result`) go through a whitelist adapter. Page paths are sanitised (`/q/:slug`), and automatic GA page views are off.

## Question bank

`server/data/questions.json` holds 500 original questions: favourites 100, friendship 75, love 100, funny 75, food & travel 50, personality 50, childhood 50. Each has exactly four options and no correct answer. Sensitive topics (identity, health, money, sexual history) are excluded. Edit the file, run `npm run validate:questions`, then `npm run seed`. Removed questions are deactivated, not deleted.

## Deployment

> Verify current terms, prices and limits of each host before choosing plans. Nothing here has been deployed yet.

1. **MongoDB Atlas**: create a cluster and a database user with a strong password. Allow network access from your API host's egress IPs. Copy the connection string.
2. **API on Render** (or Railway): use `render.yaml`, or create a Node web service from the repo root:
   - Build: `npm ci --workspace=server --include-workspace-root=false`
   - Start: `npm start --workspace=server`
   - Health check: `/healthz`
   - Env: `NODE_ENV=production`, `TRUST_PROXY=1`, `MONGODB_URI`, `CLIENT_ORIGIN=https://<your-frontend>`, `PUBLIC_BASE_URL=https://<your-frontend>`
3. **Seed once**: from your machine, run `MONGODB_URI="…" npm run seed`, or use a Render shell with `npm run seed -w server`.
4. **Frontend on Vercel**: set the project root directory to `client`. Framework: Vite. Build `npm run build`, output `dist`. Set `VITE_API_BASE_URL=https://<api-host>/api/v1`. `client/vercel.json` already provides the SPA deep-link fallback and basic security headers. HTTPS is automatic on Vercel and Render.
5. Update `client/public/robots.txt` and `sitemap.xml` with the real domain.
6. **Smoke test**: create a quiz on one phone, then open the share link on a **different phone** and play. Check the result, leaderboard, manage link and delete.
