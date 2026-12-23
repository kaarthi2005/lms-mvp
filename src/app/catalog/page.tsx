import {Cover} from '@/components/ui';
import Link from 'next/link';
import { db } from '@/lib/db';
import { getCurrentSession } from '@/lib/session';
import { Action } from '@/components/forms';
import { pageNumber } from '@/server/page-auth';

export default async function Catalog({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  const page = pageNumber((await searchParams).page);
  const user = await getCurrentSession();
  const courses = await db.course.findMany({
    where: { status: 'PUBLISHED' },
    select: { id: true, title: true, description: true },
    orderBy: { id: 'asc' },
    skip: (page - 1) * 20,
    take: 21,
  });
  const visible = courses.slice(0, 20);
  const enrollments = user?.role === 'LEARNER' && visible.length
    ? await db.enrollment.findMany({
        where: { userId: user.id, courseId: { in: visible.map(course => course.id) } },
        select: { courseId: true },
      })
    : [];
  const enrolled = new Set(enrollments.map(row => row.courseId));

  return <>
    <h1>Course catalog</h1>
    <div className="grid">{visible.map(course => <article key={course.id}>
      <Cover title={course.title}/><h2>{course.title}</h2>
      <p>{course.description}</p>
      {!user ? <Link href="/login">Sign in to learn</Link>
        : user.role !== 'LEARNER' ? <Link href="/dashboard">My dashboard</Link>
        : enrolled.has(course.id) ? <Link href={`/courses/${course.id}`}>Open enrolled course</Link>
        : <Action path={`/api/courses/${course.id}/enroll`} label="Enroll" />}
    </article>)}</div>
    {!visible.length && <p>No courses on this page.</p>}
    <nav aria-label="Catalog pages">
      {page > 1 && <Link href={`?page=${page - 1}`}>Previous</Link>}
      {courses.length > 20 && page < 10000 && <Link href={`?page=${page + 1}`}>Next</Link>}
    </nav>
  </>;
}
