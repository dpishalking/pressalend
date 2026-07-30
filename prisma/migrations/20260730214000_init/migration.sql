CREATE TABLE "Lead" (
    "id" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "sessionId" TEXT,
    "contactName" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "messenger" TEXT,
    "preferredContactMethod" TEXT,
    "consentPersonalData" BOOLEAN NOT NULL DEFAULT false,
    "consentMarketing" BOOLEAN NOT NULL DEFAULT false,
    "source" TEXT,
    "medium" TEXT,
    "campaign" TEXT,
    "content" TEXT,
    "term" TEXT,
    "referrer" TEXT,
    "score" INTEGER NOT NULL DEFAULT 0,
    "temperature" TEXT NOT NULL DEFAULT 'cold',
    "status" TEXT NOT NULL DEFAULT 'new',
    "managerComment" TEXT,
    "urgency" TEXT,
    "desiredReaction" JSONB,
    "giftInterest" TEXT,
    "deliveryCountry" TEXT,
    "deliveryCity" TEXT,
    "relationship" TEXT,
    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Recipient" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "birthDate" TIMESTAMP(3) NOT NULL,
    "countryCode" TEXT NOT NULL,
    "countryName" TEXT NOT NULL,
    "city" TEXT NOT NULL,
    "latitude" DOUBLE PRECISION,
    "longitude" DOUBLE PRECISION,
    "relationship" TEXT NOT NULL,
    "occasion" TEXT NOT NULL,
    "occasionDate" TIMESTAMP(3),
    "desiredReaction" JSONB NOT NULL,
    "urgency" TEXT,
    CONSTRAINT "Recipient_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Story" (
    "id" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "recipientId" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'preview',
    "locale" TEXT NOT NULL DEFAULT 'ru',
    "publicToken" TEXT NOT NULL,
    "isPublic" BOOLEAN NOT NULL DEFAULT false,
    "generatedContent" JSONB NOT NULL,
    "sourcePayload" JSONB NOT NULL,
    "coverImageUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "viewedAt" TIMESTAMP(3),
    "viewCount" INTEGER NOT NULL DEFAULT 0,
    "deleteToken" TEXT NOT NULL,
    CONSTRAINT "Story_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Fact" (
    "id" TEXT NOT NULL,
    "storyId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "exactness" TEXT NOT NULL,
    "sourceName" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "eventDate" TIMESTAMP(3),
    "countryCode" TEXT,
    "imageUrl" TEXT,
    "confidence" TEXT NOT NULL,
    "sortOrder" INTEGER NOT NULL DEFAULT 0,
    "isHidden" BOOLEAN NOT NULL DEFAULT false,
    CONSTRAINT "Fact_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "CuratedEntry" (
    "id" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "countryCode" TEXT,
    "yearFrom" INTEGER NOT NULL,
    "yearTo" INTEGER NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "value" DOUBLE PRECISION,
    "currency" TEXT,
    "convertedValue" DOUBLE PRECISION,
    "explanation" TEXT,
    "sourceName" TEXT NOT NULL,
    "sourceUrl" TEXT,
    "confidence" TEXT NOT NULL DEFAULT 'editorial',
    "isApproved" BOOLEAN NOT NULL DEFAULT false,
    "isTestData" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CuratedEntry_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ApiCache" (
    "id" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "cacheKey" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ApiCache_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "WebhookJob" (
    "id" TEXT NOT NULL,
    "eventType" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "lastError" TEXT,
    "nextAttemptAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "WebhookJob_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StoryEvent" (
    "id" TEXT NOT NULL,
    "storyId" TEXT,
    "leadId" TEXT,
    "eventName" TEXT NOT NULL,
    "payload" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "StoryEvent_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Story_slug_key" ON "Story"("slug");
CREATE UNIQUE INDEX "Story_publicToken_key" ON "Story"("publicToken");
CREATE UNIQUE INDEX "Story_deleteToken_key" ON "Story"("deleteToken");
CREATE UNIQUE INDEX "ApiCache_provider_cacheKey_key" ON "ApiCache"("provider", "cacheKey");

CREATE INDEX "Lead_createdAt_idx" ON "Lead"("createdAt");
CREATE INDEX "Lead_score_idx" ON "Lead"("score");
CREATE INDEX "Lead_temperature_idx" ON "Lead"("temperature");
CREATE INDEX "Lead_status_idx" ON "Lead"("status");
CREATE INDEX "Recipient_birthDate_idx" ON "Recipient"("birthDate");
CREATE INDEX "Recipient_countryCode_idx" ON "Recipient"("countryCode");
CREATE INDEX "Story_slug_idx" ON "Story"("slug");
CREATE INDEX "Story_createdAt_idx" ON "Story"("createdAt");
CREATE INDEX "Fact_storyId_idx" ON "Fact"("storyId");
CREATE INDEX "Fact_category_idx" ON "Fact"("category");
CREATE INDEX "CuratedEntry_category_idx" ON "CuratedEntry"("category");
CREATE INDEX "CuratedEntry_countryCode_idx" ON "CuratedEntry"("countryCode");
CREATE INDEX "CuratedEntry_yearFrom_idx" ON "CuratedEntry"("yearFrom");
CREATE INDEX "CuratedEntry_isApproved_idx" ON "CuratedEntry"("isApproved");
CREATE INDEX "ApiCache_cacheKey_idx" ON "ApiCache"("cacheKey");
CREATE INDEX "ApiCache_expiresAt_idx" ON "ApiCache"("expiresAt");
CREATE INDEX "WebhookJob_status_idx" ON "WebhookJob"("status");
CREATE INDEX "WebhookJob_createdAt_idx" ON "WebhookJob"("createdAt");
CREATE INDEX "StoryEvent_eventName_idx" ON "StoryEvent"("eventName");
CREATE INDEX "StoryEvent_createdAt_idx" ON "StoryEvent"("createdAt");
CREATE INDEX "StoryEvent_storyId_idx" ON "StoryEvent"("storyId");
CREATE INDEX "StoryEvent_leadId_idx" ON "StoryEvent"("leadId");

ALTER TABLE "Recipient" ADD CONSTRAINT "Recipient_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Story" ADD CONSTRAINT "Story_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Story" ADD CONSTRAINT "Story_recipientId_fkey" FOREIGN KEY ("recipientId") REFERENCES "Recipient"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "Fact" ADD CONSTRAINT "Fact_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StoryEvent" ADD CONSTRAINT "StoryEvent_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "StoryEvent" ADD CONSTRAINT "StoryEvent_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;
