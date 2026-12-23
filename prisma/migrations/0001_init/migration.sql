CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TYPE "RoleName" AS ENUM ('PLATFORM_ADMIN', 'INSTRUCTOR', 'LEARNER', 'EVALUATOR');

CREATE TYPE "CourseStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

CREATE TABLE "Role" (
  "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "name" "RoleName" NOT NULL
);

CREATE TABLE "User" (
  "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "email" text NOT NULL,
  "name" text NOT NULL,
  "passwordHash" text NOT NULL,
  "roleId" uuid NOT NULL,
  "isActive" boolean NOT NULL DEFAULT true,
  "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "sessions" (
  "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "userId" uuid NOT NULL,
  "tokenHash" text NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "expiresAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "lastSeenAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "revokedAt" timestamptz
);

CREATE TABLE "Course" (
  "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "instructorId" uuid NOT NULL,
  "title" text NOT NULL,
  "description" text NOT NULL,
  "status" "CourseStatus" NOT NULL DEFAULT 'DRAFT',
  "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "Module" (
  "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "courseId" uuid NOT NULL,
  "title" text NOT NULL,
  "position" integer NOT NULL
);

CREATE TABLE "Lesson" (
  "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "moduleId" uuid NOT NULL,
  "title" text NOT NULL,
  "content" text NOT NULL,
  "position" integer NOT NULL
);

