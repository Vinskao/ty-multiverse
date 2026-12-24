# /palais 職缺與投遞

```mermaid
flowchart LR
    Panel["職缺清單與審核"] -->|Bearer token| Astro["/api/market/linkedin-jobs"]
    Astro -->|"GET 清單 / POST 核准或撤銷"| Maya["Maya Sawa"]
    Records["投遞紀錄與分析"] -->|"GET ?view=applications"| Astro
    Ledger["私有投遞總帳"] -->|"更新時同步"| Maya
```

## 開發方法

1. 2026-11-19 先固定職缺面板在社群數據下方的測試。Maya Sawa 負責驗證管理者權限及保存狀態。介面處理逾時、資料載入、儲存和重新整理。
2. 讓待審核職缺可以核准、已核准職缺在被排程領取前可以撤銷。儲存後重新抓清單，避免畫面保留失效的狀態。
3. 使用既有中英文切換與顏色變數。用 `node node_modules/vitest/vitest.mjs run tests/palais tests/lang` 測位置及英文字串。

4. 2026-12-24 投遞改由 Muse 處理，面板加上投遞紀錄：各管道投遞與回覆數、有沒有留推薦信、等超過 14 天的、每一筆。畫面只用 `textContent` 顯示公司與職稱（`tests/palais/applications.test.ts`）。

5. 2026-12-24 標題由「LinkedIn 職缺」改為「職缺與投遞」：投遞管道有 104、Cake、獵頭、LinkedIn 與各公司徵才網站。LinkedIn 只是其中一種待審核通知，沒有通知時收起。Workday 等收件系統合併為「公司徵才網站」（`bySource`）。

收信與投遞狀態機文件位於 Maya Sawa 的 `docs/LINKEDIN_JOBS.md`。
