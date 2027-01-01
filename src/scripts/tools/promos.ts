// What is posted about each standalone entry (docs/STANDALONE_TOOLS.md). maya-sawa reads this through /api/tools/promos.json, picks one a day
// and adds the address. Every service needs at least three angles. Only facts that are on the page and never go stale: no number of the day.
import { filmFile } from '../home/introFilm';
import { toolPath, TOOL_IDS, TOOLS, type ToolId } from './catalog';

export type Promo = { id: string; text: string };
const NOT_ADVICE = '僅供研究參考，非投資建議。';
const FINANCE: ToolId[] = ['intro', 'bottom', 'trend', 'fear', 'inflation', 'peers', 'ranking', 'cards', 'reading'];

export const PROMOS: Record<ToolId, Promo[]> = {
  // Posted with the film itself (`video` below), so the words say why to watch it.
  intro: [
    { id: 'ai-reads', text: '叫 ChatGPT 查台股，它會去哪裡找資料？\n\n你可以直接告訴它：把一個網址貼給它，它就知道去哪裡讀總經、個股和研究報告，答案也能附上來源和日期。\n\n影片後半段示範給你看：' },
    { id: 'page-number', text: '「外資報告說會漲」，哪一份、第幾頁？\n\n說不出來的，聽聽就好。這個網站的研究報告頁，每個主張都附上原文和頁碼，你可以自己對。\n\n一分多鐘，看完整個網站怎麼用：' },
    { id: 'the-team', text: '一間研究室，四個人，怎麼分工？\n\n老闆 Wavo 寫程式。兩位 AI 研究員和一位 AI 基金經理人各管一塊：Maya 看大盤，陳子晴看總經，Uiobbeci 看產業和公司。\n\n影片由陳子晴介紹：' },
    { id: 'first-look', text: '打開看盤軟體，你第一眼看哪裡？\n\n先看方向，再看原因，最後才看個股。順序反過來，很容易一直在找支持自己的理由。\n\n陳子晴用 71 秒照這個順序走一遍：' },
  ],
  bottom: [
    { id: 'three', text: '每次大跌，都有人說見底了。\n\n我只看三件事：聯準會有沒有停止升息、台灣製造業 PMI 有沒有回升、新台幣有沒有轉強。\n\n三個都成立才算。只成立一兩個，就老實寫「3 項中幾項」，不寫快到了。\n\n現在成立幾項：' },
    { id: 'which-year', text: '2008、2018、2022，三次空頭長得完全不一樣。\n\n一次是銀行出事，一次是升息太快，一次是通膨。\n\n把現在的利率、通膨、失業率、公債利差、信用利差和 VIX 拿去跟那三年比，環境比較像哪一次？每天更新：' },
    { id: 'orders-first', text: '財報告訴你上一季賺多少，採購經理告訴你接下來有沒有單。\n\n台股電子業比重高，訂單先轉彎，獲利才跟著轉彎。所以找空頭的終點，我把製造業 PMI 排在財報前面。\n\n三個見底條件，現在對到幾個：' },
  ],
  trend: [
    { id: 'four', text: '你看多還是看空？先別急著回答。\n\n均線、量價、外資現貨、外資期貨、融資，一項一項判。六個條件裡，同一邊達到四項，我才承認趨勢轉了。\n\n沒到四項，頁面只會寫「轉折中」。證據不夠時選邊，只是在猜。\n\n現在幾比幾：' },
    { id: 'foreign', text: '外資買超，就是看多嗎？\n\n不一定。外資常常一手買股票，一手放空期貨避險。只看買賣超，你只看到一半。\n\n這裡把現貨和期貨分開判斷，再加上均線、量價和融資，六個條件一次看完：' },
    { id: 'margin', text: '大跌的時候，比新聞更該看的是融資。\n\n指數在跌，融資卻不減反增，代表借錢買股票的人還沒走，賣壓沒出完。\n\n從高點少掉三成以上，而且不再增加，才算大多離場。現在到哪裡了：' },
  ],
  fear: [
    { id: 'divide-16', text: 'VIX 40 到底多可怕？除以 16 就知道。\n\n40 ÷ 16 = 2.5，代表市場預期一天上下 2.5%。VIX 20 大約是一天 1.3%。\n\n台灣和美國的恐慌指數放在同一頁，還會告訴你今天比過去多少天更緊張：' },
    { id: 'vix-40-myth', text: '「VIX 破 40 就是底部」，2008 年信這句話的人很慘。\n\n那年 9 月底 VIX 就升破 40，美股到隔年 3 月才見到低點。\n\n恐慌指數適合回答「現在有多緊張」，不適合單獨拿來抄底。今天多緊張：' },
    { id: 'home-or-world', text: '台灣在恐慌，美國很平靜，代表什麼？\n\n壓力多半來自自己家裡：融資追繳、個別產業的壞消息，或避險的人突然變多。兩邊一起升高，才比較像全球的事。\n\n兩個數字放在一起看：' },
  ],
  inflation: [
    { id: 'average', text: '通膨 3%，可能是兩件完全不同的事。\n\n一種是油價大漲，其他東西沒動。一種是一半的東西都在漲。平均數一樣，後面那種難收拾得多。\n\n把美國人買的東西一項一項拆開，看漲 3% 以上的有多少：' },
    { id: 'last-to-fall', text: '油價會跌，薪水很少跌。\n\n所以服務類的通膨總是最後才降：剪頭髮、看醫生、修車，成本大部分是人。\n\n核心服務、居住、核心月增率，和漲價的項目有多少，放在同一頁看：' },
    { id: 'two-tenths', text: '核心通膨單月 0.2%，到底算多還是算少？\n\n乘上一年，大約是 2.4%，離聯準會的 2% 目標不遠。單月 0.3% 就是 3.7% 左右。差 0.1，一整年差很多。\n\n現在是哪一種，漲價的範圍有沒有變大：' },
  ],
  peers: [
    { id: 'margin-40', text: '毛利率 40% 算高嗎？\n\n在晶圓代工和在組裝廠，答案完全不同。只看一家公司的數字，你不會知道它是強還是普通。\n\n把同產業的公司排在一起：做什麼、護城河在哪、毛利率和漲跌誰高：' },
    { id: 'moat', text: '「這家有護城河」，然後呢？是技術、是客戶，還是只是現在缺貨？\n\n台股和海外同行放進同一張表，一家一家寫。推出來的就標「推論」，查不到就寫沒有資料，不猜數字。\n\n挑你手上那個產業看：' },
    { id: 'month-or-quarter', text: '台灣公司每個月報營收，海外公司多半一季才報一次。\n\n把兩個數字直接拿來比大小，是比較同業時最容易犯的錯。\n\n這張表的每個營收下面，都寫清楚是單月還是單季：' },
  ],
  ranking: [
    { id: 'good-not-cheap', text: '好公司，不等於現在值得付這個價。\n\n我把它拆成兩個分數：一個只看公司，一個只看今天的股價買到什麼。\n\n有些公司第一個分數很高，第二個很低。台、美、日、韓放在同一張排行，自己看：' },
    { id: 'peak-looks-cheap', text: '本益比最低的時候，常常是最危險的時候。\n\n景氣循環股在獲利高峰，股價除以獲利看起來最便宜。等獲利掉下來，同一個股價就變貴了。\n\n所以這份排行看到本益比低於 5 倍，會直接提醒你：' },
    { id: 'across-industries', text: '晶圓代工和零售，要怎麼放在一起比？\n\n不能比毛利率，天生就不一樣。要比的是每一塊資產賺多少、營收最後留下多少現金、股價是明年獲利的幾倍。\n\n八個數字，不分產業，一次排完：' },
    { id: 'estimates-cut', text: '股價跌很多，就是變便宜了嗎？\n\n如果分析師同時把明年的獲利預估往下調，你買到的東西也變少了。\n\n這份排行把「預估正在調高還是調低」也算進 CP 值：' },
  ],
  cards: [
    { id: 'high-or-low', text: '新聞說「年增 60%」，你知道這算高還是低嗎？\n\n一個數字看不出來。把前後幾期、同類的公司放在一起，答案自己會跑出來。\n\n一張表只講一件事，附日期和來源：' },
    { id: 'volume', text: '爆大量，是好事還是壞事？\n\n大量只說明很多人在這個價位換手。有人急著買，就有人急著賣。\n\n我把追蹤的台股裡，這週成交量擠進近一年前 10 名的列出來。先看是誰，再去查為什麼：' },
    { id: 'does-not-change', text: '你分享的那張圖，明天打開還是同一張嗎？\n\n很多網頁的數字每天會變，連結傳出去，朋友看到的已經不一樣了。\n\n這裡的每張表做好就不再改，日期印在上面：' },
    { id: 'five-banks', text: '美國、歐元區、台灣、日本、韓國，誰的利率最高？\n\n利率高的地方比較吸引錢，差距一變，匯率就會動。\n\n五個央行放在同一張表，還有一年前是多少：' },
  ],
  race: [
    { id: 'not-double', text: '全馬不是半馬乘以二。\n\n距離加倍，時間會比兩倍再多大約 4%。半馬跑 2 小時，全馬預估大約是 4 小時 10 分。\n\n輸入你最近一次的成績，5K、10K、半馬、全馬一次算給你：' },
    { id: 'sub-4', text: '想破 4？先看你的 10 公里。\n\n全馬 4 小時，同樣的體能換算成 10 公里，大約是 52 分 10 秒。\n\n你離它還差多少？把目標時間填進去，每個距離該跑多快都會列出來：' },
    { id: 'after-30k', text: '全馬 30 公里後掉速，有時候是一開始目標就定錯了。\n\n用短距離成績推全馬，前提是長距離練得夠。跑量不多的人，算出來的時間再加 5% 到 10%，才是保守的目標。\n\n先算，再加：' },
  ],
  'run-video': [
    { id: 'flyover', text: '你的跑步路線，可以飛起來。\n\n選一個 GPX 檔，地形、路線、配速都變成 3D 動畫，再做成直式影片直接發限動。\n\n不用註冊，不用裝 App，檔案也不會上傳：' },
    { id: 'not-a-screenshot', text: '跑完只貼一張配速截圖，太可惜了。\n\n把 Garmin 或 Strava 匯出的檔案丟進來，路線會在立體地圖上跑一遍，大約 50 秒，剛好一則限動：' },
    { id: 'hike', text: '爬山的人最需要這個。\n\n平面地圖看不出你爬了多高。把 GPX 丟進來，整座山會立起來，看著路線從起點飛到終點：' },
  ],
  reading: [
    { id: 'one-thread', text: '新聞會把昨天的每件事都報一次。這裡只挑一條主線。\n\n發生什麼、為什麼、今天要盯哪個數字，大約六分鐘。通勤用聽的，上班用讀的：' },
    { id: 'check-tomorrow', text: '大部分的盤勢分析，隔天就沒有人記得了。\n\n這裡每一篇最後都留下可以驗證的觀察點。明天回來看，就知道昨天的判斷對不對：' },
    { id: 'two-ai', text: '一個 AI 寫稿，另一個 AI 挑錯。\n\n數字對不上、來源查不到，就退回重寫，通過才發布。每天早上一篇台股重點，有文字，也有語音：' },
  ],
};

/** Written, but not posted until the owner has read the texts and said yes: maya-sawa posts whatever is on the list, in public. */
export const WAITING: ToolId[] = ['inflation'];

export function promoList() {
  return { services: TOOL_IDS.filter(id => !WAITING.includes(id)).map(id => ({ id, title: TOOLS[id].zh.question, path: toolPath(id), image: `/assets/tools/${id}-post.png`,
    note: FINANCE.includes(id) ? NOT_ADVICE : '', posts: PROMOS[id], ...(id === 'intro' && { video: filmFile('-tall.mp4') }) })) };
}
