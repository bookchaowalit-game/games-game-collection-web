# Runbook — Book Arcade (games-game-collection-web)

Next.js app with twelve client-side games. No database, no accounts, no server state: the only server
code is `/api/health` (build marker) and `/api/mcp` (read-only `list_games`). Production is the Vercel
project `bookchaowalit-game-collection-frontend`, served at https://game-collection.bookchaowalit.com.

## Build and check

Node 22 (the version CI uses).

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build
```

`npm test` is Vitest with a 92% line gate. Browser check, by hand (not in CI):
`npx playwright install chromium` once, then `npm run test:e2e`.

## Configure (names only)

| Variable | Where | Notes |
|---|---|---|
| `NEXT_PUBLIC_SENTRY_DSN` | Vercel project env, Production | Optional. Without it Sentry is off (`lib/sentry.ts`). Never commit the value |
| `VERCEL_GIT_COMMIT_SHA` | Set by Vercel on Git deployments | Read by `/api/health`; nothing to configure |

There is no `.env.example` and no other setting. Local runs need no variables.

## Run (local)

```bash
npm run dev                      # http://localhost:3000
npm run build && npm run start   # production build, same port
```

## Deploy

Vercel deploys `main` through its Git integration; CI itself never deploys. When the Production
deployment succeeds, `.github/workflows/deploy-smoke.yml` runs `scripts/deploy-smoke.sh` against the live
site. Merging to `main` is therefore the deploy step: merge only with `ci.yml` green.

## Health check

```bash
curl -s https://game-collection.bookchaowalit.com/api/health
# {"status":"ok","service":"games-game-collection-web","commit":"<7-char sha>"}

git fetch origin main   # FETCH_HEAD is now the commit GitHub has on main, not a stale local copy
bash scripts/deploy-smoke.sh https://game-collection.bookchaowalit.com "$(git rev-parse FETCH_HEAD)"
```

The script checks that the home page shows "Book Arcade", that `/api/health` reports the expected commit
(retried while Vercel moves the production alias) and that `/games/card-cascade` loads. The same check
runs from GitHub: Actions → Deploy smoke → Run workflow (it expects the head of the chosen branch).
`commit` is `null` on a deployment made with the Vercel CLI instead of Git.

There is no uptime probe. Runtime errors reach Sentry only when the DSN is set.

## Rollback

1. In Vercel, roll back to the previous Ready production deployment (dashboard: Deployments → Instant
   Rollback, or `vercel rollback`). Deployments are immutable and there is no data to migrate back.
2. Verify with the script and the commit of the restored deployment:
   `bash scripts/deploy-smoke.sh https://game-collection.bookchaowalit.com <restored-sha>`. A manual run
   of the Deploy smoke workflow expects the head of `main`, so it fails after a correct rollback.
3. Fix on a branch and merge with CI green. After a rollback Vercel stops pointing the production
   domain at new deployments, so the merge builds a deployment but does not go live by itself:
   promote the fix's deployment (dashboard: Deployments → Promote, or `vercel promote <deployment-url>`).
   That also turns automatic production deploys from `main` back on.
4. Verify the fix is live: `bash scripts/deploy-smoke.sh https://game-collection.bookchaowalit.com <fix-sha>`.

The repository has no Git tags or releases; roll back by Vercel deployment, not by tag.

## Owner

Solo operator (bookchaowalit). No multi-person on-call.

## Non-claims

Not proof of production uptime. This file describes the intended flow; the live commit is whatever
`/api/health` reports at the time you ask.
