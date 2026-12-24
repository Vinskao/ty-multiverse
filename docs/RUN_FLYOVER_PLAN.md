# 跑步路線卡片

狀態：2026-12-22 更新。所有跑步路線公開，按順序直接呈現。

## 做什麼

首頁「產品開發與維護」之後獨立顯示「創辦人活力指數」。每次跑步是一張卡片，顯示日期、時間、完整路線、平均配速、總爬升及總距離；卡片接近視窗時載入地圖並浮現，不提供播放或選擇控制。

## 免費資源（2026-12-22 以台北圖磚實測，帶 `Origin: https://tymultiverse.cc`）

| 用途 | 選用 | 金鑰 | 實測與條件 |
|---|---|---|---|
| 地圖引擎 | MapLibre GL JS 6.23.1（BSD-3） | 不用 | 支援地形；壓縮後 JS 約 417 KB、CSS 約 10 KB，卡片進入視窗附近才載入 |
| 衛星影像 | 內政部國土測繪中心 WMTS `PHOTO2` | 不用，免申請、對象不限 | 200、CORS `*`；17–20 級都有圖；只涵蓋臺灣；圖磚帶 NLSC 浮水印 |
| 地形高度 | AWS Open Data Terrain Tiles（terrarium） | 不用 | 200、CORS `*`；測過 12、14、15 級；須標示來源 |
| 地名與海外底圖 | OpenFreeMap（OpenStreetMap） | 不用，站方稱無用量限制 | 200、CORS `*`；無 SLA；須標示 OpenMapTiles 與 OpenStreetMap |

- 圖磚網址：`https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/GoogleMapsCompatible/{z}/{y}/{x}`；高度 `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`。
- 國土測繪中心頁面沒有找到正式的標示格式與流量上限。上線前再讀一次「介接服務說明」；先標示「內政部國土測繪中心」，不做大量預抓，不把圖磚轉存到自己的伺服器。
- 不採用：Google Photorealistic 3D Tiles、Mapbox（要金鑰與計費帳號）；Strava API（條款只准顯示給本人，見後端 `HEALTH_DATA.md`）。

## 架構

```mermaid
flowchart LR
    A["WorkOutDoors 分享 TCX（捷徑不變）"] --> B["POST /workout-tcx"]
    B --> C["RunRoute：先裁切，才存"]
    C --> D[("health_run_route")]
    D --> E["GET /health-data/routes：全部跑步清單，無座標"]
    D --> F["GET /health-data/routes/{id}：單次路線"]
    E --> G["runFlyoverPanel：逐張卡片"]
    F --> G
    G -->|"import()"| H["runFlyoverMap：MapLibre"]
    G -->|"沒有 WebGL"| S["平面 SVG 路線"]
    H --> I["國土測繪影像、AWS 高度、OpenFreeMap 地名"]
```

## 隱私

要隱藏的地方在後端、寫入資料庫之前去掉；只在前端隱藏等於公開。規則正本在後端 `docs/HEALTH_DATA.md`「公開路線」：起點到終點完整保存（2026-12-24 起不再裁頭尾）、選用的隱私圈、不回時刻、亂數 id、可刪除單次。

## 開發方法

| 檔案 | 負責 |
|---|---|
| `src/scripts/home/runFlyover.ts` | 純計算：依距離內插、近 100 公尺配速、鏡頭方位、線段、是否在臺灣 |
| `src/scripts/home/runFlyoverPanel.ts` | 捲動載入與釋放、卡片、中英文、失敗訊息、平面備援 |
| `src/scripts/home/runFlyoverMap.ts` | MapLibre 地圖、圖源網址（換圖源只改這裡）、鏡頭 |
| `tests/home/runFlyover.test.ts` | 計算與面板行為；座標一律用虛構的 |

- 路線斷開處（隱私圈、GPS 中斷）不畫直線；卡片顯示完整公開路線。
- 高程只用到第 11 級：更細的資料含建築物高度，路線會起伏，還會被擋掉一段（實測信義路缺一截）。
- 臺灣以外自動改用 OpenFreeMap 街道圖，因為國土測繪影像只有臺灣。
- 捲出畫面時釋放 WebGL；減少動態設定會停用卡片浮現動畫。
- 加套件要用 `npm install`（不要加 `--legacy-peer-deps`），否則鎖定檔會少掉其他平台與測試用的套件。
- 改到地圖或它的樣式，上線前後各跑一次 `node scripts/check-run-map.mjs <網址> run/<id>`：量圖層高度並確認畫面有內容。1.9 剛上線時圖層高度是 0，只剩藍底，而「有 canvas」的檢查照樣通過。
- 地圖要用真瀏覽器驗證，Vitest 只驗到面板與計算。本機用虛構路線的假 API，不可把測試路線寫進正式資料庫。

