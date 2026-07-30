-- AlterTable
ALTER TABLE "Lead" ADD COLUMN "giftOccasionDate" TIMESTAMP(3);
ALTER TABLE "Lead" ADD COLUMN "giftContactMethod" TEXT;
ALTER TABLE "Lead" ADD COLUMN "giftComment" TEXT;

-- AlterTable
ALTER TABLE "Story" ADD COLUMN "shareToken" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "Story_shareToken_key" ON "Story"("shareToken");
CREATE INDEX "Story_shareToken_idx" ON "Story"("shareToken");

-- CreateTable
CREATE TABLE "GiftRequest" (
    "id" TEXT NOT NULL,
    "storyId" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "deliveryCountry" TEXT NOT NULL,
    "deliveryCity" TEXT NOT NULL,
    "occasionDate" TIMESTAMP(3),
    "preferredContactMethod" TEXT,
    "comment" TEXT,
    "selectedProduct" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "GiftRequest_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "GiftRequest_storyId_idx" ON "GiftRequest"("storyId");
CREATE INDEX "GiftRequest_leadId_idx" ON "GiftRequest"("leadId");
CREATE INDEX "GiftRequest_createdAt_idx" ON "GiftRequest"("createdAt");

-- AddForeignKey
ALTER TABLE "GiftRequest" ADD CONSTRAINT "GiftRequest_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "GiftRequest" ADD CONSTRAINT "GiftRequest_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;
