# 網站介紹影片

## 做什麼、何時觸發
一支直式短片，說明網站怎麼用、怎麼接 MCP。需要時手動執行，改 `script.json` 的旁白或 `deck.html` 的畫面後重做一次。成品直接上首頁，不滿意就重做換掉（2026-12-25 使用者決定，不再走草稿）。

```mermaid
flowchart LR
    S[script.json 旁白] --> Q[本機 Qwen3-TTS<br/>模仿創辦人的聲音]
    Q --> V{這一句有音檔嗎}
    V -->|有| R[創辦人的聲音]
    V -->|沒有| T[替代人聲 edge-tts]
    R --> L[timeline.json：每句的時間]
    T --> L
    H[正式站首頁截圖] --> D[deck.html 簡報]
    L --> D --> F[逐格畫面 → slides.mp4]
    C[創辦人影片前 3 秒<br/>原畫面、原聲] --> M[intro.mp4]
    F --> M
    M --> W[public/assets/media/product-intro<br/>.mp4 網頁版、.webp 封面、.en.vtt 英文字幕]
    W --> P[首頁 ProductIntro：按了才載入播放]
```

## 使用
```bash
python scripts/intro-video/build.py <工作資料夾> [本人錄音資料夾]
```
- 錄音檔名是 `<段落>-<第幾句>.m4a`（例：`what-1.m4a`）。缺的句子用替代人聲，畫面會跟著每句的實際長度走。
- 需要 ffmpeg、Chrome、`edge-tts`。旁白文字會送到 Microsoft 的語音服務，所以稿子只放可公開內容。
- 每段的 `en` 是英文字幕，句數要和 `lines` 一樣。
- 換新版：重跑上面的指令，把 `src/components/ProductIntro.astro` 的 `version` 加一，跑 `tests/site/productIntro.test.ts`，提交三個檔案。

## 規則
- 創辦人的片段只剪接，不改臉、不對嘴。旁白用 AI 模仿創辦人本人的聲音（本人 2026-12-24 同意），全程在本機合成，做法與界線在技能 `founder-voice`；影片說明要寫明是 AI 聲音。音檔與模型不進 Git。
- 示範回答用研究 MCP 的真實結果，寫明來源與資料日期；數字過期就更新 `script.json` 和 `deck.html` 兩處。
- MCP 要獲授權的帳號，影片要講清楚；不出現買賣建議。

## 開發方法（2026-12-24）
1. 評估過第三方影片 MCP（EchoDeck、SlideMaster、remotion-media-mcp）：要另外的付費金鑰，還要把聲音交給第三方，所以先用本機工具做草稿。2026-12-24 使用者決定：旁白改回模仿自己的聲音（曾短暫改用 Uiobbeci，Uiobbeci 的聲音現在只當缺句時的替代），正式版改用現成的影片 MCP。選定 HeyGen 官方的 HyperFrames（`https://mcp.heygen.com/mcp/hyperframes/`，引擎 Apache-2.0，在 Claude 連接器目錄），由使用者本人連接帳號；官方文件沒寫能不能上傳自己的旁白，做不到就由本機把旁白接上成品。
2. 先定旁白，再由每句音檔的長度決定畫面時間，換聲音不必重排。
3. 畫面是時間的函式（`window.draw(timeline, t)`），逐格截圖，不靠錄影，每次結果一樣。
4. 2026-12-25 放上首頁：先寫測試（沒打開前不下載影片、英文讀者才開字幕、載入時有轉圈、關掉就停聲音、每句都有英文），再寫 `src/scripts/home/productIntro.ts`。封面取自創辦人片段、不帶中文字，兩種語言共用。
