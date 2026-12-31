// What the running site must refuse: MCP input that asks for more than the game list, input echoed into a page,
// files outside the site and a redirect a caller can steer.
import assert from "node:assert/strict";
import { test } from "node:test";

const BASE = process.env.BASE_URL;
if (!BASE) throw new Error("Run these tests with `npm run test:server`.");
// The path is appended as written, so that "//host" stays a path of this server.
const send = (path, init) => fetch(new Request(BASE + path, { redirect: "manual", ...init }));
const post = (body) => send("/api/mcp", { method: "POST", headers: { "content-type": "application/json" }, body });

test("only list_games can be called, whatever else is named", async () => {
  for (const name of ["__proto__", "constructor", "delete_game", "../list_games", ["list_games"], undefined]) {
    const answer = await (await post(JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/call", params: { name } }))).json();
    assert.equal(answer.result, undefined, String(name));
    assert.equal(answer.error.code, -32602, String(name));
  }
});

test("a broken request gets a plain error without a stack trace or server path", async () => {
  for (const body of ["", "{broken", "<script>alert(1)</script>"]) {
    const response = await post(body);
    assert.equal(response.status, 400, body);
    assert.match(response.headers.get("content-type"), /^application\/json/);
    assert.deepEqual(await response.json(), { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } });
  }
});

test("script in the address is never markup", async () => {
  const attack = encodeURIComponent('"><img src=x onerror=alert(1)>');
  for (const path of [`/?q=${attack}`, `/games/neon-harvest?seed=${attack}`, `/games/${attack}`, `/${attack}`]) {
    const html = await (await send(path)).text();
    assert.ok(!html.includes("<img src=x"), path);
  }
});

test("no address reaches a file of the server", async () => {
  for (const path of ["/package.json", "/.env", "/games/..%2F..%2Fpackage.json", "/covers/..%2F..%2Fpackage.json", "/_next/static/..%2F..%2F..%2Fpackage.json"]) {
    const response = await send(path);
    assert.ok([400, 404].includes(response.status), `${path}: ${response.status}`);
    assert.ok(!(await response.text()).includes("devDependencies"), path);
  }
});

test("redirects never leave our own sites, and the game list is closed to other sites' scripts", async () => {
  for (const path of ["/more-projects?url=https://evil.example", "//evil.example/", "/games//evil.example/"]) {
    let at = path;
    for (let hop = 0; hop < 4; hop++) {
      const location = (await send(at)).headers.get("location");
      if (!location) break;
      at = location;
      if (!location.startsWith("/") || location.startsWith("//")) break;
    }
    const origin = new URL(at, "https://game-collection.bookchaowalit.com").origin;
    assert.ok(["https://bookchaowalit.com", "https://game-collection.bookchaowalit.com"].includes(origin), `${path} → ${at}`);
  }
  const preflight = await send("/api/mcp", { method: "OPTIONS", headers: { origin: "https://evil.example", "access-control-request-method": "POST" } });
  assert.equal(preflight.headers.get("access-control-allow-origin"), null);
});
