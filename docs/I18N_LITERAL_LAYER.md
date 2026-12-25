# 英文層（Literal layer）：中文寫的分頁如何在 EN 模式顯示英文

## 為什麼有這一層

首頁、部落格等分頁用 `data-i18n` + `src/storages/i18n.json`；About 由伺服器依 `?lang=` 輸出兩種語言。但 Learn、API 分頁與問答機器人面板的文字是直接寫在程式裡的中文（含執行時組出來的句子），逐字加 `data-i18n` 不現實。這一層用一份審過的字典在瀏覽器端把已知字串換成英文，**不認得的文字（報告、AI 分析、通知等使用者內容）一律不動**。

## 架構

```mermaid
flowchart LR
    T["語言切換鈕 #langToggleBtn"] --> A["window.AppLang (public/scripts/lang.js)<br/>localStorage: site_language"]
    A -->|onChange| R["literalRuntime.ts<br/>startLiteralTranslation"]
    L["BaseLayout script<br/>astro:page-load"] --> R
    D[("src/storages/literalEn.json<br/>中文 → 英文，含 {slot} 範本")] --> X["literal.ts<br/>createLiteralTranslator"]
    R --> X
    X -->|文字節點 / aria-label / title / placeholder| DOM["頁面 DOM"]
    M["MutationObserver<br/>頁面稍後加入的內容"] --> X
    DOM -.原文存 WeakMap，切回中文可還原.-> X
    G["tests/lang/everyText.test.ts<br/>全站原始碼：每個字都要有中英文"] -.守門.-> D
```

About 是例外：它由 `aboutLanguage.ts` 向伺服器要另一種語言的 HTML 後換掉 `main.about-mono`；切換時會先顯示「Switching language…」並設 `aria-busy`，20 秒沒回應就中止並顯示失敗訊息（伺服器冷啟動時一次要 1–5 秒，過去切換期間完全沒有回饋，看起來像「沒換英文」）。

## 新的東西少了一種語言，系統怎麼自己知道（2026-12-25）

兩道檢查都自己找對象，沒有要人維護的頁面清單。

```mermaid
flowchart TD
    N["新頁面、新按鈕、新句子"] -->|push| S["everyText.test.ts<br/>讀 src 底下全部頁面、元件、腳本"]
    S -->|少一種語言| X["測試失敗，不建映像、不部署<br/>訊息列出檔案與那句話"]
    S -->|齊全| P["部署上線"]
    P --> W["language-check.yml<br/>每天 07:47 一次"]
    DB["資料庫或 API 新出現的字<br/>（不經過 push）"] --> W
    W --> L["lang-sweep.mjs<br/>從 sitemap 與 src/pages 找出全部頁面<br/>兩個方向都真的按語言鈕"]
    L -->|看得到另一種語言的字| M["執行失敗，GitHub 寄信給網站擁有者"]
```

| | 推送時 | 上線後 |
|---|---|---|
| 看什麼 | 原始碼裡的字，包括要登入的頁面與少見的錯誤訊息 | 訪客實際看到的畫面，包括資料庫、API 來的字 |
| 看不到什麼 | 後端送來的字 | 要登入的頁面（`/palais`） |
| 刻意只有一種語言的 | `tests/lang/oneLanguage.json`：檔案、文字、理由；用不到的例外也會失敗 | `scripts/lang-content.json`：畫面位置與理由 |

例外只給「本來就該是那種語言」的字：文章與報告原文、公司名、證照名、給 AI 的提示詞。介面文字不列例外，補翻譯。

## 切換時誰先變（2026-12-25）

```mermaid
sequenceDiagram
    participant B as 語言鈕
    participant L as lang.js set()
    participant A as About
    participant H as 首頁卡片
    B->>L: 選中文
    L->>L: 記住語言、改網址 ?lang=、改 <html lang>
    L->>A: 語言改變
    A->>A: 比較 main 的 data-language（畫面上的文字）
    A->>A: 不同就換整頁內文；相同就取消還在路上的那次
    L->>H: 語言改變，用手上的資料重寫（onLanguage）
```

網址和 `<html lang>` 會**先**變，所以不能拿來判斷「畫面上現在是哪種語言」。About 曾經拿網址判斷，結果永遠覺得已經換好，內文從來沒換。要知道畫面的語言，看 `main.about-mono` 的 `data-language`。腳本自己寫的文字用 `src/scripts/lang/onLanguage.ts` 重畫。

