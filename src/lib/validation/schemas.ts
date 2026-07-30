import { z } from "zod";

export const relationships = [
  "father",
  "mother",
  "spouse",
  "grandparent",
  "child",
  "sibling",
  "friend",
  "colleague",
  "other",
] as const;
export const occasions = [
  "birthday",
  "jubilee",
  "anniversary",
  "wedding",
  "retirement",
  "professional",
  "just_because",
  "other",
] as const;
export const reactions = [
  "touching",
  "surprise",
  "guests_attention",
  "life_moments",
  "family_heirloom",
  "fun",
] as const;
export const urgencyOptions = [
  "today_tomorrow",
  "week",
  "days_8_14",
  "month",
  "later",
  "just_browsing",
] as const;

const isoDate = z.string().date();
const nonFutureDate = isoDate.refine(
  (value) => new Date(`${value}T00:00:00.000Z`) <= new Date(),
  "Дата не может быть в будущем",
);

export const createStorySchema = z.object({
  recipientName: z.string().trim().min(1).max(100),
  birthDate: nonFutureDate,
  countryCode: z.string().trim().length(2).toUpperCase(),
  countryName: z.string().trim().min(1).max(100),
  city: z.string().trim().min(1).max(100),
  // Gift details can be deferred until after the emotional first result.
  relationship: z.enum(relationships).default("other"),
  occasion: z.enum(occasions).default("birthday"),
  occasionDate: isoDate.optional(),
  urgency: z.enum(urgencyOptions).default("just_browsing"),
  desiredReaction: z.array(z.enum(reactions)).max(reactions.length).default([]),
  locale: z.enum(["ru", "en", "es", "de", "it"]).default("ru"),
  sessionId: z.string().trim().max(100).optional(),
  coverImageUrl: z.string().url().optional(),
  source: z.string().trim().max(100).optional(),
  medium: z.string().trim().max(100).optional(),
  campaign: z.string().trim().max(100).optional(),
  content: z.string().trim().max(100).optional(),
  term: z.string().trim().max(100).optional(),
  referrer: z.string().trim().max(500).optional(),
  honeypot: z.string().max(0).optional(),
});

export const leadFormSchema = z.object({
  contactName: z.string().trim().min(1).max(100),
  contact: z.string().trim().min(3).max(255),
  preferredContactMethod: z.enum(["email", "phone", "telegram", "whatsapp"]),
  consentPersonalData: z.literal(true, {
    error: "Необходимо согласие на обработку персональных данных",
  }),
  consentMarketing: z.boolean().optional().default(false),
  honeypot: z.string().max(0).optional(),
});

export const giftRequestSchema = z.object({
  deliveryCountry: z.string().trim().min(1).max(100),
  deliveryCity: z.string().trim().min(1).max(100),
  occasionDate: isoDate.optional(),
  contactMethod: z.enum(["email", "phone", "telegram", "whatsapp"]).optional(),
  preferredContactMethod: z.enum(["email", "phone", "telegram", "whatsapp"]).optional(),
  comment: z.string().trim().max(1_000).optional(),
  selectedProduct: z.string().trim().max(100).optional(),
  giftInterest: z.string().trim().max(100).optional(),
});

export const storyAccessSchema = z.object({
  access: z.string().trim().min(8).max(128).optional(),
  share: z.string().trim().min(8).max(128).optional(),
});

export const deleteStorySchema = z.object({
  token: z.string().trim().min(16).max(128),
});

export const personalStoryInputSchema = z.object({
  valuedFor: z.string().trim().min(3).max(500),
  signaturePhrase: z.string().trim().min(2).max(300),
  familyMemory: z.string().trim().min(10).max(2_000),
  photoUrl: z.string().url().optional(),
});

export const contributionSubmitSchema = z.object({
  inviteToken: z.string().trim().min(16).max(128),
  authorName: z.string().trim().min(1).max(100),
  relationship: z.string().trim().min(1).max(100),
  text: z.string().trim().min(10).max(2_000),
  photoUrl: z.string().url().optional(),
  consent: z.literal(true, {
    error: "Необходимо согласие на использование материала",
  }),
});

export const contributionDecisionSchema = z.object({
  contributionId: z.string().trim().min(1).max(64),
  decision: z.enum(["approved", "rejected"]),
});

export const adminLoginSchema = z.object({
  email: z.string().trim().email(),
  password: z.string().min(1).max(1_000),
});

export const curatedEntrySchema = z.object({
  category: z.enum(["history", "person", "movie", "music", "sport", "price", "weather"]),
  title: z.string().trim().min(1).max(200),
  summary: z.string().trim().min(1).max(2_000),
  eventDate: isoDate.optional(),
  countryCode: z.string().trim().length(2).toUpperCase().optional(),
  sourceName: z.string().trim().min(1).max(200),
  sourceUrl: z.url().optional(),
  imageUrl: z.url().optional(),
  exactness: z.enum(["exact_day", "same_month", "same_year", "era"]).default("same_year"),
  isApproved: z.boolean().default(false),
});

export const priceEntrySchema = z.object({
  title: z.string().trim().min(1).max(200),
  price: z.number().nonnegative(),
  currency: z.string().trim().length(3).toUpperCase(),
  unit: z.string().trim().min(1).max(50),
  countryCode: z.string().trim().length(2).toUpperCase(),
  year: z.number().int().min(1900).max(2100),
  sourceName: z.string().trim().min(1).max(200),
  sourceUrl: z.url().optional(),
  isApproved: z.boolean().default(false),
});

export type CreateStoryInput = z.infer<typeof createStorySchema>;
export type LeadFormInput = z.infer<typeof leadFormSchema>;
export type GiftRequestInput = z.infer<typeof giftRequestSchema>;
export type PersonalStoryInputPayload = z.infer<typeof personalStoryInputSchema>;
export type CuratedEntryInput = z.infer<typeof curatedEntrySchema>;
export type PriceEntryInput = z.infer<typeof priceEntrySchema>;
