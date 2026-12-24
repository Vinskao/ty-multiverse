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
