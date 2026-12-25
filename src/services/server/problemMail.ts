// Mails a reader's report to the site's contact address (docs/SERVICE_NOTICE.md). It goes out from this server, not through maya-sawa:
// a report is needed most while maya-sawa is down. The SMTP account is the one the daily reading uses.
import nodemailer from 'nodemailer';
import { CONTACT_EMAIL } from '../../scripts/contact';
import { longMomentText } from '../../scripts/format/dates';
import type { Kind, Problem } from '../../scripts/notice/problem';

const SAME_MS = 30 * 60_000;
const DAY_MS = 86_400_000;
export const DAY_LIMIT = 30;

const TITLES: Record<Exclude<Kind, 'back'>, string> = { offline: '訪客連不到網站', updating: '服務更新中', slow: '服務很久沒恢復', broken: '有資料讀不到' };

export function problemMail(problem: Problem, running: boolean, now = Date.now()) {
  const { kind, page, path, status, code, language, width, version, at } = problem;
  const title = TITLES[kind as Exclude<Kind, 'back'>];
  const seen = Math.min(at, now);
  return {
    subject: `[網站問題] ${title}｜${page}`,
    text: [
      '有訪客在網站上按了「回報問題」。', '',
      `狀況：${title}`,
      `頁面：https://tymultiverse.cc${page}`,
      `讀不到的資料：${path}（${status || '沒有回應'}）`,
      `發生時間：${longMomentText(new Date(seen), 'zh')}（台北時間）`,
      `收到回報時：${running ? '服務已經正常' : '服務仍然沒有回應'}`,
      ...(code ? [`錯誤編號：${code}（用這個編號在閘道的紀錄裡找得到原因）`] : []),
      `裝置：${width < 700 ? '手機' : width < 1100 ? '平板' : '電腦'}（畫面寬 ${width}），${language === 'en' ? '英文' : '中文'}介面`,
      ...(version ? [`網站版本：${version}`] : []), '',
      '同一個問題 30 分鐘內只寄一封。這封信不含訪客的帳號或 IP。',
    ].join('\n'),
  };
}

const env = (name: string) => process.env[name] ?? '';
export const mailReady = () => ['BRIEF_MAIL_SMTP_HOST', 'BRIEF_MAIL_SMTP_USERNAME', 'BRIEF_MAIL_SMTP_PASSWORD', 'BRIEF_MAIL_FROM'].every(name => env(name));

async function smtpSend(mail: { subject: string; text: string }): Promise<void> {
  const port = Number(env('BRIEF_MAIL_SMTP_PORT') || 587);
  await nodemailer.createTransport({
    host: env('BRIEF_MAIL_SMTP_HOST'), port, secure: port === 465, requireTLS: port !== 465,
    auth: { user: env('BRIEF_MAIL_SMTP_USERNAME'), pass: env('BRIEF_MAIL_SMTP_PASSWORD') },
    connectionTimeout: 8_000, greetingTimeout: 8_000, socketTimeout: 15_000,
  }).sendMail({ from: env('BRIEF_MAIL_FROM'), to: CONTACT_EMAIL, ...mail });
}

/** One mail per problem in half an hour and a daily limit, so a button on a public page cannot flood the inbox. */
export function createProblemDesk(send: (mail: { subject: string; text: string }) => Promise<void> = smtpSend, clock: () => number = Date.now) {
  const recent = new Map<string, number>();
  let sentAt: number[] = [];
  return async (problem: Problem, running: boolean): Promise<'sent' | 'known' | 'full'> => {
    const now = clock();
    for (const [key, time] of recent) if (now - time > SAME_MS) recent.delete(key);
    sentAt = sentAt.filter(time => now - time < DAY_MS);
    // An outage is one problem, whatever each reader was reading.
    const key = problem.kind === 'broken' ? `${problem.path}|${problem.status}` : 'services';
    if (recent.has(key)) return 'known';
    if (sentAt.length >= DAY_LIMIT) return 'full';
    recent.set(key, now); sentAt.push(now);
    try { await send(problemMail(problem, running, now)); } catch (error) {
      recent.delete(key); sentAt.splice(sentAt.indexOf(now), 1);
      throw error;
    }
    return 'sent';
  };
}
