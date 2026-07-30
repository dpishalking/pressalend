import { describe, expect, it } from "vitest";
import { createAccessToken, createOpaqueId, safeEqualToken } from "@/lib/security/tokens";
import { createOpaqueStorySlug } from "@/lib/slug";

describe("story access tokens", () => {
  it("compares tokens in constant-time safe way", () => {
    const token = createAccessToken();
    expect(safeEqualToken(token, token)).toBe(true);
    expect(safeEqualToken(token, `${token}x`)).toBe(false);
    expect(safeEqualToken(token, null)).toBe(false);
  });

  it("creates opaque slugs without personal data patterns", () => {
    const slug = createOpaqueStorySlug();
    expect(slug).toMatch(/^[a-z0-9]{14}$/);
    expect(slug).not.toMatch(/\d{4}/);
    expect(createOpaqueId(12)).toHaveLength(12);
  });
});
