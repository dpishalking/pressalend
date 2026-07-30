-- CreateTable
CREATE TABLE "PersonalStoryInput" (
    "id" TEXT NOT NULL,
    "storyId" TEXT NOT NULL,
    "valuedFor" TEXT NOT NULL,
    "signaturePhrase" TEXT NOT NULL,
    "familyMemory" TEXT NOT NULL,
    "photoUrl" TEXT,
    "personalHeadline" TEXT,
    "quoteOfIssue" TEXT,
    "familyColumn" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PersonalStoryInput_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "PersonalStoryInput_storyId_key" ON "PersonalStoryInput"("storyId");

-- AddForeignKey
ALTER TABLE "PersonalStoryInput" ADD CONSTRAINT "PersonalStoryInput_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE CASCADE ON UPDATE CASCADE;
