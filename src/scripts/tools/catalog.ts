// The standalone entries (docs/STANDALONE_TOOLS.md): one service per page, open to everybody, made to be shared on its own.
// Every page explains what it answers, how it is worked out and where it stops being true: the text is part of the service.
export type Lang = 'zh' | 'en';
type Section = { title: string; body: string[] };
type Words = { title: string; question: string; lead: string; description: string; sections: Section[] };
export type Tool = { id: ToolId; zh: Words; en: Words; sources: { name: string; url: string }[] };
export const TOOL_IDS = ['intro', 'bottom', 'trend', 'fear', 'inflation', 'peers', 'ranking', 'cards', 'race', 'run-video', 'reading'] as const;
export type ToolId = typeof TOOL_IDS[number];
export const toolPath = (id: ToolId) => `/tools/${id}`;

const NOT_ADVICE = {
  zh: { title: '使用前要知道', body: ['這是公開資料整理出來的判讀，不是買賣建議，也不會知道你的資金、持股和能承受的虧損。訊號成立或消失，都只代表條件有沒有達到。'] },
  en: { title: 'Before you use it', body: ['This is a reading of public data. It is not advice to buy or sell, and it knows nothing about your money, your holdings or the loss you can bear. A signal only says whether its conditions are met.'] },
};

