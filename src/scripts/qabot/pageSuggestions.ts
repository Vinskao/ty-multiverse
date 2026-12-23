// Questions the chat offers, chosen by the page it is opened on and filled with what is on screen
// (docs/CHAT_SUGGESTIONS.md, tests/qabot/pageSuggestions.test.ts). No AI call: the page text goes with the question,
// so only offer what the page can answer.
export interface Suggestion { label: string; question: string; aboutPage: boolean }
type Pair = [label: string, question: string];

const TITLE_LIMIT = 40;
function textOf(selector: string): string {
    const text = document.querySelector(selector)?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
    return text.length > TITLE_LIMIT ? `${text.slice(0, TITLE_LIMIT)}…` : text;
}

/** "3081 · 聯亞 · 台灣" plus badges → "3081 聯亞"; empty when no instrument is open. */
function openInstrument(): string {
    const detail = document.getElementById('market-instrument-detail');
    if (!detail || detail.hidden) return '';
    const own = [...(document.getElementById('market-detail-title')?.childNodes ?? [])]
        .filter((node) => node.nodeType === Node.TEXT_NODE).map((node) => node.textContent).join('');
    return own.split('·').slice(0, 2).map((part) => part.trim()).filter(Boolean).join(' ');
}

function stockQuestions(zh: boolean): Pair[] {
    const name = openInstrument();
    if (!name) return zh
        ? [['哪幾檔變動最大', '這一頁的標的，今天哪幾檔漲跌最大？'], ['有哪些異常訊號', '清單裡有哪些爆大量或其他特別標記？各代表什麼？'], ['怎麼看這一頁', '這一頁有哪些資料？我應該先看什麼？']]
        : [['Biggest movers', 'Which instruments on this page moved the most today?'], ['Unusual signals', 'Which items carry a volume or other special badge, and what does each mean?'], ['How to read this page', 'What data is on this page, and what should I look at first?']];
    const tab = document.querySelector<HTMLElement>('[data-market-tab][aria-selected="true"]')?.dataset.marketTab;
    const byTab: Record<string, Pair> = zh ? {
        price: ['最近走勢重點', `${name} 最近的價格和成交量有什麼變化？`],
        institutional: ['法人在買還是賣', `${name} 最近外資、投信、自營商是買超還是賣超？`],
        margin: ['融資融券變化', `${name} 的融資、融券和借券最近怎麼變？代表什麼？`],
        ownership: ['大戶持股變化', `${name} 的大戶和散戶持股比例最近怎麼變？`],
        fundamentals: ['營收與獲利', `${name} 的營收、獲利和本益比現在在什麼水準？`],
        research: ['報告怎麼說', `報告對 ${name} 的順風和逆風各是什麼？依據在哪一頁？`],
    } : {
        price: ['Recent price action', `How have the price and volume of ${name} changed recently?`],
        institutional: ['Institutional flow', `Have institutions been net buyers or sellers of ${name} recently?`],
        margin: ['Margin and lending', `How have margin, short and lending balances for ${name} changed, and what does it mean?`],
        ownership: ['Ownership changes', `How has the split between large and small holders of ${name} changed?`],
        fundamentals: ['Revenue and profit', `Where do revenue, profit and valuation of ${name} stand now?`],
        research: ['What reports say', `What are the tailwinds and headwinds for ${name} in the reports, and on which pages?`],
    };
    const current = tab ? byTab[tab] : undefined;
    return [
        ...(current ? [current] : []),
        ...(zh ? [[`整理 ${name}`, `用三點整理這一頁上 ${name} 的重點。`], ['有哪些風險', `依這一頁的資料，${name} 有哪些風險或不確定的地方？`]] as Pair[]
            : [[`Sum up ${name}`, `Sum up what this page shows about ${name} in three points.`], ['Risks', `Based on this page, what are the risks or open questions for ${name}?`]] as Pair[]),
    ];
}

