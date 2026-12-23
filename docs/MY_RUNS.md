# 活力（/vitality）

## 做什麼、何時觸發
任何人登入後，在 `/vitality` 上傳跑步、健行或其他運動的 TCX 檔，就能看到自己的 3D 路線和活力指標（個人紀錄、連續週數、每月距離、完賽預測）。預設只有本人看得到。2026-12-24 由「3D 跑步」（`/run`）改名；`/run` 轉到新網址，`/run/編號` 仍是單次路線的分享頁。資料與身分規則在 ty-multiverse-backend `docs/MY_RUNS.md`。

```mermaid
flowchart TD
    H[首頁創辦人地圖下方的邀請卡] --> R["/vitality"]
    N[每一頁右上角的名字選單<br/>手機選單的「活力」] --> R
    S[手機主畫面的圖示] --> R
    P["/run/編號 分享頁"] --> R
    R --> Q{有登入嗎}
    Q -->|沒有| D[三個步驟＋創辦人最近一次當範例]
    D -->|登入後回到 /vitality| Q
    Q -->|有| L[GET /tymb/my-runs]
    L -->|還沒有紀錄| G[三個步驟＋選擇檔案]
    L -->|有紀錄| M[自己的 3D 卡片]
    G --> U[POST /api/my-runs]
    M --> U
    Q -->|會員有紀錄| T[GET /tymb/my-runs/stats<br/>本人的指標]
    Q -->|沒登入、創辦人、還沒有紀錄| V[GET /tymb/health-data/summary<br/>創辦人的公開指標]
    T --> W[同一個指標面板 healthRecord.ts]
    V --> W
    U -->|帶著同一個登入憑證| B[(後端)]
    I[iPhone 捷徑「上傳跑步」<br/>X-Upload-Key] -->|TCX 檔| A[POST /api/my-runs]
    A -->|金鑰格式正確| B
    A -->|一句白話| J[手機通知：已存好…]
    M -->|公開並複製網址| P
```

## 手機捷徑（2026-12-24）
- 教學在 `/vitality#shortcut`，會員按「產生上傳金鑰」拿到自己的金鑰，照表填進捷徑。金鑰只顯示一次，只能新增運動，可以停用。
- `/api/my-runs` 收到 `X-Upload-Key` 就走後端 `/my-runs/phone`，回一句白話（依手機語言中文或英文），捷徑直接拿來當通知。
- 創辦人的手機用原本的捷徑（`apple-health-sync`），頁面不給金鑰，避免同一個人有兩份資料。
- 介面用詞照 Apple 台灣版捷徑使用手冊：「詳細資訊」「在分享表單中顯示」「取得 URL 內容」「顯示更多」「要求內文」「顯示通知」。
- 開發方法：先寫 `tests/home/phoneUpload.test.ts`（教學上的值和伺服器收的一致、金鑰登出就清掉、錯的金鑰不打後端），再寫頁面。

## 規則
- **創辦人只有一份資料**：後端用登入憑證認出創辦人，回傳的就是手機上傳的那份。頁面顯示「同一份紀錄」，沒有公開與刪除按鈕，首頁也不顯示邀請卡。
- **會員頁面絕不讀公開清單**：登入後的清單與路線都走 `/tymb/my-runs`（`mineSource`），有測試鎖住。
- **公開只有一個動作**：分享選單的「公開並複製 3D 路線網址」。分享影片不會讓路線變公開。
- **創辦人的照片不會出現在別人的跑步**：照片影片要先選自己的照片，連結預覽圖用素色底。
- **影片**：會員的影片在自己的裝置上做，只存在那台裝置；雲端製作只給創辦人的紀錄。
- **上傳走 `/api/my-runs`**：公開的 `/tymb` 只收 1 MB，長跑的 TCX 更大。
- **指標不套用創辦人的目標**：會員看不到「全馬 6 小時」的週跑量目標。
- **沒有路線也算**：跑步機、單車等存成績、進指標，不出現在地圖；頁面列出來讓人刪除。
- 步數、心率變異等每日數值目前只有創辦人有，會員只從運動檔取得資料。
- `/vitality` 不放廣告，隱私權頁寫明保存內容。
- `vitality.webmanifest` 的 `display` 是 `browser`：主畫面圖示用原本的瀏覽器開，登入狀態才會共用。

## 檔案
| 檔案 | 內容 |
|---|---|
| `src/pages/vitality/index.astro` | 頁面（`src/pages/run/index.astro` 只負責轉址） |
| `src/scripts/home/myRuns.ts` | 登入狀態、清單、指標來源、上傳、全部刪除、首頁邀請卡 |
| `src/scripts/home/runFlyoverPanel.ts` | 卡片；`MineSource` 是自己的資料來源 |
| `src/scripts/navigation/userMenu.ts` | 名字選單 |
| `src/pages/api/my-runs.ts` | 上傳轉送 |

## 開發方法（2026-12-24）
1. 先完成後端並測身分分離，再做頁面，最後才放首頁邀請。
2. 卡片只加「資料來源」，不另寫一套地圖。
3. 登入憑證剛開頁時可能正在更新，401 先等新憑證再重試一次。
4. 複製網址要先等伺服器公開，Safari 這時不准寫剪貼簿，所以改請使用者再按一次。
5. 測試：`tests/home/myRuns.test.ts`、`tests/navigation/userMenu.test.ts`；版面用 `scripts/ui-audit.mjs`、`scripts/nav-fit.mjs`。
