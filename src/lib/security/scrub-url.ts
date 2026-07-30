/** Strip access/share tokens from the browser URL after secrets are stored. */
export function scrubSensitiveQueryFromUrl(): void {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  if (!url.searchParams.has("access") && !url.searchParams.has("share")) return;
  url.searchParams.delete("access");
  url.searchParams.delete("share");
  const next = `${url.pathname}${url.search}${url.hash}`;
  window.history.replaceState(window.history.state, "", next);
}
