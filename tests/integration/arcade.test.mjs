// The game folders, the MCP route's list, the home page, the game pages, their cover pictures and the sitemap of
// one running build agree.
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { test } from "node:test";

const BASE = process.env.BASE_URL;
if (!BASE) throw new Error("Run these tests with `npm run test:server`.");
const slugs = readdirSync(new URL("../../app/games/", import.meta.url)).sort();
const rpc = await fetch(`${BASE}/api/mcp`, {
  method: "POST",
  headers: { "content-type": "application/json" },
  body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name: "list_games" } }),
});
const games = JSON.parse((await rpc.json()).result.content[0].text);

test("MCP lists one game for every game folder, numbered without gaps", () => {
  assert.deepEqual(games.map((game) => game.path).sort(), slugs.map((slug) => `/games/${slug}`));
  assert.deepEqual(games.map((game) => game.number).sort((a, b) => a - b), games.map((_, index) => index + 1));
});

test("the home page links to every listed game, and each game page is headed by its title", async () => {
  const home = await (await fetch(BASE)).text();
  for (const game of games) {
    assert.ok(home.includes(`href="${game.path}"`), game.path);
    const response = await fetch(BASE + game.path);
    assert.equal(response.status, 200, game.path);
    const html = await response.text();
    const heading = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/)[1].replace(/<[^>]+>/g, "");
    assert.ok(heading.toLowerCase().includes(game.title.toLowerCase()), `${game.path}: ${heading}`);
  }
});

test("the picture that a shared game link names is served", async () => {
  for (const game of games) {
    const html = await (await fetch(BASE + game.path)).text();
    const named = new URL(html.match(/<meta property="og:image" content="([^"]+)"/)[1].replaceAll("&amp;", "&"));
    const image = await fetch(BASE + named.pathname + named.search);
    assert.equal(image.status, 200, game.path);
    assert.match(image.headers.get("content-type"), /^image\//, game.path);
  }
});

test("the sitemap lists the home page and every listed game", async () => {
  const sitemap = await (await fetch(`${BASE}/sitemap.xml`)).text();
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
  assert.deepEqual(paths.sort(), ["/", ...games.map((game) => game.path)].sort());
});
