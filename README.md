# Book Arcade

## Archived twin decision — 2026-10-15 (BOO-197)

This repository remains canonical. The former website-owner alias resolves to
[`bookchaowalit-website/games-game-collection-web`](https://github.com/bookchaowalit-website/games-game-collection-web),
which GitHub currently reports as archived. Compare its source commit
[`df7ff62ffa6e7ad04c3556cfb837b3e3af32fd21`](https://github.com/bookchaowalit-website/games-game-collection-web/tree/df7ff62ffa6e7ad04c3556cfb837b3e3af32fd21)
against this repository's pre-note commit
`45f1db544ffe9c6f595b192823bb0ca0eee590e4` (17 versus 97 tracked files).
The older 16-file inventory predates the twin's added `LICENSE`.

| Twin-only content or difference | Decision / current port state |
|---|---|
| `DESIGN.md` (20 lines); cabinet-archive redesign `06822d683341523bb7fe24de2ae49161a33974fe`, dated 2026-08-23 | Retain as archived design reference; the file is absent here |
| `app/page.tsx` (40 lines): third-party game library, search/status filters, add/eject and `game-collection-v2` localStorage | Not ported. This is a personal library tracker; canonical Book Arcade ships playable original games |
| `app/globals.css`, `app/layout.tsx`: archive-paper/cabinet palette, DM Serif Display/DM Mono and cabinet composition | Not ported; keep the canonical arcade visual system |
| `README.md`, `PRODUCT.md` | Distinct twin product/design narrative; preserve in archived history rather than replacing the canonical brief |
| `app/more-projects/page.tsx` | Different sibling-directory presentation; no unique library capability to migrate |
| `package.json`, `package-lock.json`, `tsconfig.json` | Configuration differences, not unique product content; no dependency/config copy |

The other seven tracked files are byte-identical boilerplate/assets (including
`LICENSE`), not evidence that the cabinet redesign was ported. **Decision:
retain the archived twin as historical reference; migrate no unique feature in
this step.** No content was invented in the twin, respecting canonical-twins
registry rule 3. This note records the unique-content decision; it does not
claim a new deployment, public-link migration, archive action or owner release
approval. The twin was not edited or unarchived.

A small arcade of games by [bookchaowalit](https://bookchaowalit.com), built in
public. The first twelve playable games, **Neon Harvest**, **Signal Shift**,
**Gridline**, **Five Night Stall**, **Pulse Parade**, **Card Cascade**, **Six Night Scrap**, **Goal Line**, **Which Room Hums**, **Pocket Foundry**, **Lantern Route**, and
**Three Prism Run**, are now shipped. The homepage tracks the remaining arcade layer as planned work instead of
hiding behind a vague "coming soon" promise. See [`PRODUCT.md`](./PRODUCT.md)
for the product brief.

## Run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Structure

```
app/
├── page.tsx           # homepage: hero, build-status ladder, game links
├── games/neon-harvest/    # first playable arcade game
├── games/signal-shift/    # second playable puzzle game
├── games/gridline/        # third playable tactical game
├── games/midnight-market/ # fourth playable simulation game
├── games/pulse-parade/    # fifth playable rhythm game
├── games/card-cascade/    # sixth playable roguelite game
├── games/last-light/      # seventh playable survival game
├── games/goal-line/       # eighth playable sports game
├── games/echo-chamber/    # ninth playable horror deduction game
├── games/pocket-foundry/  # tenth playable automation game
├── games/lantern-route/   # eleventh playable interactive narrative game
├── games/prism-drift/     # twelfth playable gravity platformer game
├── not-found.tsx       # 404 in the same Reader frame
├── reader-shell.css    # shared Reader shell (copied byte for byte, see READER.md)
├── api/mcp/             # read-only MCP endpoint: `list_games` tool
├── sitemap.ts           # generated from lib/games.ts
└── globals.css          # Reader shell import, plus the arcade tokens the game panels use
components/
├── reader-shell.tsx     # shared Reader shell pieces
├── browser-frames.ts    # the browser clock and frame callbacks for the engine loop
└── arcade.tsx           # ArcadeFrame (top bar + footer) and GamePage (head, game, facts, previous/next)
lib/
├── games.ts             # game catalog (source of truth for sitemap, headers, MCP)
├── <game>.ts            # pure rules for each game, unit-tested in tests/
├── engine.ts            # fixed time step loop, collision helpers, input state
└── mcp.ts, site.ts, roadmap.ts
```

## Shared engine

[`lib/engine.ts`](./lib/engine.ts) has no DOM access; the client passes in the clock and frame callbacks.

| Part | What it does | Used by |
|---|---|---|
| `createFixedStep`, `startLoop` | turns frames into equal game steps | Neon Harvest (240 steps a second), Pulse Parade (1,000) |
| `overlapsBox`, `isInGrid` | square hit boxes (touching is not a hit), grid bounds | Neon Harvest, Three Prism Run |
| `actionForKey`, `createInputState` | key bindings, held keys | Neon Harvest; Pulse Parade and Three Prism Run use the bindings only |

Limits:

- One frame adds at most 50 ms of game time. A long pause does not make the game jump, and below 20 frames a second
  the game runs slower than the clock.
- Input is read once per frame, so a press takes effect on the next frame. `tests/engine.test.ts` shows equal results
  at 30, 60 and 144 frames a second for inputs that change at moments all three rates share.
- There is no interpolation between steps, no touch or gamepad handling, and no physics beyond box overlap. Collisions
  are checked at each step, so anything that crosses a whole box within one step would be missed.
- The other games are turn-based and do not use the engine.

## Test

```bash
npm run lint && npm run typecheck && npm test && npm run build
```

CI (`.github/workflows/ci.yml`) runs the same four commands. Tests run in Vitest with a 92% line gate
(the canvas game clients are excluded; their rules in `lib/<game>.ts` are covered). Adding a game means
adding it to `lib/games.ts`; `tests/games.test.ts` fails until the route folder, social card, page slug
and canonical path all exist.

Browser accessibility check (run by hand, not yet in CI): `npx playwright install chromium` once, then
`npm run test:e2e`. It builds and serves the app, then on the home page and every game
route checks that axe reports no serious or critical violation and that no CSS transition or animation
is left on under `prefers-reduced-motion: reduce`, as each page first loads.

## Live

https://game-collection.bookchaowalit.com (Vercel project `bookchaowalit-game-collection-frontend`,
deployed from `main` by Vercel's Git integration; CI does not deploy).

Verify what is live:

```bash
curl -s https://game-collection.bookchaowalit.com/api/health   # {"status":"ok",...,"commit":"<7-char sha>"}
git fetch origin main   # FETCH_HEAD is now the commit GitHub has on main, not a stale local copy
bash scripts/deploy-smoke.sh https://game-collection.bookchaowalit.com "$(git rev-parse FETCH_HEAD)"
```

The script checks the home page, that `/api/health` reports the expected commit, and one game route.
`.github/workflows/deploy-smoke.yml` runs it after each successful Production deployment and can be
started by hand. Deploy, health check and rollback steps: [`RUNBOOK.md`](./RUNBOOK.md).

`/more-projects` redirects permanently (308) to https://bookchaowalit.com/.

Design tokens follow the shared Book Design System doc (solo-empire workspace: docs/systems/book-design-system.md — not part of this repo) —
ink/paper neutrals plus one domain accent (`Game`, magenta-purple). Since 2026-11-19 the page frame
(home, game page heads, 404) uses the shared Reader shell in Geist; the `Press Start 2P` pixel face
and the arcade tokens stay only inside the game panels. The home page has one filled CTA (Play Neon
Harvest), plain links to the game list and the source, and one card per game with a real gameplay
cover (`public/covers/<slug>.webp`, 640 x 400, see below); the first three covers load at once, the rest lazily.

## Game covers

Each home-page card shows a picture from its game: `public/covers/<slug>.webp`. Re-capture them after a
change to a game:

```bash
npm run build && npx next start -p 3110 &
PLAYWRIGHT_MODULE=/path/to/node_modules/playwright node scripts/capture-covers.mjs --base http://127.0.0.1:3110
```

The script needs ImageMagick 7 with WebP (`magick`). Each game's start steps are in `COVER_PLANS` in
`scripts/capture-covers.mjs`; add a step there when a game needs input before it shows play. Look at every new
cover before committing it (a black frame, a menu with no play, or an empty canvas is not a cover). The alt text
is `coverAlt` in `lib/games.ts`; update it when the picture changes.

## Status

Stage 1 (visual identity & shell) shipped 2026-08-04. Stage 2 (playable game
layer) shipped with Neon Harvest, Signal Shift, Gridline, Five Night Stall,
Pulse Parade, Card Cascade, Six Night Scrap, Goal Line, Which Room Hums, Pocket Foundry,
Lantern Route, and Three Prism Run. Stage 3 (full arcade) is in progress
— the select screen and high scores remain next.
