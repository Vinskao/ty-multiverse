// Skills and experience of the three researchers, from maya-sawa GET /market/researchers. Counts only: nothing measures a level.
import { dayText } from '../format/dates';
type Lang = 'zh' | 'en';
type Both = Record<Lang, string>;
type Lesson = { id: string; skill: string; day: string; subject: Both; source: string; title: Both; lesson: Both };
export type ResearcherRecord = {
  id: string; name: string; role: string;
  skills: Array<Both & { id: string; count: number; latest: string | null }>;
  work: { analyses: number; subjects: number; readings: number };
  experience: Lesson[];
};

const SHOWN = 2;
const many = (count: number, one: string, more = `${one}s`) => `${count} ${count === 1 ? one : more}`;

export function developmentOf(record: ResearcherRecord | undefined, lang: Lang) {
  if (!record) return null;
  const zh = lang === 'zh';
  const { analyses, subjects, readings } = record.work;
  const work = zh
    ? [analyses && `寫過 ${analyses} 份分析、${subjects} 個標的`, readings && `精讀出場 ${readings} 集`]
    : [analyses && `${many(analyses, 'analysis', 'analyses')} on ${many(subjects, 'subject')}`, readings && many(readings, 'daily reading')];
  const lessons = record.experience.map(row => ({ id: row.id, when: `${dayText(row.day, lang)} · ${row.subject[lang]}`, title: row.title[lang], text: row.lesson[lang] }));
  return {
    skills: record.skills.map(skill => ({
      name: skill[lang],
      note: !skill.count || !skill.latest ? (zh ? '還沒有紀錄' : 'No record yet')
        : zh ? `${skill.count} 筆經驗 · 最近 ${dayText(skill.latest, lang)}` : `${many(skill.count, 'lesson')} · latest ${dayText(skill.latest, lang)}`,
    })),
    work: work.filter(Boolean).join(zh ? '，' : ', '),
    recent: lessons.slice(0, SHOWN),
    older: lessons.slice(SHOWN),
  };
}
