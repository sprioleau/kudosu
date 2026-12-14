import { expect, test } from "@playwright/test";

test.describe("navigation", () => {
  test("home screen shows the daily challenge, new game and nav", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveTitle("Kudosu");
    await expect(page.locator(".daily-challenge-card")).toContainText("Daily Challenge");
    await expect(page.getByRole("button", { name: "New Game" })).toBeAttached();
    for (const label of ["Home", "Daily Challenges", "Statistics"]) {
      await expect(page.getByRole("link", { name: label })).toBeAttached();
    }
  });

  test("new game modal lists every difficulty and can be closed", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "New Game" }).click();
    for (const difficulty of ["Easy", "Medium", "Hard", "Expert"]) {
      await expect(page.getByRole("button", { name: difficulty, exact: true })).toBeVisible();
    }
    await page.keyboard.press("Escape");
    await expect(page.getByRole("heading", { name: "New Game" })).toBeHidden();
  });

  for (const difficulty of ["Easy", "Medium", "Hard", "Expert"]) {
    test(`${difficulty} starts a game with a valid puzzle`, async ({ page }) => {
      await page.goto("/");
      await page.getByRole("button", { name: "New Game" }).click();
      await page.getByRole("button", { name: difficulty, exact: true }).click();
      await expect(page).toHaveURL(/\/game$/, { timeout: 15_000 });
      await expect(page.locator(".game-info__difficulty")).toHaveText(`Difficulty: ${difficulty}`);
      const givens = await page.evaluate(() => {
        const { board } = JSON.parse(localStorage.getItem("current_game_state") ?? "{}").state;
        return Object.values(board as Record<string, { isGiven: boolean }>).filter((c) => c.isGiven)
          .length;
      });
      expect(givens).toBeGreaterThanOrEqual(17);
    });
  }

  test("daily challenges page renders the calendar", async ({ page }) => {
    await page.goto("/daily-challenges");
    await expect(page.locator(".daily-challenges__calendar")).toBeVisible();
    await expect(page.locator(".daily-challenges__calendar button").first()).toBeVisible();
  });

  test("statistics page renders", async ({ page }) => {
    await page.goto("/statistics");
    await expect(page.getByRole("heading", { name: "Statistics" })).toBeVisible();
    await expect(page.locator(".statistics__list")).toBeVisible();
  });

  test("statistics show the activity grid and scroll down to the difficulty table", async ({
    page,
  }) => {
    await page.goto("/statistics");
    await expect(page.locator(".activity-grid__day[data-level]").first()).toBeVisible();
    const table = page.getByRole("table");
    await table.scrollIntoViewIfNeeded();
    await expect(table).toBeInViewport();
    await expect(page.getByRole("rowheader", { name: "Daily" })).toBeVisible();
    await page.getByRole("button", { name: "Killer", exact: true }).click();
    await expect(page.getByRole("rowheader", { name: "Daily" })).toHaveCount(0);
  });

  test("options menu links to settings, how to play and about", async ({ page }) => {
    await page.goto("/options");
    for (const [label, path] of [
      ["Settings", "/options/settings"],
      ["How to Play", "/options/how-to-play"],
      ["About Game", "/options/about-game"],
    ] as const) {
      await page.goto("/options");
      await page.getByText(label, { exact: true }).click();
      await expect(page).toHaveURL(new RegExp(`${path}$`));
    }
  });

  test("unknown routes redirect home", async ({ page }) => {
    await page.goto("/does-not-exist");
    await expect(page).toHaveURL(/\/$/);
  });

  test("opening /game without a board redirects home", async ({ page }) => {
    await page.goto("/game");
    await expect(page).toHaveURL(/\/$/);
  });

  test("today's daily challenge starts a game", async ({ page }) => {
    await page.goto("/");
    await page.locator(".daily-challenge-card").click();
    await expect(page).toHaveURL(/\/game$/);
    await expect(page.locator(".board__cells .cell")).toHaveCount(81);
  });
});