CREATE TABLE "Enrollment" (
  "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "userId" uuid NOT NULL,
  "courseId" uuid NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "Quiz" (
  "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "courseId" uuid NOT NULL,
  "title" text NOT NULL,
  "version" integer NOT NULL DEFAULT 1,
  "previousId" uuid,
  "isPublished" boolean NOT NULL DEFAULT false,
  "publishedAt" timestamptz
);

CREATE TABLE "Question" (
  "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "quizId" uuid NOT NULL,
  "text" text NOT NULL,
  "marks" integer NOT NULL,
  "position" integer NOT NULL
);

CREATE TABLE "Option" (
  "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "questionId" uuid NOT NULL,
  "text" text NOT NULL,
  "isCorrect" boolean NOT NULL DEFAULT false,
  "position" integer NOT NULL
);

CREATE TABLE "QuizAttempt" (
  "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "enrollmentId" uuid NOT NULL,
  "quizId" uuid NOT NULL,
  "attemptNumber" integer NOT NULL,
  "score" integer,
  "maximumMarks" integer NOT NULL,
  "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "submittedAt" timestamptz
);

CREATE TABLE "Answer" (
  "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "attemptId" uuid NOT NULL,
  "questionId" uuid NOT NULL,
  "optionId" uuid,
  "marksAwarded" integer NOT NULL DEFAULT 0
);

CREATE TABLE "Progress" (
  "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "userId" uuid NOT NULL,
  "lessonId" uuid NOT NULL,
  "isCompleted" boolean NOT NULL DEFAULT false,
  "completedAt" timestamptz
);

CREATE TABLE "EvaluatorAssignment" (
  "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "evaluatorId" uuid NOT NULL,
  "courseId" uuid NOT NULL
);

CREATE TABLE "AuditLog" (
  "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "actorId" uuid,
  "event" text NOT NULL,
  "resourceId" text,
  "createdAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE "RateLimit" (
  "id" uuid PRIMARY KEY NOT NULL DEFAULT gen_random_uuid(),
  "key" text NOT NULL,
  "count" integer NOT NULL DEFAULT 1,
  "expiresAt" timestamptz NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX "Role_name_key" ON "Role" ("name");

ALTER TABLE "User" ADD CONSTRAINT "User_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "Role"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE UNIQUE INDEX "User_email_key" ON "User" ("email");

CREATE INDEX "User_roleId_idx" ON "User" ("roleId");

ALTER TABLE "sessions" ADD CONSTRAINT "sessions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE UNIQUE INDEX "sessions_tokenHash_key" ON "sessions" ("tokenHash");

CREATE INDEX "sessions_userId_idx" ON "sessions" ("userId");

CREATE INDEX "sessions_expiresAt_idx" ON "sessions" ("expiresAt");

ALTER TABLE "Course" ADD CONSTRAINT "Course_instructorId_fkey" FOREIGN KEY ("instructorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX "Course_instructorId_idx" ON "Course" ("instructorId");

CREATE INDEX "Course_status_idx" ON "Course" ("status");

ALTER TABLE "Module" ADD CONSTRAINT "Module_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE UNIQUE INDEX "Module_courseId_position_key" ON "Module" ("courseId", "position");

ALTER TABLE "Lesson" ADD CONSTRAINT "Lesson_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "Module"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE UNIQUE INDEX "Lesson_moduleId_position_key" ON "Lesson" ("moduleId", "position");

ALTER TABLE "Enrollment" ADD CONSTRAINT "Enrollment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "Enrollment" ADD CONSTRAINT "Enrollment_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE UNIQUE INDEX "Enrollment_userId_courseId_key" ON "Enrollment" ("userId", "courseId");

CREATE INDEX "Enrollment_courseId_idx" ON "Enrollment" ("courseId");

ALTER TABLE "Quiz" ADD CONSTRAINT "Quiz_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "Quiz" ADD CONSTRAINT "Quiz_previousId_fkey" FOREIGN KEY ("previousId") REFERENCES "Quiz"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE UNIQUE INDEX "Quiz_previousId_key" ON "Quiz" ("previousId");

CREATE INDEX "Quiz_courseId_idx" ON "Quiz" ("courseId");

ALTER TABLE "Question" ADD CONSTRAINT "Question_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "Quiz"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE UNIQUE INDEX "Question_quizId_position_key" ON "Question" ("quizId", "position");

ALTER TABLE "Option" ADD CONSTRAINT "Option_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE UNIQUE INDEX "Option_questionId_position_key" ON "Option" ("questionId", "position");

CREATE UNIQUE INDEX "Option_id_questionId_key" ON "Option" ("id", "questionId");

ALTER TABLE "QuizAttempt" ADD CONSTRAINT "QuizAttempt_enrollmentId_fkey" FOREIGN KEY ("enrollmentId") REFERENCES "Enrollment"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "QuizAttempt" ADD CONSTRAINT "QuizAttempt_quizId_fkey" FOREIGN KEY ("quizId") REFERENCES "Quiz"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE UNIQUE INDEX "QuizAttempt_enrollmentId_quizId_attemptNumber_key" ON "QuizAttempt" ("enrollmentId", "quizId", "attemptNumber");

CREATE INDEX "QuizAttempt_quizId_idx" ON "QuizAttempt" ("quizId");

ALTER TABLE "Answer" ADD CONSTRAINT "Answer_attemptId_fkey" FOREIGN KEY ("attemptId") REFERENCES "QuizAttempt"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "Answer" ADD CONSTRAINT "Answer_questionId_fkey" FOREIGN KEY ("questionId") REFERENCES "Question"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "Answer" ADD CONSTRAINT "Answer_optionId_fkey" FOREIGN KEY ("optionId") REFERENCES "Option"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE UNIQUE INDEX "Answer_attemptId_questionId_key" ON "Answer" ("attemptId", "questionId");

CREATE INDEX "Answer_questionId_idx" ON "Answer" ("questionId");

ALTER TABLE "Progress" ADD CONSTRAINT "Progress_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "Progress" ADD CONSTRAINT "Progress_lessonId_fkey" FOREIGN KEY ("lessonId") REFERENCES "Lesson"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE UNIQUE INDEX "Progress_userId_lessonId_key" ON "Progress" ("userId", "lessonId");

CREATE INDEX "Progress_lessonId_idx" ON "Progress" ("lessonId");

ALTER TABLE "EvaluatorAssignment" ADD CONSTRAINT "EvaluatorAssignment_evaluatorId_fkey" FOREIGN KEY ("evaluatorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

ALTER TABLE "EvaluatorAssignment" ADD CONSTRAINT "EvaluatorAssignment_courseId_fkey" FOREIGN KEY ("courseId") REFERENCES "Course"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE UNIQUE INDEX "EvaluatorAssignment_evaluatorId_courseId_key" ON "EvaluatorAssignment" ("evaluatorId", "courseId");

CREATE INDEX "EvaluatorAssignment_courseId_idx" ON "EvaluatorAssignment" ("courseId");

ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_actorId_fkey" FOREIGN KEY ("actorId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE RESTRICT;

CREATE INDEX "AuditLog_actorId_idx" ON "AuditLog" ("actorId");

CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog" ("createdAt");

CREATE UNIQUE INDEX "RateLimit_key_key" ON "RateLimit" ("key");

CREATE INDEX "RateLimit_expiresAt_idx" ON "RateLimit" ("expiresAt");

CREATE UNIQUE INDEX one_correct_option ON "Option" ("questionId") WHERE "isCorrect";
ALTER TABLE "Question" ADD CHECK (marks > 0);
ALTER TABLE "QuizAttempt" ADD CHECK ("maximumMarks" > 0 AND (score IS NULL OR score BETWEEN 0 AND "maximumMarks"));
ALTER TABLE "Quiz" ADD CHECK ("isPublished" = ("publishedAt" IS NOT NULL));
ALTER TABLE "Answer" ADD FOREIGN KEY ("optionId", "questionId") REFERENCES "Option" (id, "questionId") ON DELETE RESTRICT;
CREATE FUNCTION protect_quiz() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF TG_OP <> 'INSERT' THEN
  IF OLD."isPublished" THEN RAISE EXCEPTION 'ASSESSMENT_IMMUTABLE'; END IF;
 END IF;
 IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
 IF NEW."isPublished" THEN
  IF NOT EXISTS (SELECT 1 FROM "Question" WHERE "quizId"=NEW.id) OR EXISTS (SELECT 1 FROM "Question" q WHERE q."quizId"=NEW.id AND ((SELECT count(*) FROM "Option" o WHERE o."questionId"=q.id)<2 OR (SELECT count(*) FROM "Option" o WHERE o."questionId"=q.id AND o."isCorrect")<>1)) THEN RAISE EXCEPTION 'INVALID_ASSESSMENT'; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER quiz_immutable BEFORE INSERT OR UPDATE OR DELETE ON "Quiz" FOR EACH ROW EXECUTE FUNCTION protect_quiz();
CREATE FUNCTION protect_question() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE qid uuid; published boolean;
BEGIN
 IF TG_OP <> 'INSERT' THEN
  SELECT "isPublished" INTO published FROM "Quiz" WHERE id=OLD."quizId" FOR UPDATE;
  IF published THEN RAISE EXCEPTION 'ASSESSMENT_IMMUTABLE'; END IF;
 END IF;
 IF TG_OP <> 'DELETE' THEN
  SELECT "isPublished" INTO published FROM "Quiz" WHERE id=NEW."quizId" FOR UPDATE;
  IF published THEN RAISE EXCEPTION 'ASSESSMENT_IMMUTABLE'; END IF;
  RETURN NEW;
 END IF;
 RETURN OLD;
END $$;
CREATE TRIGGER question_immutable BEFORE INSERT OR UPDATE OR DELETE ON "Question" FOR EACH ROW EXECUTE FUNCTION protect_question();
CREATE FUNCTION protect_option() RETURNS trigger LANGUAGE plpgsql AS $$
DECLARE published boolean;
BEGIN
 IF TG_OP <> 'INSERT' THEN
  SELECT q."isPublished" INTO published FROM "Quiz" q JOIN "Question" x ON x."quizId"=q.id WHERE x.id=OLD."questionId" FOR UPDATE OF q;
  IF published THEN RAISE EXCEPTION 'ASSESSMENT_IMMUTABLE'; END IF;
 END IF;
 IF TG_OP <> 'DELETE' THEN
  SELECT q."isPublished" INTO published FROM "Quiz" q JOIN "Question" x ON x."quizId"=q.id WHERE x.id=NEW."questionId" FOR UPDATE OF q;
  IF published THEN RAISE EXCEPTION 'ASSESSMENT_IMMUTABLE'; END IF;
  RETURN NEW;
 END IF;
 RETURN OLD;
END $$;
CREATE TRIGGER option_immutable BEFORE INSERT OR UPDATE OR DELETE ON "Option" FOR EACH ROW EXECUTE FUNCTION protect_option();
INSERT INTO "Role" (name) VALUES ('PLATFORM_ADMIN'),('INSTRUCTOR'),('LEARNER'),('EVALUATOR');
