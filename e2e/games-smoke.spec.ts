import { expect, test } from "@playwright/test";
import { GAMES, gamePath } from "../lib/games";

/** Every game page opens, shows its heading and raises no page error. */
for (const game of GAMES) {
  test(`${game.slug} opens without page errors`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));

    expect((await page.goto(gamePath(game.slug)))?.status()).toBe(200);
    await expect(page.getByRole("heading", { level: 1 }).first()).toBeVisible();
    // Game code starts after the first paint, so wait for the page to finish loading.
    await page.waitForLoadState("networkidle");

    expect(errors).toEqual([]);
  });
}
