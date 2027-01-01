// Draws the two pictures of every standalone entry (docs/STANDALONE_TOOLS.md): the link preview (1200x630) and the post (1080x1350).
// node scripts/tool-pictures.mjs [id,id…]      needs Chrome. Pictures hold no number of the day: a post may go out weeks later.
import { readFileSync } from 'node:fs';
import puppeteer from 'puppeteer-core';
import { siteTiles, siteTilesCss } from './tool-pictures/site-tiles.mjs';

const data = (path, type) => `data:${type};base64,${readFileSync(path).toString('base64')}`;
const face = id => data(`public/assets/presenter-${id}.webp`, 'image/webp');
const rows = list => `<ul class="rows">${list.map(([name, note]) => `<li><i></i><b>${name}</b><span>${note}</span></li>`).join('')}</ul>`;
const say = text => `<p class="say">${text}</p>`;

/** What each picture shows below its question: something worth knowing even to somebody who never clicks. */
const VISUALS = {
  intro: ['一分鐘看懂<br>TY&nbsp;市場研究室', `<div class="film">${siteTiles}<i></i></div>` + say('大盤、總經、個股，還有怎麼讓 AI 幫你讀')],
  bottom: ['空頭見底了嗎？', rows([['聯準會停止升息', '100 天以上沒有升息'], ['台灣製造業 PMI 回升', '比上個月高'], ['新台幣轉強', '比 20 個交易日前升值']]) + say('三項都成立，才算見底')],
  trend: ['台股現在偏多<wbr>還是偏空？', `<ul class="cells">${[['年線', '站上或跌破'], ['均線排列', '月、季、年線'], ['量價', '漲跌有沒有量'], ['外資現貨', '連買或連賣'], ['外資期貨', '淨空單多少'], ['融資', '借錢的人走了沒']].map(([a, b]) => `<li><b>${a}</b><span>${b}</span></li>`).join('')}</ul>` + say('同一邊達到四項，才算轉向')],
  fear: ['VIX 到底<wbr>多少才可怕？', `<ol class="scale">${[['15 以下', '平靜'], ['15–20', '正常'], ['20–25', '升溫'], ['25–30', '恐慌'], ['30 以上', '高度恐慌']].map(([a, b], i) => `<li data-step="${i}"><b>${b}</b><span>${a}</span></li>`).join('')}</ol>` + say('VIX ÷ 16 ＝ 市場預期一天漲跌幾 %')],
  inflation: ['通膨正在<wbr>擴散嗎？', rows([['項目佔比', '有多少東西年漲 3% 以上'], ['花費佔比', '漲價的東西佔多少支出'], ['核心服務', '最慢降下來的一塊'], ['居住', '最大的一筆花費']]) + say('是少數在漲，還是大多數在漲？')],
  peers: ['同一個產業，<wbr>誰比較強？', `<ul class="chips">${['AI 光通訊', '先進封裝與測試', '記憶體', 'AI PCB 與材料', 'AI 液冷散熱', '機房直流電源', 'IC 設計與 AI ASIC', '手機光學', '通信網路設備'].map(a => `<li>${a}</li>`).join('')}</ul>` + say('技術、客戶、護城河、毛利率，一家一家比')],
  ranking: ['好公司，<wbr>現在划算嗎？', `<ul class="cells">${[['價格划算', '體質較弱'], ['體質強', '價格也划算'], ['兩項都落後', '體質弱，價格偏高'], ['體質強', '價格偏高']].map(([a, b], i) => `<li${i === 1 ? ' data-best' : ''}><b>${a}</b><span>${b}</span></li>`).join('')}</ul>` + say('不分產業，兩個分數一起看')],
  cards: ['一張表<wbr>看懂一件事', `<ul class="chips">${['本週爆大量', '本週強勢股', '三大法人買賣超', '五個央行的利率', '美國物價與就業', '台韓出口', '雲端資本支出', 'AI 機房的負債', '月營收排名'].map(a => `<li>${a}</li>`).join('')}</ul>` + say('每張都附日期和來源，做好就不再改')],
  race: ['你的全馬<wbr>能跑多快？', `<table><tr><th>10 公里</th><td>50:00</td></tr><tr class="then"><th>5 公里</th><td>23:59</td></tr><tr class="then"><th>半馬</th><td>1:50:19</td></tr><tr class="then big"><th>全馬</th><td>3:50:01</td></tr></table>` + say('輸入一次成績，其他距離算給你')],
  'run-video': ['把你的跑步路線<wbr>變成 3D 影片', `<div class="phone"><img src="${data('scripts/tool-pictures/route.jpg', 'image/jpeg')}"></div>` + say('選一個 GPX 檔，不用註冊，檔案不上傳')],
  reading: ['今天市場<wbr>在怕什麼？', `<ul class="faces">${[['maya', 'Maya', '美股與權值股'], ['chin', '陳子晴', '總體經濟'], ['uiobbeci', 'Uiobbeci', '台股產業']].map(([id, name, field]) => `<li><img src="${face(id)}"><b>${name}</b><span>${field}</span></li>`).join('')}</ul>` + say('每天早上一篇，約六分鐘，可聽可讀')],
};

