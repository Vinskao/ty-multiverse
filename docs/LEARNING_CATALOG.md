# 學習中心：領域與考試架構

## 現況（2026-12-25，先讀這節；下面是較早的紀錄）

原本標示「規劃中」的課都改成真的課。每一課同樣三步，見 [PAGE_SYSTEM.md](PAGE_SYSTEM.md)。

```mermaid
flowchart TD
  Learn[/learn：12 堂課＋多益＋每日精讀/] --> Lesson["/learn/課程代號"]
  Lesson --> One[1 看懂：重點與常見誤會]
  One --> Two[2 對照：站上的圖表、個股頁或文章]
  Two --> Three[3 考自己：一題三個選項，每個都有說明]
  Three -->|選對| Done[瀏覽器記下已完成]
  Done --> Next[下一課]
  Learn -->|"/learn/#reading"| Audio[每日市場精讀]
  Learn -->|需要登入| TOEIC[多益練習：沿用原本的題庫 API]
```

- 課程順序在 `src/scripts/learn/catalog.ts`，內容在 `src/scripts/learn/lessons.ts`，中英文寫在一起。新增一課：兩個檔案各加一筆，sitemap 和下一課會自己接上。
- 每一課要有官方或教科書來源。連結由每日的頁面檢查確認站內部分；站外來源在新增時打開確認。
- 未登入時不顯示「最近作答」；按多益才提示登入。

### 開發方法

先寫 `tests/learn/lessons.test.ts`（每課三步齊全、兩種語言、只有一個正確答案、進度只存瀏覽器），再寫內容。12 個站外來源逐一用瀏覽器打開，確認回應 200 與標題相符。

```mermaid
flowchart TD
  Learn[學習中心] --> English[英文]
  Learn --> Clips[總覽影片]
  Clips --> Preload[已發現且有權限的片段開始預載]
  Preload --> Ready{本輪有未播且可切換的片段？}
  Ready -->|有| Fade[交叉淡入並記錄已播]
  Ready -->|仍在載入| Hold[保留上一段最後畫面]
  Hold -->|收到可播放事件| Ready
  Fade -->|本輪播完後重新輪播| Ready
  English --> TOEIC[多益 TOEIC]
  TOEIC --> Quiz[既有文法、短文、閱讀練習]
  Learn --> Macro[總體經濟：通膨、利率、就業、貿易]
  Macro --> Maya[市場快報與 Maya 精讀]
  Learn --> Micro[個體經濟：供需、財報、產業]
  Micro --> Semiconductor[半導體：規劃中]
  Learn --> OOP[物件導向：繼承、多型、介面、SOLID]
  Macro --> Plan[考試範圍規劃中]
  Micro --> Plan
  OOP --> Plan
  Quiz --> API[既有 Learn API 與作答紀錄]
```

## 開發方法

側欄依既有 `learnCatalog` 產生英文、總體經濟、個體經濟與物件導向；選取分類時只顯示對應的課程，半導體只顯示該規劃項目，Maya 則開啟既有音訊畫面。先以目錄測試固定半導體為規劃中，再檢查選單歸屬及隱藏樣式；沿用原登入 token 與公開音訊 API。先在本機以 `node_modules/vitest/vitest.mjs run tests/learn` 驗證，經 Jenkins 部署後需再檢查桌面及手機切換。沒有新增題庫或半導體教材；新增教材時應先定義來源和可用狀態。

