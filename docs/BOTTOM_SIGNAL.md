# 首頁「空頭見底訊號」

```mermaid
flowchart LR
  M[maya-sawa /market/dashboard/macro] --> R[Astro /api/market/dashboard/bottom-signal<br>伺服器端計算，快取 5 分鐘]
  R --> S[訊號：聯準會暫停升息＋台灣 PMI 上升]
  R --> C[情境比較：2008／2018／2022]
  S --> H[首頁卡片]
  C --> H
```

| 條件 | 規則 |
|------|------|
| 聯準會暫停升息 | `DFEDTARU` 100 天以上沒有調升（代替「宣布暫停」，系統沒有聲明文字可判讀） |
| 台灣 PMI 上升 | `TW_PMI` 高於前一個月 |

兩項成立＝空頭結束訊號。這是 2019 年初的情境；2022 年美股在聯準會仍升息時就已落底，所以這個訊號不是每次都適用。

「聯準會大量買長債」：`WSHONBNL`（中長期公債）＋`WSHOMCB`（MBS）13 週增加 1,000 億美元以上，標「危機級寬鬆」，只顯示、不列入判定。
不用總資產 `WALCL`：它含對銀行的放款（2023 年縮表中仍跳升），也含維持準備金的短期國庫券購買。

## 情境比較

六個指標（利率與失業率取 6 個月變化、CPI 年增、10Y−2Y、Baa 利差、VIX）對照 2008-09、2018-12、2022-06 的 FRED 月底值。
單項相似度 `max(0, 1 − |現值 − 當時| ÷ (2 × scale))`，六項平均。`scale` 是自訂值，在 `FACTORS`。

## 開發方法

邏輯在 `src/scripts/market/bottomSignal.ts`，先改 `tests/market/bottomSignal.test.ts`。歷史讀數寫死在 `FACTORS`，要加年份就加一欄。