const css = `*{box-sizing:border-box;margin:0;padding:0}ul,ol{list-style:none}body{width:var(--w);height:var(--h);background:#0b0b0d;color:#f5f5f7;font:500 34px/1.5 "Noto Sans TC","Microsoft JhengHei UI",sans-serif;font-variant-numeric:tabular-nums}
main{display:grid;width:100%;height:100%;padding:72px}.brand{color:#a9a9b2;font-size:30px}h1{font-size:92px;line-height:1.22;font-weight:800;word-break:keep-all}.foot{display:flex;justify-content:space-between;color:#a9a9b2;font-size:30px}.foot b{color:#f5f5f7;font-weight:600}
.say{color:#e3b93c;font-size:40px;font-weight:700;text-wrap:balance}.show{display:grid;gap:44px;align-content:center;min-width:0}
.post main{grid-template-rows:auto auto 1fr auto;gap:28px}
.rows{display:grid;gap:26px}.rows li{display:grid;grid-template-columns:72px 1fr;gap:0 28px;align-items:center;padding:30px 34px;border:2px solid #34343b;border-radius:24px}.rows i{grid-row:1/3;width:64px;height:64px;border:5px solid #e3b93c;border-radius:16px}.rows b{font-size:46px;line-height:1.3}.rows span,.cells span{color:#a9a9b2;font-size:32px}
.cells{display:grid;grid-template-columns:1fr 1fr;gap:24px}.cells li{display:grid;padding:30px 34px;border:2px solid #34343b;border-radius:24px}.cells b{font-size:48px;line-height:1.35}
.cells li[data-best]{border-color:#e3b93c}
.scale{display:grid;gap:16px}.scale li{display:flex;justify-content:space-between;align-items:baseline;padding:22px 34px;border-radius:20px;background:#1b1b20;font-size:44px}.scale li[data-step="2"]{background:#4a3c10}.scale li[data-step="3"]{background:#7d2a1b}.scale li[data-step="4"]{background:#b3261e}.scale span{font-size:40px}
.chips{display:flex;flex-wrap:wrap;gap:22px}.chips li{padding:18px 36px;border:2px solid #55555f;border-radius:999px;font-size:42px}.chips li:first-child{background:#f5f5f7;border-color:#f5f5f7;color:#0b0b0d;font-weight:700}
table{width:100%;border-collapse:collapse}th,td{padding:26px 6px;border-bottom:2px solid #34343b;font-size:50px;text-align:left;font-weight:500}td{text-align:right;font-weight:700}tr:first-child :is(th,td){color:#e3b93c}.big :is(th,td){font-size:76px;font-weight:800}
.phone{justify-self:center;height:700px;aspect-ratio:9/16;border:6px solid #3d3d45;border-radius:44px;overflow:hidden}.phone img{display:block;width:100%;height:100%;object-fit:cover}
.film{--tile:300px;position:relative;justify-self:center}.film i{position:absolute;left:50%;top:50%;width:132px;height:132px;border:8px solid #0b0b0d;border-radius:50%;background:#fff;transform:translate(-50%,-50%)}.film i::before{content:'';position:absolute;left:55%;top:50%;border:solid transparent;border-width:27px 0 27px 44px;border-left-color:#0b0b0d;transform:translate(-50%,-50%)}${siteTilesCss}
.faces{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;text-align:center}.faces li{display:grid;justify-items:center;gap:6px}.faces img{width:250px;height:250px;margin-bottom:16px;border-radius:50%;object-fit:cover}.faces b{font-size:44px}.faces span{color:#a9a9b2;font-size:32px}
.card main{grid-template:auto 1fr auto/1.02fr 1fr;gap:20px 60px;padding:56px 60px;font-size:24px}.card h1{align-self:center;font-size:70px}.card .show{grid-area:1/2/4/3;gap:26px}.card .brand,.card .foot{font-size:24px}.card .foot span{display:none}.card .say{font-size:27px}
.card .rows{gap:14px}.card .rows li{grid-template-columns:46px 1fr;gap:0 18px;padding:18px 22px;border-radius:18px}.card .rows i{width:42px;height:42px;border-width:4px;border-radius:11px}.card .rows b{font-size:30px}.card :is(.rows,.cells) span{font-size:21px}
.card .cells{gap:14px}.card .cells li{padding:16px 20px;border-radius:16px}.card .cells b{font-size:30px}.card .scale{gap:10px}.card .scale li{padding:12px 22px;border-radius:14px;font-size:29px}.card .scale span{font-size:26px}
.card .chips{gap:13px}.card .chips li{padding:9px 20px;font-size:25px}.card :is(th,td){padding:13px 4px;font-size:33px}.card .big :is(th,td){font-size:50px}.card .phone{height:420px;border-width:4px;border-radius:26px}
.card .film{--tile:190px}.card .film i{width:86px;height:86px;border-width:6px}.card .film i::before{border-width:17px 0 17px 28px}
.card .faces{gap:14px}.card .faces img{width:140px;height:140px;margin-bottom:8px}.card .faces b{font-size:26px}.card .faces span{font-size:20px}`;

