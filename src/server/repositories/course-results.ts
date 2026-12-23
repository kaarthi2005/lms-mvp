import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import type { Tx } from '@/server/core';

const dateOnly = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine(value => {
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value;
});

export const courseResultQuery = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().min(1).max(100).optional(),
  quizId: z.string().uuid().optional(),
  status: z.enum(['all', 'submitted', 'pending']).default('all'),
  from: dateOnly.optional(),
  to: dateOnly.optional(),
}).strict().refine(query => !query.from || !query.to || query.from <= query.to, {
  message: 'The start date must not be after the end date',
});

export type CourseResultFilters = z.infer<typeof courseResultQuery>;

export async function findCourseResults(tx: Tx, courseId: string, filters: CourseResultFilters) {
  const submittedAt: Prisma.DateTimeNullableFilter<'QuizAttempt'> = {};
  if (filters.from) submittedAt.gte = new Date(`${filters.from}T00:00:00.000Z`);
  if (filters.to) submittedAt.lt = new Date(Date.parse(`${filters.to}T00:00:00.000Z`) + 86_400_000);

  const baseWhere: Prisma.QuizAttemptWhereInput = {
    rel_enrollmentId: {
      courseId,
      ...(filters.search ? {
        rel_userId: {
          OR: [
            { name: { contains: filters.search, mode: 'insensitive' } },
            { email: { contains: filters.search, mode: 'insensitive' } },
          ],
        },
      } : {}),
    },
    ...(filters.quizId ? { quizId: filters.quizId } : {}),
    ...(filters.from || filters.to ? { submittedAt } : {}),
  };
  const where: Prisma.QuizAttemptWhereInput = {
    ...baseWhere,
    ...(filters.status === 'submitted' ? { submittedAt: { ...submittedAt, not: null } } : {}),
    ...(filters.status === 'pending' ? { submittedAt: null } : {}),
  };
  const summaryWhere: Prisma.QuizAttemptWhereInput = {
    ...baseWhere,
    submittedAt: { ...submittedAt, not: null },
  };

  const [attempts, total, submitted, totals] = await Promise.all([
    tx.quizAttempt.findMany({
      where,
      select: {
        id: true,
        score: true,
        maximumMarks: true,
        submittedAt: true,
        attemptNumber: true,
        rel_quizId: { select: { title: true, version: true } },
        rel_enrollmentId: {
          select: {
            userId: true,
            rel_userId: { select: { name: true, email: true } },
          },
        },
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: (filters.page - 1) * filters.limit,
      take: filters.limit,
    }),
    tx.quizAttempt.count({ where }),
    filters.status === 'pending' ? Promise.resolve(0) : tx.quizAttempt.count({ where: summaryWhere }),
    filters.status === 'pending'
      ? Promise.resolve({ _sum: { score: null, maximumMarks: null } })
      : tx.quizAttempt.aggregate({
        where: summaryWhere,
        _sum: { score: true, maximumMarks: true },
      }),
  ]);

  const maximumMarks = totals._sum.maximumMarks ?? 0;
  const averageScorePercent = maximumMarks > 0
    ? Math.round(((totals._sum.score ?? 0) / maximumMarks) * 1000) / 10
    : null;

  return {
    attempts,
    total,
    summary: {
      submitted,
      pending: filters.status === 'pending' ? total : filters.status === 'submitted' ? 0 : total - submitted,
      averageScorePercent,
    },
  };
}
