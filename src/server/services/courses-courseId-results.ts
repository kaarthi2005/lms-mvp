import { route, empty, read } from '@/server/core';
import { requireRole } from '@/lib/guards';
import { courseResultQuery, findCourseResults } from '@/server/repositories/course-results';

export const GET = route('GET', empty, courseResultQuery, async (tx, u, p, _b, query) => {
  requireRole(u, ['PLATFORM_ADMIN', 'INSTRUCTOR', 'EVALUATOR']);
  await read(tx, u, p.courseId);
  return findCourseResults(tx, p.courseId, query);
});
