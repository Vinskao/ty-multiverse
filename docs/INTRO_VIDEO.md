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
- 換新版：重跑上面的指令，版本、片長與每段時間會自動寫進 `src/storages/introFilm.json`；片長變了就改 `ProductIntro.astro` 的文字，跑 `tests/site/productIntro.test.ts` 與 `tests/tools`，提交 `public/assets/media/product-intro*` 和 `introFilm.json`。
- `puppeteer-core` 若用資料夾連結放進 `scripts/intro-video/node_modules`，做完要移除，否則 `tests/site/unusedFiles.test.ts` 會一直走不完。

## 規則
- 影片旁寫「由 AI 研究員陳子晴介紹」，不加「旁白是 AI 語音」這類附註（使用者 2026-12-25，skill `ai-colleagues`）。照片只用臉和肩膀。
- 封面放網站內容，不放陳子晴的人像：`scripts/intro-video/cover.mjs` 畫四格（大盤、總經、研究報告、問 AI），沒有會過期的數字。只換封面就單獨跑這支，再把 `introFilm.json` 的 `version` 加一。
- 老闆一律稱 Wavo，不出現本名。
- 示範回答用研究 MCP 的真實結果，寫明來源與資料日期；數字過期就更新 `script.json` 和 `deck.html` 兩處。
- MCP 要獲授權的帳號，影片要講清楚；不出現買賣建議。

## 開發方法
1. 先定旁白，再由每句音檔的長度決定畫面時間，換聲音不必重排。
2. 畫面是時間的函式（`window.draw(timeline, t)`），逐格截圖，不靠錄影，每次結果一樣。
3. 2026-12-25 第一版（創辦人開場＋模仿聲音、手機框）使用者認為畫面太小、開場沒有用，改成現在這版：先改測試（寬螢幕播橫式、視窗同形狀、開場說明老闆是誰、檔案小於 5 MB），再改元件。
4. 截圖要每組用自己的瀏覽器：被別的分頁擋住的分頁不會載入「捲到才載入」的內容。

## 分享與推廣
2026-12-25 使用者指示：影片要可分享，也要能推廣。

```mermaid
flowchart LR
    B[build.py] --> J[introFilm.json<br/>版本、長度、每段時間與文字]
    B --> M[影片、封面、英文字幕]
    J & M --> H[首頁影片視窗<br/>× 旁邊有「分享影片」]
    J & M --> P[/tools/intro/<br/>影片＋逐段文字，按時間跳播]
    H -->|分享的是| P
    P --> O[og:video 與 VideoObject<br/>社群與搜尋引擎知道這是影片]
    J --> L[/api/tools/promos.json/<br/>video＝直式影片]
    L --> S[maya-sawa 推廣系統<br/>四個平台發真的影片]
    S -->|連結| P
    P --> V[(點進來幾人、播放幾人)]
```

- 分享出去的一律是 `/tools/intro`，不是影片檔，也不是首頁。
- 貼文文字在 `src/scripts/tools/promos.ts` 的 `intro`（四個角度）；預覽圖與備用貼文圖由 `scripts/tool-pictures.mjs` 產生。
- 各平台怎麼發、檔案規定與開關在 maya-sawa `docs/SERVICE_PROMOTION.md`「有影片的服務」。開關 `SERVICE_PROMOTION_VIDEO_ENABLED` 關著時不會自動發，其他服務照常。
- 影片檔要符合最嚴的平台：沒有 edit list（所以不用 B-frame）、`moov` 在檔頭、`yuv420p` 一般色域、AAC 48 kHz。`tests/tools/introFilm.test.ts` 會檢查前兩項。
- 英文字幕放在畫面 70% 高的位置，不蓋到畫面上的中文；每行最多 44 個字母，不然手機版 Chrome 會把超出的部分切掉。
