# 跑步 3D 路線回放（計畫，尚未實作）

狀態：2026-12-22 擬定，等擁有者決定「公開路線與隱私範圍」後開工。

## 目標

在首頁「跑步與活動紀錄」區加一個**預設收合**的「路線回放」。展開後以衛星影像加 3D 地形，沿路線飛越最近一次跑步，畫面同步顯示配速、海拔、累積距離，並可切換最近幾次。參考樣式是 Strava 的飛越回放。

這是跑完之後的回放，不是跑步當下的即時位置。即時位置需要手機持續上傳，不在範圍內。

## 免費資源（2026-12-22 以台北圖磚實測，帶 `Origin: https://tymultiverse.cc`）

| 用途 | 選用 | 金鑰 | 實測與條件 |
|---|---|---|---|
| 地圖引擎 | MapLibre GL JS 6.23.1（BSD-3） | 不用 | 支援 3D 地形；壓縮後 JS 約 417 KB、CSS 約 10 KB，展開才載入 |
| 衛星影像 | 內政部國土測繪中心 WMTS `PHOTO2` | 不用，免申請、對象不限 | 200、CORS `*`；17–20 級都有圖；只涵蓋臺灣；圖磚帶 NLSC 浮水印 |
| 地形高度 | AWS Open Data Terrain Tiles（terrarium） | 不用 | 200、CORS `*`；測過 12、14、15 級；須標示來源 |
| 地名與海外底圖 | OpenFreeMap（OpenStreetMap） | 不用，站方稱無用量限制 | 200、CORS `*`；無 SLA；須標示 OpenMapTiles 與 OpenStreetMap |

- 圖磚網址：`https://wmts.nlsc.gov.tw/wmts/PHOTO2/default/GoogleMapsCompatible/{z}/{y}/{x}`；高度 `https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{z}/{x}/{y}.png`。
- 國土測繪中心頁面沒有找到正式的標示格式與流量上限。上線前再讀一次「介接服務說明」；先標示「內政部國土測繪中心」，不做大量預抓，不把圖磚轉存到自己的伺服器。
- 不採用：Google Photorealistic 3D Tiles、Mapbox（要金鑰與計費帳號）；Strava API（條款只准顯示給本人，見後端 `HEALTH_DATA.md`）。

## 缺口：目前沒有座標

後端刻意不解析經緯度（`HealthTcx.readTrack`），只存每 100 公尺的配速、心率、海拔。所以：

- 要推翻「不存路線」的既有決定，需要擁有者明確同意。
- 座標已經在 WorkOutDoors 分享的 TCX 裡，iPhone 捷徑不用改。
- 舊的跑步要在 WorkOutDoors 重新分享一次 TCX，才會有路線；key 相同，只會覆寫同一列。

## 架構

```mermaid
flowchart LR
    A["WorkOutDoors 分享 TCX（捷徑不變）"] --> B["POST /workout-tcx"]
    B --> C["RoutePrivacy：先裁切，才存"]
    C --> D[("health_workout.route")]
    D --> E["GET /health-data/runs/routes：最近幾次的清單"]
    D --> F["GET /health-data/runs/routes/{id}：單次路線"]
    E --> G["首頁「路線回放」（收合）"]
    G -->|"展開才請求"| F
    G -->|"展開才下載"| H["MapLibre"]
    H --> I["國土測繪影像、AWS 高度、OpenFreeMap 地名"]
```

## 隱私（預設做法，待確認）

公開路線會透露起終點與固定作息，所以裁切必須在後端、寫入資料庫之前完成；只在前端隱藏等於公開。

1. 頭尾各裁掉 300 公尺。
2. 設定隱私圈（住家、公司等），圈內的點全部刪除。中心與半徑放 K8s Secret，不進 Git。圓心加固定偏移，避免多條路線的截斷點反推出圓心。
3. API 不回開始時刻，只回日期與相對秒數；座標取到小數 5 位。
4. `ROUTES_PUBLIC` 開關預設關閉，關閉時只有擁有者可看；確認裁切正確後才打開。
5. 沒有設定隱私圈時一律不公開，寧可沒有地圖。
6. 提供刪除單次路線的方法（擁有者權限）。

## 實作階段

每階段先寫失敗測試，再實作。

### 1. 後端（ty-multiverse-backend）
- `db/health_data.sql`：`ALTER TABLE health_workout ADD COLUMN IF NOT EXISTS route jsonb;`，**先套用再部署**，否則 TCX 上傳會失敗。
- `HealthTcx` 讀經緯度；新增 `RunRoute`：每 10 公尺取一點，內容為相對秒數、距離、經緯度、海拔、心率；排除 GPS 跳點。
- 新增 `RoutePrivacy`。測試：頭尾裁切、隱私圈、中途經過圈內要斷開而不是連直線、短於 1 公里整條不存、沒設定不公開。
- 兩個唯讀端點。`/summary` 不含座標，首頁載入量不變。Gateway 白名單同步加入。
- 路線寫入失敗不可影響跑步成績寫入。

### 2. 前端（ty-multiverse-frontend）
- `src/scripts/home/runFlyover.ts`（純計算，可測）：依時間內插位置、鏡頭方位平滑、配速平滑、播放進度。
- `src/scripts/home/runFlyoverMap.ts`：建立地圖、路線、鏡頭。展開時才 `import()`，收合時停止動畫並釋放 WebGL。
- 介面：播放／暫停、進度條、1×／2×／4×、最近 5 次切換；開頭顯示全程平均配速、總爬升、總距離，之後顯示當下數值。
- 全程壓縮成約 45 秒；鏡頭俯角約 60 度跟在後方，結尾拉高看全程。
- 同一次提交補中英文、載入轉圈、手機版、深淺色。
- 降級：不支援 WebGL、圖磚載入失敗時改用 SVG 路線加數字；系統設定減少動態時不自動播放。
- 臺灣以外的路線自動改用 OpenFreeMap 底圖。

### 3. 上線
1. 套用資料表變更，部署後端（公開開關關閉）。
2. 擁有者設定隱私圈，重新分享 12/22 的 TCX。
3. 用擁有者身分檢查：起終點與圈內座標都不在 API 回應裡。
4. 部署前端，在 iPhone 實機確認流暢度與畫面。
5. 打開公開開關，再重新分享想展示的舊紀錄。

## 風險

| 風險 | 處理 |
|---|---|
| 免費服務停用或變慢 | 圖源集中在一個設定檔，可抽換；失敗時降級為 SVG 路線 |
| 手機發熱、耗電 | 限制像素比與地形級數；離開畫面就暫停 |
| 首頁變慢 | 收合時不下載地圖程式、不請求圖磚 |
| 訪客 IP 傳給圖磚服務 | 只有展開才連線，隱私權說明補一句 |
| CSP 目前只回報外部來源 | 之後改為強制時，要加入這三個圖磚網域與 `worker-src` |

## 待擁有者決定

1. 是否同意公開裁切後的路線，或只有自己登入才看得到。
2. 隱私圈的位置與半徑（建議 500 公尺）。
3. 顯示最近幾次（建議 5 次）。
