# 首頁版面：分區（zone）結構

首頁的每一塊內容都放在一個有標籤的分區（`.home-zone`）裡：上方是小標題加一條線，裡面是原本的卡片。新增內容時先決定它屬於哪個分區，沒有合適的才新增分區。

```mermaid
flowchart TD
    H["Hero：標題、說明、搜尋框、資料庫數字、次要連結"] --> R["研究主題排行"]
    R --> M["市場總覽 #market-overview"]
    M --> Z4["1 分區：研究報告<br/>報告種類（側欄）｜搜尋與報告列表"]
    M --> Z1["2 分區：總體經濟（由上而下：先環境）<br/>#macro-dashboard"]
    M --> Z2["3 分區：股票"]
    Z2 --> S1["持股清單（側欄）｜個股圖表與研究"]
    M --> Z3["4 分區：帳戶（登入後才顯示）<br/>資產總覽、配置圖、每日資產"]
    M --> Z6["5 分區：其他資訊<br/>用量 Usage、持股籌碼摘要"]
    M --> B["分區：每日精讀與公司事件 #zone-briefing<br/>當天主播精讀（頭像與名稱依星期）｜近期公司事件"]
    B --> I["產品介紹 / 定價 / 報酬圖"]
    H -.-> Z5["分區：產品運作（AI Token 使用紀錄）"]
```

- **總體經濟分區在股票之前（2026-11-10）。** 使用者是由上而下投資：先看總經環境，再看個股。11-10 早上曾被排到帳戶之後，已移回；順序由 `tests/home/zones.test.ts` 鎖住。
- **Hero 搜尋框每打一字就篩選報告列表**（輸入事件寫入報告區的搜尋欄，不捲動頁面）；按 Enter／搜尋才捲到報告區。除了標題與主張，也會查報告全文（停頓 250ms 後問伺服器，命中的卡片顯示「全文 p.N」摘錄）；流程圖與規則見 `maya-sawa/docs/REPORT_FULLTEXT_SEARCH.md`。
- **每日精讀卡片的主播名稱依該篇 `day` 的星期決定**（`dailyPresenterName`，對照 maya-sawa `market-presenters.json`；雙人日由 Uiobbeci 朗讀，與語音開場一致），不再寫死 Maya。

- **導覽列以報告為首（2026-11-10）：報告、總體、個股各有一頁**（`/reports/`、`/macro/`、`/stocks/`）。三頁都是 `index.astro` 加上 `view` 屬性：同一份標記與腳本，用 CSS（`.home-page[data-view=...]`）只顯示該分區，隱藏的分區不會觸發延遲載入。首頁維持完整儀表板。要改某一區的內容，改 `index.astro` 一處即可。
- **導覽列搜尋（Ctrl/⌘+K）**：`SiteSearch.astro` + `scripts/search/sitePalette.ts`。輸入時篩選頁面連結並查報告全文；點結果開 `/reports/?q=…`，報告頁會自動套用同一組字。首頁 Hero 的搜尋框已在 2026-11-10 移除，避免與導覽列搜尋重複。
- **頁尾**：品牌、產品、關於、開發者、追蹤五欄（只放已存在的頁面），加每日精讀 Email 訂閱表單。訂閱流程見 `maya-sawa/docs/BRIEF_SUBSCRIPTIONS.md`。

## 規則

- **兩個側欄同款同寬。** 持股清單（`#market-watchlist`）與「報告種類」都用 `.market-side-panel`，寬度都是 `--side-panel-w`（`clamp(15rem, 20vw, 18rem)`）；手機版改為橫向捲動的膠囊。
- **產業篩選共用。** 持股側欄的產業按鈕與報告種類互相連動（`market/holdingsFilter.ts`）。
- **Custom instruments 的「編輯」只給登入的擁有者**：`canEditCustomSelection`，以擁有者專用的 `candidates` 端點確認；公開的清單端點回 200 不代表有編輯權。
- **用量與持股籌碼摘要放在「其他資訊」分區，位於研究報告之後。**
- **AI Token 使用紀錄**沿用網站的灰階語言（變數 `--gray-*`），只有各家模型的系列色保留語意色。
- **Hero 只放標題、說明、搜尋框、資料庫數字與次要連結（2026-11-10）。** 搜尋框是主動作，送出後寫入報告區既有的搜尋欄並捲到報告區。原因與指標見 [NORTH_STAR.md](NORTH_STAR.md)。
- **研究報告排在市場總覽的第一區**，其後是股票、帳戶、總體經濟、其他資訊。
- **每日精讀與近期公司事件**在 `#zone-briefing`。Podcast 已移到導覽列左側（1.9，見 [PODCAST_PLAYER.md](PODCAST_PLAYER.md)）。
- **公司事件在手機上一則一塊**（代號與日期同列，事件與說明各一列），不用四欄表格，文字不會被擠成直排。沒登入只列前三大持股的事件，表格下方寫出還有幾則（規則見 [MY_ASSETS.md](MY_ASSETS.md)）。
- **規則與算法說明預設收合**：用 `<details class="ui-rule">`，標題一句話說完。
- **總經主題不列技術面**：沒有對應的個股。其他主題的技術面讀 maya-sawa 存好的日線（`/market/dashboard/bars`），報告裡的純英文代號視為美股。
- **數字列與主題排行只由伺服器資料輸出**（`getReportStats`）；取不到資料時不輸出，不寫死任何數字。
- **「上傳報告」連結標 `data-report-owner-only`**，與上傳表單同一條規則，只有擁有者登入後顯示。