const page = (id, post) => { const [title, show] = VISUALS[id]; return `<!doctype html><html lang="zh-Hant"><head><meta charset="utf-8"><style>:root{--w:${post ? 1080 : 1200}px;--h:${post ? 1350 : 630}px}${css}</style></head>
<body class="${post ? 'post' : 'card'}"><main><p class="brand">TY 市場研究室</p><h1>${title}</h1><div class="show">${show}</div><p class="foot"><b>tymultiverse.cc/tools/${id}</b><span>免費，不用登入</span></p></main></body></html>`; };

const wanted = process.argv[2]?.split(',') ?? Object.keys(VISUALS);
const browser = await puppeteer.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
let wrong = 0;
await Promise.all(wanted.flatMap(id => [true, false].map(async post => {
  const tab = await browser.newPage();
  await tab.setViewport(post ? { width: 1080, height: 1350 } : { width: 1200, height: 630 });
  await tab.setContent(page(id, post), { waitUntil: 'load' });
  await tab.evaluate(() => document.fonts.ready);
  // Nothing may touch the edge or another part.
  const over = await tab.evaluate(() => { const main = document.querySelector('main'), show = document.querySelector('.show'), title = document.querySelector('h1').getBoundingClientRect(), box = show.getBoundingClientRect();
    return main.scrollHeight > main.clientHeight + 1 || main.scrollWidth > main.clientWidth + 1 || show.scrollHeight > show.clientHeight + 1 || show.scrollWidth > show.clientWidth + 1 || (title.right > box.left + 1 && title.bottom > box.top + 1); });
  if (over) { wrong++; console.log(`${id} ${post ? 'post' : 'card'}: does not fit`); }
  await tab.screenshot({ path: `public/assets/tools/${id}${post ? '-post' : ''}.png` });
  await tab.close();
})));
await browser.close();
console.log(`${wanted.length * 2} pictures, ${wrong} do not fit`);
process.exitCode = wrong ? 1 : 0;
