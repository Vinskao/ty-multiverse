export type LearnCourse = { id: string; title: string; kind: 'lesson' | 'quiz' };
export type LearnSubject = { id: string; title: string; subtitle: string; courses: LearnCourse[] };

/** The order is the order to learn in. A `lesson` is a page of its own (lessons.ts); the `quiz` is the TOEIC practice, which needs an account. */
export const learnCatalog: LearnSubject[] = [
  { id: 'macroeconomics', title: '總體經濟', subtitle: '從數據理解經濟循環', courses: [
    { id: 'inflation', title: '通膨與物價', kind: 'lesson' },
    { id: 'rates', title: '利率與貨幣政策', kind: 'lesson' },
    { id: 'employment', title: '就業與消費', kind: 'lesson' },
    { id: 'trade', title: '貿易與匯率', kind: 'lesson' },
  ] },
  { id: 'microeconomics', title: '個體經濟', subtitle: '企業、產業與市場決策', courses: [
    { id: 'semiconductor', title: '半導體', kind: 'lesson' },
    { id: 'supply-demand', title: '供需與價格', kind: 'lesson' },
    { id: 'firm', title: '企業營運與財報', kind: 'lesson' },
    { id: 'industry', title: '產業與競爭', kind: 'lesson' },
  ] },
  { id: 'english', title: '英文', subtitle: '閱讀、語法與職場溝通', courses: [
    { id: 'toeic', title: '多益 TOEIC', kind: 'quiz' },
  ] },
  { id: 'object-oriented', title: '物件導向', subtitle: '以工程知識庫建立程式設計基礎', courses: [
    { id: 'inheritance', title: '繼承與多型', kind: 'lesson' },
    { id: 'abstraction', title: '抽象類別與介面', kind: 'lesson' },
    { id: 'solid', title: 'SOLID 設計原則', kind: 'lesson' },
    { id: 'java-access', title: 'Java 存取修飾詞', kind: 'lesson' },
  ] },
];

export const lessonPath = (id: string): string => `/learn/${id}`;
const lessons = learnCatalog.flatMap(subject => subject.courses.filter(course => course.kind === 'lesson').map(course => ({ ...course, subject })));
export const lessonPaths = lessons.map(({ id }) => lessonPath(id));
export const firstLesson = lessons[0];

/** The lesson with its subject and the one after it; the last one has none. */
export function lessonPlace(id: string) {
  const at = lessons.findIndex(one => one.id === id);
  return at < 0 ? null : { course: lessons[at], subject: lessons[at].subject, next: lessons[at + 1] ?? null };
}

export function groupLearnTopics<T extends { id: string }>(topics: T[]): { toeic: T[]; other: T[] } {
  return { toeic: topics.filter(topic => /^toeic-/i.test(topic.id)), other: topics.filter(topic => !/^toeic-/i.test(topic.id)) };
}
