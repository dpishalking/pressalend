import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/db/prisma";
import { generateWithFallback } from "@/lib/ai/llm-provider";
import {
  createAtmosphere,
  createFamilyColumn,
  createHeadline,
  createPersonalHeadline,
  createQuoteOfIssue,
  createSubtitle,
  createTransitions,
} from "@/lib/ai/templates";
import { buildLeadSummary, scoreLead } from "@/lib/lead-scoring/score";
import { getCuratedEntries } from "@/lib/providers/curated-provider";
import { geocodeCity } from "@/lib/providers/geocoding-provider";
import { getMoviesByYear } from "@/lib/providers/movie-provider";
import { getHistoricalWeather } from "@/lib/providers/weather-provider";
import { getWikimediaDescription } from "@/lib/providers/wikimedia-provider";
import {
  getEventsOnDate,
  getMusicReleasesByYear,
  getPeopleBornOnDate,
  getSportsByYear,
} from "@/lib/providers/wikidata-provider";
import {
  getWikipediaEventsOnDate,
  getWikipediaPeopleBornOnDate,
} from "@/lib/providers/wikipedia-onthisday-provider";
import {
  isClientAllowedStoryEvent,
  isServerStoryEvent,
  writeStoryEvent,
} from "@/lib/analytics/story-events";
import { sanitizeText } from "@/lib/security/sanitize";
import { buildNarrativeChapters } from "@/lib/story/narrative";
import {
  createAccessToken,
  createDeleteToken,
  createShareToken,
  safeEqualToken,
} from "@/lib/security/tokens";
import { createOpaqueStorySlug, ensureUniqueSlug } from "@/lib/slug";
import type {
  CreateStoryInput,
  GiftRequestInput,
  LeadFormInput,
  PersonalStoryInputPayload,
} from "@/lib/validation/schemas";
import { sendCrmWebhook, sendTelegramNotification } from "@/lib/webhooks/dispatch";
import type { GeneratedContent, SourceFact } from "@/types/source-fact";

export type StoryAccessMode = "owner" | "share" | "none";

export type StoryAccessInput = {
  accessToken?: string | null;
  shareToken?: string | null;
};

const FACT_LIMITS: Record<SourceFact["category"], number> = {
  history: 5, person: 4, sport: 3, music: 3, movie: 4, price: 3, weather: 1,
};

const BAD_FACT = /^(событие|event|occurrence|человек|person)$/i;

const storyInclude = {
  lead: true,
  recipient: true,
  facts: true,
  personalInput: true,
  contributions: { orderBy: { createdAt: "desc" as const } },
} as const;

type StoryRecord = Prisma.StoryGetPayload<{ include: typeof storyInclude }>;

function toDate(value?: string): Date | undefined {
  return value ? new Date(`${value}T00:00:00.000Z`) : undefined;
}

function validFacts(facts: SourceFact[]): SourceFact[] {
  const seen = new Set<string>();
  const counts = new Map<SourceFact["category"], number>();
  return facts.filter((fact) => {
    const title = sanitizeText(fact.title, 200);
    const summary = sanitizeText(fact.summary, 2_000);
    const key = `${fact.category}:${title.toLocaleLowerCase()}`;
    const count = counts.get(fact.category) ?? 0;
    if (!title || !summary || seen.has(key) || count >= FACT_LIMITS[fact.category]) return false;
    if (BAD_FACT.test(title) || summary.length < 25 || /многозначн/i.test(summary)) return false;
    seen.add(key);
    counts.set(fact.category, count + 1);
    fact.title = title;
    fact.summary = summary;
    return true;
  });
}

async function enrichFacts(facts: SourceFact[]): Promise<SourceFact[]> {
  const candidates = facts
    .filter(
      (fact) =>
        ["history", "person"].includes(fact.category) &&
        fact.sourceName !== "Редакционная подборка" &&
        !/^\d{4}:/.test(fact.title),
    )
    .slice(0, 3);
  const descriptions = await Promise.all(
    candidates.map((fact) => getWikimediaDescription(fact.title.replace(/^\d{4}:\s*/, ""))),
  );
  return facts.map((fact) => {
    const cleanTitle = fact.title.replace(/^\d{4}:\s*/, "");
    const description = descriptions.find(
      (item) => item?.title && (item.title === cleanTitle || item.title === fact.title),
    );
    if (!description?.extract || fact.summary.length > 120) return fact;
    return {
      ...fact,
      summary: sanitizeText(description.extract, 2_000),
      imageUrl: fact.imageUrl ?? description.imageUrl,
      sourceUrl: fact.sourceUrl ?? description.url,
    };
  });
}

