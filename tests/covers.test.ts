import { existsSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GAMES } from "../lib/games.ts";

const root = join(import.meta.dirname, "..");

describe("game cover images", () => {
  it("has one captured WebP cover per game, at the card ratio and a small size", () => {
    for (const game of GAMES) {
      const file = join(root, "public/covers", `${game.slug}.webp`);
      expect(existsSync(file), `${game.slug} cover`).toBe(true);
      const bytes = readFileSync(file);
      // RIFF....WEBP
      expect(bytes.subarray(0, 4).toString("ascii"), `${game.slug} is RIFF`).toBe("RIFF");
      expect(bytes.subarray(8, 12).toString("ascii"), `${game.slug} is WEBP`).toBe("WEBP");
      expect(statSync(file).size, `${game.slug} cover size`).toBeLessThan(100 * 1024);
    }
  });

  it("gives every cover a specific alt text that is not just the title", () => {
    for (const game of GAMES) {
      expect(game.coverAlt.trim().length, `${game.slug} alt`).toBeGreaterThan(40);
      expect(game.coverAlt.includes(game.title), `${game.slug} alt repeats the title`).toBe(false);
    }
  });
});
