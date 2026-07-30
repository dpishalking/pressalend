import { fetchWithRetry } from "@/lib/providers/http";

export type WikimediaDescription = {
  title: string;
  description?: string;
  extract?: string;
  imageUrl?: string;
  url: string;
};

export async function getWikimediaDescription(title: string): Promise<WikimediaDescription | null> {
  for (const language of ["ru", "en"]) {
    try {
      const encodedTitle = encodeURIComponent(title.replace(/ /g, "_"));
      const response = await fetchWithRetry(
        `https://${language}.wikipedia.org/api/rest_v1/page/summary/${encodedTitle}`,
      );
      if (!response.ok) continue;
      const data = (await response.json()) as {
        title?: string; description?: string; extract?: string;
        thumbnail?: { source?: string }; content_urls?: { desktop?: { page?: string } };
      };
      if (!data.title) continue;
      return {
        title: data.title,
        description: data.description,
        extract: data.extract,
        imageUrl: data.thumbnail?.source,
        url: data.content_urls?.desktop?.page ?? `https://${language}.wikipedia.org/wiki/${encodedTitle}`,
      };
    } catch {
      continue;
    }
  }
  return null;
}
