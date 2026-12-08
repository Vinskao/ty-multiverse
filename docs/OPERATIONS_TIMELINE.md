# Git commit 數量與 AI token 費用

```mermaid
flowchart TD
  A[前端部署分支 Git 歷史] --> B[Jenkins 產生 UTC 每日件數]
  B --> C[前端映像內的公開 JSON]
  D[既有 AI 使用紀錄每日 API] --> E[合併同一組 UTC 日期]
  C --> E
  E --> F[左軸 Git 件數 右軸估算費用]
```

## 開發方法

1. 用前端部署分支的完整 Git 歷史，按 committer timestamp 的 UTC 日期計數。Jenkins 在 Docker build 前執行 `node scripts/generate-commit-counts.mjs`。公開檔只含日期、件數與涵蓋區間。這一筆資料不需要額外憑證。
2. 重用儀表板可取得的全部每日費用，依日期加總所有模型與供應商的估算美元費用。共用 X 軸從 Git 快照與 token 費用來源兩者較早的可用日期延伸至今天；兩個 Y 軸各從零開始。來源覆蓋期間內的空日為零，區間外留空，並在圖上標示完整日期範圍。
3. 本機先產生 JSON，再啟動前端。測試指令為 `node node_modules/vitest/vitest.mjs run tests/site/operationsTimeline.test.ts`。測試覆蓋跨日、加總、零值及資料截止。部署後載入首頁的「產品運作資訊 · AI 使用紀錄」，核對兩條序列與 Git 快照日期。
