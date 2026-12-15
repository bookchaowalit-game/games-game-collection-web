import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";
import { GAMES, gamePath } from "../lib/games";

/**
 * Accessibility scan of the home page and one game per genre. Every game in the arcade is its own
 * genre (see lib/games.ts), so that is all twelve game routes.
 */
const ROUTES = ["/", ...GAMES.map((game) => gamePath(game.slug))];

for (const route of ROUTES) {
  test.describe(route, () => {
    test("has no serious or critical axe violations", async ({ page }) => {
      // A 404 page has an h1 too, so the status is checked first.
      expect((await page.goto(route))?.status()).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();

      const { violations } = await new AxeBuilder({ page }).analyze();
      const blocking = violations
        .filter((violation) => violation.impact === "serious" || violation.impact === "critical")
        .map((violation) => ({
          id: violation.id,
          impact: violation.impact,
          help: violation.help,
          targets: violation.nodes.map((node) => node.target.join(" ")),
        }));

      expect(blocking).toEqual([]);
    });

    test("has no CSS motion under prefers-reduced-motion", async ({ page }) => {
      await page.emulateMedia({ reducedMotion: "reduce" });
      expect((await page.goto(route))?.status()).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();

      // Every element and its ::before/::after: no transition and no animation may be left on.
      const moving = await page.evaluate(() => {
        const isOn = (durations: string) =>
          durations.split(",").some((duration) => Number.parseFloat(duration) > 0);
        const found: string[] = [];

        for (const element of document.querySelectorAll("*")) {
          for (const pseudo of [null, "::before", "::after"]) {
            const style = getComputedStyle(element, pseudo);
            const transition = isOn(style.transitionDuration);
            const animation = style.animationName !== "none" && isOn(style.animationDuration);

            if (transition || animation) {
              const name = `${element.tagName.toLowerCase()}.${element.getAttribute("class") ?? ""}`;
              found.push(`${name}${pseudo ?? ""} (${transition ? "transition" : "animation"})`);
            }
          }
        }

        return [...new Set(found)];
      });

      expect(moving).toEqual([]);
      expect(await page.evaluate(() => document.getAnimations().length)).toBe(0);
    });
  });
}