## 股票分區的左右關係（2026-12-23）

左邊選分類，右邊就顯示該分類的標的看板（代號、名稱、價格、漲跌）；點一張卡在原位開圖表，再點分類回到看板。
手機版不顯示看板，圖表照舊展開在該列下面。看板只是鏡射左側清單的列（`market/categoryBoard.ts`），價格來源只有一個。

```mermaid
flowchart LR
    F[分類按鈕] --> L[左側清單只留該分類]
    L --> B[右側看板]
    B -->|點卡片＝點該列| C[圖表]
    C -->|再點分類| B
```

## 開發方法

1. 先用深度計數腳本確認 `index.astro` 的標籤層級（這個頁面有 500 多行巢狀標記，直接搬區塊很容易錯位），依行號搬移並對每個錨點先驗證再改。
2. 用結構測試鎖住版面意圖：`tests/home/zones.test.ts`（分區存在與順序、帳戶分區登入才顯示、Hero 只有標題與搜尋、事件與播放器在每日精讀分區、兩個側欄同類別與同寬）、`tests/market/watchlistBoundary.test.ts`（sticky 側欄不蓋住後面的區塊）。
3. 先改版面、再改樣式；樣式集中在 `src/styles/index.css` 檔尾的區塊，舊的重複規則一併移除，避免兩套寬度。
4. 部署後在實站用 1100px 以上與手機寬度各看一次（尚待驗證）。

## Benchmark 是研究報告的骨幹（2026-11-10）

研究報告區先放「台灣半導體 Benchmark」，再放報告清單：先定出供應鏈每一環的代表公司，再依這些公司與環節找報告來讀。兩段的說明文字都寫明這層關係。

供應鏈圖由 `src/scripts/market/benchmarkChain.ts` 的 `supplyChainDiagram()` 產生，公司清單來自 `/market/benchmark`（不寫死）。排版是每個環節一列、環節由上往下：

```mermaid
flowchart TB
  subgraph s0["材料與矽晶圓"]
    direction LR
    a["公司 A"] --> b["公司 B"]
  end
  subgraph s1["晶圓製造與廠務"]
    direction LR
    c["公司 C"] --> d["公司 D"]
  end
  s0 --> s1
```

開發方法：同一環節內的公司用箭頭依序相連、排成一列；跨環節的箭頭只連環節（subgraph）。若節點直接連到別的 subgraph，Mermaid 會忽略該 subgraph 自己的 `direction`，整張圖又會擠成一長條。

## 主選單（2026-11-10）

順序為 Reports、Macro、Stocks、Blog、About、API、Learn。沒有 Home：品牌字樣本身連回首頁。`/work/` 的英文標籤是 Blog。桌面版 nav 格線為 `minmax(max-content, 1fr) auto minmax(max-content, 1fr)`，兩側不會被擠到中間連結底下；社群圖示 80em 以上才顯示且不換行，50em–80em 之間隱藏頁名與搜尋鈕文字。

## 研究路線與 Benchmark 版本（2026-11-10）

Benchmark 區塊開頭寫明研究路線三步：Benchmark（建立產業基準）→ 總體（判斷循環階段，連到 `/macro/`）→ 個體（用 Benchmark 定下的指引與景氣位置檢查預計買進的公司，連到 `/stocks/`）。

名單有版本，資料來自 maya-sawa `GET /market/benchmark/versions`（定義與換版方法見 maya-sawa `docs/TW_SEMICONDUCTOR_BENCHMARK.md`）。頁面顯示目前版號、名稱與理由，「先前版本」可展開。圖由 `lineupDiagram()` 依版本的分層與流向產生：每層一列；第三版起每個環節只有龍頭一家（Benchmark 只用來定調指引與景氣，不是買進標的），環節之間不連線；列與列之間是帶說明的箭頭。兩列之間若沒有流向，補一條隱形連結讓它們仍然上下排列。版本資料取不到時退回 `supplyChainDiagram()`。

