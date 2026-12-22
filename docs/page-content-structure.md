# 聊天視窗：針對本頁回答

2026-12-23 起取代原本的「分析頁面」四選一面板（摘要／重點／技術／問題生成）。使用者多半是想問頁面上的數字，
所以改成輸入框上方一個開關：打開時，問題會連同這一頁看得到的文字一起送出。

- 首頁、報告、總體、個股預設打開；其他頁面（含需要登入的管理頁）預設關閉，由使用者自己按。
- 點建議主題會關掉開關，因為那些題目是問角色本人。
- 換頁時依新頁面重設。

```mermaid
flowchart LR
    Q[輸入問題] --> S{開關打開？}
    S -->|是| V[visiblePageText：螢幕上的先放，最多 12000 字] --> A[page_ask：只根據本頁回答]
    S -->|否| C[原本的角色問答]
```

## 開發方法

- 擷取規則在 `src/scripts/pageContext.ts`：只取看得到的文字，跳過選單、頁尾、聊天視窗與隱藏內容；表格同一列放同一行，數字才不會跟名稱分開。
- 開關在 `QAPlatform.astro`（`#askPageToggle`），送出在 `QABot.astro` 的 `questionPayload`。
- 後端說明見 maya-sawa `docs/CHAT_SETTINGS.md`；先部署後端再部署前端。
- 測試：`tests/home/pageContext.test.ts`。
