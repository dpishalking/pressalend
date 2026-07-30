import { describe, expect, it } from "vitest";
import { sanitizeEventPayload } from "@/lib/analytics/story-events";

describe("sanitizeEventPayload", () => {
  it("strips tokens, contacts and secret query URLs", () => {
    const safe = sanitizeEventPayload({
      email: "a@b.c",
      phone: "+79991234567",
      accessToken: "secret-token-value",
      shareToken: "share-token-value",
      inviteToken: "invite-token-value",
      url: "https://example.com/story/x?access=abc",
      chapterId: "exactDay",
      hasPhoto: true,
    });
    expect(safe).toEqual({ chapterId: "exactDay", hasPhoto: true });
  });
});
