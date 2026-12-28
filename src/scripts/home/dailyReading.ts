/** Episode title for the homepage daily reading; null when there is nothing worth showing. */
const DATED_DEFAULT = /^每日市場精讀｜\d{4}\/\d{2}\/\d{2}$/;

export function dailyReadingTitle(item: { title?: string | null } | null | undefined): string | null {
  const title = item?.title?.trim();
  if (!title || DATED_DEFAULT.test(title)) return null;
  return title;
}

// Mirrors maya-sawa config/market-presenters.json, Monday first. A duo day is voiced by Uiobbeci
// (the Maya half is not implemented yet), and the audio greets with that name, so the card does too.
// 陳子晴 reads the former Maya days since 2026-12-08.
const WEEKDAY_PRESENTERS = ['陳子晴', 'Uiobbeci', '陳子晴', 'Uiobbeci', '陳子晴', 'Uiobbeci', 'Uiobbeci'] as const;

export function dailyPresenterName(day: string | null | undefined): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day ?? '');
  if (!match) return '陳子晴';
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  if (Number.isNaN(date.getTime())) return '陳子晴';
  return WEEKDAY_PRESENTERS[(date.getUTCDay() + 6) % 7];
}

const RESEARCHERS: Record<string, { id: string; name: string; image: string }> = {
  maya: { id: 'maya', name: 'Maya', image: '/assets/presenter-maya.webp' },
  chin: { id: 'chin', name: '陳子晴', image: '/assets/presenter-chin.webp' },
  uiobbeci: { id: 'uiobbeci', name: 'Uiobbeci', image: '/assets/presenter-uiobbeci.webp' },
  kagura: { id: 'kagura', name: 'Kagura', image: '/assets/researcher-kagura.webp' },
  shuan: { id: 'shuan', name: 'Shuan', image: '/assets/researcher-shuan.webp' },
  yui: { id: 'yui', name: 'Yui', image: '/assets/researcher-yui.webp' },
  doire: { id: 'doire', name: 'Doire', image: '/assets/researcher-doire.webp' },
};

/** Everyone in the reading. Since 2026-12-24 the content decides (`cast` from the API); older days had one weekday presenter. */
export function dailyResearchers(item: { day?: string | null; cast?: string[] | null }): { id: string; name: string; image: string }[] {
  const cast = (item.cast ?? []).flatMap(id => RESEARCHERS[id] ?? []);
  return cast.length ? cast : [dailyPresenter(item.day)];
}

/** Name and small portrait of the day's presenter. */
export function dailyPresenter(day: string | null | undefined): { id: string; name: string; image: string } {
  return RESEARCHERS[dailyPresenterName(day) === 'Uiobbeci' ? 'uiobbeci' : 'chin'];
}

export type DailyReadingBlock = { kind: 'heading' | 'paragraph'; text: string };

const SENTENCES_PER_PARAGRAPH = 3;

/**
 * Body of the homepage daily reading. The approved piece has two versions: `reading` is laid out for readers
 * (blank-line paragraphs, one-line `## ` headings) and `content` is the speech script (commas and full stops only,
 * no paragraphs). Older pieces have no reading version, so their script is cut every few sentences.
 */
export function dailyReadingBlocks(item: { reading?: string | null; content?: string | null } | null | undefined): DailyReadingBlock[] {
  const reading = item?.reading?.replace(/\r\n/g, '\n').trim();
  if (reading) {
    return reading.split(/\n\s*\n/).map(block => block.trim()).filter(Boolean).map(block =>
      block.startsWith('## ') && !block.includes('\n')
        ? { kind: 'heading' as const, text: block.slice(3).trim() }
        : { kind: 'paragraph' as const, text: block });
  }
  const content = item?.content?.trim();
  if (!content) return [];
  const sentences = content.match(/[^。]+。?/g) ?? [content];
  const blocks: DailyReadingBlock[] = [];
  for (let index = 0; index < sentences.length; index += SENTENCES_PER_PARAGRAPH) {
    blocks.push({ kind: 'paragraph', text: sentences.slice(index, index + SENTENCES_PER_PARAGRAPH).join('') });
  }
  return blocks;
}

/** Heading over one day's reading. Maya is a fund manager, so a heading naming Maya never says 研究員 (2026-12-28). */
export function readingHeading(names: string[]): string {
  if (names.length === 1 && names[0] === 'Maya') return '基金經理人 Maya 每日精讀';
  if (names.length > 3) return '研究團隊每日精讀'; // the faces beside it say who
  const joined = names.join('、');
  return names.includes('Maya') ? `${joined} 每日精讀` : `${joined} 研究員每日精讀`;
}
