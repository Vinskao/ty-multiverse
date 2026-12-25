# Palais 各系統與資料來源

/palais 底下的頁面共用三樣東西：角色名單、角色檔案清單、批次戰力。新增頁面時先用這三個，不要自己逐一詢問圖片主機或逐人查戰力。

```mermaid
flowchart LR
    I[(圖片主機)] -->|伺服器 HEAD，30 分鐘一次| M["/api/people/media<br/>有哪些圖片與影片"]
    P[(people)] --> N[characterService：全部角色一次取得]
    P --> D["damageService.getDamageForAll<br/>POST /people/batchDamageWithWeapon"]
    M --> L[Levels 力表與角色牆]
    M --> F[Fight]
    M --> A[Dance]
    M --> R[Party]
    N --> L & F & R & G[Group]
    D --> L & F & G
    I -->|thumbs/*.webp 約 20 KB| L & F & G
    I -->|原圖 2–3 MB：只在放大、合成、下載時| R & G
```

| 系統 | 頁面 | 邏輯 | 重點 |
|---|---|---|---|
| Levels | `/palais/levels` | `scripts/palais/levels.ts`、`wall.ts` | 存檔只送姓名與三項能力，其他欄位不送 |
| Fight | `/palais/fight` | `scripts/palais/fight.ts` | 武器一次讀完，依擁有者分組 |
| Dance | `/palais/dance` | `scripts/palais/dance.ts` | 只播放畫面上看得到的卡片 |
| Party | `/palais/party` | `scripts/party.ts` | 舞台與合併預覽的選擇互不影響；每次進頁都從空的開始 |
| Group | `/palais/group` | 頁面內 | 卡片用縮圖；下載與菜籃合成自己抓原圖 |
| Live | `/palais/live` | 頁面內、`scripts/palais/mergeVideos.ts` | 把影片合併後下載；上傳帶登入憑證，未登入後端會拒絕 |
| 本機檔案轉換 | `/palais` | `scripts/palais/fileTools.ts` | 圖片與文字檔互轉，全程在瀏覽器，不上傳 |
| 投遞紀錄 | `/palais` | `scripts/palais/applications.ts` | 見 `LINKEDIN_JOBS.md` |

## 排程總表

清單、判斷和證據都在 maya-sawa（`docs/SCHEDULE_BOARD.md`），這裡只負責顯示：`SchedulePanel.astro`、`scripts/palais/scheduleBoard.ts`。

```mermaid
flowchart LR
    P[SchedulePanel<br/>有登入才顯示] -->|登入憑證| A["/api/market/schedules"] --> B[maya-sawa<br/>確認是站主]
    B -->|401、403| H[整塊收起]
    B -->|清單與狀態| R[沒跑好的在最前面<br/>其他依地方收合]
```

- 頁面 HTML 裡沒有任何排程名稱，因為 `/palais` 的 HTML 任何人都讀得到。
- 這個倉庫新增 GitHub 排程時，先在 maya-sawa 的清單加一列，再改 `tests/palais/scheduleBoard.test.ts`，否則測試失敗。

## 開發方法

- **啟動用 `mountOnPage(選擇器, (root, signal) => …)`**（`scripts/palais/mount.ts`）。網站換頁不會重新載入，`DOMContentLoaded` 與 `window.onload` 不會再觸發；2026-12-24 之前從 /palais 點進 Levels、Fight 會是空白就是這個原因。所有監聽與計時器都掛在 `signal` 上，離開頁面會自動停。
- `.astro` 只放版面；邏輯放 `scripts/palais/*.ts`，外部依賴用參數傳入，才能測。
- 角色檔案清單由伺服器建立並共用。圖片主機沒有目錄功能，以前每個瀏覽器都要自己送出數百個請求。新增或換圖後，頁面上的重新整理按鈕會帶 `?refresh=1`。
- 語言用 `nameLang()`，不要讀 `<html lang>`：那是伺服器輸出時的語言，不會跟著使用者切換。
- 顯示的中文字串要在 `storages/literalEn.json` 有英文；`tests/palais/english.test.ts` 會擋。
- 測試：`node node_modules/vitest/vitest.mjs run tests/palais`。
