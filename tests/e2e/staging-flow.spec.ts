import { expect, test } from "@playwright/test";
import { PrismaClient } from "@prisma/client";
import { createStoryViaApi, openOwnerStory } from "./helpers";

const prisma = new PrismaClient();

test.describe.configure({ timeout: 180_000 });

test.afterAll(async () => {
  await prisma.$disconnect();
});

test("1) story creation UI reaches cover and a chapter", async ({ page }) => {
  await page.goto("/create");
  await page.getByLabel("Имя человека").fill("Анна");
  await page.getByLabel("Дата рождения").fill("1990-05-03");
  await page.getByLabel("Город рождения").fill("Москва");
  await page.getByRole("button", { name: "Собрать первый выпуск его жизни" }).click();
  await expect(page.getByText("Редакция собирает выпуск")).toBeVisible();
  await expect(page).toHaveURL(/\/story\/[^/]+/, { timeout: 120_000 });
  await expect(page.getByText("Первая полоса")).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Открыть выпуск" }).click();
  await expect(page.getByRole("heading", { name: "Мир проснулся таким" }).first()).toBeVisible();
});

test("2) private access requires correct access token", async ({ request }) => {
  const story = await createStoryViaApi(request);
  const missing = await request.get(`/api/stories/${story.slug}`);
  expect(missing.status()).toBe(404);
  const wrong = await request.get(`/api/stories/${story.slug}?access=wrong-token-12345678`);
  expect(wrong.status()).toBe(404);
  const ok = await request.get(
    `/api/stories/${story.slug}?access=${encodeURIComponent(story.accessToken)}`,
  );
  expect(ok.status()).toBe(200);
  const body = await ok.json();
  expect(body.recipient?.birthDate || body.recipient?.city).toBeTruthy();
});

test("3) lead save unlocks contact-gated actions", async ({ page, request }) => {
  const story = await createStoryViaApi(request);
  await openOwnerStory(page, story);
  if (await page.getByRole("button", { name: "Открыть выпуск" }).isVisible()) {
    await page.getByRole("button", { name: "Открыть выпуск" }).click();
  }
  await page.getByRole("button", { name: "Сохранить выпуск" }).click();
  await expect(page.getByText("Выпуск готов. Куда отправить приватную ссылку")).toBeVisible();
  await page.getByLabel("Как вас зовут").fill("Иван");
  await page.getByLabel("Телефон или e-mail").fill("ivan@example.com");
  await page.getByLabel("Даю согласие на обработку персональных данных").check();
  await page.getByRole("button", { name: "Сохранить приватную ссылку" }).click();
  await expect(page.getByText("Спасибо! Приватная ссылка сохранена")).toBeVisible({ timeout: 20_000 });

  const saved = await request.get(
    `/api/stories/${story.slug}?access=${encodeURIComponent(story.accessToken)}`,
  );
  expect((await saved.json()).hasContact).toBe(true);

  await page.goto(`/story/${story.slug}?access=${encodeURIComponent(story.accessToken)}`);
  await expect(page.getByText("Первая полоса").or(page.getByText("Первый выпуск жизни"))).toBeVisible();
  if (await page.getByRole("button", { name: "Открыть выпуск" }).isVisible()) {
    await page.getByRole("button", { name: "Открыть выпуск" }).click();
  }
  await expect(page.getByRole("heading", { name: "Мир проснулся таким" }).first()).toBeVisible();
});

test("4) public share redacts PII and revoke works", async ({ browser, request }) => {
  const story = await createStoryViaApi(request);
  await request.post(`/api/stories/${story.slug}/lead`, {
    data: {
      access: story.accessToken,
      contactName: "Иван",
      contact: "ivan@example.com",
      preferredContactMethod: "email",
      consentPersonalData: true,
    },
  });
  const publish = await request.post(`/api/stories/${story.slug}/share`, {
    data: { access: story.accessToken, action: "publish" },
  });
  expect(publish.ok()).toBeTruthy();
  const published = (await publish.json()) as { shareToken: string; shareUrl: string };
  expect(published.shareToken).toBeTruthy();

  const shareContext = await browser.newContext();
  const sharePage = await shareContext.newPage();
  const shareResponse = await sharePage.request.get(
    `/api/stories/${story.slug}?share=${encodeURIComponent(published.shareToken)}`,
  );
  expect(shareResponse.ok()).toBeTruthy();
  const shareBody = await shareResponse.json();
  expect(shareBody.recipient?.birthDate).toBeFalsy();
  expect(shareBody.recipient?.city).toBeFalsy();
  expect(shareBody.recipient?.email).toBeFalsy();
  expect(shareBody.recipient?.phone).toBeFalsy();
  expect(JSON.stringify(shareBody)).not.toMatch(/@example\.com|\+7\d{10}/);
  expect(shareBody.personalLayer?.valuedFor).toBeFalsy();
  expect(shareBody.contributions).toBeFalsy();
  await shareContext.close();

  const revoke = await request.post(`/api/stories/${story.slug}/share`, {
    data: { access: story.accessToken, action: "revoke" },
  });
  expect(revoke.ok()).toBeTruthy();
  const after = await request.get(
    `/api/stories/${story.slug}?share=${encodeURIComponent(published.shareToken)}`,
  );
  expect(after.status()).toBe(404);
});

