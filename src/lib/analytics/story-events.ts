import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { sanitizeText } from "@/lib/security/sanitize";

export const SERVER_STORY_EVENTS = [
  "generation_started",
  "provider_completed",
  "cover_revealed",
  "chapter_opened",
  "personal_layer_started",
  "personal_layer_completed",
  "lead_form_opened",
  "lead_submitted",
  "share_card_created",
  "story_published",
  "story_share_revoked",
  "relative_invited",
  "contribution_submitted",
  "contribution_approved",
  "contribution_rejected",
  "gift_recommendation_viewed",
  "original_newspaper_requested",
  "gift_request_submitted",
] as const;

export type ServerStoryEventName = (typeof SERVER_STORY_EVENTS)[number];

/** Client may only post these; server-side lifecycle events are written by the API layer. */
export const CLIENT_ALLOWED_STORY_EVENTS = [
  "cover_revealed",
  "chapter_opened",
  "personal_layer_started",
  "lead_form_opened",
  "share_card_created",
  "gift_recommendation_viewed",
  "original_newspaper_requested",
] as const;

export const ACTIVATION_EVENTS = new Set<ServerStoryEventName>([
  "lead_submitted",
  "share_card_created",
  "story_published",
  "relative_invited",
  "contribution_submitted",
  "gift_request_submitted",
]);

/** Once-per-story events — repeats must not inflate funnel metrics. */
const ONCE_PER_STORY = new Set<ServerStoryEventName>([
  "generation_started",
  "provider_completed",
  "cover_revealed",
  "personal_layer_started",
  "personal_layer_completed",
  "lead_form_opened",
  "lead_submitted",
  "gift_recommendation_viewed",
  "original_newspaper_requested",
  "gift_request_submitted",
]);

const BLOCKED_PAYLOAD_KEYS = /email|phone|contact|token|access|share|password|secret|birth|address|messenger|invite/i;

export function isServerStoryEvent(name: string): name is ServerStoryEventName {
  return (SERVER_STORY_EVENTS as readonly string[]).includes(name);
}

export function isClientAllowedStoryEvent(name: string): boolean {
  return (CLIENT_ALLOWED_STORY_EVENTS as readonly string[]).includes(name);
}

export function sanitizeEventPayload(payload: Record<string, unknown> = {}): Record<string, unknown> {
  const safe: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(payload)) {
    if (BLOCKED_PAYLOAD_KEYS.test(key)) continue;
    if (typeof value === "string") {
      if (/[?&](access|share)=/i.test(value)) continue;
      if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) continue;
      if (/^[+\d][\d\s()-]{6,}$/.test(value)) continue;
      safe[key] = sanitizeText(value, 200);
      continue;
    }
    if (typeof value === "number" || typeof value === "boolean") {
      safe[key] = value;
      continue;
    }
    if (value == null) continue;
  }
  return safe;
}

export async function writeStoryEvent(input: {
  storyId: string;
  leadId?: string | null;
  eventName: ServerStoryEventName;
  payload?: Record<string, unknown>;
  /** For chapter_opened — once per chapter id. */
  onceKey?: string;
}): Promise<{ written: boolean; activated: boolean }> {
  const eventName = input.eventName;
  const payload = sanitizeEventPayload(input.payload ?? {});

  if (ONCE_PER_STORY.has(eventName) || input.onceKey) {
    const existing = await prisma.storyEvent.findFirst({
      where: {
        storyId: input.storyId,
        eventName,
        ...(input.onceKey
          ? { payload: { path: ["onceKey"], equals: input.onceKey } }
          : {}),
      },
      select: { id: true },
    });
    if (existing) return { written: false, activated: false };
  }

  if (input.onceKey) payload.onceKey = input.onceKey;

  await prisma.storyEvent.create({
    data: {
      storyId: input.storyId,
      leadId: input.leadId ?? undefined,
      eventName,
      payload: payload as Prisma.InputJsonValue,
    },
  });

  let activated = false;
  if (ACTIVATION_EVENTS.has(eventName)) {
    const updated = await prisma.story.updateMany({
      where: { id: input.storyId, activatedAt: null },
      data: { activatedAt: new Date() },
    });
    activated = updated.count > 0;
  }

  return { written: true, activated };
}
