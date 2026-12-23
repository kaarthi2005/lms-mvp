CREATE TABLE "EvaluatorReview" (
 "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
 "evaluatorId" UUID NOT NULL REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
 "attemptId" UUID NOT NULL REFERENCES "QuizAttempt"("id") ON DELETE RESTRICT ON UPDATE RESTRICT,
 "note" TEXT NOT NULL CHECK (char_length("note") BETWEEN 1 AND 2000),
 "updatedAt" TIMESTAMPTZ(6) NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX "EvaluatorReview_evaluatorId_attemptId_key" ON "EvaluatorReview"("evaluatorId", "attemptId");
CREATE INDEX "EvaluatorReview_attemptId_idx" ON "EvaluatorReview"("attemptId");