function mapFacts(story: StoryRecord): SourceFact[] {
  return story.facts
    .filter((fact) => !fact.isHidden)
    .map((fact) => ({
      id: fact.id,
      category: fact.category as SourceFact["category"],
      title: fact.title,
      summary: fact.summary,
      exactness: fact.exactness as SourceFact["exactness"],
      sourceName: fact.sourceName,
      sourceUrl: fact.sourceUrl ?? undefined,
      eventDate: fact.eventDate?.toISOString().slice(0, 10),
      countryCode: fact.countryCode ?? undefined,
      imageUrl: fact.imageUrl ?? undefined,
      confidence: fact.confidence as SourceFact["confidence"],
    }));
}

function displayFirstName(name: string): string {
  return sanitizeText(name.split(/\s+/)[0] ?? name, 60);
}

function resolveAccess(story: StoryRecord, access: StoryAccessInput): StoryAccessMode {
  if (safeEqualToken(story.publicToken, access.accessToken)) return "owner";
  if (
    story.isPublic &&
    story.shareToken &&
    safeEqualToken(story.shareToken, access.shareToken)
  ) {
    return "share";
  }
  return "none";
}

function serializeStory(story: StoryRecord, mode: StoryAccessMode): Record<string, unknown> {
  const content = story.generatedContent as unknown as GeneratedContent;
  const allFacts = mapFacts(story);
  const owner = mode === "owner";
  const share = mode === "share";
  const hasContact = Boolean(story.lead.email || story.lead.phone || story.lead.messenger);
  const history = allFacts.filter((fact) => fact.category === "history").slice(0, 3);
  const person = allFacts.filter((fact) => fact.category === "person").slice(0, 2);
  const movie = allFacts.filter((fact) => fact.category === "movie").slice(0, 1);
  const music = allFacts.filter((fact) => fact.category === "music").slice(0, 1);
  const shareFacts = [...history, ...person, ...movie, ...music].slice(0, 6);
  const facts = owner ? allFacts : shareFacts;
  const firstName = displayFirstName(story.recipient.name);

  if (share) {
    return {
      id: story.id,
      slug: story.slug,
      status: story.status,
      accessMode: "share",
      isPublic: true,
      coverImageUrl: story.coverImageUrl ?? undefined,
      recipient: {
        displayName: firstName,
      },
      generatedContent: {
        headline: content.headline,
        subtitle: content.subtitle,
        atmosphere: content.atmosphere,
        chapters: buildNarrativeChapters(shareFacts, {
          recipientName: firstName,
          city: "",
          countryName: "",
          birthDate: "",
          headline: content.headline,
          subtitle: content.subtitle,
        }).filter((chapter) =>
          ["exactDay", "localWorld", "culture", "prices", "sameBirthdayPeople"].includes(chapter.id),
        ),
      },
      facts: shareFacts,
      personalLayer: story.personalInput?.familyColumn
        ? {
            personalHeadline: story.personalInput.personalHeadline ?? undefined,
            quoteOfIssue: story.personalInput.quoteOfIssue ?? undefined,
            familyColumn: story.personalInput.familyColumn ?? undefined,
            photoUrl: story.personalInput.photoUrl ?? undefined,
          }
        : null,
      locked: false,
      hasContact: false,
      dataCompleteness: null,
    };
  }

  return {
    id: story.id,
    slug: story.slug,
    status: story.status,
    accessMode: "owner",
    isPublic: story.isPublic,
    shareEnabled: Boolean(story.isPublic && story.shareToken),
    coverImageUrl: story.coverImageUrl ?? undefined,
    recipient: {
      name: story.recipient.name,
      displayName: firstName,
      birthDate: story.recipient.birthDate.toISOString(),
      city: story.recipient.city,
      countryName: story.recipient.countryName,
      countryCode: story.recipient.countryCode,
      relationship: story.recipient.relationship,
      occasion: story.recipient.occasion,
    },
    generatedContent: {
      headline: content.headline,
      subtitle: content.subtitle,
      atmosphere: content.atmosphere,
      transitions: content.transitions ?? [],
      // Rebuild from current facts so hidden/unpublished/source-less cards stay out.
      chapters: buildNarrativeChapters(facts, {
        recipientName: story.recipient.name,
        city: story.recipient.city,
        countryName: story.recipient.countryName,
        birthDate: story.recipient.birthDate.toISOString().slice(0, 10),
        headline: content.headline,
        subtitle: content.subtitle,
      }),
    },
    facts,
    personalLayer: story.personalInput
      ? {
          valuedFor: story.personalInput.valuedFor,
          signaturePhrase: story.personalInput.signaturePhrase,
          familyMemory: story.personalInput.familyMemory,
          photoUrl: story.personalInput.photoUrl ?? undefined,
          personalHeadline: story.personalInput.personalHeadline ?? undefined,
          quoteOfIssue: story.personalInput.quoteOfIssue ?? undefined,
          familyColumn: story.personalInput.familyColumn ?? undefined,
        }
      : null,
    contributions: (story.contributions ?? []).map((item) => ({
      id: item.id,
      // inviteToken is never returned in story payloads — only via explicit invite create.
      authorName: item.authorName ?? undefined,
      relationship: item.relationship ?? undefined,
      text: item.text ?? undefined,
      photoUrl: item.photoUrl ?? undefined,
      status: item.status,
      createdAt: item.createdAt.toISOString(),
      approvedAt: item.approvedAt?.toISOString(),
    })),
    locked: false,
    hasContact,
    activatedAt: story.activatedAt?.toISOString() ?? null,
    dataCompleteness: (story.sourcePayload as { dataCompleteness?: number } | null)?.dataCompleteness ?? null,
  };
}