1. 檢查正式 `/learn/`，發現側欄題目清單被全域導覽樣式排成橫向，造成裁切；先新增單欄回歸測試，並以既有 TOEIC ID 與未知 ID 測試題庫分類。
2. 依首頁總經與股票資料、`/work/` 的繼承多型、抽象類別與介面、SOLID、Java 存取修飾詞訂出第一批主題。新增獨立目錄資料，規劃中的主題只連參考資料，不建立題庫、題目或測驗 API。既有多益主題仍由後端載入，維持作答、續寫、歷史與權限流程。未識別的新題庫保留在其他練習，不因分類遺失。
3. 修正側欄為明確的單欄 grid，並加入響應式領域卡與回總覽入口。既有登入 token 與訪客識別沿用原本請求流程，不新增憑證。
4. 先以 Codex 隨附 Node 執行 `node_modules/vitest/vitest.mjs run tests/learn` 作本機基準；部署需透過 Jenkins 建置。上線後檢查桌面／手機、語言切換、TOEIC 續寫與作答；目前未在正式環境部署。未來新增真實課程時，先定義後端題庫 ID 與目錄對應並測試未知及空題庫，切勿將規劃中標為已開放。
5. 總覽影片先以測試重現片段加入後未立即預載、同輪重複及未緩衝就切換，再讓 `catalogVideo.ts` 對所有可播放片段提早請求預載。切換時挑選本輪未播且已有畫面資料的片段。若尚未就緒便保留片尾，收到媒體事件再切換。瀏覽器自行決定緩衝量。沿用完整畫面授權，沒有新增憑證。執行 `node_modules/vitest/vitest.mjs run tests/learn`。實際 iOS 媒體緩衝須於部署後用真機確認。



## Learn sidebar navigation

多益的「開始練習」會在登入且題庫載入後開啟第一個多益主題；未登入則顯示登入提示。Maya 音訊清單在每次 Astro 頁面切換完成後重新讀取，避免回到 Learn 時播放器空白。2026-11-04 驗證正式音訊清單回傳四筆，第一筆音檔的 HEAD 請求回傳 200、`audio/mpeg`；後端原始題庫檔案仍存在。測試 `node_modules/vitest/vitest.mjs run tests/learn`（19 passed）；部署後仍需實際登入確認完整作答和瀏覽器播放。

側欄的四個分類按鈕使用單欄排列；只有選取某分類時，才展開該分類的多益題目、Maya 或半導體次選單。`learn.css` 明確覆寫全站 `nav` 的桌面三欄與 sticky 設定，避免側欄文字重疊；回總覽會收起次選單。回歸檢查：`node_modules/vitest/vitest.mjs run tests/learn`。

```mermaid
flowchart LR
  A[TOEIC topic selected] --> B[Existing quiz session]
  C[Maya briefing selected] --> D[Audio-only view]
  D --> G[Each audio controls its own silent presenter sequence]
  G --> L[Clip 1 forward and reverse, clip 2 forward and reverse, repeat]
  G --> H[Starting another audio pauses the previous audio and video]
  G --> I[Crop upper half by default]
  I --> J[Backend confirms manage-users role]
  J --> K[Show the complete presenter frame]
  E[Home selected] --> F[Course catalog]
```

## 開發方法

每筆 Maya 音訊的獨立影片依序正播、倒播 `reporter.mp4`，再正播、倒播 `reporter2.mp4`，之後重複。倒播以計時 seek 實作，音訊等待、暫停或結束時停止；兩個影片以 `reporter.png` 作為 poster，畫面容器也使用同圖作背景。先測倒播結束才切換以及倒播途中暫停，再修改播放事件；沿用既有公開媒體及角色檢查，不新增憑證。測試命令為 `node_modules/vitest/vitest.mjs run tests/learn tests/home/navStyle.test.ts`；部署後須在瀏覽器確認倒播流暢度、圖片與兩段影片可用，以及切換音訊時各自暫停。

主播影片先以原始影片尺寸的上半部顯示；持有 token 的使用者經 Gateway 的 `/auth/admin` 成功驗證 `manage-users` 後顯示完整畫面。登出、跨分頁 token 變化、請求失敗均回到裁切狀態，並防止舊請求覆蓋新登入狀態。先測未登入、授權成功、403 與網路錯誤，再實作並執行 `node_modules/vitest/vitest.mjs run tests/learn`。此為前端呈現限制，影片來源是公開網址，不能防止直接取得完整影片；需要真正存取控管時必須改用後端授權的媒體來源。部署後須用實際管理員與一般使用者及不同尺寸影片驗證，現有影片網址先前回傳 404。

