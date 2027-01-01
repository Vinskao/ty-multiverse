// What /reports, /macro and /stocks say about themselves under the live data: what the page answers, how to read it, where the figures
// come from and what it cannot tell. Only the server reads this file. Every statement follows the code or the documents named beside it;
// change the text together with them. Shown by src/components/ViewGuide.astro.
export type Both = { zh: string; en: string };
export type GuideSection = { title: Both; body: Both[] };
export type GuideView = 'reports' | 'macro' | 'stocks';
const b = (zh: string, en: string): Both => ({ zh, en });

export const VIEW_GUIDES: Record<GuideView, GuideSection[]> = {
  // docs/MARKET_RESEARCH_REPORTS_PLAN.md, maya-sawa docs/GPT_REPORT_CLAIM_EXTRACTION.md, src/scripts/market/reportStats.ts
  reports: [
    { title: b('什麼是一項主張', 'What a claim is'), body: [
      b('一份年報動輒上百頁，真正會改變判斷的句子往往只有十幾句。這一頁把報告拆成一條條主張：每一條只講一件事，寫明它談的是哪個產業、哪些公司，方向是順風、中性還是逆風，並附上頁碼。', 'An annual report can run to hundreds of pages, and often only a dozen sentences change your view. This page splits reports into claims. Each claim says one thing, names the industry and the companies, marks it as tailwind, neutral or headwind, and gives the page.'),
      b('主張是改寫過的一句話，不是原文照貼。想確認有沒有被斷章取義，就按「查看原文」，翻到那一頁自己讀。', 'A claim is rewritten in one sentence; it is not copied from the report. To check that nothing was taken out of context, open the original and read that page yourself.'),
    ] },
    { title: b('建議的讀法', 'A way to read it'), body: [
      b('先選一個產業，把順風和逆風的主張都看過。只有單邊的說法時要特別小心，可能是大家真的有共識，也可能只是還沒收到反面的報告。', 'Pick an industry and read both the tailwind and the headwind claims. Be careful when every claim points one way: people may truly agree, or the opposite report has simply not been collected yet.'),
      b('再看是誰說的。公司年報談自己的訂單，最清楚，但也最樂觀；它的供應商和客戶各說了什麼，才是比較好的驗證。', 'Then look at who is speaking. A company knows its own orders best and is also the most optimistic about them. What its suppliers and customers say is the better test.'),
      b('最後比對日期。半年前的「供不應求」和上週的「庫存偏高」可以同時是真的，因為說的是不同時間。', 'Last, compare the dates. "Supply is short" from six months ago and "inventory is high" from last week can both be true, because they describe different moments.'),
    ] },
    { title: b('主張怎麼來的', 'Where the claims come from'), body: [
      b('來源是公開的公司年報與法說資料、美國 SEC 申報、研究文章和公開頻道，另外有站長上傳的報告。對外只顯示主張與出處連結，不提供原始檔案下載。', 'The sources are public annual reports and earnings material, U.S. SEC filings, research articles and public channels, plus reports uploaded by the owner of this site. Visitors see the claims and a link to the source, not the original files.'),
      b('一個 AI 先從文字裡整理出主張，另一個 AI 再檢查原文是否支持這句話，通過才會公開。AI 還是可能讀錯，所以請把它當成索引，不要當成結論。', 'One AI writes the claims from the text, and a second one checks that the text supports them before they are published. AI can still misread a text, so treat this page as an index and not as a verdict.'),
      b('首頁的主題排行會把舊報告的權重調低，每過 90 天減半，避免去年的樂觀蓋過這一季的變化。', 'The topic ranking on the home page gives older reports less weight, halving it every 90 days, so last year’s optimism does not cover up this quarter’s change.'),
    ] },
    { title: b('這一頁看不到的', 'What is missing here'), body: [
      b('圖表裡的數字沒有擷取，主張只依照文字敘述整理。如果報告的重點在圖上，這裡可能會漏掉。', 'Figures inside charts are not read; claims follow the written text only. If a report makes its point in a chart, it may be missing here.'),
      b('收錄的報告以半導體和 AI 供應鏈最多，其他產業比較少。找不到主張，不代表那個產業沒有消息。', 'Most of the library covers semiconductors and the AI supply chain. Finding no claims about another industry does not mean nothing is happening there.'),
      b('以上內容供研究參考，不是投資建議。', 'This is for research only and is not investment advice.'),
    ] },
  ],
  // docs/MACRO_LOGIC_CHAINS.md, maya-sawa docs/DATA_SOURCES.md, docs/MACRO_DATA_INTEGRITY.md
  macro: [
    { title: b('為什麼用邏輯鏈，不是一堆圖表', 'Why chains and not a wall of charts'), body: [
      b('股價可以拆成兩件事：公司賺多少錢，以及市場願意用幾倍去買這些獲利。總體經濟的任何一個數字，最後都要落到這兩件事上，才會影響你手上的股票。', 'A share price is two things: how much the company earns, and how many times those earnings investors will pay. A macro figure matters to a stock only when it reaches one of the two.'),
      b('所以這一頁把指標排成一條條鏈。例如核心通膨往上，央行就比較難降息；利率維持在高檔，未來獲利折算回今天的價值就變小；高本益比的成長股會先受影響。每一張圖都標出它會影響下一張圖的原因。', 'So this page puts the indicators in chains. When core inflation rises, a rate cut becomes harder. When rates stay high, future earnings are worth less today. Growth stocks on high multiples feel it first. Each chart names the reason it affects the next.'),
    ] },
    { title: b('建議的讀法', 'A way to read it'), body: [
      b('先看最右邊的焦點，知道現在是折現率、需求、資金還是匯率在主導，再沿著鏈往回找原因。從原因往結果看，很容易在第一張圖就停下來。', 'Start with the focus points at the end and see whether the discount rate, demand, money or currencies are in charge. Then walk back along the chain to find out why. Starting from the causes, it is easy to stop at the first chart.'),
      b('每個節點標的順風、中性或逆風，是針對台灣的科技股說的。同一個數字對銀行股或內需股，方向可能相反。', 'The tailwind, neutral or headwind mark on each node is about Taiwan’s technology stocks. The same figure can point the other way for banks or domestic companies.'),
      b('年增率和月增率不要放在一起比大小。年增率看趨勢，月增率看最近有沒有轉彎，圖上可以切換。', 'Do not compare a yearly rate with a monthly one. The yearly rate shows the trend and the monthly rate shows a recent turn; the charts let you switch.'),
    ] },
    { title: b('數字從哪裡來', 'Where the figures come from'), body: [
      b('美國的就業與物價來自勞工統計局，利率與聯準會資產負債表來自聖路易聯準銀行的 FRED，各國政策利率來自央行與國際清算銀行。台灣的資料來自主計總處、中央銀行、財政部與證交所等官方單位。', 'U.S. jobs and prices come from the Bureau of Labor Statistics. Yields and the Fed balance sheet come from FRED at the St. Louis Fed, and policy rates from central banks and the Bank for International Settlements. Taiwan’s data comes from official bodies such as the statistics office, the central bank, the Ministry of Finance and the stock exchange.'),
      b('每個數字都寫出它屬於哪一個月或哪一天。月資料通常晚一個月左右才公布，所以圖上的最新一點不一定是現在。', 'Each figure says which month or day it belongs to. Monthly data is usually published about a month later, so the last point on a chart is not always today.'),
      b('節點下面的短評由 AI 在新資料公布後改寫，會註明用到哪一期的數字。', 'The short comment under each node is rewritten by AI after new data is released, and it names the period it used.'),
    ] },
    { title: b('容易誤會的地方', 'Easy mistakes'), body: [
      b('兩條線一起走，不代表其中一條造成另一條。鏈上寫的是經濟學上常見的傳導方式，實際上可能晚好幾個月才發生，也可能被別的事情蓋過去。', 'Two lines that move together do not prove that one causes the other. The chains describe how effects usually travel. In practice they can take months, or something else can outweigh them.'),
      b('順風的節點比較多，也不等於股市會漲。市場可能早就反映了。以上內容供研究參考，不是投資建議。', 'More tailwinds than headwinds does not mean the market will rise; prices may already include them. This is for research only and is not investment advice.'),
    ] },
  ],
  // maya-sawa docs/PEER_COMPARISON.md, docs/DATA_SOURCES.md; public/market-ai.md (the three questions)
  stocks: [
    { title: b('先回答三個問題，再看價格', 'Three questions before the price'), body: [
      b('這一頁的分析固定先問三件事。循環：產業現在是往上還是往下？技術：這家公司的做法，對手要花多久才追得上？交貨：營收、出貨和產能有沒有跟上它說的故事？', 'The analysis on this page always starts with three questions. Cycle: is the industry on its way up or down? Technology: how long would a rival need to catch up? Delivery: do revenue, shipments and capacity match the story the company tells?'),
      b('三題裡至少兩題是順風、而且沒有一題逆風，分析才會寫「買」；價格和籌碼只決定時機。順序反過來，很容易先喜歡上一張漂亮的線圖，再去找理由。', 'An analysis says "buy" only when at least two of the three are a tailwind and none is a headwind; price and ownership decide the timing only. The other way round, it is easy to fall for a pretty chart first and look for reasons afterwards.'),
    ] },
    { title: b('每個分頁看什麼', 'What each tab is for'), body: [
      b('「價格」看趨勢和位置。「法人」看外資和投信每天買賣多少。「資券」看有多少人借錢買進、多少人借股票來賣。「持股結構」每週更新一次，看大戶和散戶的比例有沒有變。「基本面」放月營收、毛利率和現金流。', 'Price shows the trend. Institutional shows how much foreign investors and funds buy and sell each day. Margin and lending show how many people borrow money to buy, or borrow shares to sell. Ownership is updated weekly and shows whether large holders are growing or shrinking. Fundamentals holds monthly revenue, margins and cash flow.'),
      b('單獨一天的外資買賣超沒有太多意義。連續好幾週同一個方向，而且持股比例跟著變，才比較像是有人真的改變看法。', 'One day of foreign buying says little. Several weeks in the same direction, with the ownership share moving too, looks more like somebody has really changed their mind.'),
    ] },
    { title: b('為什麼要和同業放在一起', 'Why compare with peers'), body: [
      b('營收成長三成算不算好，要看同行成長多少。下面的同業比較把同一個產業的公司排成一張表：做什麼、差在哪裡、客戶是誰、股價和毛利率誰比較強。', 'Whether 30% growth is good depends on how much the others grew. The peer comparison puts the companies of one industry in one table: what they do, where they differ, who their customers are, and who is ahead on price and margin.'),
      b('表裡的文字由 AI 整理並附來源。標「推論」的是從事實推得，不是公司自己說的；查不到的會直接寫沒有資料，不會補一個數字。', 'The text in the table is written by AI with sources. "Inferred" marks a conclusion drawn from facts, not a company statement. Where nothing was found, the table says so instead of filling in a number.'),
    ] },
    { title: b('資料來源與限制', 'Sources and limits'), body: [
      b('台股的報價、法人和融資融券來自證交所與櫃買中心，股權分散來自集保結算所，財報與月營收來自公開資訊觀測站；海外股票主要用 Yahoo Finance。畫面上的時間是資料的時間，不一定是現在。', 'Taiwan quotes, institutional trading and margin data come from the two exchanges, ownership from the Taiwan Depository and Clearing Corporation, and filings and monthly revenue from the Market Observation Post System. Overseas shares mostly use Yahoo Finance. The time on screen is the time of the data, which may not be now.'),
      b('圖上的目標價是各家券商的，不是本站給的。分析是研究觀點，不是投資建議；創辦人的持股只是示範怎麼追蹤一檔股票，不代表適合你。', 'The price targets on the charts belong to the brokers named there, not to this site. The analysis is a research view and not investment advice. The founder’s holdings only show how a stock can be followed; they are not a suggestion that they suit you.'),
    ] },
  ],
};
