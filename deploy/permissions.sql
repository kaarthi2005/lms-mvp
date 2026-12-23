\set ON_ERROR_STOP on
BEGIN;
-- Run as migration owner; runtime login must already exist.
REVOKE ALL ON DATABASE lms FROM PUBLIC;
GRANT CONNECT ON DATABASE lms TO lms_runtime;
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
REVOKE ALL ON SCHEMA public FROM lms_runtime;
GRANT USAGE ON SCHEMA public TO lms_runtime;
REVOKE ALL ON ALL TABLES IN SCHEMA public FROM lms_runtime;
GRANT SELECT ON "Role" TO lms_runtime;
GRANT SELECT, INSERT, UPDATE ON "User", "Course", "Enrollment", "QuizAttempt", "Progress" TO lms_runtime;
GRANT SELECT, INSERT, UPDATE, DELETE ON "sessions", "Module", "Lesson", "Quiz", "Question", "Option", "RateLimit", "EvaluatorAssignment" TO lms_runtime;
GRANT SELECT, INSERT ON "Answer", "AuditLog" TO lms_runtime;
GRANT SELECT, INSERT, UPDATE ON "EvaluatorReview" TO lms_runtime;
COMMIT;