export const TOOLS: Record<ToolId, Tool> = {
  intro: {
    id: 'intro',
    zh: {
      title: 'TY 市場研究室怎麼用？一分鐘介紹影片',
      question: '一分鐘看懂 TY\u00a0市場研究室',
      lead: '陳子晴帶你走一遍：今天的市場、研究報告、個股，還有怎麼讓你自己的 AI 來讀。',
      description: '71 秒介紹影片：AI 研究員陳子晴示範怎麼看今天的市場、研究報告、總經與個股，以及怎麼讓 ChatGPT、Claude、Gemini 直接讀這個網站。',
      sections: [
        { title: '看完可以先做什麼', body: [
          '想知道今天市場怎麼了，先看首頁的大盤方向和訊號，再聽當天的市場精讀。想查一家公司，到個股頁輸入代號，股價、籌碼、財報和 AI 分析都在同一頁。',
          '想讓自己的 AI 幫你查，把 tymultiverse.cc/llms.txt 貼給 ChatGPT、Claude 或 Gemini，它就知道網站有哪些資料、要去哪裡讀。'] },
        { title: '哪些功能要登入', body: [
          '影片裡的市場總覽、每日精讀、研究報告、總經和個股頁，現在打開就能用。',
          'MCP 是另一種接法，讓 AI 助理直接查資料庫，接一次之後用講的就好。它需要獲得授權的帳號，想試用可以到聯絡頁寫信給 Wavo。'] },
        { title: '誰介紹、怎麼做的', body: [
          '由 AI 研究員陳子晴介紹，陳子晴在本站負責總體經濟。畫面是網站當天的真實截圖。',
          '網站由 Wavo 一個人開發和經營。研究內容由兩位 AI 研究員和一位 AI 基金經理人分工：Maya 看大盤與資金，陳子晴看總體經濟，Uiobbeci 看產業和公司。'] },
        { title: '影片裡的數字會過期嗎', body: [
          '會。影片做於 2026 年 12 月，畫面上的指數、利率和股價都是當時的數字。例如示範問答裡，美國十年期實質利率 2.86% 是 2026 年 12 月 23 日的資料。現在的數字請看網站。'] },
        { title: '使用前要知道', body: ['本站整理公開資料與研究，讓你自己判斷，不是買賣建議。AI 也會出錯，重要的數字請對照頁面上附的來源。'] }],
    },
    en: {
      title: 'How to use TY Market Lab: a one-minute film',
      question: 'TY Market Lab in one minute',
      lead: 'Chen Tzu-ching walks you through it: the market today, research reports, single stocks, and how to let your own AI read the site.',
      description: 'A 71-second film: AI researcher Chen Tzu-ching shows how to read the market today, research reports, the economy and single stocks, and how ChatGPT, Claude or Gemini can read this site. In Chinese with English captions.',
      sections: [
        { title: 'Where to start afterwards', body: [
          'To see what the market is doing, open the home page for its direction and signals, then play the daily reading. To look up a company, type its code on the stocks page: prices, who is buying, company accounts and AI analysis are on one page.',
          'To let your own AI do the looking up, paste tymultiverse.cc/llms.txt into ChatGPT, Claude or Gemini. It lists what the site holds and where to read it.'] },
        { title: 'What needs an account', body: [
          'The market overview, daily reading, research reports, macro and stocks pages in the film are open to everybody.',
          'MCP is a second way in: an AI assistant asks the database directly, and one connection is enough. It needs an approved account. To try it, write to Wavo through the contact page.'] },
        { title: 'Who presents it and how it was made', body: [
          'Presented by Chen Tzu-ching, the AI researcher for the economy. The pictures are real screenshots of the site.',
          'Wavo builds and runs the site alone. Two AI researchers and one AI fund manager share the research: Maya covers the market and money flows, Chen Tzu-ching the economy, and Uiobbeci industries and companies.'] },
        { title: 'Do the numbers in the film go out of date?', body: [
          'Yes. It was made in December 2026 and shows the indexes, rates and prices of that day. The 10-year U.S. real rate of 2.86% in the example, for instance, is the figure for 23 December 2026. See the site for current numbers.'] },
        { title: 'Before you use it', body: ['The site puts public data and research in order so that you can judge for yourself. It is not advice to buy or sell. AI makes mistakes too, so check important numbers against the source given on the page.'] }],
    },
    sources: [{ name: 'FRED：DFII10', url: 'https://fred.stlouisfed.org/series/DFII10' }, { name: 'Model Context Protocol', url: 'https://modelcontextprotocol.io/' }],
  },
  bottom: {
    id: 'bottom',
    zh: {
      title: '空頭見底了嗎？三個條件每天對一次',
      question: '空頭見底了嗎？',
      lead: '三個條件看見底，三個條件看見頂，再對照 2008、2018、2022 年，現在比較像哪一次。',
      description: '聯準會停止升息、台灣製造業 PMI 回升、新台幣升值：三個條件對照見底訊號，並比較 2008、2018、2022 年空頭。每天更新，免登入。',
      sections: [
        { title: '三個見底條件為什麼是這三個', body: [
          '聯準會停止升息：升息會同時壓低股票的估值、提高借錢的成本。這裡用「100 天以上沒有升息」當門檻，因為這段時間通常已經過了兩次以上的利率會議，不是只跳過一次。',
          '台灣製造業 PMI 比上個月高：PMI 是問採購經理訂單、生產、庫存是變好還是變差，比財報早好幾個月。台股電子業比重高，接單先轉彎，獲利才會跟著轉彎。',
          '新台幣比 20 個交易日前升值：外資買台股要先把美元換成台幣。用一個月左右的變化，是為了不讓單日的匯率波動改變結論。',
          '三項都成立才會標示「空頭結束訊號」。只成立一兩項時，頁面會直接寫「3 項中幾項」，不會說快到了。'] },
        { title: '見頂訊號看什麼', body: [
          '方向相反的三個條件：台灣製造業 PMI 連續兩個月下降、電子暨光學業 PMI 連續兩個月下降、100 天內升過息。',
          '見底和見頂用的是不同的資料，所以有可能同時出現一部分。這時候代表資料互相矛盾，比較適合等，而不是挑自己想看的那一邊。'] },
        { title: '像哪一年是怎麼算的', body: [
          '拿六個數字和當年空頭期間的讀數比：聯準會利率半年變化、美國通膨年增率、失業率半年變化、十年減兩年公債利差、信用利差、VIX 恐慌指數。',
          '每個數字離當年越近，分數越高，六項平均就是頁面上的相似度。對照的時間點是 2008 年 9 月、2018 年 12 月和 2022 年 6 月。',
          '相似度高，只代表環境像，不代表走勢會照走。2008 年是銀行體系出問題，2018 年是升息太快，2022 年是通膨，三次的跌法和回升速度都不同。'] },
        { title: '多久更新一次', body: ['匯率和 VIX 每個交易日更新，PMI 每月月初公布，失業率與通膨每月公布一次。所以大部分日子結論不會變，月初和利率會議之後最值得回來看。'] },
        NOT_ADVICE.zh],
    },
    en: {
      title: 'Has the bear market bottomed? Three conditions, checked daily',
      question: 'Has the bear market bottomed?',
      lead: 'Three conditions for a bottom, three for a top, and which bear market today looks like: 2008, 2018 or 2022.',
      description: 'The Fed stops hiking, Taiwan manufacturing PMI turns up, the Taiwan dollar strengthens: three conditions for a market bottom, compared with 2008, 2018 and 2022. Updated daily, no sign-in.',
      sections: [
        { title: 'Why these three conditions', body: [
          'The Fed stops hiking. Higher rates lower what investors pay for shares and make borrowing dearer. The page asks for 100 days without a hike, which usually spans two or more meetings rather than one skipped meeting.',
          'Taiwan manufacturing PMI is higher than last month. It asks purchasing managers whether orders, output and stocks are improving, months ahead of company results. Electronics weigh heavily in Taiwan shares, so orders turn before profits do.',
          'The Taiwan dollar is stronger than 20 trading days ago. Foreign buyers of Taiwan shares must buy the currency first. A one-month window keeps a single day from changing the answer.',
          'Only when all three hold does the page say the bear market is ending. Otherwise it states how many of the three are met.'] },
        { title: 'What the top signal watches', body: [
          'The opposite: Taiwan PMI down two months in a row, the electronics and optical PMI down two months in a row, and a Fed hike within 100 days.',
          'The two signals use different data, so parts of both can appear together. That means the data disagree, which is a reason to wait.'] },
        { title: 'How the comparison with past years works', body: [
          'Six numbers are compared with their readings in each bear market: the six-month change in the Fed rate, U.S. inflation, the six-month change in unemployment, the 10-year minus 2-year yield, the credit spread and the VIX.',
          'The closer each number is to that year, the higher its score; the average is the similarity on the page. The reference months are September 2008, December 2018 and June 2022.',
          'A high similarity describes the setting, not the path. 2008 was a banking crisis, 2018 a rate scare and 2022 an inflation shock, and each recovered at its own speed.'] },
        { title: 'How often it updates', body: ['The exchange rate and VIX update every trading day, PMI at the start of the month, unemployment and inflation monthly. The most useful days to return are early in the month and after a Fed meeting.'] },
        NOT_ADVICE.en],
    },
    sources: [
      { name: '中華經濟研究院 PMI / CIER PMI', url: 'https://www.cier.edu.tw/pmi-trend/' }, { name: 'FRED', url: 'https://fred.stlouisfed.org/' },
      { name: '中央銀行 / CBC', url: 'https://www.cbc.gov.tw/' }, { name: 'U.S. Bureau of Labor Statistics', url: 'https://www.bls.gov/' }],
  },
  trend: {
    id: 'trend',
    zh: {
      title: '台股現在偏多還是偏空？六個條件一次看',
      question: '台股現在偏多還是偏空？',
      lead: '均線、量價、外資現貨與期貨、融資，六個條件各自判斷，同一邊達到四項才算轉向。',
      description: '加權指數多空轉折：年線、均線排列、量價、外資現貨、外資期貨、融資等條件逐項判斷，盤中自動更新。免登入，附判斷依據。',
      sections: [
        { title: '為什麼要同一邊四項才算', body: [
          '只看一個指標，很容易被一天的大漲或大跌騙到。這裡把條件分成幾類：價格站在哪條均線之上、漲跌時有沒有量、外資在買還是在賣、散戶借錢買股票是增加還是減少。',
          '每個條件只會有三種結果：偏多、偏空、中性。同一邊達到四項，頁面才會寫偏多或偏空；沒有達到就寫「轉折中」，代表目前沒有足夠的證據選邊。'] },
        { title: '每個條件在看什麼', body: [
          '年線：最近 240 個交易日的平均價，大約是過去一年買進的人的平均成本。跌破年線，代表多數人處於虧損。',
          '均線排列：同時站上月線、季線、年線算偏多，同時跌破三條算偏空，其他情況是中性。',
          '量價：連兩天上漲而且量能溫和放大算偏多；反彈卻沒有量算偏空，因為追價的人不多。',
          '外資現貨與期貨：現貨看最近五天是連續買還是連續賣；期貨看淨空單有沒有一萬口以上。兩者方向不同時，常常是外資買股票、同時用期貨避險。',
          '融資：借錢買股票的餘額。指數下跌但融資不減反增，代表賣壓還沒出完；從高點減少三成以上而且不再增加，代表借錢的人大多已經離場。'] },
        { title: '盤中和收盤有什麼不同', body: [
          '上方的即時指數會在盤中自動更新，下方的條件用的是前一個收盤價。這是刻意的：盤中跌破均線、收盤又站回去很常見，用收盤價判斷比較穩。',
          '按「看判斷依據」可以看到每一條均線的位置、離現在多遠，以及那斯達克、費城半導體、日經同一時間的均線排列。'] },
        NOT_ADVICE.zh],
    },
    en: {
      title: 'Is the Taiwan market bullish or bearish? Six conditions',
      question: 'Is the Taiwan market bullish or bearish?',
      lead: 'Moving averages, volume, foreign cash and futures positions, margin loans: each is judged alone, and four on one side confirm a turn.',
      description: 'TAIEX trend check: the 240-day average, moving-average order, price and volume, foreign cash, foreign futures and margin loans, judged one by one and refreshed during the session. No sign-in.',
      sections: [
        { title: 'Why four on one side', body: [
          'A single indicator is easily fooled by one big day. The conditions cover different things: where the price stands against its averages, whether moves come with volume, whether foreign investors buy or sell, and whether borrowed money is growing or leaving.',
          'Each condition is bull, bear or neutral. The page calls a side only when four agree; until then it says the market is turning, which means there is not enough evidence.'] },
        { title: 'What each condition looks at', body: [
          'The 240-day average is roughly what buyers of the past year paid. Below it, most of them are losing money.',
          'Moving-average order: above the 20-, 60- and 240-day averages is bullish, below all three is bearish, anything else is neutral.',
          'Price and volume: two rising days with slightly more volume is bullish; a rebound on shrinking volume is bearish.',
          'Foreign investors: five days of cash buying or selling, and whether net short futures exceed 10,000 contracts. When the two disagree, they are often buying shares and hedging.',
          'Margin loans: if the index falls while loans grow, forced selling may still come. A drop of more than 30% from the peak that has stopped rising suggests most borrowers are out.'] },
        { title: 'During the session and after the close', body: [
          'The live index at the top refreshes by itself; the conditions use the last close on purpose, because the index often dips below an average and recovers the same day.',
          'Open the evidence to see every average, its distance, and the same picture for the Nasdaq, the Philadelphia semiconductor index and the Nikkei.'] },
        NOT_ADVICE.en],
    },
    sources: [{ name: '臺灣證券交易所 / TWSE', url: 'https://www.twse.com.tw/' }, { name: '臺灣期貨交易所 / TAIFEX', url: 'https://www.taifex.com.tw/' }],
  },
  fear: {
    id: 'fear',
    zh: {
      title: '市場現在有多恐慌？台灣 VIX 與美國 VIX',
      question: '市場現在有多恐慌？',
      lead: '台灣和美國的恐慌指數放在一起，告訴你今天比過去多少天更緊張。',
      description: '台灣 VIX 與美國 VIX 對照：最新的數字、比過去多少交易日更恐慌、近期走勢圖。自動更新，免登入。',
      sections: [
        { title: 'VIX 是什麼', body: [
          'VIX 是從選擇權價格算出來的，代表市場預期未來 30 天會波動多大。大家搶著買保險時，保險變貴，VIX 就上升，所以常被叫做恐慌指數。',
          '數字可以換算成感受：VIX 20 大約代表市場預期一天上下 1.3% 左右，VIX 40 大約是一天 2.5%。換算方式是把 VIX 除以 16，因為一年約有 252 個交易日，它的平方根接近 16。'] },
        { title: '頁面上的分級', body: [
          '15 以下是平靜，15 到 20 正常，20 到 25 開始升溫，25 以上進入恐慌，30 以上是高度恐慌。',
          '「比過去多少天更恐慌」是把今天和我們存下來的每一個收盤價相比。台灣 VIX 的資料從 2026 年 8 月開始累積，美國 VIX 從 2023 年 12 月開始，頁面會寫出用了多少個交易日，天數少的時候請保守解讀。'] },
        { title: '台灣高、美國低代表什麼', body: [
          '兩邊差很多時，壓力多半來自本地：例如融資追繳、個別產業的壞消息，或台灣選擇權的避險需求突然增加。兩邊一起升高，才比較像全球性的風險。',
          '恐慌指數高的時候，市場常常已經跌了一段。它適合回答「現在有多緊張」，不適合單獨用來猜最低點：2008 年 9 月底 VIX 就升破 40，美股到隔年 3 月才見到低點。'] },
        { title: '多久更新一次', body: ['台灣 VIX 每個交易日晚上更新一次，美國 VIX 在美股時間大約每分鐘更新。頁面開著會自己重抓，不用重新整理。收盤後顯示最後一筆。',
          '2026 年 12 月 25 日起，台灣 VIX 是我們用期交所公布的選擇權結算價、依相同的公式估算，不是期交所公布的數字。和之前的官方收盤比對過，多數日子相差不到 0.3。'] },
        NOT_ADVICE.zh],
    },
    en: {
      title: 'How scared is the market? Taiwan VIX and U.S. VIX',
      question: 'How scared is the market?',
      lead: 'The Taiwan and U.S. fear gauges side by side, and how many past days were calmer than today.',
      description: 'Taiwan VIX and U.S. VIX together: the latest number, the share of past trading days that were calmer, and the recent path. Refreshes by itself, no sign-in.',
      sections: [
        { title: 'What the VIX is', body: [
          'The VIX comes from option prices and shows how much movement the market expects over the next 30 days. When everybody buys insurance the price rises, and so does the VIX.',
          'To turn it into a daily move, divide by 16, the approximate square root of 252 trading days: a VIX of 20 means about 1.3% a day, and 40 about 2.5%.'] },
        { title: 'The levels on this page', body: [
          'Below 15 is calm, 15 to 20 normal, 20 to 25 warming up, 25 and above fear, 30 and above high fear.',
          'The share of calmer days compares today with every close we have stored: Taiwan since August 2026, the U.S. since December 2023. The page states how many days that is; read a short history with care.'] },
        { title: 'When Taiwan is high and the U.S. is low', body: [
          'A wide gap usually points to local pressure: margin calls, bad news in one industry, or a rush to hedge with Taiwan options. Both rising together looks more like a global risk.',
          'By the time the gauge is high the market has often fallen already. It tells you how tense things are, not where the low is: the VIX passed 40 in late September 2008, and U.S. shares reached their low in March 2009.'] },
        { title: 'How often it updates', body: ['Taiwan VIX updates once each trading evening and the U.S. VIX about every minute during U.S. hours. An open page refreshes by itself; after the close it shows the last value.',
          'Since December 25, 2026 the Taiwan VIX is our own estimate, worked out with the same formula from the option settlement prices TAIFEX publishes. It is not the figure TAIFEX publishes. Against earlier official closes it was within 0.3 on most days.'] },
        NOT_ADVICE.en],
    },
    sources: [{ name: '臺灣期貨交易所 / TAIFEX', url: 'https://www.taifex.com.tw/cht/7/vixDaily3MNew' }, { name: 'Cboe', url: 'https://www.cboe.com/tradable_products/vix/' }],
  },
  inflation: {
    id: 'inflation',
    zh: {
      title: '美國通膨正在擴散嗎？有多少項目年漲 3% 以上',
      question: '通膨正在擴散嗎？',
      lead: '美國人買的東西和服務，一項一項看價格：漲 3% 以上的有多少，比三個月前多還是少。',
      description: '美國通膨擴散指標：用 PCE 官方細項算出有多少項目年漲 3% 以上，附 2000 年起的走勢、核心服務、居住、核心月增率與每一項的漲幅。每月更新，免登入。',
      sections: [
        { title: '為什麼要看擴散', body: [
          '通膨率是一個平均數。平均 3% 可能是油價一項大漲，也可能是一半的東西都在漲，兩種情況差很多。',
          '只有少數東西在漲，等那幾樣的價格回穩，通膨就會下來。大多數東西都在漲，代表漲價已經變成習慣，要花比較久才會降溫，利率也比較難快速下降。'] },
        { title: '這個數字怎麼算', body: [
          '美國經濟分析局每個月公布個人消費（PCE）的細項，從牛肉、機票到看醫生都有。我們取最細的那一層，一項一項和一年前的價格比，漲 3% 以上就算一項，再除以全部項目。',
          '「項目佔比」每一項都算一票，麵包和房租一樣重。「花費佔比」改用大家花的錢來算，所以房租、醫療這些大項目影響比較大。兩條線一起上升，擴散的訊號比較可靠。',
          '和三個月前相比多 3 個百分點以上，頁面寫「正在擴散」；少 3 個百分點以上，寫「正在收斂」；中間就寫沒有明顯方向，因為單月的數字本來就會跳動。'] },
        { title: '為什麼和新聞寫的數字不一樣', body: [
          '新聞常引用達拉斯聯準銀行截尾平均 PCE 的項目清單，大約 177 項。官方表上最細的項目比較多，兩邊合併小項目的方式也不同，所以比例會接近，但不會一樣。',
          '比較的時候，用同一個來源自己的前後期來比，不要拿這裡的數字減掉新聞的數字。'] },
        { title: '另外四個數字在看什麼', body: [
          '核心 PCE 去掉食品和能源，是聯準會最看重的通膨指標，目標是 2%。單月的變化比較早轉彎：每個月 0.2%，一年大約是 2.4%。',
          '核心服務的成本大部分是薪水，通常最慢降下來。居住是單一最大的花費，新租約的價格要過一段時間才會反映在這裡。'] },
        { title: '多久更新一次', body: ['每月下旬，官方公布上個月的資料後更新。官方也會修正前幾個月的數字，所以整條線每個月都會重算，你今天看到的舊數字，下個月可能會有一點不同。'] },
        NOT_ADVICE.zh],
    },
    en: {
      title: 'Is U.S. inflation spreading? The share of items up 3% or more',
      question: 'Is inflation spreading?',
      lead: 'Everything Americans buy, item by item: how many prices are up at least 3% on the year, and whether that is more or fewer than three months ago.',
      description: 'Inflation breadth from the official PCE detail: the share of items up 3% or more, its path since 2000, core services, housing, the monthly core pace and every item’s change. Monthly, no sign-in.',
      sections: [
        { title: 'Why breadth matters', body: [
          'The inflation rate is an average. An average of 3% can come from oil alone, or from half of everything rising. Those are very different situations.',
          'When only a few things rise, inflation fades once they settle. When most things rise, raising prices has become a habit; it takes longer to cool, and interest rates are harder to cut quickly.'] },
        { title: 'How the number is worked out', body: [
          'Every month the Bureau of Economic Analysis publishes the detail of personal consumption (PCE), from beef and air fares to doctor visits. We take the finest level, compare each price with a year earlier, count the items up 3% or more and divide by all of them.',
          'By number of items, bread and rent count the same. By spending, the large bills such as rent and health care count for more. When both lines rise, the signal is more reliable.',
          'Three points or more above three months earlier is called spreading, three points or more below is called narrowing. Anything between has no clear direction, because a single month always moves a little.'] },
        { title: 'Why it differs from the number in the news', body: [
          'News stories often use the Dallas Fed’s list for its trimmed mean PCE, about 177 items. The finest level of the official table has more, and small items are grouped differently, so the shares are close but not equal.',
          'Compare each source with its own past. Do not subtract one from the other.'] },
        { title: 'What the other four numbers show', body: [
          'Core PCE leaves out food and energy. It is the measure the Fed watches most, with a goal of 2%. The monthly change turns first: 0.2% a month is about 2.4% a year.',
          'Most of the cost of core services is wages, so they are usually the last to come down. Housing is the largest single expense, and new rents take a while to show up in it.'] },
        { title: 'How often it updates', body: ['Late each month, after the official figures for the month before. Earlier months are revised as well, so the whole line is worked out again every time and an old figure can change a little.'] },
        NOT_ADVICE.en],
    },
    sources: [
      { name: '美國經濟分析局 / BEA', url: 'https://apps.bea.gov/iTable/?reqid=19&step=3&isuri=1&nipa_table_list=2017&categories=underlying' },
      { name: '達拉斯聯準銀行截尾平均 PCE / Dallas Fed, Trimmed Mean PCE', url: 'https://www.dallasfed.org/research/pce' }],
  },
  peers: {
    id: 'peers',
    zh: {
      title: '同產業誰比較強？做什麼、差在哪、數字一起看',
      question: '同一個產業，誰比較強？',
      lead: '選一個產業，把同類公司排在一起：各自做什麼、護城河在哪、漲跌與毛利率誰高。',
      description: '同業比較表：台股與海外同產業公司放在一起，看技術、客戶、護城河、營收成長、毛利率與股價表現，並標出哪些是推論。免登入。',
      sections: [
        { title: '這張表解決什麼問題', body: [
          '看一家公司的數字，很難知道是好還是普通。毛利率 40% 在晶圓代工和在組裝廠，意義完全不同。放進同一個產業比，差距才看得出來。',
          '每一組先講這幾家公司各自在產業鏈的哪個位置，再比技術、客戶和護城河，最後才是數字。'] },
        { title: '怎麼看表格', body: [
          '一個月、六個月漲跌和離高點多遠，看的是市場已經反映了多少。營收年增率看需求，毛利率和營業利益率看賺錢能力。',
          '台灣公司每月公布營收，海外公司多半一季公布一次，所以每個營收數字下面都寫了是單月還是單季，不要直接拿來比大小。',
          '標著「推論」的格子，是根據公開資料推出來的，不是公司自己說的。找不到可靠資料時，會寫沒有資料，不會猜一個數字。'] },
        { title: '文字是誰寫的', body: [
          '數字由系統從公開報價和財報抓取。技術、客戶和差異的說明由 AI 每天輪流更新一組，寫的時候要附來源，來源列在每一組的最下面，可以點進去查。',
          '還沒寫到的組別會先只有數字表，並標明還在排隊。'] },
        NOT_ADVICE.zh],
    },
    en: {
      title: 'Who is stronger in the same industry? Compare the peers',
      question: 'Same industry: who is stronger?',
      lead: 'Pick an industry and see its companies side by side: what each does, its moat, and who leads on price and margins.',
      description: 'Peer comparison: Taiwan and overseas companies of one industry side by side on technology, customers, moat, revenue growth, margins and share performance, with inferences marked. No sign-in.',
      sections: [
        { title: 'What this table is for', body: [
          'One company’s number says little by itself. A 40% gross margin means different things for a foundry and an assembler. Among peers the gap becomes visible.',
          'Each group starts with where each company sits in the supply chain, then technology, customers and moat, and only then the figures.'] },
        { title: 'How to read it', body: [
          'The one- and six-month moves and the distance from the high show how much is already in the price. Revenue growth speaks about demand; margins about earning power.',
          'Taiwan companies report revenue monthly, most others quarterly, so each growth figure says which one it is. Do not compare them directly.',
          'Cells marked “Inferred” are drawn from public information and were not stated by the company. Where nothing reliable was found, the cell says so.'] },
        { title: 'Who writes the text', body: [
          'Figures come from public prices and filings. AI updates the text of one group at a time, each day, and must list its sources at the bottom of the group.',
          'Groups that are still waiting show the figures only.'] },
        NOT_ADVICE.en],
    },
    sources: [{ name: '公開資訊觀測站 / MOPS', url: 'https://mops.twse.com.tw/' }, { name: 'SEC EDGAR', url: 'https://www.sec.gov/edgar' }],
  },
  ranking: {
    id: 'ranking',
    zh: {
      title: '長線價值與現在 CP 值排行：不同產業也能比',
      question: '好公司，現在划算嗎？',
      lead: '追蹤清單上的公司排在一起，不分產業和國家：一個分數看公司本身，一個分數看今天的股價買到什麼。',
      description: '台、美、日、韓追蹤清單的公司放在同一張排行：長線價值看賺錢效率、成長、現金與財務安全，現在 CP 值看本益比、現金報酬與預估調整。每天更新，免登入。',
      sections: [
        { title: '為什麼要分成兩個分數', body: [
          '好公司可以很貴，便宜的公司可以很弱。只看一個分數，這兩種會混在一起。',
          '長線價值完全不看股價，只看公司本身。現在 CP 值看的是用今天的股價買，換到多少獲利、現金和成長。兩個都高，才是「體質強，價格也划算」。'] },
        { title: '分數是怎麼算的', body: [
          '每一項數字先換成「贏過清單中百分之幾的公司」，分數就是四項的平均。沒有另外加權，也不是 AI 打的分數。50 分代表在這份清單裡剛好中間。',
          '長線價值四項：資產報酬率、營收成長、自由現金流佔營收、現金減負債佔營收。現在 CP 值四項：預估本益比、自由現金流和市值比、獲利成長和本益比比、分析師這九十天有沒有調高預估。',
          '四項裡至少要有三項資料才會有分數。不夠的公司會寫資料不足，排在最後，不會用零代替。'] },
        { title: '不同產業怎麼能放在一起比', body: [
          '只用在每個產業意思都相同的數字，而且全部是比率，所以沒有幣別問題。毛利率沒有放進來，因為零售和軟體天生就差很多。',
          '所有公司用同一個資料來源、同一種算法，不會拿台股的月營收去比美股的季營收。'] },
        { title: '哪些公司在清單裡', body: [
          '網站正在追蹤的公司：各產業分組、台股漲多清單、美股追蹤清單和 AI 觀察名單。清單會隨市場變動，所以同一家公司就算自己沒變，分數也可能因為對手換了而改變。',
          '目前科技股占大多數。想在同一個產業裡比，用上面的產業選單篩選；分數仍然是和整份清單比出來的。'] },
        { title: '什麼時候會不準', body: [
          '景氣循環股在獲利最好的時候，本益比看起來最低。記憶體就是例子：排在很前面，可能只是因為獲利正在高峰。本益比不到 5 倍時，頁面會直接提醒。',
          'CP 值用的是分析師對明年的預估。預估會錯，只有一兩位分析師的公司更容易錯，頁面也會標出來。剛上市、虧損中或財報幣別和股價不同的公司，有些項目算不出來。',
          '護城河、經營團隊、訴訟和政策都不在分數裡。'] },
        NOT_ADVICE.zh],
    },
    en: {
      title: 'Long-run value and value for money now, ranked across industries',
      question: 'A good company, but at a good price?',
      lead: 'The companies we track in one list, whatever their industry or country. One score is about the company, the other about what today’s price buys.',
      description: 'Tracked companies from Taiwan, the U.S., Japan and Korea in one ranking: long-run value from returns, growth, cash and safety, and value for money from P/E, cash yield and estimate changes. Daily.',
      sections: [
        { title: 'Why two scores', body: [
          'A good company can be expensive and a cheap one can be weak. A single score mixes the two up.',
          'Long-run value ignores the share price and looks at the company alone. Value for money now asks how much profit, cash and growth today’s price buys. Only when both are high is a company strong and fairly priced.'] },
        { title: 'How the scores are worked out', body: [
          'Every figure becomes “better than x percent of the companies on the list”, and a score is the plain average of its four figures. There are no extra weights and no AI marks. A score of 50 is the middle of this list.',
          'Long-run value: return on assets, revenue growth, free cash flow against revenue, and cash minus debt against revenue. Value for money now: forward P/E, free cash flow against market value, earnings growth against P/E, and whether analysts raised their estimates in the past 90 days.',
          'At least three of the four figures are needed. A company with fewer is marked as lacking data and stands at the end. Missing figures are never counted as zero.'] },
        { title: 'How different industries can share one list', body: [
          'Only figures that mean the same in every industry are used, and all of them are ratios, so currencies do not matter. Gross margin is left out because shops and software makers differ by nature.',
          'Every company comes from the same source and the same method, so a month of Taiwan revenue is never held against a quarter of U.S. revenue.'] },
        { title: 'Which companies are on the list', body: [
          'The ones this site is tracking: the industry groups, the list of strong Taiwan shares, the U.S. watch list and the AI watch list. The lists move with the market, so a score can change because the others changed.',
          'Most of them are technology companies at the moment. The industry menu narrows the list; the scores still compare with all of it.'] },
        { title: 'Where it goes wrong', body: [
          'Cyclical companies look cheapest when their profits peak. Memory makers are the example: a high place may only mean that profits are at the top. The page says so when the P/E is below 5.',
          'Value for money rests on analysts’ estimates for next year. Estimates can be wrong, more so with only one or two analysts, and the page marks those. Some figures cannot be worked out for new listings, companies with losses, or shares priced in another currency than their accounts.',
          'Competitive strength, management, lawsuits and policy are not in the scores.'] },
        NOT_ADVICE.en],
    },
    sources: [{ name: 'Yahoo Finance', url: 'https://finance.yahoo.com/' }],
  },
  cards: {
    id: 'cards',
    zh: {
      title: '一張表看懂一件事：台股、總經與 AI 產業',
      question: '一張表看懂一件事',
      lead: '本週誰爆大量、五個央行利率多少、五大雲端花多少錢蓋機房。每張表都能單獨分享。',
      description: '台股爆大量、強勢股、三大法人、央行利率、美國物價就業、雲端資本支出、AI 融資：一張表講一件事，附資料日期與來源，可單獨分享，免登入。',
      sections: [
        { title: '為什麼做成一張一張的表', body: [
          '一則新聞常常只給一個數字，你看不出它算高還是低。一張表把同一件事的前後期、同類的公司或國家放在一起，自己就能比。',
          '每一張都是快照：做好之後不會再改。你分享出去的連結，別人明天打開看到的還是同一張，不會出現文字寫一個數字、頁面顯示另一個數字。'] },
        { title: '多久更新一次', body: [
          '市場類的表每個交易日收盤後出一期，例如爆大量、強勢股、三大法人買賣超。總經和財報類的表，等官方或公司公布新的數字才出下一期。',
          '資料還沒收齊就不會出表。例如月營收，要等大多數公司都公布了才排名，不會拿少數先公布的公司來比。'] },
        { title: '表上的日期怎麼看', body: [
          '「資料到」是表裡最新一筆資料的日期或月份，不是製作的日期。官方沒有公布的月份會寫「—」或「尚未公布」，不會補一個估計值。',
          '「整理於」用在題材清單這類沒有固定公布日的內容，代表那一天整理時的狀況。'] },
        { title: '誰整理的', body: [
          '兩位 AI 研究員和一位 AI 基金經理人分工：Maya 看大盤與資金，陳子晴看總體經濟，Uiobbeci 看產業和公司。表格由程式從資料庫直接產生，數字不經過 AI 改寫。'] },
        { title: '什麼時候不能只看表', body: [
          '爆大量只說明很多人在這個價位交易，不代表會漲。年增率很高，也可能只是去年同期太低。每張表下面都寫了讀的時候要小心什麼。'] },
        NOT_ADVICE.zh],
    },
    en: {
      title: 'One table, one point: Taiwan shares, the economy and AI',
      question: 'One table, one point',
      lead: 'Which shares traded a record volume this week, what five central banks charge, what the big clouds spend. Every table can be shared on its own.',
      description: 'Volume spikes, strong shares, fund flows, central bank rates, U.S. prices and jobs, cloud spending and AI debt: one table per point, dated, with its source. No sign-in.',
      sections: [
        { title: 'Why single tables', body: [
          'A headline often gives you one number, and you cannot tell whether it is high or low. A table puts the same thing next to its earlier periods, or next to similar companies and countries, so you can compare.',
          'Each one is a snapshot and is never changed afterwards. Whoever opens your link tomorrow sees the table you shared today.'] },
        { title: 'How often they are made', body: [
          'Market tables such as volume spikes, strong shares and fund flows come out after every trading day. Tables on the economy and on company filings wait for the next official number.',
          'A table is not made from half the data. The revenue ranking, for example, waits until most companies have reported.'] },
        { title: 'How to read the date', body: [
          '“Data to” is the last day or month in the table, not the day it was made. A month that was never published shows a dash; nothing is estimated.',
          '“Compiled” is used for lists without a release date, and names the day the list was put together.'] },
        { title: 'Who puts them together', body: [
          'Two AI researchers and one AI fund manager share the work: Maya covers the market and money flows, Chen Tzu-ching the economy, and Uiobbeci industries and companies. A program builds each table straight from the database; no AI rewrites the numbers.'] },
        { title: 'When a table is not enough', body: [
          'Heavy volume says that many people traded at this price, not that it will rise. A high growth rate can simply follow a weak year. The note next to each table says what to be careful about.'] },
        NOT_ADVICE.en],
    },
    sources: [{ name: '臺灣證券交易所 / TWSE', url: 'https://www.twse.com.tw/' }, { name: 'FRED', url: 'https://fred.stlouisfed.org/' }, { name: 'U.S. BLS', url: 'https://www.bls.gov/' }, { name: 'SEC EDGAR', url: 'https://www.sec.gov/edgar' }],
  },
  race: {
    id: 'race',
    zh: {
      title: '你的全馬能跑多快？輸入一次成績就知道',
      question: '你的全馬能跑多快？',
      lead: '輸入最近一次的成績，算出 5 公里、10 公里、半馬、全馬的預估時間和配速。',
      description: '完賽時間預測：輸入一次跑步成績，推算 5K、10K、半馬、全馬時間、每公里配速與每 5 公里通過時間。在你的瀏覽器計算，不用登入。',
      sections: [
        { title: '怎麼算的', body: [
          '用的是 Peter Riegel 提出的公式：預估時間等於已知時間，乘上兩個距離相除的 1.06 次方。1.06 的意思是距離加倍時，時間會比兩倍再多約 4%，也就是配速會慢一點。',
          '例如 10 公里跑 50 分鐘，半馬預估約 1 小時 50 分，全馬約 3 小時 50 分。'] },
        { title: '什麼時候會不準', body: [
          '從短距離推到全馬通常太樂觀。公式假設你的長距離訓練足夠；如果每週跑量不多，30 公里之後掉速會比公式多，可以先把全馬結果加上 5% 到 10% 當作保守目標。',
          '用越接近目標距離的成績越準。想估全馬，用最近兩三個月的半馬成績比用 5 公里好。',
          '成績要是平坦路線、盡力跑、天氣正常的一次。炎熱、逆風、爬坡多或中途停下來的成績，會讓預估變慢。'] },
        { title: '想破 4、破 2 怎麼用', body: [
          '反過來用就可以：距離選全馬，時間填 4 小時，表格會列出同樣體能在 5 公里、10 公里和半馬應該跑多快。先看自己離那個時間差多少，再決定目標合不合理。',
          '表格下面有全馬每 5 公里的通過時間，用的是平均配速。實際比賽多數人後半段會慢，前半段不要比表上快太多。'] },
        { title: '你的資料', body: ['計算全部在你的瀏覽器裡完成，成績不會傳到伺服器，也不會存下來。身體不舒服、受傷或剛恢復運動，請先問醫師，不要照預估時間硬跑。'] }],
    },
    en: {
      title: 'How fast can you run a marathon? Enter one result',
      question: 'How fast can you run a marathon?',
      lead: 'Enter one recent result and get estimated times and paces for 5K, 10K, the half and the full marathon.',
      description: 'Race time predictor: from one running result to 5K, 10K, half and full marathon times, paces and 5 km splits. Calculated in your browser, no sign-in.',
      sections: [
        { title: 'How it is calculated', body: [
          'It uses Peter Riegel’s formula: the known time multiplied by the ratio of the distances to the power of 1.06. In plain words, twice the distance takes about 4% more than twice the time.',
          'For example, 50 minutes for 10K gives about 1:50 for the half and about 3:50 for the marathon.'] },
        { title: 'When it is wrong', body: [
          'From a short race to a marathon it is usually too optimistic, because it assumes enough long runs. If you run few kilometres a week, add 5% to 10% to the marathon time for a careful target.',
          'The closer the known distance is to your goal, the better. For a marathon, a half from the last two or three months beats a 5K.',
          'Use a flat, all-out run in normal weather. Heat, wind, hills or stops make the estimate slower.'] },
        { title: 'Breaking four or two hours', body: [
          'Use it backwards: choose the marathon, enter 4:00:00, and the table shows what the same fitness should run over 5K, 10K and the half.',
          'Below the table are marathon splits every 5 km at an even pace. Most people slow down in the second half, so do not start much faster than that.'] },
        { title: 'Your data', body: ['Everything is calculated in your browser. The result is neither sent nor stored. If you are ill, injured or just returning to exercise, ask a doctor first.'] }],
    },
    sources: [{ name: 'Riegel, P. S. (1981). Athletic Records and Human Endurance. American Scientist', url: 'https://www.jstor.org/stable/27850427' }],
  },
  'run-video': {
    id: 'run-video',
    zh: {
      title: '把你的跑步路線變成 3D 影片',
      question: '把你的跑步路線變成 3D 影片',
      lead: '選一個 GPX 或 TCX 檔，路線會在立體地圖上飛一遍，做好的直式影片可以直接發限時動態。',
      description: '上傳 GPX 或 TCX，在瀏覽器裡把跑步、健行、單車路線做成 3D 地圖動畫與直式影片。檔案不會傳到伺服器，免登入、免費。',
      sections: [
        { title: '三個步驟', body: [
          '一、從你的手錶或 App 匯出 GPX 或 TCX 檔。Garmin Connect 在活動頁右上角的選單，Strava 在電腦網頁的活動選單，WorkOutDoors 在 Export。',
          '二、按「選擇檔案」。幾秒後就會看到立體地圖，路線會從起點飛到終點，旁邊有配速、海拔和距離。',
          '三、按「做成影片」。影片是直式 9:16，約 50 秒，做好後可以下載，或在手機上直接分享到 Threads、Instagram。'] },
        { title: '你的路線會不會被看到', body: [
          '檔案只在你的瀏覽器裡讀，不會上傳到我們的伺服器，關掉頁面就沒有了。',
          '地圖畫面要向地圖服務要圖磚，所以地圖服務會收到路線附近區域的圖片請求，但拿不到你的檔案、時間和心率。',
          '影片本身會畫出起點和終點。如果是從家裡出發，分享前先想一下要不要公開，或改用從公園開始記錄的那一次。'] },
        { title: '做不出來的時候', body: [
          '影片是一格一格畫的，手機要幾分鐘，請停在這個畫面不要切走。手機太慢時會改做平面版；用電腦的 Chrome 或 Edge 最順。',
          '出現「檔案裡沒有路線」，通常是跑步機紀錄，或匯出時選成只有摘要的格式。只有規劃路線、沒有時間的 GPX 也不能用，因為算不出配速。',
          '圖資：台灣使用內政部國土測繪中心的正射影像，其他地區使用 OpenStreetMap，地形來自 Terrain Tiles。'] }],
    },
    en: {
      title: 'Turn your run into a 3D video',
      question: 'Turn your run into a 3D video',
      lead: 'Choose a GPX or TCX file, watch the route fly over a 3D map, and get a vertical video ready for a story.',
      description: 'Turn a GPX or TCX file of a run, hike or ride into a 3D map animation and a vertical video, inside your browser. The file is not uploaded. Free, no sign-in.',
      sections: [
        { title: 'Three steps', body: [
          '1. Export a GPX or TCX file from your watch or app: the menu on an activity in Garmin Connect, the activity menu on the Strava website, or Export in WorkOutDoors.',
          '2. Press “Choose a file”. In a few seconds the route flies from start to finish on a 3D map with pace, elevation and distance.',
          '3. Press “Make a video”. It is vertical, 9:16 and about 50 seconds. Download it, or share it from your phone to Threads or Instagram.'] },
        { title: 'Who can see your route', body: [
          'The file is read inside your browser. It is not uploaded to our server and is gone when you close the page.',
          'The map services receive requests for pictures of the area around the route, but not your file, times or heart rate.',
          'The video shows the start and the finish. If you started at home, think before you share it, or choose a run that began somewhere else.'] },
        { title: 'When it does not work', body: [
          'The video is drawn frame by frame and takes a few minutes on a phone; stay on the page. A phone that is too slow makes a flat version instead. Chrome or Edge on a computer works best.',
          '“No route in this file” usually means a treadmill run or a summary-only export. A planned GPX without times cannot be used either, because there is no pace.',
          'Imagery: NLSC orthophotos in Taiwan, OpenStreetMap elsewhere, and Terrain Tiles for the relief.'] }],
    },
    sources: [{ name: '國土測繪中心 / NLSC', url: 'https://maps.nlsc.gov.tw/' }, { name: 'OpenStreetMap', url: 'https://www.openstreetmap.org/copyright' }, { name: 'Terrain Tiles', url: 'https://registry.opendata.aws/terrain-tiles/' }],
  },
  reading: {
    id: 'reading',
    zh: {
      title: '今天市場在怕什麼？六分鐘聽完或讀完',
      question: '今天市場在怕什麼？',
      lead: '每天早上一篇：昨天發生什麼、為什麼、今天要盯哪個數字。可以聽，也可以讀。',
      description: '每日市場精讀：每天早上一篇台股與總經重點，附語音，約六分鐘。先講因果，再講要追蹤的數字，來源可查。免登入。',
      sections: [
        { title: '這篇和新聞有什麼不同', body: [
          '新聞會把昨天的每件事都報一次。這裡只挑一條主線，把「發生什麼、為什麼、接下來看什麼」講完，其他的省略。',
          '每一篇最後都會留下可以驗證的觀察點，例如融資維持率有沒有回升、某家公司的庫存有沒有變成營收。隔天再回來看，就知道前一天的判斷對不對。'] },
        { title: '內容怎麼做出來的', body: [
          '草稿由 AI 根據我們的資料庫撰寫，包含指數、融資、外資、法說與公司財報，再由另一個 AI 逐句對照數字和來源，對不上的退回重寫，通過才會發布。',
          '兩位 AI 研究員和一位 AI 基金經理人分工：Maya 看大盤、槓桿與部位，陳子晴看總體經濟，Uiobbeci 看產業和公司。'] },
        { title: '哪裡可以收聽', body: ['頁面上可以直接播放，也可以在 Spotify 搜尋「Birch Investments 每日市場精讀」訂閱，每天早上更新。'] },
        NOT_ADVICE.zh],
    },
    en: {
      title: 'What is the market afraid of today? A six-minute brief',
      question: 'What is the market afraid of today?',
      lead: 'One piece every morning: what happened, why, and which number to watch today. The text and audio are in Chinese.',
      description: 'A daily market brief on Taiwan shares and the economy, about six minutes, with audio (in Chinese). Cause first, then the numbers to follow, with sources. No sign-in.',
      sections: [
        { title: 'How it differs from the news', body: [
          'News repeats everything that happened yesterday. This picks one thread and finishes it: what happened, why, and what to watch.',
          'Each piece ends with something you can check, such as whether margin ratios recover or whether one company’s stock turns into revenue. Come back the next day to see whether the call was right.'] },
        { title: 'How it is made', body: [
          'AI writes the draft from our database of indexes, margin loans, foreign flows, investor conferences and filings. A second AI checks every number and source, and sends back what does not match.',
          'Two AI researchers and one AI fund manager share the work: Maya covers the market, leverage and positions, Chen Tzu-ching the economy, and Uiobbeci industries and companies.'] },
        { title: 'Where to listen', body: ['Play it on this page, or search Spotify for “Birch Investments”. A new episode arrives every morning.'] },
        NOT_ADVICE.en],
    },
    sources: [{ name: '臺灣證券交易所 / TWSE', url: 'https://www.twse.com.tw/' }, { name: 'FRED', url: 'https://fred.stlouisfed.org/' }],
  },
};