export async function generateStory(input: CreateStoryInput) {
  const birthDate = input.birthDate;
  const year = Number(birthDate.slice(0, 4));
  const fallbackInput = { recipientName: input.recipientName, date: birthDate, city: input.city, relationship: input.relationship };
  const location = await geocodeCity(input.city, input.countryCode);
  const settled = await Promise.allSettled([
    getWikipediaEventsOnDate(birthDate),
    getWikipediaPeopleBornOnDate(birthDate),
    getEventsOnDate(birthDate),
    getPeopleBornOnDate(birthDate),
    getSportsByYear(year),
    getMusicReleasesByYear(year),
    getMoviesByYear(year, input.locale === "ru" ? "ru-RU" : "en-US"),
    year >= 1940 && location
      ? getHistoricalWeather(location.latitude, location.longitude, birthDate, input.countryCode)
      : Promise.resolve(null),
    getCuratedEntries("history", { year, countryCode: input.countryCode }),
    getCuratedEntries("price", { year, countryCode: input.countryCode }),
    getCuratedEntries("music", { year, countryCode: input.countryCode }),
  ]);
  const statusOf = (result: PromiseSettledResult<unknown>) => {
    if (result.status === "rejected") return "error" as const;
    const value = result.value;
    if ((Array.isArray(value) && value.length === 0) || value == null) return "empty" as const;
    return "ok" as const;
  };
  const mergeStatus = (...statuses: Array<"ok" | "empty" | "error" | "skipped">) => {
    if (statuses.includes("ok")) return "ok" as const;
    if (statuses.every((status) => status === "error")) return "error" as const;
    return "empty" as const;
  };
  const providerStatus = {
    events: mergeStatus(statusOf(settled[0]), statusOf(settled[2])),
    people: mergeStatus(statusOf(settled[1]), statusOf(settled[3])),
    sport: statusOf(settled[4]),
    music: mergeStatus(statusOf(settled[5]), statusOf(settled[10])),
    movies: statusOf(settled[6]),
    weather: year < 1940 || !location ? ("skipped" as const) : statusOf(settled[7]),
    prices: statusOf(settled[9]),
  };
  const results = settled.map((result) => (result.status === "fulfilled" ? result.value : []));
  const rawFacts = results.flatMap((result) =>
    Array.isArray(result) ? result : result ? [result] : [],
  ) as SourceFact[];
  // Prefer fewer verified materials over editorial filler without sourceUrl.
  const facts = await enrichFacts(validFacts(rawFacts));

  const factContext = facts.slice(0, 6).map((fact) => `${fact.title}: ${fact.summary}`).join("\n");
  const allowedNumbers = [...new Set([birthDate, String(year), ...factContext.match(/\d+(?:[.,]\d+)?/g) ?? []])];
  const [headline, subtitle, atmosphere] = await Promise.all([
    generateWithFallback(`Создай заголовок для выпуска о ${input.recipientName}. Факты:\n${factContext}`, createHeadline(fallbackInput), allowedNumbers),
    generateWithFallback(`Создай подзаголовок для личного выпуска. Факты:\n${factContext}`, createSubtitle(fallbackInput), allowedNumbers),
    generateWithFallback(`Создай короткий атмосферный текст без новых фактов. Контекст:\n${factContext}`, createAtmosphere(fallbackInput), allowedNumbers),
  ]);
  const chapters = buildNarrativeChapters(facts, {
    recipientName: input.recipientName,
    city: input.city,
    countryName: input.countryName,
    birthDate,
    headline,
    subtitle,
  });
  const content: GeneratedContent = {
    headline,
    subtitle,
    atmosphere,
    transitions: createTransitions(fallbackInput),
    facts,
    chapters,
  };
  const accessToken = createAccessToken();
  const deleteToken = createDeleteToken();
  const slug = await ensureUniqueSlug(createOpaqueStorySlug(), async (candidate) =>
    Boolean(await prisma.story.findUnique({ where: { slug: candidate }, select: { id: true } })),
  );
  const dataCompleteness = Math.min(100, Math.round((facts.length / 8) * 100));
  const score = scoreLead({ occasion: input.occasion, relationship: input.relationship, urgency: input.urgency });
  const created = await prisma.$transaction(async (tx) => {
    const lead = await tx.lead.create({ data: {
      sessionId: input.sessionId, urgency: input.urgency, relationship: input.relationship, desiredReaction: input.desiredReaction,
      source: input.source, medium: input.medium, campaign: input.campaign, content: input.content, term: input.term, referrer: input.referrer,
      score: score.score, temperature: score.temperature,
    } });
    const recipient = await tx.recipient.create({ data: {
      leadId: lead.id, name: input.recipientName, birthDate: toDate(birthDate)!, countryCode: input.countryCode, countryName: input.countryName,
      city: input.city, latitude: location?.latitude, longitude: location?.longitude, relationship: input.relationship, occasion: input.occasion,
      occasionDate: toDate(input.occasionDate), desiredReaction: input.desiredReaction, urgency: input.urgency,
    } });
    return tx.story.create({ data: {
      slug, leadId: lead.id, recipientId: recipient.id, status: "preview", publicToken: accessToken, deleteToken,
      locale: input.locale, generatedContent: content, sourcePayload: { facts, dataCompleteness, providerStatus }, coverImageUrl: input.coverImageUrl,
      facts: { create: facts.map((fact, sortOrder) => ({
        category: fact.category, title: fact.title, summary: fact.summary, exactness: fact.exactness, sourceName: fact.sourceName,
        sourceUrl: fact.sourceUrl, eventDate: toDate(fact.eventDate), countryCode: fact.countryCode, imageUrl: fact.imageUrl,
        confidence: fact.confidence, sortOrder,
      })) },
    }, include: storyInclude });
  });
  await writeStoryEvent({
    storyId: created.id,
    leadId: created.leadId,
    eventName: "generation_started",
    payload: { countryCode: input.countryCode },
  });
  await writeStoryEvent({
    storyId: created.id,
    leadId: created.leadId,
    eventName: "provider_completed",
    payload: { ...providerStatus, factCount: facts.length },
  });
  return {
    storyId: created.id,
    slug: created.slug,
    accessToken,
    deleteToken,
    status: created.status,
    preview: serializeStory(created, "owner"),
    dataCompleteness,
    providerStatus,
  };
}

