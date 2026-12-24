// Applications sent, kept in the owner's ledger and copied into the database by maya-sawa (docs/LINKEDIN_JOBS.md there).
export type Application = {
  applied: string; company: string; role: string; channel: string; status: string; note: string;
  letter: 'saved' | 'lost' | 'none'; resume: boolean | null; updated: string | null;
  pitch?: string; gap?: string; letter_text?: string;
};
type Rate = { sent: number; answered: number };
export type ApplicationView = {
  applications: Application[];
  analysis: {
    total: number; byStatus: Record<string, number>; channels: (Rate & { channel: string })[]; withLetter: Rate; withoutLetter: Rate;
    waitingLong: { company: string; role: string; days: number }[]; letterLost: number; resumeMissing: number;
  };
};

const STATUS: Record<string, string> = { waiting: '等回覆', progress: '有進展', closed: '已結案', withdrawn: '自己婉拒', unknown: '狀態不明' };
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, text = '', className = '') => Object.assign(document.createElement(tag), { textContent: text, className });

// The systems companies use to receive applications; for the reader they are all "the company's own site".
const COMPANY_SITES = ['Workday', 'Greenhouse', 'SuccessFactors', 'Cornerstone', 'Oracle HCM'];
const sourceOf = (channel: string) => (COMPANY_SITES.includes(channel) ? '公司徵才網站' : channel === 'Michael Page' ? '獵頭 Michael Page' : channel);

export function bySource(channels: ApplicationView['analysis']['channels']) {
  const found = new Map<string, Rate>();
  for (const { channel, sent, answered } of channels) {
    const sum = found.get(sourceOf(channel)) ?? { sent: 0, answered: 0 };
    found.set(sourceOf(channel), { sent: sum.sent + sent, answered: sum.answered + answered });
  }
  return [...found].map(([source, sum]) => ({ source, ...sum })).sort((a, b) => b.sent - a.sent);
}

/** What was said to the company. Pay, email addresses and phone numbers were replaced before they reached the database. */
function letterOf({ letter, pitch, gap, letter_text: written }: Application) {
  const fold = el('details', '', 'job-letter');
  fold.append(el('summary', letter === 'saved' ? '推薦信寫了什麼' : letter === 'lost' ? '推薦信（原文當時沒有存）' : '這筆沒有推薦信'));
  for (const [title, text] of [['怎麼推薦', pitch], ['缺的條件怎麼說', gap]]) if (text) fold.append(el('strong', title), el('p', text));
  if (written) fold.append(el('strong', '信件原文'), el('blockquote', written));
  if (!pitch && !gap && !written) fold.append(el('p', '總帳裡沒有更多內容。'));
  return fold;
}

export function renderApplications(root: HTMLElement, { applications, analysis }: ApplicationView) {
  if (!analysis.total) { root.replaceChildren(el('p', '還沒有投遞紀錄。')); return; }
  // One element per count, so each can be translated on its own.
  const total = el('p', '', 'app-counts');
  total.append(el('strong', `已投遞 ${analysis.total} 筆`), ...Object.entries(analysis.byStatus).map(([status, count]) => el('span', `${STATUS[status] ?? status} ${count}`)));
  total.dataset.appTotal = '';

  const table = el('table');
  const head = table.createTHead().insertRow();
  for (const text of ['管道', '投遞', '有回覆']) head.append(el('th', text));
  const body = table.createTBody();
  for (const { source, sent, answered } of bySource(analysis.channels)) {
    const row = body.insertRow();
    for (const value of [source, sent, answered]) row.insertCell().textContent = String(value);
  }

  const { withLetter, withoutLetter } = analysis;
  const parts: HTMLElement[] = [total, table,
    el('p', `有留推薦信 ${withLetter.sent} 筆，${withLetter.answered} 筆有回覆`),
    el('p', `沒留推薦信 ${withoutLetter.sent} 筆，${withoutLetter.answered} 筆有回覆`)];
  if (analysis.resumeMissing) parts.push(el('p', `${analysis.resumeMissing} 筆沒有附上履歷`));
  if (analysis.waitingLong.length) {
    const list = el('ul');
    for (const { company, role, days } of analysis.waitingLong) list.append(el('li', `${company} · ${role}（${days} 天）`));
    parts.push(el('p', '等超過 14 天還沒回覆：'), list);
  }

  const every = el('details'), list = el('ul');
  list.dataset.appList = '';
  for (const item of applications) {
    const row = el('li');
    row.append(el('strong', `${item.company} · ${item.role}`), el('small', `${item.applied} · ${item.channel}`, 'job-meta'), el('small', STATUS[item.status] ?? item.status, 'job-meta'));
    if (item.note && item.note !== STATUS[item.status]) row.append(el('small', item.note, 'job-meta'));
    row.append(letterOf(item));
    list.append(row);
  }
  every.append(el('summary', '每一筆紀錄'), list);
  root.replaceChildren(...parts, every);
}
