import { scrubSensitiveQueryFromUrl } from "@/lib/security/scrub-url";

const ACCESS_PREFIX = "rp_story_access:";
const DELETE_PREFIX = "rp_story_delete:";
const SHARE_PREFIX = "rp_story_share:";

export function storeStorySecrets(slug: string, accessToken: string, deleteToken?: string) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(`${ACCESS_PREFIX}${slug}`, accessToken);
  if (deleteToken) sessionStorage.setItem(`${DELETE_PREFIX}${slug}`, deleteToken);
}

export function storeShareToken(slug: string, shareToken: string) {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(`${SHARE_PREFIX}${slug}`, shareToken);
}

export function getStoredAccessToken(slug: string): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(`${ACCESS_PREFIX}${slug}`);
}

export function getStoredShareToken(slug: string): string | null {
  if (typeof window === "undefined") return null;
  return sessionStorage.getItem(`${SHARE_PREFIX}${slug}`);
}

export function resolveStoryAccess(slug: string): { access?: string; share?: string } {
  if (typeof window === "undefined") return {};
  const params = new URLSearchParams(window.location.search);
  const fromQueryAccess = params.get("access");
  const fromQueryShare = params.get("share");
  if (fromQueryAccess) {
    storeStorySecrets(slug, fromQueryAccess);
    scrubSensitiveQueryFromUrl();
    return { access: fromQueryAccess };
  }
  if (fromQueryShare) {
    storeShareToken(slug, fromQueryShare);
    scrubSensitiveQueryFromUrl();
    return { share: fromQueryShare };
  }
  const storedAccess = getStoredAccessToken(slug);
  if (storedAccess) return { access: storedAccess };
  const storedShare = getStoredShareToken(slug);
  return storedShare ? { share: storedShare } : {};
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
