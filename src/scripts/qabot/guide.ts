// The chat's guided part: a menu of at most two levels, buttons after each answer and a way out of every dead end
// (docs/CHAT_SUGGESTIONS.md, tests/qabot/chatGuide.test.ts). None of it calls the AI.
import { signInHeaders } from '../auth/callWithSignIn';

export const MESSENGER_URL = 'https://m.me/61596064529255';
export type MenuId = 'main' | 'market' | 'stocks' | 'reports' | 'founder' | 'help' | 'contact';
export interface Choice {
    label: string;
    href?: string;
    /** Asked right away, together with this page when aboutPage is set. */
    question?: string; aboutPage?: boolean;
    /** Shows this menu as the next message. */
    menu?: MenuId;
    /** A fixed reply. */
    answer?: string;
    /** Opens the site search. */
    search?: boolean;
    /** Sends the last question again. */
    retry?: boolean;
    /** Does this instead of any of the above. */
    run?: () => void;
}
type Text = (zh: string, en: string) => string;
const pick = (zh: boolean): Text => (a, b) => (zh ? a : b);
const back = (t: Text): Choice => ({ label: t('回主選單', 'Main menu'), menu: 'main' });

export function mainMenu(zh: boolean): Choice[] {
    const t = pick(zh);
    return [
        { label: t('看市場', 'Market'), menu: 'market' },
        { label: t('查個股', 'Stocks'), menu: 'stocks' },
        { label: t('找報告', 'Reports'), menu: 'reports' },
        { label: t('創辦人', 'Founder'), menu: 'founder' },
        { label: t('使用說明', 'Help'), menu: 'help' },
        { label: t('聯絡真人', 'Contact us'), menu: 'contact' },
    ];
}

export function submenu(id: MenuId, zh: boolean): { text: string; choices: Choice[] } {
    const t = pick(zh);
    const menus: Record<Exclude<MenuId, 'main'>, { text: string; choices: Choice[] }> = {
        market: { text: t('想看哪一種市場資訊？', 'What would you like to see?'), choices: [
            { label: t('今日訊號', "Today's signals"), href: '/#home-today-title' },
            { label: t('每日精讀', 'Daily reading'), href: '/#home-daily-maya-title' },
            { label: t('近期公司事件', 'Company events'), href: '/#market-company-events-title' },
            { label: t('總體經濟', 'Macro'), href: '/macro/' },
        ] },
        stocks: { text: t('選一檔，我帶你過去。', 'Pick one and I will take you there.'), choices: [
            { label: t('搜尋其他公司', 'Search another company'), search: true },
            { label: t('看全部標的', 'All instruments'), href: '/stocks/' },
        ] },
        reports: { text: t('想從哪裡找報告？', 'Where would you like to start?'), choices: [
            { label: t('研究報告庫', 'Report library'), href: '/reports/' },
            { label: t('半導體供應鏈圖', 'Semiconductor supply chain'), href: '/reports/#benchmark-overview' },
            { label: t('搜尋報告全文', 'Search report text'), search: true },
        ] },
        founder: { text: t('想了解哪一部分？', 'What would you like to know?'), choices: [
            { label: t('經歷與專案', 'Background and projects'), href: '/about/' },
            { label: t('研究與工程文章', 'Research and engineering posts'), href: '/work/' },
        ] },
        help: { text: t('常見問題：', 'Common questions:'), choices: [
            { label: t('資料多久更新？', 'How fresh is the data?'), answer: t('行情不是即時報價，盤中可能晚幾分鐘到約 20 分鐘。頁面開著會自己更新，每筆資料旁邊會標時間。', 'Prices are not real-time; during market hours they can be a few minutes to about 20 minutes behind. An open page refreshes by itself, and data shows its own time.') },
            { label: t('一定要登入嗎？', 'Do I have to sign in?'), answer: t('看公開內容和用這個選單都不用登入。向 AI 提問會用到每日額度，所以要先登入。', 'Public pages and this menu need no sign-in. Questions to the AI use a daily allowance, so those need one.') },
            { label: t('這是投資建議嗎？', 'Is this investment advice?'), answer: t('不是。這裡整理公開資料與研究，每項主張都能回到原文核對，投資決定請自行判斷。', 'No. This site organizes public data and research, and every claim links to its source. Investment decisions are your own.') },
            { label: t('AI 用在哪裡？', 'Where is AI used?'), href: '/ai-usage/' },
        ] },
        contact: { text: t('管理員會親自回覆，不一定馬上。', 'A person will reply, though not always right away.'), choices: [
            { label: t('用 Messenger 留言', 'Message us on Messenger'), href: MESSENGER_URL },
            { label: t('其他聯絡方式', 'Other ways to reach us'), href: '/contact/' },
        ] },
    };
    if (id === 'main') return { text: t('想看什麼？', 'What are you looking for?'), choices: mainMenu(zh) };
    const menu = menus[id];
    return { text: menu.text, choices: [...menu.choices, back(t)] };
}

