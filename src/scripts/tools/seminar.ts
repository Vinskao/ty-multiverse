// The daily reading shown as a seminar: up to seven AI speakers, each about their own field (maya-sawa docs/INVITATIONS.md).
import { dayText, longDayText, weekdayText } from '../format/dates';
export type Part = { at: number | null; speaker: string; topic: string; also: string[] };
export type Invitation = {
  day: string; title: string; seconds: number | null; reading: string; audio: string | null;
  speakers: { id: string; name: string; role: string; topic: string }[]; programme: Part[];
};
export type ListedInvitation = { day: string; title: string; speakers: string[] };
export const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const seminarPath = (day: string) => `/tools/reading/${day}`;

export const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;
export function minutes(seconds: number | null, zh: boolean): string {
  if (!seconds) return '';
  const count = Math.max(1, Math.round(seconds / 60));
  return zh ? `約 ${count} 分鐘` : `about ${count} minute${count > 1 ? 's' : ''}`;
}
export function dayName(day: string, zh: boolean): string {
  return zh ? `${longDayText(day, 'zh').replace(/^\d+年/, '')}（${weekdayText(day, 'zh')}）` : `${weekdayText(day, 'en')}, ${dayText(day, 'en', day)}`;
}

const EN_PEOPLE: Record<string, { name: string; role: string }> = {
  maya: { name: 'Maya', role: 'Fund manager' },
  chin: { name: 'Chen Tzu-ching', role: 'Macro researcher' },
  uiobbeci: { name: 'Uiobbeci', role: 'Industry researcher' },
  kagura: { name: 'Kagura', role: 'Taiwan macro research assistant' },
  shuan: { name: 'Shuan', role: 'US macro research assistant' },
  yui: { name: 'Yui', role: 'US industry research assistant' },
  doire: { name: 'Doire', role: 'Taiwan industry research assistant' },
};
export function seminarWords(zh: boolean) {
  return zh ? {
    people: {} as typeof EN_PEOPLE, series: '市場精讀分享會', kind: '邀請函', lab: 'TY 市場研究室', programme: '今天的議程', from: (time: string, topic: string) => `從 ${time} 開始聽：${topic}`, also: '另談',
    listen: '收聽這一場', waiting: '錄音正在準備，通常幾分鐘就好。文字可以先看。', text: '文字版', others: '其他場次',
    note: '講者是 TY Multiverse 的 AI 研究團隊。內容由公開資料整理，非投資建議。',
  } : {
    people: EN_PEOPLE, series: 'Market reading seminar', kind: 'Invitation', lab: 'TY Market Lab', programme: 'Programme', from: (time: string, topic: string) => `Listen from ${time}: ${topic}`, also: 'Also',
    listen: 'Listen to this seminar', waiting: 'The recording is being made and usually takes a few minutes. The text is ready.', text: 'Text (in Chinese)', others: 'Other days',
    note: 'The speakers are the AI research team of TY Multiverse. Compiled from public data; not investment advice.',
  };
}
const NUMBER = { zh: ['', '一', '兩', '三', '四'], en: ['', 'one', 'two', 'three', 'four'] };
const ASSISTANTS = ['kagura', 'shuan', 'yui', 'doire'];

/** Who is on, by job: the researchers, their assistants (from 2026-12-29) and the fund manager. */
function lineUp(speakers: { id: string }[], zh: boolean): string {
  const managers = speakers.filter((person) => person.id === 'maya').length;
  const assistants = speakers.filter((person) => ASSISTANTS.includes(person.id)).length;
  const jobs = [[speakers.length - managers - assistants, ' AI 研究員', 'AI researcher'], [assistants, '研究助理', 'research assistant'], [managers, ' AI 基金經理人', 'AI fund manager']] as const;
  const groups = jobs.filter(([count]) => count).map(([count, job, enJob]) => zh ? `${NUMBER.zh[count]}位${job}` : `${NUMBER.en[count]} ${enJob}${count > 1 ? 's' : ''}`);
  const last = groups.pop()!;
  const text = groups.length ? `${groups.join(zh ? '、' : ', ')}${zh ? '和' : ' and '}${last}` : last;
  return text[0].toUpperCase() + text.slice(1);
}

/** Title, picture and words of one day's address, for the page head and the link preview. */
export function invitationItem(invitation: Invitation, zh: boolean) {
  const words = seminarWords(zh);
  const names = invitation.speakers.map(person => words.people[person.id]?.name ?? person.name);
  const length = minutes(invitation.seconds, zh);
  const alone = names.length === 1;
  const lead = zh
    ? `${alone ? `由 AI ${invitation.speakers[0].id === 'maya' ? '基金經理人' : '研究員'}${names[0]}主講` : `${lineUp(invitation.speakers, true)}各講自己的領域`}${length ? `，${length}` : ''}。免費，不用報名，可以聽也可以讀。`
    : `${alone ? `AI ${invitation.speakers[0].id === 'maya' ? 'fund manager' : 'researcher'} ${names[0]} speaks` : `${lineUp(invitation.speakers, false)}, each on their own field`}${length ? `, ${length}` : ''}. Free, no sign-up. Audio and text are in Chinese.`;
  return {
    path: seminarPath(invitation.day), image: `/api/share-image/invitation/${invitation.day}.png`,
    title: `${invitation.title}｜${words.series} ${invitation.day}`, question: invitation.title, lead,
    description: zh ? `${dayName(invitation.day, true)}市場精讀分享會，講者：${names.join('、')}。${invitation.programme.map(part => part.topic).slice(0, 3).join('；')}。`
      : `Market reading seminar of ${dayName(invitation.day, false)} with ${names.join(', ')}. In Chinese, with audio.`,
    share: zh ? '分享這一場' : 'Share this seminar',
  };
}

/** The programme works like chapters: a tap listens from there, and the part that is playing is marked. */
export function startSeminar(doc: Document, used: () => void): void {
  const box = doc.querySelector<HTMLElement>('[data-seminar]');
  const audio = box?.querySelector<HTMLAudioElement>('[data-brief-audio]');
  if (!box || !audio) return;
  const parts = [...box.querySelectorAll<HTMLButtonElement>('[data-at]')];
  audio.addEventListener('play', () => used(), { once: true });
  for (const part of parts) part.addEventListener('click', () => {
    audio.currentTime = Number(part.dataset.at);
    void audio.play().catch(() => { /* the browser wants a press on the player itself */ });
  });
  audio.addEventListener('timeupdate', () => {
    const now = parts.filter(part => Number(part.dataset.at) <= audio.currentTime).at(-1);
    for (const part of parts) if (part === now) part.setAttribute('aria-current', 'true'); else part.removeAttribute('aria-current');
  });
}