export async function getStoryBySlug(slug: string, access: StoryAccessInput = {}) {
  const story = await prisma.story.findUnique({ where: { slug }, include: storyInclude });
  if (!story) return null;
  const mode = resolveAccess(story, access);
  if (mode === "none") return null;
  return serializeStory(story, mode);
}

async function requireOwnerStory(slug: string, accessToken?: string | null) {
  const story = await prisma.story.findUnique({ where: { slug }, include: storyInclude });
  if (!story || !safeEqualToken(story.publicToken, accessToken)) return null;
  return story;
}

function splitContact(contact: string, method: LeadFormInput["preferredContactMethod"]) {
  if (method === "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact)) return { email: contact, phone: null, messenger: null };
  if (method === "phone" || /^[+\d][\d\s()-]{5,}$/.test(contact)) return { email: null, phone: contact, messenger: null };
  return { email: null, phone: null, messenger: contact };
}

export async function submitLead(slug: string, leadForm: LeadFormInput, accessToken?: string | null) {
  const story = await requireOwnerStory(slug, accessToken);
  if (!story) return null;
  const contact = splitContact(leadForm.contact, leadForm.preferredContactMethod);
  const score = scoreLead({ contact: leadForm.contact, urgency: story.recipient.urgency as CreateStoryInput["urgency"], relationship: story.recipient.relationship as CreateStoryInput["relationship"], occasion: story.recipient.occasion as CreateStoryInput["occasion"] });
  const summary = buildLeadSummary({
    contact: leadForm.contact,
    contactName: leadForm.contactName,
    recipientName: story.recipient.name,
    city: story.recipient.city,
    countryName: story.recipient.countryName,
    birthDate: story.recipient.birthDate.toISOString().slice(0, 10),
    urgency: story.recipient.urgency as CreateStoryInput["urgency"],
    relationship: story.recipient.relationship as CreateStoryInput["relationship"],
    occasion: story.recipient.occasion as CreateStoryInput["occasion"],
    desiredReaction: Array.isArray(story.recipient.desiredReaction)
      ? (story.recipient.desiredReaction as string[])
      : [],
  });
  await prisma.$transaction([
    prisma.lead.update({
      where: { id: story.leadId },
      data: {
        contactName: leadForm.contactName,
        ...contact,
        preferredContactMethod: leadForm.preferredContactMethod,
        consentPersonalData: true,
        consentMarketing: leadForm.consentMarketing,
        score: score.score,
        temperature: score.temperature,
        status: "ready",
        managerComment: summary,
      },
    }),
    // Keep private by default — public share requires an explicit publish action.
    prisma.story.update({ where: { id: story.id }, data: { status: "ready", isPublic: false } }),
  ]);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  void sendCrmWebhook(
    {
      type: "lead_submitted",
      storyId: story.id,
      slug,
      storyUrl: `${appUrl}/story/${slug}?access=redacted`,
      score: score.score,
      temperature: score.temperature,
      summary,
      createdAt: new Date().toISOString(),
    },
    prisma,
  );
  void sendTelegramNotification(`Новый лид (${score.temperature}, ${score.score}/100)\n${summary}`, prisma);
  await writeStoryEvent({
    storyId: story.id,
    leadId: story.leadId,
    eventName: "lead_submitted",
    payload: { method: leadForm.preferredContactMethod },
  });
  return getStoryBySlug(slug, { accessToken });
}

export async function submitPersonalStoryInput(
  slug: string,
  input: PersonalStoryInputPayload,
  accessToken?: string | null,
) {
  const story = await requireOwnerStory(slug, accessToken);
  if (!story) return null;

  const valuedFor = sanitizeText(input.valuedFor, 500);
  const signaturePhrase = sanitizeText(input.signaturePhrase, 300);
  const familyMemory = sanitizeText(input.familyMemory, 2_000);
  const templateInput = {
    recipientName: displayFirstName(story.recipient.name),
    valuedFor,
    signaturePhrase,
    familyMemory,
  };
  const allowedNumbers = [...new Set((`${valuedFor} ${signaturePhrase} ${familyMemory}`).match(/\d+(?:[.,]\d+)?/g) ?? [])];
  const [personalHeadline, quoteOfIssue, familyColumn] = await Promise.all([
    generateWithFallback(
      `Отредактируй короткий персональный заголовок только из этих ответов, без новых качеств и фактов.\nИмя: ${templateInput.recipientName}\nЦенят за: ${valuedFor}\nФраза: ${signaturePhrase}\nСлучай: ${familyMemory}`,
      createPersonalHeadline(templateInput),
      allowedNumbers,
    ),
    generateWithFallback(
      `Сделай «цитату номера» только из фразы семьи, без добавлений.\nФраза: ${signaturePhrase}`,
      createQuoteOfIssue(templateInput),
      allowedNumbers,
    ),
    generateWithFallback(
      `Собери короткую семейную колонку только из ответов семьи. Не добавляй исторические факты и новые качества.\nИмя: ${templateInput.recipientName}\nЦенят за: ${valuedFor}\nФраза: ${signaturePhrase}\nСлучай: ${familyMemory}`,
      createFamilyColumn(templateInput),
      allowedNumbers,
    ),
  ]);

  await prisma.personalStoryInput.upsert({
    where: { storyId: story.id },
    create: {
      storyId: story.id,
      valuedFor,
      signaturePhrase,
      familyMemory,
      photoUrl: input.photoUrl,
      personalHeadline,
      quoteOfIssue,
      familyColumn,
    },
    update: {
      valuedFor,
      signaturePhrase,
      familyMemory,
      photoUrl: input.photoUrl,
      personalHeadline,
      quoteOfIssue,
      familyColumn,
    },
  });

  await writeStoryEvent({
    storyId: story.id,
    leadId: story.leadId,
    eventName: "personal_layer_completed",
    payload: { hasPhoto: Boolean(input.photoUrl) },
  });

  return getStoryBySlug(slug, { accessToken });
}

export async function submitGiftRequest(slug: string, request: GiftRequestInput, accessToken?: string | null) {
  const story = await requireOwnerStory(slug, accessToken);
  if (!story) return null;
  const preferredContactMethod = request.preferredContactMethod ?? request.contactMethod;
  const selectedProduct = request.selectedProduct ?? request.giftInterest ?? "newspaper";
  const score = scoreLead({
    contact: story.lead.email ?? story.lead.phone ?? story.lead.messenger,
    urgency: story.recipient.urgency as CreateStoryInput["urgency"],
    relationship: story.recipient.relationship as CreateStoryInput["relationship"],
    occasion: story.recipient.occasion as CreateStoryInput["occasion"],
    requestedNewspaper: selectedProduct === "newspaper",
    hasDeliveryAddress: true,
  });
  await prisma.$transaction([
    prisma.lead.update({
      where: { id: story.leadId },
      data: {
        giftInterest: selectedProduct,
        deliveryCountry: request.deliveryCountry,
        deliveryCity: request.deliveryCity,
        giftOccasionDate: toDate(request.occasionDate),
        giftContactMethod: preferredContactMethod,
        giftComment: request.comment ? sanitizeText(request.comment, 1_000) : null,
        score: score.score,
        temperature: score.temperature,
      },
    }),
    prisma.giftRequest.create({
      data: {
        storyId: story.id,
        leadId: story.leadId,
        deliveryCountry: sanitizeText(request.deliveryCountry, 100),
        deliveryCity: sanitizeText(request.deliveryCity, 100),
        occasionDate: toDate(request.occasionDate),
        preferredContactMethod,
        comment: request.comment ? sanitizeText(request.comment, 1_000) : null,
        selectedProduct,
      },
    }),
  ]);
  void sendCrmWebhook({
    type: "gift_requested",
    storyId: story.id,
    leadId: story.leadId,
    slug,
    score: score.score,
    selectedProduct,
    deliveryCountry: request.deliveryCountry,
    deliveryCity: request.deliveryCity,
  }, prisma);
  await writeStoryEvent({
    storyId: story.id,
    leadId: story.leadId,
    eventName: "gift_request_submitted",
    payload: { selectedProduct },
  });
  return getStoryBySlug(slug, { accessToken });
}

export async function publishStoryShare(slug: string, accessToken?: string | null) {
  const story = await requireOwnerStory(slug, accessToken);
  if (!story) return null;
  const shareToken = story.shareToken ?? createShareToken();
  const updated = await prisma.story.update({
    where: { id: story.id },
    data: { isPublic: true, shareToken },
    include: storyInclude,
  });
  await writeStoryEvent({
    storyId: updated.id,
    leadId: updated.leadId,
    eventName: "story_published",
    payload: {},
  });
  return {
    slug: updated.slug,
    shareToken,
    shareUrl: `${process.env.NEXT_PUBLIC_APP_URL ?? ""}/story/${updated.slug}?share=${shareToken}`,
    story: serializeStory(updated, "owner"),
  };
}

export async function revokeStoryShare(slug: string, accessToken?: string | null) {
  const story = await requireOwnerStory(slug, accessToken);
  if (!story) return null;
  const updated = await prisma.story.update({
    where: { id: story.id },
    data: { isPublic: false, shareToken: null },
    include: storyInclude,
  });
  await writeStoryEvent({
    storyId: updated.id,
    leadId: updated.leadId,
    eventName: "story_share_revoked",
    payload: {},
  });
  return serializeStory(updated, "owner");
}

export async function recordStoryEvent(
  slug: string,
  eventName: string,
  payload: Record<string, unknown> = {},
  access?: StoryAccessInput,
) {
  if (!isServerStoryEvent(eventName) || !isClientAllowedStoryEvent(eventName)) return null;
  const story = await prisma.story.findUnique({
    where: { slug },
    select: { id: true, leadId: true, publicToken: true, shareToken: true, isPublic: true },
  });
  if (!story) return null;
  const owner = safeEqualToken(story.publicToken, access?.accessToken);
  const share = story.isPublic && safeEqualToken(story.shareToken, access?.shareToken);
  if (!owner && !share) return null;
  const onceKey =
    eventName === "chapter_opened" && typeof payload.chapterId === "string"
      ? payload.chapterId
      : undefined;
  const result = await writeStoryEvent({
    storyId: story.id,
    leadId: story.leadId,
    eventName,
    payload,
    onceKey,
  });
  return result.written ? { ok: true } : { ok: true, deduped: true };
}

export async function createContributionInvite(slug: string, accessToken?: string | null) {
  const story = await requireOwnerStory(slug, accessToken);
  if (!story) return null;
  const inviteToken = createShareToken();
  const contribution = await prisma.storyContribution.create({
    data: { storyId: story.id, inviteToken, status: "pending" },
  });
  await writeStoryEvent({
    storyId: story.id,
    leadId: story.leadId,
    eventName: "relative_invited",
    payload: { contributionId: contribution.id },
  });
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";
  return {
    contributionId: contribution.id,
    inviteUrl: `${appUrl}/contribute/${inviteToken}`,
  };
}

export async function getContributionInvite(inviteToken: string) {
  const contribution = await prisma.storyContribution.findUnique({
    where: { inviteToken },
    include: { story: { include: { recipient: true } } },
  });
  if (!contribution) return null;
  return {
    status: contribution.status,
    recipientDisplayName: displayFirstName(contribution.story.recipient.name),
    submitted: Boolean(contribution.text),
  };
}

export async function submitContribution(input: {
  inviteToken: string;
  authorName: string;
  relationship: string;
  text: string;
  photoUrl?: string;
  consent: true;
}) {
  const contribution = await prisma.storyContribution.findUnique({
    where: { inviteToken: input.inviteToken },
    include: { story: true },
  });
  if (!contribution || contribution.text) return null;
  const updated = await prisma.storyContribution.update({
    where: { id: contribution.id },
    data: {
      authorName: sanitizeText(input.authorName, 100),
      relationship: sanitizeText(input.relationship, 100),
      text: sanitizeText(input.text, 2_000),
      photoUrl: input.photoUrl,
      consent: true,
      status: "pending",
    },
  });
  await writeStoryEvent({
    storyId: contribution.storyId,
    leadId: contribution.story.leadId,
    eventName: "contribution_submitted",
    payload: { contributionId: contribution.id, hasPhoto: Boolean(input.photoUrl) },
  });
  return { id: updated.id, status: updated.status };
}

export async function decideContribution(
  slug: string,
  contributionId: string,
  decision: "approved" | "rejected",
  accessToken?: string | null,
) {
  const story = await requireOwnerStory(slug, accessToken);
  if (!story) return null;
  const contribution = story.contributions.find((item) => item.id === contributionId);
  if (!contribution || !contribution.text) return null;
  const updated = await prisma.storyContribution.update({
    where: { id: contributionId },
    data: {
      status: decision,
      approvedAt: decision === "approved" ? new Date() : null,
    },
  });
  await writeStoryEvent({
    storyId: story.id,
    leadId: story.leadId,
    eventName: decision === "approved" ? "contribution_approved" : "contribution_rejected",
    payload: { contributionId },
    onceKey: `${decision}:${contributionId}`,
  });
  return updated;
}

export async function deleteStoryByToken(slug: string, token: string) {
  if (!slug || !token) return false;
  const story = await prisma.story.findUnique({ where: { slug }, select: { id: true, deleteToken: true } });
  if (!story || !safeEqualToken(story.deleteToken, token)) return false;
  await prisma.story.delete({ where: { id: story.id } });
  return true;
}