function pageQuestions(path: string, zh: boolean): Pair[] {
    const page = path.replace(/\/+$/, '') || '/';
    if (page === '/') {
        const reading = textOf('#home-daily-maya h4');
        return zh ? [
            ['今天市場重點', '用三點整理今天的市場訊號，現在偏多還是偏空？'],
            ...(reading ? [['今日精讀在講什麼', `今天的精讀「${reading}」在講什麼？`] as Pair] : []),
            ['近期公司事件', '近期有哪些公司事件要注意？哪幾家爆大量或要開法說會？'],
            ['熱門研究主題', '研究主題排行裡，哪些主題順風最多？哪些技術面偏弱？'],
        ] : [
            ["Today's market", "Sum up today's market signals in three points. Is the balance bullish or bearish?"],
            ...(reading ? [["Today's reading", "What is today's daily reading about?"] as Pair] : []),
            ['Company events', 'Which recent company events matter? Who had unusual volume or has an earnings call coming?'],
            ['Research topics', 'In the topic ranking, which topics have the most tailwinds and which look technically weak?'],
        ];
    }
    if (page === '/stocks') return stockQuestions(zh);
    if (page === '/macro') return zh
        ? [['總經現況', '用三點整理目前的總體經濟狀況。'], ['對股市是順風還是逆風', '目前的利率、通膨和資金狀況，對股市是順風還是逆風？'], ['邏輯鏈怎麼看', '這一頁的邏輯鏈怎麼看？哪一段最值得注意？']]
        : [['Macro in brief', 'Sum up current macro conditions in three points.'], ['Tailwind or headwind', 'Are rates, inflation and liquidity a tailwind or a headwind for stocks now?'], ['Reading the chains', 'How do I read the logic chains here, and which link matters most?']];
    if (page === '/reports') return zh
        ? [['報告有哪些重點', '這一頁列出的報告主要在談哪些主題？'], ['供應鏈圖怎麼看', '半導體供應鏈研究圖怎麼看？線和顏色各代表什麼？'], ['誰超前、誰落後', '持股對照龍頭，哪些超前、哪些落後？']]
        : [['What reports cover', 'What are the main topics of the reports listed here?'], ['Reading the chain map', 'How do I read the semiconductor supply chain map? What do lines and colors mean?'], ['Ahead or behind', 'Compared with the industry leaders, which holdings are ahead and which are behind?']];
    if (page === '/work') {
        const latest = textOf('#latest-title');
        return zh
            ? [['最新一篇在講什麼', latest ? `最新一篇「${latest}」在講什麼？` : '最新一篇文章在講什麼？'], ['最近在關注什麼', '從最近幾篇標題看，研究重點有什麼變化？'], ['有哪些工程文章', '這裡有哪些工程紀錄？各解決什麼問題？']]
            : [['The latest post', 'What is the latest post about?'], ['Recent focus', 'Judging by recent titles, how has the research focus changed?'], ['Engineering posts', 'Which engineering posts are here, and what problem does each solve?']];
    }
    if (page.startsWith('/work/')) {
        const title = textOf('h1');
        return zh
            ? [['三點整理這篇', title ? `用三點整理「${title}」。` : '用三點整理這篇文章。'], ['依據是什麼', '這篇的主要結論是什麼？各有什麼依據？'], ['有哪些地方可能不對', '這篇的結論在什麼情況下會不成立？'], ['解釋專有名詞', '用白話解釋這篇出現的專有名詞。']]
            : [['Three-point summary', 'Sum up this article in three points.'], ['The evidence', 'What are the main conclusions, and what supports each?'], ['What could be wrong', 'Under what conditions would these conclusions fail?'], ['Explain the terms', 'Explain the technical terms in this article in plain words.']];
    }
    if (page === '/learn') return zh
        ? [['從哪裡開始學', '我是新手，這裡的內容應該從哪裡開始看？'], ['有哪些課程', '目前有哪些領域可以練習？哪些還在規劃？'], ['看懂總經指標', '想看懂 CPI、利率和就業，這一頁有哪些內容可以看？']]
        : [['Where to start', 'I am new. Where should I start here?'], ['What is available', 'Which subjects can I practice now, and which are still planned?'], ['Macro indicators', 'What on this page helps me understand CPI, interest rates and jobs?']];
    if (page === '/about') return zh
        ? [['創辦人的經歷', '用三點介紹創辦人的背景和經歷。'], ['做過哪些專案', '創辦人做過哪些專案？各用了什麼技術？'], ['在找什麼夥伴', '現在在找什麼樣的夥伴？']]
        : [['The founder', "Introduce the founder's background in three points."], ['Projects', 'What projects has the founder built, and with which technologies?'], ['Who they look for', 'What kind of partners are they looking for?']];
    const title = zh ? textOf('h1') : '';
    return zh
        ? [['這一頁在講什麼', `用三點整理這一頁${title ? `「${title}」` : ''}的內容。`], ['我可以在這裡做什麼', '在這一頁可以做什麼？下一步是什麼？']]
        : [['About this page', `Sum up ${page} in three points.`], ['What can I do here', 'What can I do on this page, and what is the next step?']];
}

export function suggestionsForPage(path: string, zh: boolean, botName = ''): Suggestion[] {
    const you = botName === 'Wavo' ? '你' : '妳';
    return [
        ...pageQuestions(path, zh).map(([label, question]) => ({ label, question, aboutPage: true })),
        { label: zh ? `想多了解${you}` : `More about ${/^[\x20-\x7e]+$/.test(botName) ? botName : 'you'}`, question: zh ? `${you}是誰？` : 'Who are you?', aboutPage: false },
    ];
}

/** Draws the block again for this page; titles are page content, so they go in as text only. */
export function fillSuggestions(box: HTMLElement, path: string, zh: boolean, botName = '') {
    const heading = document.createElement('h4');
    heading.textContent = zh ? '可以這樣問' : 'Try asking';
    const buttons = document.createElement('div');
    buttons.className = 'suggestion-buttons';
    buttons.append(...suggestionsForPage(path, zh, botName).map(({ label, question, aboutPage }) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'suggestion-btn';
        button.textContent = label;
        button.title = question;
        button.dataset.question = question;
        button.dataset.aboutPage = String(aboutPage);
        return button;
    }));
    box.replaceChildren(heading, buttons);
}
