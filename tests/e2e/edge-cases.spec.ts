import { expect, test } from "@playwright/test";

test("shows validation feedback for a future birth date", async ({ page }) => {
  await page.goto("/create");
  await page.getByLabel("Имя человека").fill("Анна");
  await page.getByLabel("Дата рождения").fill("2999-01-01");
  await page.getByLabel("Город рождения").fill("Москва");
  await page.getByRole("button", { name: "Собрать первый выпуск его жизни" }).click();

  await expect(page.getByText("Дата не может быть в будущем")).toBeVisible();
  await expect(page.getByText("Собрать первый выпуск его жизни")).toBeVisible();
});

test("healthcheck reports database without leaking secrets", async ({ request }) => {
  const response = await request.get("/api/health");
  expect(response.ok()).toBeTruthy();
  const body = await response.json();
  expect(body.status).toMatch(/ok|degraded/);
  expect(body.database).toBe("ok");
  expect(JSON.stringify(body)).not.toMatch(/postgres:|DATABASE_URL|password/i);
});
