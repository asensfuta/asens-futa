-- CreateEnum
CREATE TYPE "WeeklyFeedbackStatus" AS ENUM ('PENDING', 'GENERATING', 'COMPLETED', 'FAILED');

-- CreateTable
CREATE TABLE "BuilderAchievement" (
    "id" TEXT NOT NULL,
    "studentId" TEXT NOT NULL,
    "achievementKey" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "definitionVersion" INTEGER NOT NULL,
    "qualifiedAt" TIMESTAMP(3) NOT NULL,
    "metrics" JSONB,
    "projectId" TEXT,
    "cycleId" TEXT,
    "awardedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BuilderAchievement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "WeeklyFeedbackReport" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "cycleId" TEXT NOT NULL,
    "builderId" TEXT NOT NULL,
    "status" "WeeklyFeedbackStatus" NOT NULL DEFAULT 'PENDING',
    "overallAssessment" TEXT,
    "strengths" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "improvements" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "recommendations" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "limitations" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "rubricScores" JSONB,
    "rubricTotal" DOUBLE PRECISION,
    "rubricSnapshot" JSONB,
    "evidence" JSONB,
    "model" TEXT,
    "promptVersion" INTEGER,
    "attemptCount" INTEGER NOT NULL DEFAULT 0,
    "lastErrorCode" TEXT,
    "generatedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "WeeklyFeedbackReport_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BuilderAchievement_studentId_achievementKey_key" ON "BuilderAchievement"("studentId", "achievementKey");

-- CreateIndex
CREATE INDEX "BuilderAchievement_studentId_awardedAt_idx" ON "BuilderAchievement"("studentId", "awardedAt");

-- CreateIndex
CREATE INDEX "BuilderAchievement_achievementKey_idx" ON "BuilderAchievement"("achievementKey");

-- CreateIndex
CREATE INDEX "BuilderAchievement_projectId_idx" ON "BuilderAchievement"("projectId");

-- CreateIndex
CREATE INDEX "BuilderAchievement_cycleId_idx" ON "BuilderAchievement"("cycleId");

-- CreateIndex
CREATE UNIQUE INDEX "WeeklyFeedbackReport_projectId_cycleId_key" ON "WeeklyFeedbackReport"("projectId", "cycleId");

-- CreateIndex
CREATE INDEX "WeeklyFeedbackReport_cycleId_status_idx" ON "WeeklyFeedbackReport"("cycleId", "status");

-- CreateIndex
CREATE INDEX "WeeklyFeedbackReport_builderId_generatedAt_idx" ON "WeeklyFeedbackReport"("builderId", "generatedAt");

-- CreateIndex
CREATE INDEX "WeeklyFeedbackReport_status_updatedAt_idx" ON "WeeklyFeedbackReport"("status", "updatedAt");

-- AddForeignKey
ALTER TABLE "BuilderAchievement" ADD CONSTRAINT "BuilderAchievement_studentId_fkey" FOREIGN KEY ("studentId") REFERENCES "Student"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuilderAchievement" ADD CONSTRAINT "BuilderAchievement_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuilderAchievement" ADD CONSTRAINT "BuilderAchievement_cycleId_fkey" FOREIGN KEY ("cycleId") REFERENCES "Cycle"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyFeedbackReport" ADD CONSTRAINT "WeeklyFeedbackReport_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "WeeklyFeedbackReport" ADD CONSTRAINT "WeeklyFeedbackReport_cycleId_fkey" FOREIGN KEY ("cycleId") REFERENCES "Cycle"("id") ON DELETE CASCADE ON UPDATE CASCADE;
