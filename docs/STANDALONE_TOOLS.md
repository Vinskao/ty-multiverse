# 獨立入口（`/tools/*`）

2026-12-24 使用者指示：把個別服務拆成獨立入口，從 Threads 點進來就只看到那一個服務；免登入；不影響既有網站；AdSense 廣告只放在這些入口；以後每一個服務都用同一套系統推廣。

## 有哪些

| 入口 | 服務 | 資料 |
|---|---|---|
| `/tools/intro` | 一分鐘看懂 TY 市場研究室（介紹影片，含逐段文字，按時間可跳播；[INTRO_VIDEO.md](INTRO_VIDEO.md)） | 影片檔與 `src/storages/introFilm.json` |
| `/tools/bottom` | 空頭見底了沒 | 與站內「見底訊號」同一份 |
| `/tools/trend` | 台股現在偏多還是偏空 | 與站內「台股多空」同一份 |
| `/tools/fear` | VIX 到底多少才可怕 | `/api/tools/fear`（行情資料庫） |
| `/tools/inflation` | 通膨正在擴散嗎：美國個人消費支出約兩百個項目裡，一年漲 3% 以上的佔多少，以及核心服務、居住和每個項目的漲幅 | maya-sawa `GET /market/dashboard/inflation-breadth`（算法在 maya-sawa `docs/INFLATION_BREADTH.md`），來源每月更新一次 |
| `/tools/ranking` | 追蹤清單的公司不分產業排在一起：長線價值與現在 CP 值；點公司就並排比較。登入後多列出不在清單上的持股 | maya-sawa `GET /market/dashboard/ranking`（算法在 maya-sawa `docs/COMPANY_RANKING.md`），每天 08:50 更新 |
| `/tools/peers`、`/tools/peers/<組別>` | 同一個產業誰比較強；每個產業有自己的網址、預覽圖與分享按鈕（[SHARING.md](SHARING.md)） | 與站內「同業比較」同一份 |
| `/tools/cards`、`/tools/cards/<種類>/<期別>` | 一張表講一件事：爆大量、強勢股、央行利率、雲端資本支出等 19 種，每一期是不再改的快照（[SHARING.md](SHARING.md)） | maya-sawa 資料卡 |
| `/tools/race` | 你的全馬能跑多快 | 只在瀏覽器計算 |
| `/tools/run-video` | 把跑步路線變成 3D 影片 | 檔案只在瀏覽器讀取 |
| `/tools/reading`、`/tools/reading/<日期>` | 今天市場在怕什麼（每日精讀），用研討會的樣子呈現：當天的講者、議程、錄音、文字 | maya-sawa `/market/invitations` |

`/tools/` 是總覽，`noindex`。用路徑而不用不同的 port：很多公司與手機網路擋非標準 port，而且路徑共用同一個網域的 AdSense 核准與 `ads.txt`。

還可以拆的：總經傳導圖、半導體供應鏈圖、研究報告搜尋。

## 架構

```mermaid
flowchart LR
  C[catalog.ts<br/>名稱、說明、來源] --> L[ToolLayout<br/>一頁一個服務]
  L --> S[start.ts<br/>各服務原本的程式]
  S --> D[(既有的公開 API)]
  P[promos.ts<br/>每個服務三個以上角度] --> J[/api/tools/promos.json/]
  I[scripts/tool-pictures.mjs] --> G[assets/tools 圖片]
  J & G --> M[maya-sawa 推廣系統<br/>每天一篇]
  M -->|utm_source、utm_campaign| L
  L -->|tool_open、tool_use| V[(匿名統計)]
  V --> B[Palais 推廣表]
  L --> A[ToolAd<br/>核准後才有廣告]
```

- 版面沒有網站選單、聊天視窗、跑馬燈、登入、Monetag。頁尾有「看完整網站」。
- 跑步影片的範例固定用一次登山（影片已公開），不用最近一次跑步：來這頁的是陌生人，而平常的路線常從家附近出發。
- 畫面與計算重用站內原本的程式，所以站內改了，入口跟著改。
- 統計：`tool_open` 的對象是「服務:來源[:哪一篇]」，來源只收固定的幾個名稱（`source.ts`），不收網址。使用者關掉統計就不送。

> 一張一張的資料卡是服務 `cards`（2026-12-25），用法見 [SHARING.md](SHARING.md) 的「資料卡」。

## 每日精讀分享會

2026-12-25 使用者指示：每天的精讀由一到三位研究員各講自己的領域，包裝成研討會邀請函。

