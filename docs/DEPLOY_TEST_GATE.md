# 部署前測試關卡

推到 `dev` 後，GitHub Actions 先跑整套 Vitest；全部通過才建映像，Jenkins 等到建置成功才部署。

```mermaid
flowchart LR
  P[push 到 dev] --> T[test job：npx vitest run]
  T -- 失敗 --> X[不建映像；Jenkins 不部署]
  T -- 通過 --> I[image job：建置並推送]
  I --> J[Jenkins scripts/deploy_wait.py 看到 success]
  J -- 斷線：20 秒後再問 --> J
  J --> D[滾動更新]
```

`ci/**` 分支與 pull request 只跑 `test`，不建映像。

## 開發方法

- 等待時連線中斷、逾時或 GitHub 回 5xx／429，20 秒後再問，最多等 40 分鐘；憑證被拒則立刻中止。只有看到 success 才部署（2026-12-26 一次斷線讓建好的前端沒有上線）。
- 改畫面文字或版面時，同一個 commit 更新對應測試；很多測試是直接比對原始碼字串。
- 在 Linux（LF 換行、UTC）上跑。Windows 的 CRLF 會讓少數比對字串的測試結果不同，以 CI 為準。
- 緊急情況要略過關卡，必須改 workflow 並說明原因；不要刪測試換綠燈。

## 與後端共用的範例資料

`tests/fixtures/contracts/*.json` 是 maya-sawa `contracts/` 的複本，前後端測試用同一份。
`test` job 會和 maya-sawa `main` 比對，不一致就不建映像。GitHub 暫時給不出檔案時會重試約 80 秒，仍讀不到就停下並寫明是讀不到，不是不一致。改欄位時先改後端並推上 `main`，再複製到這裡。
正式站冒煙檢查放在 maya-sawa（`scripts/smoke.py`，每 3 小時跑一次，也涵蓋前端部署）。

