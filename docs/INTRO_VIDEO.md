# 網站介紹影片

## 做什麼、何時觸發
約一分鐘的短片，由 AI 研究員陳子晴介紹網站怎麼用、怎麼接 MCP，並說明老闆是 Wavo。同一份旁白做兩種畫面：電腦看橫式、手機看直式，產品畫面都鋪滿。需要時手動執行：改 `script.json` 的旁白或 `deck.html` 的畫面後重做一次。成品直接上首頁，不滿意就重做換掉（2026-12-25 使用者決定，不走草稿）。

```mermaid
flowchart LR
    S[script.json 旁白] --> V[voice.py<br/>經 ssh 請正式站的 maya-sawa 念]
    V --> Z[Azure Speech：陳子晴的聲音]
    Z --> L[timeline.json：每句的時間]
    H[shots.mjs：正式站各頁截圖<br/>橫式與直式] --> D[deck.html?shape=wide / tall]
    P[陳子晴的照片，只取臉和肩膀] --> D
    L --> D --> F[render.mjs 逐格畫面]
    F --> W[product-intro-wide.mp4、-tall.mp4<br/>.webp 封面、.en.vtt 英文字幕]
    W --> I[首頁 ProductIntro：按了才載入；<br/>寬螢幕播橫式，其他播直式]
```

## 使用
```bash
python scripts/intro-video/build.py <工作資料夾> <陳子晴的照片>
```
- 需要 ffmpeg、Chrome、`puppeteer-core`，以及已開啟的跳板機通道（使用者輸入一次手機驗證碼）。語音金鑰只在伺服器上，不會傳到本機；念過的句子沒改就不再念，字數計入每月上限。
- 工作資料夾的 `shots/` 有圖就沿用，要新畫面就刪掉那一張。
- 每段的 `en` 是英文字幕，句數要和 `lines` 一樣。
- 換新版：重跑上面的指令，把 `src/components/ProductIntro.astro` 的 `version` 加一並改片長文字，跑 `tests/site/productIntro.test.ts`，提交 `public/assets/media/product-intro*`。
- `puppeteer-core` 若用資料夾連結放進 `scripts/intro-video/node_modules`，做完要移除，否則 `tests/site/unusedFiles.test.ts` 會一直走不完。

## 規則
- 影片旁要寫明旁白是 AI 語音。照片只用臉和肩膀。
- 老闆一律稱 Wavo，不出現本名。
- 示範回答用研究 MCP 的真實結果，寫明來源與資料日期；數字過期就更新 `script.json` 和 `deck.html` 兩處。
- MCP 要獲授權的帳號，影片要講清楚；不出現買賣建議。

## 開發方法
1. 先定旁白，再由每句音檔的長度決定畫面時間，換聲音不必重排。
2. 畫面是時間的函式（`window.draw(timeline, t)`），逐格截圖，不靠錄影，每次結果一樣。
3. 2026-12-25 第一版（創辦人開場＋模仿聲音、手機框）使用者認為畫面太小、開場沒有用，改成現在這版：先改測試（寬螢幕播橫式、視窗同形狀、開場說明老闆是誰、檔案小於 5 MB），再改元件。
4. 截圖要每組用自己的瀏覽器：被別的分頁擋住的分頁不會載入「捲到才載入」的內容。

## 待做：分享與推廣（2026-12-25 使用者指示，尚未開始寫程式）
1. **獨立網址** `/tools/intro`：照 `docs/STANDALONE_TOOLS.md` 登記（說明、英文、至少三個角度的貼文、`intro.png` 與 `intro-post.png`），頁面放影片與逐段文字，頁首加 `og:video` 與 `VideoObject`。
2. **分享按鈕**：首頁影片視窗的 × 旁邊和 `/tools/intro` 各一個，用 `src/scripts/share/share.ts`，分享的是 `/tools/intro`。
3. **真的影片貼文**：maya-sawa 的發文程式目前只會發文字與圖片。推廣清單多一個 `video` 欄位，各平台再加影片發法；開關預設關閉，先給使用者看過文字與畫面。後端要先上線，否則舊版會把影片當成一般圖片貼文排進去。
4. **重新輸出影片檔**：目前的檔案含 edit list，而且是 full range 色彩（`yuvj420p`）。改成 `-use_editlist 0`、`yuv420p` limited range、音訊 128 kbps。

各平台官方文件的規定（2026-12-25 查）：

| 平台 | 發法 | 限制 |
|---|---|---|
| Threads | `media_type=VIDEO`、`video_url`、`text`；查 `status` 到 `FINISHED` 再發，每分鐘一次、最多 5 分鐘 | 無 edit list、moov 在檔頭、4:2:0、23–60 fps、5 分鐘內 |
| Instagram | `media_type=REELS`、`video_url`、`caption`、`share_to_feed`、`cover_url`（JPEG）；查 `status_code` | 同上，3 秒到 15 分鐘、300 MB 內 |
| Facebook 粉專 | `POST /{page-id}/videos`，`file_url`、`description` | 文件沒寫檔案大小與處理時間；影片節點沒有 `shares` 欄位，讀成效時要略過 |
| LinkedIn | `registerUpload` 用 `feedshare-video`，`PUT` 上傳且不帶 Authorization，`shareMediaCategory: VIDEO` | 新版是 `/rest/videos`；沒有文件寫明目前用的 `/v2` 何時停用 |
