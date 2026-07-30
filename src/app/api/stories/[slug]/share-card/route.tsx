import { ImageResponse } from "next/og";
import { z } from "zod";
import {
  buildShareCardCopy,
  shareCardFormats,
  type ShareCardFormat,
} from "@/lib/story/share-cards";
import { getStoryAccessFromRequest, limited } from "@/server/http/route-helpers";
import { getStoryBySlug } from "@/server/services/story-generator";

export const runtime = "nodejs";

const querySchema = z.object({
  format: z.enum(shareCardFormats).default("main_discovery"),
  includeName: z.enum(["0", "1"]).default("0"),
  access: z.string().trim().min(8).max(128).optional(),
  share: z.string().trim().min(8).max(128).optional(),
});

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const rateLimited = limited(request, "share-card", 30);
  if (rateLimited) return rateLimited;

  const { slug } = await params;
  const url = new URL(request.url);
  const parsed = querySchema.safeParse({
    format: url.searchParams.get("format") ?? undefined,
    includeName: url.searchParams.get("includeName") ?? undefined,
    access: url.searchParams.get("access") ?? undefined,
    share: url.searchParams.get("share") ?? undefined,
  });
  if (!parsed.success) {
    return Response.json({ error: "Некорректные параметры карточки." }, { status: 400 });
  }

  const access = getStoryAccessFromRequest(request, parsed.data);
  const story = await getStoryBySlug(slug, access);
  if (!story) return Response.json({ error: "Выпуск не найден." }, { status: 404 });

  const facts = (story.facts as Array<{ title?: string; summary?: string; category?: string }> | undefined) ?? [];
  const highlight =
    facts.find((fact) => fact.category === "history") ??
    facts.find((fact) => fact.category === "person") ??
    facts[0];
  const detail = highlight?.title
    ? `${highlight.title}${highlight.summary ? `: ${highlight.summary}` : ""}`
    : String((story.generatedContent as { subtitle?: string } | undefined)?.subtitle ?? "");

  const recipient = story.recipient as { displayName?: string; name?: string } | undefined;
  const copy = buildShareCardCopy({
    format: parsed.data.format as ShareCardFormat,
    detail,
    includeName: parsed.data.includeName === "1",
    displayName: recipient?.displayName ?? recipient?.name,
  });

  return new ImageResponse(
    (
      <div
        style={{
          width: "1080px",
          height: "1920px",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "96px",
          background: "linear-gradient(180deg, #F4EEDF 0%, #E8DFC8 100%)",
          color: "#191714",
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", gap: "28px" }}>
          <div
            style={{
              fontSize: 28,
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "#7A1E25",
            }}
          >
            {copy.kicker}
          </div>
          <div style={{ fontSize: 84, lineHeight: 1.05, fontWeight: 700, maxWidth: "900px" }}>
            {copy.title}
          </div>
          <div
            style={{
              marginTop: 40,
              borderTop: "4px solid #191714",
              borderBottom: "4px solid #191714",
              padding: "40px 0",
              fontSize: 44,
              lineHeight: 1.35,
              maxWidth: "900px",
            }}
          >
            {copy.detail}
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ fontSize: 32, color: "#5C564C" }}>{copy.footer}</div>
          <div style={{ fontSize: 28, letterSpacing: "0.08em" }}>/create</div>
        </div>
      </div>
    ),
    { width: 1080, height: 1920 },
  );
}
