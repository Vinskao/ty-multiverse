// "回饋收件" in the Palais (docs/FEEDBACK.md): is feedback arriving, from which channel, and what were the newest answers.
import { whereIs, wordsOf, type Answer, type Channel, type Kind, type Reason } from '../feedback/feedback';

type Group = { channel: string; kind: string; shown: number; answered: number; useful: number; okay: number; unclear: number; likes: number; lastAt: string | null };
export type FeedbackView = {
  days: number; lastTest: string | null; totals: { shown: number; answered: number; today: number; lastAt: string | null };
  /** `read`: how the last reading of likes went, only for channels where we try. */
  channels: { channel: string; shown: number; answered: number; likes: number; lastAt: string | null; read?: { ok: boolean; posts: number; at: string; why: string | null } | null }[];
  groups: Group[]; latest: { channel: string; kind: string; target: string; answer: string; reason: string | null; votes: number; at: string }[];
};
const CHANNEL: Record<Channel, [string, string]> = { site: ['網站', 'Website'], line: ['LINE', 'LINE'], threads: ['Threads', 'Threads'], facebook: ['Facebook', 'Facebook'], instagram: ['Instagram', 'Instagram'],
  linkedin: ['LinkedIn', 'LinkedIn'], youtube: ['YouTube', 'YouTube'], podcast: ['Podcast', 'Podcast'], email: ['電子報', 'Mail'] };
const KIND: Record<Kind, [string, string]> = { reading: ['每日精讀', 'Daily reading'], stock: ['個股分析', 'Stock analysis'], macro: ['總經評論', 'Macro note'], research: ['產業研究', 'Research'], peer: ['同業比較', 'Comparison'],
  card: ['資料卡', 'Data card'], tool: ['小工具', 'Tool'], report: ['研究報告', 'Report'], article: ['文章', 'Article'], video: ['影片', 'Video'], post: ['貼文', 'Post'], test: ['測試', 'Test'] };

/** 12/25 10:00 in Taipei. */
export function moment(at: string | null): string {
  if (!at) return '—';
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date(at));
  const part = (type: string) => parts.find(one => one.type === type)?.value ?? '';
  return `${part('month')}/${part('day')} ${part('hour')}:${part('minute')}`;
}
const make = <T extends keyof HTMLElementTagNameMap>(tag: T, text = '', className = '') => { const node = document.createElement(tag); if (className) node.className = className; node.textContent = text; return node; };

/** What the test button answers: only a time that came back out of the database counts as stored. */
export function testResult(lastTest: string | null | undefined, lang: 'zh' | 'en'): string {
  if (lastTest) return lang === 'zh' ? `寫入成功，資料庫在 ${moment(lastTest)} 收到測試。` : `Stored: the database got the test at ${moment(lastTest)}.`;
  return lang === 'zh' ? '沒有寫進資料庫，現在的回饋收不到。' : 'Not stored: feedback is not arriving right now.';
}

export function renderFeedback(box: HTMLElement, view: FeedbackView, lang: 'zh' | 'en'): void {
  const zh = lang === 'zh', at = zh ? 0 : 1;
  const words = wordsOf(zh);
  const name = (list: Record<string, [string, string]>, key: string) => list[key]?.[at] ?? key;
  const { totals } = view;
  const headline = totals.answered
    ? (zh ? `今天 ${totals.today} 筆，近 ${view.days} 天 ${totals.answered} 筆回答；問題跳出 ${totals.shown} 次。最後一筆 ${moment(totals.lastAt)}。`
      : `${totals.today} today, ${totals.answered} answers in ${view.days} days; asked ${totals.shown} times. Last one ${moment(totals.lastAt)}.`)
    : (zh ? `近 ${view.days} 天問題跳出 ${totals.shown} 次，還沒有人回答。` : `Asked ${totals.shown} times in ${view.days} days, no answer yet.`);

  const table = make('table', '', 'feedback-table');
  const head = table.createTHead().insertRow();
  for (const title of zh ? ['管道', '狀態', '跳出', '回答', '讚', '最後一筆'] : ['Channel', 'State', 'Asked', 'Answers', 'Likes', 'Last']) { const cell = make('th', title); cell.scope = 'col'; head.append(cell); }
  const body = table.createTBody();
  for (const one of view.channels) {
    const row = body.insertRow();
    const arrives = one.answered > 0 || one.likes > 0;
    const says: [string, string, string] = arrives ? ['ok', '收得到', 'Arriving'] : one.shown ? ['waiting', '沒人按', 'Not pressed']
      : one.read?.ok ? ['waiting', '已連上', 'Connected'] : one.read ? ['broken', '讀不到讚', 'Likes blocked'] : ['none', '沒資料', 'No data'];
    row.dataset.state = says[0];
    const state = make('td', says[at + 1], 'feedback-state');
    if (one.read) state.title = one.read.ok ? (zh ? `讀了最近 ${one.read.posts} 篇貼文的讚` : `Likes of the last ${one.read.posts} posts were read`)
      : one.read.why === 'permission' ? (zh ? '平台沒有給讀取權限' : 'The platform has not given the permission to read') : one.read.why === 'failed' ? (zh ? '這一輪一篇都沒讀到，6 小時後再試' : 'No post could be read this round; next try in 6 hours') : (zh ? '登入過期或還沒設定' : 'The sign-in has expired or is not set');
    const title = make('th', name(CHANNEL, one.channel)); title.scope = 'row';
    row.append(title, state,
      make('td', String(one.shown)), make('td', String(one.answered)), make('td', String(one.likes)), make('td', moment(one.lastAt)));
  }
  const scroll = make('div', '', 'ai-visibility-scroll');
  scroll.append(table);

  const parts: HTMLElement[] = [make('p', headline, 'ai-visibility-note'), scroll];
  if (view.groups.length) {
    const kinds = make('ul', '', 'feedback-kinds');
    const sums = new Map<string, Group>();
    for (const group of view.groups) {
      const sum = sums.get(group.kind) ?? { ...group, shown: 0, answered: 0, useful: 0, okay: 0, unclear: 0, likes: 0 };
      for (const key of ['shown', 'answered', 'useful', 'okay', 'unclear', 'likes'] as const) sum[key] += group[key];
      sums.set(group.kind, sum);
    }
    for (const sum of [...sums.values()].sort((a, b) => b.answered - a.answered || b.shown - a.shown)) {
      const line = make('li');
      line.append(make('strong', name(KIND, sum.kind)), make('span', (['useful', 'okay', 'unclear'] as Answer[]).map(answer => `${words.answers[answer]} ${sum[answer]}`).join(zh ? '，' : ', ')));
      kinds.append(line);
    }
    parts.push(make('h3', zh ? '各種內容' : 'By content', 'aiv-sub'), kinds);
  }
  if (view.latest.length) {
    const latest = make('ul', '', 'feedback-latest');
    for (const one of view.latest.slice(0, 10)) {
      const line = make('li');
      const link = make('a', `${name(KIND, one.kind)} ${one.target}`);
      link.href = whereIs({ kind: one.kind as Kind, target: one.target });
      const said = [words.answers[one.answer as Answer] ?? (zh ? '讚' : 'Like'), one.reason ? words.reasons[one.reason as Reason] : '', one.votes > 1 ? `×${one.votes}` : ''].filter(Boolean).join(zh ? '，' : ', ');
      line.append(make('strong', said), link, make('small', `${name(CHANNEL, one.channel)} ${moment(one.at)}`));
      latest.append(line);
    }
    parts.push(make('h3', zh ? '最新回答' : 'Newest answers', 'aiv-sub'), latest);
  }
  box.replaceChildren(...parts);
}
