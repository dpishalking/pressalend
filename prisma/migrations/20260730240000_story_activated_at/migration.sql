-- AlterTable
ALTER TABLE "Story" ADD COLUMN "activatedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Story_activatedAt_idx" ON "Story"("activatedAt");
