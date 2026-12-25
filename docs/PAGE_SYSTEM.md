# 頁面系統：每一頁同一套流程

## 中心主旨

**先看證據，再自己決定。** 網站不替訪客下結論，只負責把證據排好順序。每一頁都要回答三件事：

1. **我在哪裡**：標題區寫出所屬分類；研究路線上的頁面多一個「3 / 5」。
2. **這一頁回答什麼**：標題下面只有一句話。
3. **接下來去哪裡**：頁尾上方固定一個「下一步」和整條研究路線。

```mermaid
flowchart LR
  subgraph 研究路線
    Home[今天] --> Reports[報告] --> Macro[總體] --> Stocks[個股] --> Assets[我的資產]
    Assets --> Home
  end
  Macro -. 指標看不懂 .-> Learn[學習中心]
  Learn --> Lesson[一堂課：看懂 → 對照今天的數字 → 考自己]
  Lesson -->|下一課| Lesson
  Lesson -. 對照 .-> Macro
```

## 怎麼運作

```mermaid
flowchart TD
  List[stations.ts：全部頁面的名稱、問句、下一步] --> Layout[BaseLayout]
  Page[頁面檔案：只寫內容] --> Layout
  Layout --> Head[PageHead：分類、標題、一句話、按鈕]
  Layout --> Next[PageNext：下一步、研究路線]
  List --> Test{推送時 pageSystem.test.ts}
  Test -->|頁面沒登記、自己寫 h1、缺英文| Stop[不部署]
  Test -->|通過| Live[正式站]
  Live --> Daily{每天 07:37 page-check}
  Daily -->|標題大小或左緣不同、沒有下一步、左右捲動、連結失效| Mail[GitHub 寄信]
```

- 新增頁面：在 `src/scripts/site/stations.ts` 加一筆，並補英文到 `literalEn.json`。頁面不寫 `<h1>`，也不設標題樣式。
- 一頁顯示很多筆中的一筆（文章、課程、一次跑步）：把 `heading={{ title, lead, where }}` 傳給 `BaseLayout`。
- 標題旁的按鈕放進 `slot="page-actions"`，樣式用 `.page-action`；主要按鈕加 `.is-main`，一頁一個。
- 標題大小只有 `--page-title`，左右邊距只有 `--page-side`（頁尾也用這個）。
- 例外：首頁自己畫開頭，但用同一個標題大小；`/about` 的姓名是履歷列印的標題；`/palais` 工作台沒有下一步；`/tools/<服務>` 是給社群連結的獨立頁，沒有選單和路線。

## 系統總覽（/palais）

`src/scripts/palais/systems.ts` 有兩份清單：

- `SYSTEMS`：已經是系統的。條件是「有一份清單，而且少了什麼會自己被抓到」。數字直接從各自的清單算出；每日精讀和資料卡另外讀公開 API 的最新日期，超過三天沒有新的就標色。
- `NEXT`：接下來適合系統化的，最有用的在前面。數字放在 `src/storages/systemDebt.json`，由 `tests/site/systemDebt.test.ts` 量測。**這些數字只能變小**：新增一種字級、圓角、轉圈、按鈕樣式或日期寫法會讓測試失敗；整理之後把數字改小。

`/palais` 的 HTML 任何人都讀得到，所以總覽只寫名稱、數量和檢查時間，不寫檔名、位址或內部代號。

## 日期與時間

給人看的日期與時間只用 `src/scripts/format/dates.ts`，一律台北時間、24 小時制，不是今年才寫年份；來源沒寫時區的時間當成台北時間。資料表裡的 `2026-12-25`（資料日、統計期）維持原樣；交易所當地時間要寫明「美東」。

```mermaid
flowchart LR
    V[時間或日期] --> D{要做什麼}
    D -->|比較、當資料| A[taipeiDay<br/>2026-12-25]
    D -->|只有日期| B[dayText<br/>12/25・Dec 25]
    D -->|日期加時間| C[momentText<br/>12/25 15:06・Dec 25, 15:06]
    D -->|只有時間| E[clockText<br/>15:06]
    D -->|標題、之後才會看| F[longDayText・longMomentText<br/>2026年12月25日]
```

窄欄圖表的刻度才用 `tickText`（12/5）。其他檔案自己排日期格式，或把 `2026-12-05` 切開再拼，`tests/format/dates.test.ts` 會失敗。測試裡寫死日期的檔案要 `import '../format/today'`，不然過完年會多出年份而擋住部署；用 `TEST_DATE=2027-06-01` 跑一次全部測試就看得出來。語言預設跟著頁面；腳本寫出來的日期在切換語言時要重畫。

## 開發方法

1. 先量再改：在 1440px 和 390px 打開正式站 21 頁。標題有 7 種大小、7 個左緣，報告、總體、個股沒有看得見的標題，學習中心有 3 個連結已經失效。
2. 先寫 `tests/site/pageSystem.test.ts`、`tests/learn/lessons.test.ts`、`tests/palais/systems.test.ts`，再把各頁自己的標題刪掉，改由 `BaseLayout` 產生。
3. `scripts/page-check.mjs` 對舊的正式站報出 61 個問題，對新版 0 個，確認檢查有效。
4. 履歷列印在改動前後各存一次 PDF：中文 3 頁、英文 4 頁，內文逐字相同。
5. 指令：`node node_modules/vitest/vitest.mjs run tests/site tests/learn tests/palais`；`node scripts/page-check.mjs <網址>`（約 30 秒）。
6. 沒有新增權限、金鑰或後端 API。完成的課程只存在瀏覽器的 `learnDone`，隱私權頁已說明。