/** The site's instruments as links that open each one; an empty list when they cannot be read. */
export async function instrumentChoices(get: typeof fetch, zh: boolean): Promise<Choice[]> {
    try {
        const answer = await get('/api/market/dashboard', { headers: signInHeaders(), signal: AbortSignal.timeout(10_000) });
        if (!answer.ok) return [];
        const positions: { code?: string; name?: string }[] = (await answer.json())?.automatic?.positions ?? [];
        return positions.filter(({ code }) => code).slice(0, 12).map(({ code, name }) => ({
            label: `${code} ${name && name !== code ? name : ''}`.trim(),
            href: `/stocks/?${new URLSearchParams({ stock: code!, name: name || code! })}`,
        }));
    } catch { return []; }
}

const PAGES: [path: string, words: RegExp, zh: string, en: string][] = [
    ['/macro/', /總經|總體|利率|通膨|就業|聯準會|macro|inflation|interest rate|\bfed\b/i, '前往總體經濟', 'Go to Macro'],
    ['/reports/', /報告|年報|供應鏈|report|supply chain/i, '前往研究報告', 'Go to Reports'],
    ['/stocks/', /股價|成交量|本益比|營收|法人|融資|share price|volume|revenue|valuation/i, '前往個股', 'Go to Stocks'],
    ['/about/', /創辦人|履歷|founder|resume/i, '前往關於', 'Go to About'],
];

export function afterAnswer(path: string, zh: boolean, answer: string, aboutPage: boolean): Choice[] {
    const t = pick(zh);
    const page = PAGES.find(([target, words]) => words.test(answer) && target.replace(/\/$/, '') !== path.replace(/\/$/, ''));
    return [
        ...(aboutPage ? [
            { label: t('說白話一點', 'Say it more simply'), question: t('把剛才的回答用更白話的方式再說一次。', 'Say your last answer again in simpler words.'), aboutPage: true },
            { label: t('依據是什麼', 'What supports it'), question: t('剛才的結論，依據是這一頁的哪些數字或內容？', 'Which numbers or passages on this page support your last answer?'), aboutPage: true },
            { label: t('有相反的資料嗎', 'Anything against it'), question: t('這一頁有沒有跟剛才結論相反的資料？', 'Is there anything on this page that goes against your last answer?'), aboutPage: true },
        ] : []),
        ...(page ? [{ label: t(page[2], page[3]), href: page[0] }] : []),
        back(t),
    ];
}

/** `again`: what to try once more, instead of the last question. `report`: tells the owner (docs/SERVICE_NOTICE.md). */
export function exits(kind: 'login' | 'busy' | 'error', zh: boolean, here: string, acts: { again?: () => void; report?: () => void } = {}): Choice[] {
    const t = pick(zh);
    if (kind === 'login') return [{ label: t('登入', 'Sign in'), href: `/login?redirect=${encodeURIComponent(here)}` }, { label: t('為什麼要登入？', 'Why sign in?'), menu: 'help' }, back(t)];
    return [
        ...(kind === 'error' ? [{ label: t('重試', 'Try again'), ...(acts.again ? { run: acts.again } : { retry: true }) }] : []),
        ...(acts.report ? [{ label: t('回報問題', 'Report a problem'), run: acts.report }] : []),
        { label: t('看常見問題', 'Common questions'), menu: 'help' },
        { label: t('聯絡真人', 'Contact a person'), href: MESSENGER_URL },
        back(t),
    ];
}

export function choiceRow(choices: Choice[], onPick: (choice: Choice) => void): HTMLElement {
    const row = document.createElement('div');
    row.className = 'guide-choices';
    for (const choice of choices) {
        const item = document.createElement(choice.href ? 'a' : 'button');
        item.className = 'guide-choice';
        item.textContent = choice.label;  // names come from data, so text only
        if (item instanceof HTMLAnchorElement) {
            item.href = choice.href!;
            if (choice.href!.startsWith('https://')) { item.target = '_blank'; item.rel = 'noopener noreferrer'; }
        } else item.type = 'button';
        item.addEventListener('click', () => onPick(choice));
        row.append(item);
    }
    return row;
}
