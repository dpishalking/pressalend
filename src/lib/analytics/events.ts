import { scrubSensitiveQueryFromUrl } from "@/lib/security/scrub-url";

export const analyticsEvents = {
  landingView: "landing_view",
  generatorStarted: "generator_started",
  generationStarted: "generation_started",
  birthDataSubmitted: "birth_data_submitted",
  giftQuestionsCompleted: "gift_questions_completed",
  generationCompleted: "generation_completed",
  providerCompleted: "provider_completed",
  coverRevealed: "cover_revealed",
  chapterOpened: "chapter_opened",
  previewViewed: "preview_viewed",
  personalLayerStarted: "personal_layer_started",
  personalLayerCompleted: "personal_layer_completed",
  leadFormOpened: "lead_form_opened",
  leadFormStarted: "lead_form_started",
  leadSubmitted: "lead_submitted",
  storyViewed: "story_viewed",
  storyShared: "story_shared",
  storyDownloaded: "story_downloaded",
  shareCardCreated: "share_card_created",
  shareClicked: "share_clicked",
  relativeInvited: "relative_invited",
  contributionSubmitted: "contribution_submitted",
  contributionApproved: "contribution_approved",
  contributionRejected: "contribution_rejected",
  storyPublished: "story_published",
  storyShareRevoked: "story_share_revoked",
  giftRecommendationViewed: "gift_recommendation_viewed",
  originalNewspaperRequested: "original_newspaper_requested",
  giftCtaClicked: "gift_cta_clicked",
  giftRequestSubmitted: "gift_request_submitted",
  examplesClicked: "examples_clicked",
  // Backward-compatible aliases used by existing UI
  storyStarted: "generator_started",
  storyPreviewed: "preview_viewed",
  giftRequested: "gift_request_submitted",
  newspaperCtaClicked: "gift_cta_clicked",
} as const;

export type AnalyticsEventName = (typeof analyticsEvents)[keyof typeof analyticsEvents];
type AnalyticsParams = Record<string, string | number | boolean | undefined>;

function withoutPii(params: AnalyticsParams): AnalyticsParams {
  const piiKeys = /name|email|phone|contact|address|birth|recipient/i;
  return Object.fromEntries(
    Object.entries(params).filter(([key, value]) => !piiKeys.test(key) && value !== undefined),
  );
}

export function trackClientEvent(name: AnalyticsEventName, params: AnalyticsParams = {}): void {
  if (typeof window === "undefined") return;
  scrubSensitiveQueryFromUrl();
  const safeParams = withoutPii(params);
  const globalWindow = window as typeof window & {
    dataLayer?: Array<Record<string, unknown>>;
    ym?: (id: number, action: string, target: string, parameters?: AnalyticsParams) => void;
  };
  globalWindow.dataLayer?.push({
    event: name,
    page_path: window.location.pathname,
    ...safeParams,
  });
  const ymId = Number(process.env.NEXT_PUBLIC_METRIKA_ID);
  if (Number.isFinite(ymId) && ymId > 0) {
    globalWindow.ym?.(ymId, "reachGoal", name, safeParams);
  }
}

export async function trackServerStoryEvent(
  slug: string,
  eventName: string,
  payload: Record<string, unknown> = {},
): Promise<void> {
  if (typeof window === "undefined") return;
  const { withStoryAccess } = await import("@/lib/story-access-client");
  try {
    await fetch(`/api/stories/${slug}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(withStoryAccess(slug, { eventName, payload })),
      keepalive: true,
    });
  } catch {
    // Analytics must not break the product flow.
  }
}
