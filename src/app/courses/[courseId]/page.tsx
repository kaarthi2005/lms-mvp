import { LessonMarkdown } from '@/components/lesson-markdown';
import { Action, Editor } from '@/components/forms';
import { courseResultQuery, findCourseResults } from '@/server/repositories/course-results';
import { courseActor, pageNumber } from '@/server/page-auth';
import { db } from '@/lib/db';
import Link from 'next/link';

type SearchParams = {
  lesson?:string;
  page?: string;
  limit?: string;
  search?: string;
  quizId?: string;
  status?: 'all' | 'submitted' | 'pending';
  from?: string;
  to?: string;
};

export default async function Course({ params, searchParams }: {
  params: Promise<{ courseId: string }>;
  searchParams: Promise<SearchParams>;
}) {
  const { courseId } = await params;
  const { u, course } = await courseActor(courseId);
  const rawSearch = await searchParams;
  const result = courseResultQuery.safeParse(Object.fromEntries(Object.entries(rawSearch).filter(([,v])=>v!=="" )));
  const filters = result.success ? result.data : courseResultQuery.parse({});
  const page = pageNumber(filters.page);
  const base = `/api/courses/${courseId}`;
  const staff = u.role !== 'LEARNER';
  const edit = u.role === 'PLATFORM_ADMIN' || u.role === 'INSTRUCTOR';
  const draft = edit && course.status === 'DRAFT';
  const modules = await db.module.findMany({
    where: { courseId },
    orderBy: { position: 'asc' },
    include: { back_Lesson_moduleId: { orderBy: { position: 'asc' } } },
  });
  const quizzes = await db.quiz.findMany({
    where: {
      courseId,
      ...(staff ? {} : { isPublished: true, NOT: { back_Quiz_previousId: { is: { isPublished: true } } } }),
    },
    select: { id: true, title: true, isPublished: true, version: true },
  });
  const progress = staff ? [] : await db.progress.findMany({
    where: { userId: u.id, rel_lessonId: { rel_moduleId: { courseId } }, isCompleted: true },
    select: { lessonId: true },
  });
  const totalLessons = modules.reduce((count, module) => count + module.back_Lesson_moduleId.length, 0);
  if(!staff){
    const lessons=modules.flatMap(m=>m.back_Lesson_moduleId);
    const done=new Set(progress.map(p=>p.lessonId));
    const active=lessons.find(l=>l.id===rawSearch.lesson)??lessons.find(l=>!done.has(l.id))??lessons[0];
    const i=lessons.indexOf(active);
    return <><h1>{course.title}</h1><p className="muted">{course.description}</p>
    <div className="learning-layout"><section><details open><summary>Course curriculum</summary><progress max={totalLessons||1} value={done.size}/>{done.size} of {totalLessons} lessons complete
    {modules.map(m=><div key={m.id}><h3>{m.title}</h3>{m.back_Lesson_moduleId.map(l=><Link key={l.id} aria-current={active===l?'step':undefined} href={'?lesson='+l.id}>{done.has(l.id)?'✓':'○'} {l.title}</Link>)}</div>)}</details>
    <h3>Assessments</h3>{quizzes.map(q=><p key={q.id}><Link href={'/quizzes/'+q.id}>{q.title}</Link></p>)}{!quizzes.length&&'No assessments yet.'}</section>
    <section>{active?<><p className="eyebrow">Lesson {i+1} of {totalLessons}</p><h2>{active.title}</h2><LessonMarkdown content={active.content}/><div className="between">{i>0&&<Link href={'?lesson='+lessons[i-1].id}>Previous lesson</Link>}{course.status==='PUBLISHED'&&<Action key={active.id} path={'/api/lessons/'+active.id+'/progress'} method="PUT" body={{isCompleted:!done.has(active.id)}} label={done.has(active.id)?'Mark incomplete':'Mark as complete'}/>}{i+1<totalLessons&&<Link href={'?lesson='+lessons[i+1].id}>Next lesson</Link>}</div></>:'No lessons yet.'}</section></div></>
  }
  const enrollments = staff ? await db.enrollment.findMany({
    where: { courseId },
    select: { userId: true, rel_userId: { select: { name: true } } },
    orderBy: { id: 'asc' },
    skip: (page - 1) * 20,
    take: 20,
  }) : [];
  const progressCounts = staff ? await db.progress.groupBy({
    by: ['userId'],
    where: {
      userId: { in: enrollments.map(enrollment => enrollment.userId) },
      isCompleted: true,
      rel_lessonId: { rel_moduleId: { courseId } },
    },
    _count: { _all: true },
  }) : [];
  const report = staff ? await findCourseResults(db, courseId, filters) : null;

  function reportPageLink(nextPage: number) {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined) query.set(key, String(value));
    }
    query.set('page', String(nextPage));
    return `?${query.toString()}`;
  }

  return <>
    <p className="eyebrow"><Link href="/dashboard">Dashboard</Link> / Course workspace</p>
    <h1>{course.title}</h1>
    <p>{course.description} · {course.status}</p>
    <div className="actions"><Link href="#curriculum">Curriculum</Link><Link href="#tests">Assessments</Link><Link href="#report">Performance report</Link></div>
    {edit && course.status !== 'ARCHIVED' && <section>
      <Editor path={base} method="PATCH" fields={[
        { name: 'title', label: 'Title', value: course.title },
        { name: 'description', label: 'Description', type: 'textarea', value: course.description },
      ]} label="Save course" />
      {draft
        ? <Action path={`${base}/publish`} label="Publish course" />
        : <Action path={`${base}/archive`} label="Archive course" />}
    </section>}
    {u.role === 'PLATFORM_ADMIN' && course.status === 'ARCHIVED' && <Action path={`${base}/restore`} label="Restore course" />}

    <h2 id="curriculum">Curriculum</h2>
    {draft && <Editor path={`${base}/modules`} fields={[
      { name: 'title', label: 'Module title' },
      { name: 'position', label: 'Position', type: 'number' },
    ]} label="Add module" />}
    {modules.map(module => <section key={module.id}>
      <h3>{module.position}. {module.title}</h3>
      {draft && <>
        <Editor path={`/api/modules/${module.id}`} method="PATCH" fields={[
          { name: 'title', label: 'Module title', value: module.title },
          { name: 'position', label: 'Position', type: 'number', value: String(module.position) },
        ]} label="Save module" />
        <Action path={`/api/modules/${module.id}`} method="DELETE" label="Delete empty module" />
        <Editor path={`/api/modules/${module.id}/lessons`} fields={[
          { name: 'title', label: 'Lesson title' },
          { name: 'content', label: 'Lesson text', type: 'textarea' },
          { name: 'position', label: 'Position', type: 'number' },
        ]} label="Add lesson" />
      </>}
      {module.back_Lesson_moduleId.map(lesson => <article id={`lesson-${lesson.id}`} key={lesson.id}>
        <h4>{lesson.position}. {lesson.title}</h4>
        <LessonMarkdown content={lesson.content} />
        {draft && <>
          <Editor path={`/api/lessons/${lesson.id}`} method="PATCH" fields={[
            { name: 'title', label: 'Lesson title', value: lesson.title },
            { name: 'content', label: 'Lesson text', type: 'textarea', value: lesson.content },
            { name: 'position', label: 'Position', type: 'number', value: String(lesson.position) },
          ]} label="Save lesson" />
          <Action path={`/api/lessons/${lesson.id}`} method="DELETE" label="Delete lesson" />
        </>}
      </article>)}
    </section>)}

    <h2 id="tests">Assessments</h2>
    {edit && course.status !== 'ARCHIVED' && <Editor path={`${base}/quizzes`} fields={[
      { name: 'title', label: 'Quiz title' },
    ]} label="Create quiz" />}
    {quizzes.map(quiz => <p key={quiz.id}>
      <Link href={`/quizzes/${quiz.id}`}>{quiz.title} · v{quiz.version} · {quiz.isPublished ? 'Published' : 'Draft'}</Link>
    </p>)}

    {staff && report && <section id="report">
      <h2>Learner performance</h2>
      {enrollments.map(enrollment => {
        const completed = progressCounts.find(row => row.userId === enrollment.userId)?._count._all ?? 0;
        return <p key={enrollment.userId}>
          {enrollment.rel_userId.name}: {totalLessons ? Math.round(100 * completed / totalLessons) : 0}%
        </p>;
      })}
      {!enrollments.length && <p>No enrollments on this page.</p>}

      <h2>Assessment report</h2>
      {!result.success&&<p role="alert" className="error">Check your filters and date range.</p>}<form method="get" action="#report">
        <label>Learner name or email<input name="search" defaultValue={filters.search} /></label>
        <label>Assessment<select name="quizId" defaultValue={filters.quizId ?? ''}>
          <option value="">All assessments</option>
          {quizzes.map(quiz => <option key={quiz.id} value={quiz.id}>{quiz.title} · v{quiz.version}</option>)}
        </select></label>
        <label>Attempt status<select name="status" defaultValue={filters.status}>
          <option value="all">All</option>
          <option value="submitted">Submitted</option>
          <option value="pending">In progress</option>
        </select></label>
        <label>Submitted from<input type="date" name="from" defaultValue={filters.from} /></label>
        <label>Submitted through<input type="date" name="to" defaultValue={filters.to} /></label>
        <button type="submit">Apply filters</button>
        <Link href={`/courses/${courseId}`}>Clear filters</Link>
      </form>
      <p>
        {report.total} matching attempts · {report.summary.submitted} submitted · {report.summary.pending} in progress ·
        {' '}Average score: {report.summary.averageScorePercent === null ? '—' : `${report.summary.averageScorePercent}%`}
      </p>
      {report.attempts.map(attempt => <article key={attempt.id}>
        <p>{attempt.rel_enrollmentId.rel_userId.name} ({attempt.rel_enrollmentId.rel_userId.email}) ·
          {' '}{attempt.rel_quizId.title} · <Link href={`/attempts/${attempt.id}`}>Attempt {attempt.attemptNumber}</Link> ·
          {' '}{attempt.score ?? 'Pending'}/{attempt.maximumMarks}</p>
        <p>{attempt.submittedAt?.toISOString() ?? 'Not submitted'}</p>
      </article>)}
      {!report.attempts.length && <p>No matching attempts.</p>}
      {page>1&&<Link href={reportPageLink(page-1)+'#report'}>Previous </Link>}
      {(report.total>page*filters.limit||enrollments.length===20)&&<Link href={reportPageLink(page+1)+'#report'}>Next</Link>}
    </section>}
  </>;
}
