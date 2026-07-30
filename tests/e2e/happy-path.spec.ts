import { expect, test } from "@playwright/test";

const story = {
  slug: "opaquepreview01",
  status: "preview",
  accessMode: "owner",
  isPublic: false,
  hasContact: false,
  recipient: {
    name: "Анна",
    displayName: "Анна",
    birthDate: "1990-05-03T00:00:00.000Z",
    city: "Москва",
    countryName: "Россия",
  },
  generatedContent: {
    headline: "Мир в день рождения Анны",
    subtitle: "Первый выпуск жизни",
    chapters: [
      {
        id: "exactDay",
        title: "Мир проснулся таким",
        subtitle: "События дня",
        cards: [
          {
            id: "history-1",
            category: "history",
            title: "Исторический факт",
            summary: "Проверенный факт о дате.",
            exactness: "exact_day",
            sourceName: "Тестовый источник",
            sourceUrl: "https://example.com/history",
            confidence: "high",
          },
        ],
        coverage: "partial",
        availableExactnessLevels: ["exact_day"],
      },
    ],
  },
  facts: [
    {
      id: "history-1",
      category: "history",
      title: "Исторический факт",
      summary: "Проверенный факт о дате.",
      exactness: "exact_day",
      sourceName: "Тестовый источник",
      sourceUrl: "https://example.com/history",
    },
  ],
};

test("creates a story, opens cover before lead, then saves contact for gift", async ({ page }) => {
  let hasContact = false;
  const accessToken = "test-access-token-12345678";

  await page.route("**/api/stories", async (route) => {
    if (route.request().method() !== "POST") return route.fallback();
    await route.fulfill({
      status: 201,
      contentType: "application/json",
      body: JSON.stringify({
        slug: story.slug,
        accessToken,
        deleteToken: "delete-token-1234567890",
        providerStatus: { events: "ok", weather: "ok", people: "empty", movies: "empty", music: "empty", prices: "empty" },
      }),
    });
  });
  await page.route(`**/api/stories/${story.slug}/lead**`, async (route) => {
    hasContact = true;
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ ...story, status: "ready", hasContact: true, accessMode: "owner" }),
    });
  });
  await page.route(`**/api/stories/${story.slug}/gift-request**`, async (route) => {
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({ ...story, status: "ready", hasContact: true, accessMode: "owner" }),
    });
  });
  await page.route(`**/api/stories/${story.slug}**`, async (route) => {
    if (route.request().method() !== "GET") return route.fallback();
    await route.fulfill({
      contentType: "application/json",
      body: JSON.stringify({
        ...story,
        status: hasContact ? "ready" : "preview",
        hasContact,
        accessMode: "owner",
      }),
    });
  });

  await page.goto("/create");
  await page.getByLabel("Имя человека").fill("Анна");
  await page.getByLabel("Дата рождения").fill("1990-05-03");
  await page.getByLabel("Город рождения").fill("Москва");
  await page.getByRole("button", { name: "Собрать первый выпуск его жизни" }).click();

  await expect(page.getByText("Редакция собирает выпуск")).toBeVisible();
  await expect(page).toHaveURL(new RegExp(`/story/${story.slug}\\?access=`), { timeout: 15_000 });
  await expect(page.getByText("Первая полоса")).toBeVisible();
  await expect(page.getByRole("heading", { name: story.generatedContent.headline })).toBeVisible();
  await page.getByRole("button", { name: "Открыть выпуск" }).click();

  await expect(page.getByText("Мир проснулся таким")).toBeVisible();
  await expect(page.getByText("Выпуск готов. Куда отправить приватную ссылку")).toHaveCount(0);

  await page.getByRole("button", { name: "Проверить газету за эту дату" }).first().click();
  await expect(page.getByText("Выпуск готов. Куда отправить приватную ссылку")).toBeVisible();
  await page.getByLabel("Как вас зовут").fill("Иван");
  await page.getByLabel("Телефон или e-mail").fill("ivan@example.com");
  await page.getByLabel("Даю согласие на обработку персональных данных").check();
  await page.getByRole("button", { name: "Сохранить приватную ссылку" }).click();

  await page.getByLabel("Страна доставки").fill("Россия");
  await page.getByLabel("Город доставки").fill("Москва");
  await page.getByLabel("Дата события").fill("2026-08-01");
  await page.getByRole("button", { name: "Отправить запрос" }).click();

  await expect(page.getByText("Спасибо! Редакция свяжется с вами.")).toBeVisible();
});
