# 部署前測試關卡

推到 `dev` 後，GitHub Actions 先跑整套 Vitest；全部通過才建映像，Jenkins 等到建置成功才部署。

```mermaid
flowchart LR
  P[push 到 dev] --> T[test job：npx vitest run]
  T -- 失敗 --> X[不建映像；Jenkins 不部署]
  T -- 通過 --> I[image job：建置並推送]
  I --> J[Jenkins scripts/deploy_wait.py 看到 success]
  J --> D[滾動更新]
```

`ci/**` 分支與 pull request 只跑 `test`，不建映像。

## 開發方法

- 改畫面文字或版面時，同一個 commit 更新對應測試；很多測試是直接比對原始碼字串。
- 在 Linux（LF 換行、UTC）上跑。Windows 的 CRLF 會讓少數比對字串的測試結果不同，以 CI 為準。
- 緊急情況要略過關卡，必須改 workflow 並說明原因；不要刪測試換綠燈。
