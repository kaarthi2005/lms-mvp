import type { Prisma } from '@prisma/client';

export type LmsRepository = Pick<Prisma.TransactionClient,
  | 'role'
  | 'user'
  | 'session'
  | 'course'
  | 'module'
  | 'lesson'
  | 'enrollment'
  | 'quiz'
  | 'question'
  | 'option'
  | 'quizAttempt'
  | 'answer'
  | 'progress'
  | 'evaluatorAssignment'
  | 'auditLog'
  | 'rateLimit'
  | 'evaluatorReview'
>;

export function createRepository(tx: Prisma.TransactionClient): LmsRepository {
  return {
    role: tx.role,
    user: tx.user,
    session: tx.session,
    course: tx.course,
    module: tx.module,
    lesson: tx.lesson,
    enrollment: tx.enrollment,
    quiz: tx.quiz,
    question: tx.question,
    option: tx.option,
    quizAttempt: tx.quizAttempt,
    answer: tx.answer,
    progress: tx.progress,
    evaluatorAssignment: tx.evaluatorAssignment,
    auditLog: tx.auditLog,
    rateLimit: tx.rateLimit,
    evaluatorReview: tx.evaluatorReview,
  };
}
