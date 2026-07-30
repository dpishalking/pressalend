import { expect, type APIRequestContext, type Page } from "@playwright/test";

export type CreatedStory = {
  slug: string;
  accessToken: string;
  deleteToken?: string;
};

export async function createStoryViaApi(
  request: APIRequestContext,
  overrides: Record<string, unknown> = {},
): Promise<CreatedStory> {
  const response = await request.post("/api/stories", {
    data: {
      recipientName: "Анна",
      birthDate: "1990-05-03",
      countryCode: "RU",
      countryName: "Россия",
      city: "Москва",
      locale: "ru",
      ...overrides,
    },
  });
  expect(response.ok()).toBeTruthy();
  const data = (await response.json()) as CreatedStory;
  expect(data.slug).toBeTruthy();
  expect(data.accessToken).toBeTruthy();
  return data;
}

export async function openOwnerStory(page: Page, story: CreatedStory) {
  await page.goto(`/story/${story.slug}?access=${encodeURIComponent(story.accessToken)}`);
  await expect(page.getByText("Первая полоса").or(page.getByText("Первый выпуск жизни"))).toBeVisible({
    timeout: 30_000,
  });
}
