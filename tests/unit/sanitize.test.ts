import { describe, expect, it } from "vitest";
import { sanitizeText } from "@/lib/security/sanitize";

describe("sanitizeText", () => {
  it("strips HTML and normalizes whitespace", () => {
    expect(sanitizeText("  <strong>Привет</strong> <script>alert(1)</script>\nмир  ")).toBe("Привет alert(1) мир");
  });
});
