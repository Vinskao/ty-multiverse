# 我的 3D 跑步地圖（/run）

## 做什麼、何時觸發
任何人登入後，在 `/run` 上傳跑步 App 匯出的 TCX 檔，就能看到自己的 3D 路線。預設只有本人看得到。資料與身分規則在 ty-multiverse-backend `docs/MY_RUNS.md`。

```mermaid
flowchart TD
    H[首頁創辦人地圖下方的邀請卡] --> R["/run"]
    N[每一頁右上角的名字選單<br/>手機選單的「3D 跑步」] --> R
    S[手機主畫面的圖示] --> R
    P["/run/編號 分享頁"] --> R
    R --> Q{有登入嗎}
    Q -->|沒有| D[三個步驟＋創辦人最近一次當範例]
    D -->|登入後回到 /run| Q
    Q -->|有| L[GET /tymb/my-runs]
    L -->|還沒有紀錄| G[三個步驟＋選擇檔案]
    L -->|有紀錄| M[自己的 3D 卡片]
    G --> U[POST /api/my-runs]
    M --> U
    U -->|帶著同一個登入憑證| B[(後端)]
    M -->|公開並複製網址| P
```

## 規則
- **創辦人只有一份資料**：後端用登入憑證認出創辦人，回傳的就是手機上傳的那份。頁面顯示「同一份紀錄」，沒有公開與刪除按鈕，首頁也不顯示邀請卡。
- **會員頁面絕不讀公開清單**：登入後的清單與路線都走 `/tymb/my-runs`（`mineSource`），有測試鎖住。
- **公開只有一個動作**：分享選單的「公開並複製 3D 路線網址」。分享影片不會讓路線變公開。
- **創辦人的照片不會出現在別人的跑步**：照片影片要先選自己的照片，連結預覽圖用素色底。
- **影片**：會員的影片在自己的裝置上做，只存在那台裝置；雲端製作只給創辦人的紀錄。
- **上傳走 `/api/my-runs`**：公開的 `/tymb` 只收 1 MB，長跑的 TCX 更大。
- `/run` 不放廣告，隱私權頁寫明保存內容。
- `run.webmanifest` 的 `display` 是 `browser`：主畫面圖示用原本的瀏覽器開，登入狀態才會共用。

## 檔案
| 檔案 | 內容 |
|---|---|
| `src/pages/run/index.astro` | 頁面 |
| `src/scripts/home/myRuns.ts` | 登入狀態、清單、上傳、全部刪除、首頁邀請卡 |
| `src/scripts/home/runFlyoverPanel.ts` | 卡片；`MineSource` 是自己的資料來源 |
| `src/scripts/navigation/userMenu.ts` | 名字選單 |
| `src/pages/api/my-runs.ts` | 上傳轉送 |

## 開發方法（2026-12-24）
1. 先完成後端並測身分分離，再做頁面，最後才放首頁邀請。
2. 卡片只加「資料來源」，不另寫一套地圖。
3. 登入憑證剛開頁時可能正在更新，401 先等新憑證再重試一次。
4. 複製網址要先等伺服器公開，Safari 這時不准寫剪貼簿，所以改請使用者再按一次。
5. 測試：`tests/home/myRuns.test.ts`、`tests/navigation/userMenu.test.ts`；版面用 `scripts/ui-audit.mjs`、`scripts/nav-fit.mjs`。