- **只放當天的講者，不放創辦人。** 照片只到胸口，而且用商務穿搭那一張（`public/assets/speaker-*.webp`，由 maya-sawa `scripts/speaker_portraits.py` 裁切）。
- 議程上的時間可以按，從那一段開始聽；播放時標出目前這一段。時間來自錄音本身，不是估計。
- LINE 與貼文的邀請函連到 `/tools/reading/<日期>`。沒有那一天時轉到最新一場。單日頁和其他每日精讀一樣 `noindex`。
- 分享預覽圖是同一張邀請函：`/api/share-image/invitation/<日期>.png`。
- 元件是 `src/components/tools/Seminar.astro`，文字在 `src/scripts/tools/seminar.ts`。邀請函怎麼產生、LINE 一個月發幾次，看 maya-sawa `docs/INVITATIONS.md`。

## 新增一個服務

1. `src/scripts/tools/catalog.ts` 加一筆（中英文標題、說明、資料來源）。
2. `src/pages/tools/<id>.astro` 用 `ToolLayout`，`start.ts` 接上既有程式。
3. `src/scripts/tools/promos.ts` 寫至少三個角度，並在 `scripts/tool-pictures.mjs` 加圖，執行 `node scripts/tool-pictures.mjs`。
4. 跑 `tests/tools`。漏了說明、圖片、角度或英文，測試會擋。
5. 部署後推廣系統會自己讀到新服務，並**公開發文**。使用者還沒看過貼文文字時，先把 id 放進 `promos.ts` 的 `WAITING`，同意後才拿掉。

## `/tools/ranking`：長線價值與現在 CP 值（2026-12-29）

```mermaid
flowchart LR
  M[maya-sawa 每天 08:50 算好<br/>GET /market/dashboard/ranking] --> S[伺服器快照 5 分鐘<br/>services/server/ranking.ts]
  S --> H[rankingHtml 畫好整頁＋資料] --> B[瀏覽器 initRanking<br/>排序、篩選、比較]
  B -->|有登入才再問一次| A[/api/market/dashboard/ranking/] --> M
  A -->|多出持股| B
```

- 伺服器和瀏覽器用同一個 `rankingHtml`，所以沒有 JavaScript 也看得到排行。
- 點排行或圖上的點就加入比較，最多四家；圖上的號碼和比較表相同。先試過在圖上寫公司名，靠近角落和英文長名字會互相蓋住，所以改成號碼。
- 開發方法：先用真實回應架一個假的後端（`MAYA_SAWA_INTERNAL_URL` 指過去），看過 1440、390、中英文、深淺色和登入後，才寫測試固定下來。算法和欄位在 maya-sawa `docs/COMPANY_RANKING.md`；多一項數字時，兩邊的名稱都要加。

## `/tools/inflation`：通膨擴散（2027-01-01）

```mermaid
flowchart LR
  B[美國經濟分析局<br/>每月的細項檔] --> M[maya-sawa 算佔比<br/>inflation_breadth.py]
  M --> A[GET /market/dashboard/inflation-breadth] --> S[伺服器快照 1 小時<br/>services/server/inflation.ts]
  S --> H[inflationHtml 畫好整頁＋資料] --> V[瀏覽器 initInflation<br/>換期間、逐月讀數字]
```

- 方向只看「項目佔比」和三個月前的差：多 3 個百分點以上是擴散，少 3 個百分點以上是收斂，其他是沒有明顯方向。
- 平常水準用 2015 到 2019 年的平均，避開疫情。
- 項目中文名在 `src/storages/pceNames.json`，鍵是經濟分析局的英文名。對方改名或新增項目時，中文頁會先顯示英文，補一行就好。
- 市場上常引用的「幾成項目漲超過 3%」多半是達拉斯聯準銀行的 177 項清單；我們是 BEA 最細的項目，數字會接近但不會相同。
- 開發方法：頁面只在 `/tools/inflation` 新增，總經頁只多一行連結。先寫讀法的測試（剛好 3 個百分點、剛好 3%、缺上個月的項目），再接真實資料看 1440 和 500 寬、中英文、深淺色。

## 開發方法

1. 先寫 `tests/tools/entries.test.ts`：每個服務都要有頁面、兩種語言的說明、兩張圖、三個角度，而且頁面不能載入網站選單、聊天、登入或 Monetag。
2. 貼文不寫當天的數字（貼文會留著，數字會過期），只寫不會變的事實；每一句都要能在該頁查到。
3. 圖片由程式用真實畫面產生，並檢查文字沒有超出或在詞中間斷行。
4. 手機 390px 與桌機 1440px、深淺色、中英文截圖看過，再跑 `scripts/ui-audit.mjs`。