## 字典規則

- 鍵是完整中文字串；含 `{name}` 的鍵是範本（`已完成 {n} 輪` ↔ `{n} rounds completed`），被捕捉的值若本身有字典條目會一併翻譯。
- 用 `｜`、` | `、` · `、`・` 串起來的組合句會拆開逐段翻譯，認得的翻、認不得的（公司名）留著。用 `、`、`；` 串的只有每一段都認得才翻，避免半句中文半句英文。
- 「發布 / Publish」這種兩種語言並列的標籤，EN 模式只留英文那半。
- 範本由最具體的先試；有範本能整句翻完就用它。
- 瀏覽器分頁上的 `<title>` 也會換。
- 只做完全比對（含範本），不做模糊比對；英文版本的同一個鍵不能有兩種意思（例如「主題」固定為 Topics）。

## 公司名稱（2026-12-25）

券商 API 沒有英文名稱，改用交易所與櫃買中心公布的官方英文簡稱（約兩千家，後端 `/market/dashboard/company-names`）。

```mermaid
flowchart LR
    B[maya-sawa 官方英文簡稱] --> P["/api/market/dashboard/company-names"]
    P -->|只在 EN 模式，瀏覽器留一天| L["translator.learn()"]
    B -->|伺服器留六小時| S["englishNames()<br/>/tools/ 底下的資料卡與同業比較"]
    S --> T
    L --> T["光寶科 → LTC、2301 光寶科 → 2301 LTC<br/>小型台積電期貨01 → TSMC mini futures 01"]
    D[(literalEn.json)] -->|同一個字以它為準| T
    C[每天的語言檢查] -.有英文卻顯示中文就失敗.-> T
```

- 只換單獨出現的名稱、名稱加代號、期貨名稱；句子裡的公司名不換，避免變成半句中文。
- `/tools/` 底下的頁面由伺服器直接寫成英文，瀏覽器沒有英文層，所以在伺服器換（`src/services/server/englishNames.ts`）。資料卡是不再改的快照，存的是中文名，顯示時才換；2026-12-26 每日檢查抓到這幾頁漏了。
- 名單讀不到時顯示中文名，頁面照常打開。
- `scripts/lang-content.json` 標 `"names": true` 的位置，沒有官方英文的公司可以留中文，有的不行。

## 開發方法

1. **寫中文，補英文。** 新字直接寫中文，在 `literalEn.json` 加英文；腳本用 `t(zh, en)`、`marketText(en, zh)` 或 `{ zh, en }`。`alert()` 和丟給使用者看的錯誤，字典換不到，用 `src/scripts/lang/say.ts` 的 `say(zh, en)`。忘了就推不上去，訊息會指出檔案與句子；腳本裡寫死的英文句子也算。`throw new Error()` 視為只給開發者看，不檢查，要顯示給人看的請自己用 `say`。
2. **純函式先行。** `translateLiteral` 與掃描器的規則先寫測試（`tests/lang/literal.test.ts`、`everyText.test.ts` 的「the scan itself」）再寫程式。掃描器用 TypeScript 的語法樹讀程式，認得哪些字已經成對、哪些只給開發者看。
3. **掃描器不認得新的雙語寫法時**，教它認得（`tests/lang/textScan.ts`）並補一個測試，不要用例外蓋過去。
4. **切換後要重畫。** 腳本寫出來的字用 `onLanguage.ts` 或重抓資料時重寫。測試切換時載入真正的 `public/scripts/lang.js`（`tests/lang/realSwitch.test.ts`），不要用假的切換器：About 的問題就是假切換器沒改網址才漏掉的。
5. **上線後看結果。** `gh run list --workflow=language-check.yml`；自己跑一頁用 `node scripts/lang-sweep.mjs https://tymultiverse.cc /work`。stuck＝切換後沒換，missing＝沒翻。檢查會擋掉 `/market/track` 和 `/market/feedback`，不算成訪客；新增會記錄訪客行為的網址時，要一起加進 `lang-sweep.mjs`。

## 已知缺口

- 沒有登入就看不到的頁面只有推送時的檢查，沒有上線後的檢查。
- 送到搜尋引擎的 HTML 是中文版；EN 模式的 `<title>` 是在瀏覽器裡換的，meta description 不換。