Maya 音訊卡片右側放置主播影片，各卡片建立獨立影片並由音訊 playing、waiting、pause 與 ended 事件控制；開始另一筆音訊時暫停其他音訊。先以 `tests/learn/marketAudioPlayback.test.ts` 重現多播放器需求，再抽出事件控制並測試；媒體資源使用公開 URL，不需新增憑證。執行 `node_modules/vitest/vitest.mjs run tests/learn`。2026-11-04 檢查指定的 `https://tymultiverse.cc/images/people/reporter.mp4` 回傳 404，影片檔案需上傳後才能驗證實際播放；部署後還須以瀏覽器測試音訊切換與窄螢幕版面。

1. Reproduced the mixed view: the course catalog and Maya audio list were both rendered inside the initial overview. Added a regression test requiring a separate audio view and sidebar control.
2. Moved the existing audio list intact into its own phase and added the Maya sidebar action. Existing quiz topic buttons continue to open their matching quiz workflow; the home control returns to the catalog.
3. No credentials or external services are involved. Audio fetching remains read-only and uses the existing public API.
4. Verified with `node_modules/vitest/vitest.mjs run tests/learn tests/portfolio/aboutLayout.test.ts` (13 passed). No deployment run in this change; deploy through the existing Jenkins frontend pipeline and confirm selecting Maya hides the course overview, while selecting a TOEIC topic opens only that quiz.

## 主播影片銜接與開發方法

### 主播試音與歷史音檔

2026-11-05 修復未登入的裁切：影片尺寸 metadata 尚未載入時，舊的預設正方形可能顯示超過影片上半部；雙緩衝切換的下一段也可能具有不同尺寸。先新增測試重現未載入與切換尺寸，再讓受限畫面在 metadata 未就緒時隱藏影片和 poster；目前影片載入或交接時才用其實際寬高更新半高比例。完整畫面仍需後端管理角色驗證。測試 `node_modules/vitest/vitest.mjs run tests/learn --maxWorkers=1`；需部署後以未登入及管理角色實際瀏覽器驗證，公開影片網址本身仍不提供存取控管。

2026-11-05 主播排班改由後端設定：Maya 使用 Xiaoqi，Uiobbeci 使用 Xiaoyi；週二和週日為 Duo，先播放 Uiobbeci 市場分析並標記 Maya 待定。音訊清單使用日報原日期而不是合成日期，`duo:uiobbeci:maya-pending` 會顯示 Duo 及待定狀態。Duo 優先使用 `reporterDuoUiobbeci.mp4`，檔案尚未提供時退回既有 `reporterDuo.mp4`；兩人的逐段播放待 Maya 講稿定義後再做。先測 Duo metadata 與原日期，再實作 UI；`node_modules/vitest/vitest.mjs run tests/learn --maxWorkers=1`。正式影片來源為公開路徑，不新增憑證。

2026-11-05：依使用者 Speech Studio「曉伊」截圖將 Uiobbeci 新音色辨識為 `zh-CN-XiaoyiNeural`，仍辨識先前 `Xiaoxiao2` 的歷史音檔。先測明確音色映射和測試音檔重製後的版本篩選，再修改前端；只有 `test:` 音檔依同一 productType 和 code 顯示最新 revision，一般歷史音檔照舊。兩筆試音 revision 2 以正式 Azure 和 FFmpeg 合成並全檔解碼；測試 `node_modules/vitest/vitest.mjs run tests/learn --maxWorkers=1`。部署後須實際聽辨曉伊及確認頁面顯示最新版。

```mermaid
flowchart LR
  A[公開音訊清單的 voice] --> B{辨識錄製聲音}
  B -->|test:uiobbeci| U[Uiobbeci 試音與 Uiobbeci 影片]
  B -->|test:duo| D[雙人試音與 Duo 影片]
  B -->|既有 voice| M[Maya 音檔與 Maya 影片]
  B -->|無 voice| S[依台北日期排班]
  D --> T[前半 Maya 後半 Uiobbeci 等長合併]
```

