# 回饋：看完就問一句

2026-12-25 使用者指示：每一份報告看完、每一支影片看完就自動跳出選項按鈕；每個社群都要有辦法收；全部進資料庫，並在皇宮看得到有沒有收到。**目前只確保收得到，還不拿來調整網站。**

資料表、欄位、上限與 LINE 的按鈕寫在 maya-sawa `docs/FEEDBACK.md`；這裡是網站這一半。

```mermaid
flowchart LR
  A[錄音、影片<br/>data-feedback] -->|播到最後，而且真的聽了一半以上| Q[問題卡片<br/>prompt.ts]
  T[文字的最後一個元素<br/>data-feedback-end] -->|捲到底，而且看了 15 秒以上| Q
  S[貼文、YouTube、Podcast、信件] --> L[/feedback/管道/種類-代號/]
  Q & L -->|POST /api/market/feedback| F[前端伺服器<br/>只轉固定欄位]
  F -->|內部密鑰| D[(maya_sawa_feedback)]
  D --> P[皇宮：回饋收件]
  P -->|測試能不能寫入| F
```

## 新的報告或影片要做什麼

只要替它取名，其他都是自動的：

- 播放器：`<audio data-feedback="reading:2026-12-25">`；程式建立的用 `player.dataset.feedback = …`。
- 文字：最後放 `<div data-feedback-end="stock:2330.7"></div>`；程式建立的用 `feedbackEnd('stock', '2330.7')`。

名稱是「種類:代號」，版本寫在最後一個點後面。新的一版會再問一次，同一版只問一次。種類的清單在 `src/scripts/feedback/feedback.ts`，和 maya-sawa 的 `feedback_db.py` 一致，兩邊都有測試；新增種類要先改後端並部署。

忘了取名會被 `tests/feedback/marks.test.ts` 擋下來：每個 `<audio>`、`<video>` 都要有名字，裝飾用的靜音影片與 Palais 除外。

| 內容 | 名稱 | 在哪裡 |
|---|---|---|
| 每日精讀（聽和讀是同一件事） | `reading:日期` | `/tools/reading`、首頁、Podcast 播放器、Learn、文章 |
| 個股分析、總經評論、產業研究 | `stock:2330.7`、`macro:US.36`、`research:2330.2` | `src/scripts/index.ts` |
| 同業比較、資料卡、其他入口 | `peer:memory.2026-12-23`、`card:種類.期別`、`tool:fear` | 表格的 HTML、`ToolLayout` |
| 研究報告的主張 | `report:編號` | 展開後的最後 |
| 文章 | `article:網址代號` | `/work/…` |
| 影片 | `video:product-intro`、`founder-message`、`run-film` | 循環播放的影片在第一輪結束時問 |

## 什麼時候問、什麼時候不問

- 拖到最後不算聽完；影片不在畫面上（例如 About 自動播放後捲走）不問。
- 文字從它第一次出現在畫面上開始計時。首頁停很久、直接捲到底，不算讀完。小工具頁等 20 秒。
- 一次只有一張卡片。按過或關掉就不再問同一項；沒理它的，下次看完會再問。
- 選「普通」或「不太懂」才多問一題原因，也是按鈕，可以不答。**沒有打字欄位**，不會收到個人資料。
- 沒存進資料庫就不說謝謝，請對方再按一次。
- 對話框開著時卡片放在對話框裡，不然按不到；Cookie 提示還在時往上移。

## 各社群怎麼收

社群貼文裡不能放我們的按鈕，所以分三種做法，都寫進同一張表：

| 管道 | 做法 |
|---|---|
| LINE | 訊息下面直接有按鈕，不用離開聊天 |
| Threads、Facebook、LinkedIn | 貼文最後一行連到 `/feedback/<管道>/<種類>-<代號>`，按一下就好；Threads 另外讀回按讚數，Facebook 的授權目前讀不到 |
| Instagram | 說明文字的連結不能點，只讀回按讚數 |
| YouTube、Podcast、每日信件 | 說明欄、節目筆記、信件最後的連結 |
| 從任何社群點進網站的人 | 看完時照樣會問，並記成那個管道（`utm_source` 或來源網站，記到分頁關閉為止） |

`/feedback/…?a=useful` 會直接存下那個答案（信件用），由頁面上的程式送出，所以連結預覽和搜尋引擎抓頁面不會產生假回饋。這些頁面 `noindex`。

## 隱私

瀏覽器只送：隨機代號、管道、種類、代號、答案、原因。前端伺服器不轉送 IP、瀏覽器資訊、帳號或網址。使用者關閉匿名統計後，問題出現時不記錄；按下答案時用一次性的代號。改動欄位要同時改 `src/pages/privacy.astro`。

## 皇宮：回饋收件

`src/components/FeedbackPanel.astro`，只有網站擁有者看得到。每個管道都有一列，沒有資料也列出來：

- **收得到**：30 天內有回答或讚。
- **沒人按**：問題出現過，還沒有人回答。
- **已連上**：讀得到這個平台的讚，只是還沒有人按。
- **讀不到讚**：平台沒有給權限（目前是 Facebook），滑鼠停在上面會說明原因。
- **沒資料**：什麼都沒進來。

「測試能不能寫入」會真的走一趟：瀏覽器 → 前端伺服器 → 資料庫 → 再讀回來，畫面顯示的是資料庫裡的時間。測試不算進任何數字。

## 開發方法

1. 先寫 `tests/feedback/prompt.test.ts`：把「看完」拆成可以測的情況（拖到底、中途暫停、捲太快、換頁、對話框、關閉統計、沒存到），全部失敗後才寫程式。
2. 全站只有一個監聽器和一個觀察器，新內容不用寫程式。媒體事件不會往上冒，但可以在往下傳時攔到。
3. 卡片是玻璃，和其他浮層一樣列在 `liquid-glass.css` 的三個地方（表面、不支援模糊、減少透明度）。
4. 看畫面時用正式站的公開資料：`MAYA_SAWA_INTERNAL_URL=https://tymultiverse.cc/maya-sawa npx astro dev`；手機 390、桌機 1440，深淺色都看。

執行：`npx vitest run tests/feedback`