## 風險

| 風險 | 處理 |
|---|---|
| 免費服務停用或變慢 | 換 `runFlyoverMap.ts` 的網址；45 秒沒載入先畫平面路線，並在 2、8、20 秒後自動重試 3D；都失敗才顯示「重新載入 3D」 |
| 訪客 IP 傳給圖磚服務 | 卡片接近視窗才連線，隱私權頁已說明 |
| CSP 目前只回報外部來源 | 之後改為強制時，要加入這三個圖磚網域與 `worker-src` |

## 分享

單次頁面、預覽圖與限時動態影片見 [RUN_SHARING.md](RUN_SHARING.md)。

## 飛越（2026-12-22 再次接上）

卡片進入畫面先顯示完整路線與平均配速、爬升、總距離，約 1.4 秒後從起點飛越一次（整趟約 45 秒，畫面上的數字改為當下的配速、海拔、距離），結束拉回全景。左下「重播」可再看一次。系統設定減少動態時不自動播放，只顯示完整路線。沒有播放鍵、倍速或進度條。

## 路線上的標示（2026-12-24）

使用者要像 Strava 那樣在路線上看到獎牌，影片裡也要有。地圖與影片共用同一套計算：`src/scripts/home/runMarks.ts`。

```mermaid
flowchart LR
    A[這次的路線] --> C[runMarks：整數距離、最快 1／5 公里、最高點、終點]
    B[這個人的歷史最佳<br/>health-data/summary 或 my-runs/stats] --> C
    D[地圖圖磚的路名<br/>runRoads.ts] --> E[最快 1 公里在哪條路]
    C --> E
    E --> F[網頁地圖 runFlyoverMap.ts]
    E --> G[分享影片 runFilm.ts]
```

- **金色 PR**：這次就是這個人目前的最佳（日期和數值都要對上）。看的是全部歷史紀錄，不只有路線的那幾次。
- **白色 5K／10K…**：跑到整數距離就顯示，大字報寫出發後的時間；途中有休息就註明「（含休息）」，因為影片上方的時間不含休息。每 5 公里一個，超過 20 公里每 10 公里一個。使用者 2026-12-24：5K 就該在跑到 5 公里時出現。
- **白色 ★**：這次裡最快的 1／5 公里，標在那一段的終點；2 公里以上才標 1 公里，6 公里以上才標 5 公里。不用 1K／5K 當標誌，避免和整數距離混淆。
- **大字報排隊**：兩個標示很近時（這場 5K 在 5.00、最快 1 公里在 5.07 公里）依序各顯示約 3 秒，不互相蓋掉。
- **▲**：爬升 100 公尺以上才標最高點。綠點是起點、格子是終點；頭尾為了隱私被截掉的路線不標起終點。
- **什麼時候出現**：看全程時全部顯示；飛行時還沒跑到的先半透明等著（使用者 2026-12-24：跑到才出現會以為這場沒有獎牌），跑到時亮起，下方用大字報約 3 秒。
- 看別人公開的單次路線只有白色標示：他的其他紀錄是私人的，不能拿來比。

**沒有用 Strava 的路段名稱與 PR**：匯出的 TCX 裡沒有，而 [Strava API 條款](https://www.strava.com/legal/api) 規定從 API 取得的資料只能給本人看，不能放在公開頁和影片。
**還沒做「同一條路跟上次比」**：2026-12-24 量過，已存的五次路線彼此沒有任何重疊（40 公尺內 0%）。有重複路線後再做。

### 開發方法

1. 規則都是純函式，先寫 `tests/home/runMarks.test.ts`（虛構座標）；標籤不可互相蓋住也在這裡測。
2. 本機站要設 `PUBLIC_TYMB_URL=https://tymultiverse.cc/tymb`（Git Bash 會把 `/tymb` 改成檔案路徑），無頭 Chrome 加 `--disable-web-security`。
3. 量影片時間時不要用 puppeteer 的攔截請求：它會關掉快取，31 秒的影片變成超過 100 秒。
4. 影片外觀改了，`DRAWING` 要加一，雲端會把全部影片重做。
