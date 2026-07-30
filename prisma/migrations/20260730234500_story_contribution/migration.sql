-- CreateTable
CREATE TABLE "StoryContribution" (
    "id" TEXT NOT NULL,
    "storyId" TEXT NOT NULL,
    "inviteToken" TEXT NOT NULL,
    "authorName" TEXT,
    "relationship" TEXT,
    "text" TEXT,
    "photoUrl" TEXT,
    "audioUrl" TEXT,
    "status" TEXT NOT NULL DEFAULT 'pending',
    "consent" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "approvedAt" TIMESTAMP(3),

    CONSTRAINT "StoryContribution_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "StoryContribution_inviteToken_key" ON "StoryContribution"("inviteToken");

-- CreateIndex
CREATE INDEX "StoryContribution_storyId_idx" ON "StoryContribution"("storyId");

-- CreateIndex
CREATE INDEX "StoryContribution_status_idx" ON "StoryContribution"("status");

-- AddForeignKey
ALTER TABLE "StoryContribution" ADD CONSTRAINT "StoryContribution_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE CASCADE ON UPDATE CASCADE;
