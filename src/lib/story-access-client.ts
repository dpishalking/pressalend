const ACCESS_PREFIX = "rp_story_access:";
const DELETE_PREFIX = "rp_story_delete:";

export function storeStorySecrets(slug: string, accessToken: string, deleteToken?: string) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(`${ACCESS_PREFIX}${slug}`, accessToken);
  if (deleteToken) sessionStorage.setItem(`${DELETE_PREFIX}${slug}`, deleteToken);
}

export function getStoredAccessToken(slug: string): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(`${ACCESS_PREFIX}${slug}`);
}

export function resolveStoryAccess(slug: string): { access?: string; share?: string } {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  const fromQueryAccess = params.get("access");
  const fromQueryShare = params.get("share");
  if (fromQueryAccess) {
    storeStorySecrets(slug, fromQueryAccess);
    return { access: fromQueryAccess };
  }
  if (fromQueryShare) return { share: fromQueryShare };
  const stored = getStoredAccessToken(slug);
  return stored ? { access: stored } : {};
}

export function withStoryAccess(slug: string, body: Record<string, unknown> = {}) {
  const access = resolveStoryAccess(slug);
  return {
    ...body,
    ...(access.access ? { access: access.access, accessToken: access.access } : {}),
    ...(access.share ? { share: access.share } : {}),
  };
}

export function storyApiUrl(slug: string, path = ""): string {
  const access = resolveStoryAccess(slug);
  const url = new URL(`/api/stories/${slug}${path}`, window.location.origin);
  if (access.access) url.searchParams.set("access", access.access);
  if (access.share) url.searchParams.set("share", access.share);
  return `${url.pathname}${url.search}`;
}
