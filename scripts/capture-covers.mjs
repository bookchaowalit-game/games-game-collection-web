// Re-capture the 12 game cover images from the running site.
//
// Each game is opened on its own page, started with its own steps (a click on
// the start button, a key hold, a wait), and the game panel (.ga-game) is
// photographed. The PNG is fitted into 8:5 and written as WebP to
// public/covers/<slug>.webp. Look at every result before committing it: a
// black frame, a menu with no gameplay, or a blank canvas is not a cover.
//
// Usage (server already running, e.g. `npm run build && npx next start -p 3110`):
//   PLAYWRIGHT_MODULE=/path/to/node_modules/playwright \
//     node scripts/capture-covers.mjs --base http://127.0.0.1:3110 [--only neon-harvest,gridline] [--out public/covers] [--keep-png DIR]
//
// Needs ImageMagick 7 (`magick`, built with WebP) on PATH.

import { execFile } from "node:child_process";
import { mkdtemp, mkdir, rm, stat } from "node:fs/promises";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import { dirname, join, resolve } from "node:path";
import { promisify } from "node:util";
import { fileURLToPath } from "node:url";

const run = promisify(execFile);
const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");

// Viewport and crop: the game panel is photographed at 1280 px wide and cropped
// to the cover ratio (640 x 400 after the resize).
const VIEWPORT = { width: 1280, height: 1600 };
const OUTPUT = { width: 640, height: 400 };

// Steps run in order: { click: selector } | { key: name } | { hold: name, ms } | { wait: ms }.
// `settle` is the wait after the last step, before the screenshot.
// Each plan starts the game the way a player would; keep scripted input short
// so the picture shows play, not the end of a round.
export const COVER_PLANS = {
  "neon-harvest": { steps: [{ click: ".ga-game button.game-button" }, { hold: "ArrowRight", ms: 700 }], settle: 1200 },
  "signal-shift": { steps: [{ click: ".ga-game button.signal-tile:not(.signal-tile--source):not(:disabled)" }], settle: 800 },
  gridline: { steps: [{ key: "ArrowRight" }], settle: 800 },
  "midnight-market": { steps: [{ click: ".ga-game button.game-button" }], settle: 1500 },
  "pulse-parade": { steps: [{ click: ".ga-game button.game-button" }], settle: 2500 },
  "card-cascade": { steps: [{ click: ".ga-game button.game-button" }], settle: 1000 },
  "last-light": { steps: [{ click: ".ga-game button.game-button" }], settle: 1500 },
  "goal-line": { steps: [{ click: '.ga-game button:has-text("Right corner")' }, { click: ".ga-game button.game-button" }], settle: 1500 },
  "echo-chamber": { steps: [{ click: '.ga-game button:has-text("Listen to the room")' }], settle: 1000 },
  "pocket-foundry": { steps: [], settle: 800 },
  "lantern-route": { steps: [{ click: '.ga-game button:has-text("Mend the gate")' }], settle: 1000 },
  "prism-drift": { steps: [{ hold: "ArrowRight", ms: 600 }], settle: 1000 },
};

function parseArgs(argv) {
  const args = { base: "http://127.0.0.1:3110", only: null, out: join(root, "public/covers"), keepPng: null };
  for (let i = 0; i < argv.length; i += 1) {
    const flag = argv[i];
    const value = () => {
      const next = argv[i + 1];
      if (next === undefined) throw new Error(`${flag} needs a value`);
      i += 1;
      return next;
    };
    if (flag === "--base") args.base = value();
    else if (flag === "--only") args.only = value().split(",").map((s) => s.trim()).filter(Boolean);
    else if (flag === "--out") args.out = resolve(value());
    else if (flag === "--keep-png") args.keepPng = resolve(value());
    else throw new Error(`Unknown argument: ${flag}`);
  }
  return args;
}

async function loadPlaywright() {
  const spec = process.env.PLAYWRIGHT_MODULE || "playwright";
  const require = createRequire(import.meta.url);
  const mod = require(spec);
  return mod.chromium ? mod : (await import(spec));
}

async function runSteps(page, plan) {
  for (const step of plan.steps) {
    if (step.click) {
      await page.locator(step.click).first().click();
    } else if (step.key) {
      await page.keyboard.press(step.key);
    } else if (step.hold) {
      await page.keyboard.down(step.hold);
      await page.waitForTimeout(step.ms);
      await page.keyboard.up(step.hold);
    } else if (step.wait) {
      await page.waitForTimeout(step.wait);
    } else {
      throw new Error(`Unknown step: ${JSON.stringify(step)}`);
    }
  }
  await page.waitForTimeout(plan.settle);
}

async function toWebp(pngPath, webpPath) {
  // Fit the whole panel inside the 8:5 frame (nothing is cut off); the spare
  // space is the site's paper colour.
  await run("magick", [
    pngPath,
    "-resize", `${OUTPUT.width}x${OUTPUT.height}`,
    "-background", "#f4f5f2",
    "-gravity", "center",
    "-extent", `${OUTPUT.width}x${OUTPUT.height}`,
    "-strip",
    "-quality", "90",
    webpPath,
  ]);
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const slugs = args.only ?? Object.keys(COVER_PLANS);
  for (const slug of slugs) {
    if (!COVER_PLANS[slug]) throw new Error(`No capture plan for ${slug}`);
  }

  const { chromium } = await loadPlaywright();
  const browser = await chromium.launch();
  const workDir = await mkdtemp(join(tmpdir(), "covers-"));
  await mkdir(args.out, { recursive: true });
  if (args.keepPng) await mkdir(args.keepPng, { recursive: true });

  try {
    for (const slug of slugs) {
      const context = await browser.newContext({ viewport: VIEWPORT, colorScheme: "light", deviceScaleFactor: 1 });
      const page = await context.newPage();
      const errors = [];
      page.on("pageerror", (err) => errors.push(err.message));
      await page.goto(`${args.base}/games/${slug}`, { waitUntil: "networkidle" });
      const panel = page.locator(".ga-game");
      await panel.waitFor({ state: "visible" });
      await runSteps(page, COVER_PLANS[slug]);
      // The sticky top bar would paint over the panel when the page scrolls; keep it in flow for the shot.
      await page.addStyleTag({ content: ".rs-top { position: static !important; }" });
      await panel.scrollIntoViewIfNeeded();

      const pngPath = join(workDir, `${slug}.png`);
      await panel.screenshot({ path: pngPath, type: "png" });
      const webpPath = join(args.out, `${slug}.webp`);
      await toWebp(pngPath, webpPath);
      if (args.keepPng) await run("cp", [pngPath, join(args.keepPng, `${slug}.png`)]);

      const { size } = await stat(webpPath);
      const pageErrors = errors.length ? ` page errors: ${errors.length}` : "";
      console.log(`${slug}: ${webpPath} (${(size / 1024).toFixed(1)} KB)${pageErrors}`);
      await context.close();
    }
  } finally {
    await browser.close();
    await rm(workDir, { recursive: true, force: true });
  }
}

// Run only when started as a script, so tests can import COVER_PLANS without capturing.
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  main().catch((err) => {
    console.error(err.message);
    process.exit(1);
  });
}
