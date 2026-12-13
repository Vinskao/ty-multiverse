# 首頁「空頭見底訊號」

```mermaid
flowchart LR
  CIER[CIER 台灣製造業 PMI] --> M[maya-sawa /market/dashboard/macro]
  FRED[FRED WALCL、RRPONTSYD] --> M
  M --> R[Astro /api/market/dashboard/bottom-signal<br>伺服器端計算，快取 5 分鐘]
  R --> C[首頁卡片]
```

| 條件 | 規則 |
|------|------|
| PMI 跳升 | 單月回升 ≥ 1.5 點，且前一個月是近 3 個月最低 |
| 聯準會買債 | WALCL 13 週增加 ≥ 1%（排除準備金管理購買的小幅波動） |
| ON RRP | 僅供參考，不列入判定 |

兩項成立＝強烈見底訊號；一項＝僅一項成立。

限制：美國 ISM PMI 目前沒有資料，日、韓 PMI 未收錄，所以製造業端只看台灣。門檻是判斷用的設定，未做歷史回測（PMI 只有 12 個月歷史）。

## 開發方法

邏輯在 `src/scripts/market/bottomSignal.ts`，先寫 `tests/market/bottomSignal.test.ts`。門檻為檔案開頭的常數。