## 開發方法

先以測試確認已記錄聲音優先於建立日期，舊 Maya 音檔不會在其他星期顯示成另一位主播；再將真實 voice 欄位傳入顯示邏輯。2026-11-05 使用既有 Kubernetes Secret 在伺服器內一次合成標示為示範的市場情境，Uiobbeci 單人與雙人各建立一筆 `test:` 音訊；雙人分段以 FFmpeg 調整成約 9.58 秒各半，再合併。合成前短暫鎖住音訊工作表並確認無工作執行中，計費字元透過既有資料庫帳本預留，無新增憑證或變更常駐排程。正式公開 API 兩筆均 HTTP 200，FFmpeg 完整解碼音訊與兩支影片成功；實際瀏覽器播放仍需部署後確認。測試：`node_modules/vitest/vitest.mjs run tests/learn --maxWorkers=1`。這是兩筆一次性試音；例行雙人自動合成仍需另外實作。

```mermaid
flowchart LR
  A[音訊播放] --> B[影片正播]
  B -->|到片尾| C[同一段倒播]
  C -->|回到片頭| D[依序列載入下一段]
  D --> E[等新段開始播放後交接畫面]
  E --> B
  D -. 序列索引 .-> F[1, 2, 3, 1, 4, 5, 1, 6, 7, 1...]
  F --> G[片段 1 使用 reporter.mp4，其餘索引循環使用 reporter2.mp4]
```

## 開發方法

先以測試重現切換來源造成的空畫面，再以兩個靜音影片元素預載並等待下一段播放後交接；音訊暫停或緩衝時兩者一起暫停。此流程不使用憑證；以既有影片來源先驗證，再隨前端正常部署。未來更換片段應確認畫面內容本身的首尾連續性，並在行動瀏覽器檢查實際解碼與播放。測試：`vitest run tests/learn/marketAudioPlayback.test.ts`；自動測試不涵蓋真實影片解碼及行動瀏覽器畫面。


???????????????????? API ????????????????????????????????????????????? Maya ????????????Uiobbeci?Duo ?????????? TTS??????????????????????????????????404????? Maya ????????`vitest run tests/learn/presenterSchedule.test.ts tests/learn/marketAudioPlayback.test.ts tests/learn/presenterAccess.test.ts tests/learn/presenterRegression.test.ts --maxWorkers=1`?????????? TTS ?????

## 台灣半導體 Benchmark 課程目錄

```mermaid
flowchart LR
  Learn[學習中心] --> Semi[半導體]
  Semi --> Chapter[母標題]
  Chapter --> Title[子標題]
  Semi --> Reports[研究報告區 Benchmark]
  Maya[讀取 benchmark 與年度文件索引] --> Reports
```

## 開發方法

依台灣 Benchmark 環節整理母標題與子標題。先測試離子植入、CMP 與 AI 封裝標題，再加入規劃中的目錄。研究報告區由 Astro 伺服器向 Maya 讀取公司與官方年報位置，沿用既有內網 URL，不需額外憑證。報告 API 不可用時提示未載入，研究報告庫仍可使用。

測試 `node node_modules/vitest/vitest.mjs run tests/learn`。部署後驗收 `/reports#benchmark` 和 `/learn` 半導體選單。

## 每堂課的例子（2027-01-01）

三個步驟下方多一段「用例子弄懂」，內容在 `src/scripts/learn/lessonDepth.ts`，以課程 id 對應，只由伺服器讀取。每堂課至少四段，用假設的數字算一次或用一小段程式說明，中英文都要有；例子裡的數字要自己驗算過。

```mermaid
flowchart LR
  Lessons[lessons.ts 三個步驟] --> Page[learn/lesson.astro]
  Depth[lessonDepth.ts 例子] --> Page
  Page --> Both[同一頁輸出中英文，依語言顯示]
```

## 開發方法

先在 `tests/learn/lessons.test.ts` 要求每堂課都有例子、兩種語言與最低字數，再寫內容。新增課程時少了例子，測試會擋下來。