test("5) personal layer stays separate from historical facts", async ({ page, request }) => {
  const story = await createStoryViaApi(request);
  await openOwnerStory(page, story);
  if (await page.getByRole("button", { name: "Открыть выпуск" }).isVisible()) {
    await page.getByRole("button", { name: "Открыть выпуск" }).click();
  }
  await page.getByRole("button", { name: "Добавить воспоминания" }).click();
  const unique = `Семейный случай про чайник ${Date.now()}`;
  await page.getByLabel("За что вы особенно его цените?").fill("умеет слушать");
  await page.getByLabel("Какая его фраза сразу приходит в голову?").fill("Не торопись");
  await page.getByLabel("Какой случай с ним ваша семья вспоминает чаще всего?").fill(unique);
  await page.getByRole("button", { name: "Собрать семейную колонку" }).click();
  await expect(page.getByText(unique)).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText("Воспоминания семьи").first()).toBeVisible();
  await expect(page.getByText("Исторические материалы").first()).toBeVisible();
  const body = await (
    await request.get(`/api/stories/${story.slug}?access=${encodeURIComponent(story.accessToken)}`)
  ).json();
  const historicalText = JSON.stringify(body.facts ?? []);
  expect(historicalText).not.toContain(unique);
});

test("6) contribution invite approve and reject flows", async ({ browser, page, request }) => {
  const story = await createStoryViaApi(request);
  await request.post(`/api/stories/${story.slug}/lead`, {
    data: {
      access: story.accessToken,
      contactName: "Иван",
      contact: "ivan@example.com",
      preferredContactMethod: "email",
      consentPersonalData: true,
    },
  });
  const inviteRes = await request.post(`/api/stories/${story.slug}/contributions`, {
    data: { access: story.accessToken, action: "invite" },
  });
  expect(inviteRes.ok()).toBeTruthy();
  const invite = (await inviteRes.json()) as { inviteUrl: string; contributionId: string };
  const token = invite.inviteUrl.split("/contribute/")[1];
  expect(token).toBeTruthy();

  const relative = await browser.newContext();
  const relativePage = await relative.newPage();
  await relativePage.goto(`/contribute/${token}`);
  await relativePage.getByLabel("Ваше имя").fill("Мария");
  await relativePage.getByLabel("Кем вы приходитесь герою выпуска").fill("сестра");
  await relativePage.getByLabel("Одно воспоминание").fill("Мы вместе пекли пирог каждый Новый год.");
  await relativePage.getByLabel("Даю согласие на использование этого материала").check();
  await relativePage.getByRole("button", { name: "Отправить воспоминание" }).click();
  await expect(relativePage.getByText("ждёт подтверждения")).toBeVisible();
  await relative.close();

  // Contribution token must not unlock private story API.
  const leak = await request.get(`/api/stories/${story.slug}?access=${token}`);
  expect(leak.status()).toBe(404);

  await openOwnerStory(page, story);
  if (await page.getByRole("button", { name: "Открыть выпуск" }).isVisible()) {
    await page.getByRole("button", { name: "Открыть выпуск" }).click();
  }
  await expect(page.getByText("Ожидает решения").first()).toBeVisible();
  await page.getByRole("button", { name: "Подтвердить" }).click();
  await expect(page.getByText("Подтверждено").first()).toBeVisible();

  const invite2 = await request.post(`/api/stories/${story.slug}/contributions`, {
    data: { access: story.accessToken, action: "invite" },
  });
  const second = (await invite2.json()) as { inviteUrl: string; contributionId: string };
  const token2 = second.inviteUrl.split("/contribute/")[1];
  const submitted = await request.post(`/api/contribute/${token2}`, {
    data: {
      inviteToken: token2,
      authorName: "Пётр",
      relationship: "друг",
      text: "Воспоминание для отклонения в тесте.",
      consent: true,
    },
  });
  expect(submitted.ok()).toBeTruthy();
  const rejected = await request.post(`/api/stories/${story.slug}/contributions`, {
    data: {
      access: story.accessToken,
      contributionId: (await submitted.json()).id ?? second.contributionId,
      decision: "rejected",
    },
  });
  expect(rejected.ok()).toBeTruthy();
  expect((await rejected.json()).status).toBe("rejected");
});

test("7) facts without sourceUrl stay hidden and empty chapters do not crash", async ({
  page,
  request,
}) => {
  const story = await createStoryViaApi(request);
  await prisma.fact.create({
    data: {
      storyId: (
        await prisma.story.findUniqueOrThrow({ where: { slug: story.slug }, select: { id: true } })
      ).id,
      category: "history",
      title: "Факт без источника",
      summary: "Этот материал не должен появиться в главах без sourceUrl.",
      exactness: "exact_day",
      sourceName: "Тест",
      sourceUrl: null,
      confidence: "editorial",
      sortOrder: 99,
    },
  });

  const response = await request.get(
    `/api/stories/${story.slug}?access=${encodeURIComponent(story.accessToken)}`,
  );
  const body = await response.json();
  const chapterCards = (body.generatedContent?.chapters ?? []).flatMap(
    (chapter: { cards?: Array<{ title?: string; sourceUrl?: string }> }) => chapter.cards ?? [],
  );
  expect(chapterCards.some((card: { title?: string }) => card.title === "Факт без источника")).toBe(
    false,
  );

  await openOwnerStory(page, story);
  if (await page.getByRole("button", { name: "Открыть выпуск" }).isVisible()) {
    await page.getByRole("button", { name: "Открыть выпуск" }).click();
  }
  await expect(page.getByText("Факт без источника")).toHaveCount(0);
  await expect(page.locator("main")).toBeVisible();
});
