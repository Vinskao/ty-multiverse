# 首頁功能牆與每日檢查

清單在 `src/storages/featureWall.json`（三排；每格 title、tag、href、hue、image），元件 `src/components/HomeFeatureWall.astro`，
滑動 `src/scripts/featureWall.ts`。只放交易產品功能，不放 Palais、Wildland、關於、聯絡；訪客看不到內容的區塊不放。

```mermaid
flowchart LR
  list[featureWall.json] --> wall[首頁功能牆]
  wall -->|點格子| target[頁面或 #區塊]
  target --> keep["keepAtHash：上方內容晚載入時，再捲回該區塊"]
  cron[GitHub Actions 每天 07:17] --> check[check-feature-wall.mjs]
  list --> check
  check -->|未登入開正式站每一格| target
  check -->|任一格失敗| mail[GitHub 寄失敗信]
```

## 檢查什麼

每一格用未登入的無頭 Chrome 打開：HTTP 小於 400（5xx 等 20 秒再試一次）、沒有被導去登入頁、`#區塊` 存在且有內容、
畫面停在該區塊、封面圖讀得到。手動跑：`node scripts/check-feature-wall.mjs [網址]`。

## 開發方法

1. 加一格：改 `featureWall.json`，有封面就放 `public/wall/`（480×270 webp），中文標題與標籤補 `literalEn.json`。
2. `tests/home/featureWall.test.ts` 在原始碼層面擋：區塊 id 存在、英文齊全、沒有非產品連結。
3. 部署後跑一次檢查腳本（或在 Actions 按 Run workflow）；只看原始碼看不出訪客實際看到什麼。
4. 檢查規則改在腳本的 `judge()`，測試在 `tests/home/featureWallCheck.test.ts`。
