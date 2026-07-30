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