版本定義帶有 `links` 時（第三版起），`lineupDiagram()` 改畫公司關係圖：由左到右，每個節點是「環節＋公司」，箭頭上寫一家公司交給另一家什麼（投片、矽晶圓、機台、晶圓送封測），`terminals` 是終端產品這類非公司終點。沒有 `links` 的舊版本仍用分層畫法。

## 2026-11-11 每日精讀顯示閱讀版

首頁「主播每日精讀」原本把朗讀稿（只有逗號與句號、沒有分段）整塊放進一個段落，很難讀。現在 `dailyReadingBlocks`（`src/scripts/home/dailyReading.ts`）優先用 API 的 `reading` 閱讀版：空行分段、單獨一行的 `## 小標` 變成小標題；舊稿沒有閱讀版時，把朗讀稿每三句切成一段。語音仍只用 `content`。兩版的來源、檢查與流程圖見 maya-sawa `docs/DAILY_MAYA_BRIEF.md`「朗讀稿與閱讀版分開」。

開發方法：先在 `tests/home/dailyReading.test.ts` 寫閱讀版切塊、舊稿切段（切完接回去等於原文）與首頁接線三個測試，確認紅再實作；文字一律用 `textContent` 放進節點，不解析 HTML。測試：`node node_modules/vitest/vitest.mjs run tests/home/dailyReading.test.ts`。

## 先看結論的首頁與子頁（2026-12-23）

原本首頁長約 19,000 像素，報告、總體、個股三頁的內容又整份重複放在首頁。現在首屏只回答「這是什麼、今天要看什麼、去哪裡」，其餘收成一列，內容都保留。

```mermaid
flowchart TD
    A[標題與搜尋] --> B[今日訊號：一行結論，依據收合]
    B --> C[每日精讀前段與公司事件]
    C --> D[探索功能]
    D --> E[研究主題排行]
    E --> F[報告／總體／股票／其他：各一列，可展開或開完整頁面]
    F --> G[創辦人活力指數]
    G --> H[關於這個產品：收合]
```

- 收合用原生 `<details class="home-fold">`；同一份 `index.astro` 在 `/reports/`、`/macro/`、`/stocks/` 會自動展開。
- 頁內連結、研究主題或搜尋要跳進收合區時，`src/scripts/home/fold.ts` 先展開再捲動。
- 報告頁一次列 12 份，有主張可讀的先列；子頁不再「卡片包卡片包卡片」。
- 總體頁先看「收斂」結論，六條邏輯鏈各收成一列並顯示順風／中性／逆風數量。

開發方法：先用無頭瀏覽器量每個區塊高度找出太長的來源，再改；順序與收合由 `tests/home/homeFold.test.ts`、`tests/home/zones.test.ts`、`tests/market/macroChainNavigation.test.ts` 鎖住；完成前跑 `node scripts/ui-audit.mjs`。

## 活力指數的模組與研究員介紹卡（2026-12-25）

「創辦人活力指數」原本在電腦上長約 4,500 像素、手機約 6,400 像素。現在地圖、本週進度、連續紀錄月曆照常顯示，其他七塊各是一個模組，預設收成一列，列上寫出最重要的一個數字；`/vitality` 用同一套。

```mermaid
flowchart TD
    S[GET /health-data/summary] --> R[healthRecord.ts：算出每塊的內容]
    R --> O[直接顯示：本週進度、連續紀錄月曆]
    R --> M[healthModules.ts：標題＋一個數字，預設收起]
    M --> X[每月距離・最近的跑步・完賽預測・本週跑步訓練・個人紀錄・連續紀錄・日常活動]
    C[每日精讀的 cast] --> F[researcherCards.ts：研究員頭像]
    T[researchers.json，與關於頁共用] --> F
    F -->|滑過、點一下或鍵盤| K[簡短介紹＋看更多] --> A["/about/#researcher-代號"]
```

- 新增一塊資料時用 `drawModule({ id, title, figure, caption, content })`，`figure` 一定要給一個看列就懂的數字。
- 訪客打開的模組，在換一次跑步或切換語言重畫後仍然開著。
- 介紹卡一次只開一張；移開滑鼠、按 Esc 或點別處就關。

開發方法：先用無頭瀏覽器量區塊高度，再寫 `tests/home/healthModules.test.ts` 與 `tests/home/researcherCards.test.ts`，確認紅再實作。
