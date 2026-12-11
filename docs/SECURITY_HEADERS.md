# 安全回應標頭（2026-12-11）

全部在 `src/middleware.ts` 加上；測試 `tests/site/contentSecurityPolicy.test.ts`。HSTS 由 ingress 送出，不在這裡。

| 標頭 | 值 | 範圍 | 擋什麼 |
|---|---|---|---|
| `X-Content-Type-Options` | `nosniff` | 所有回應（含 JSON） | 瀏覽器把 JSON／文字猜成腳本執行 |
| `Referrer-Policy` | `strict-origin-when-cross-origin` | 所有回應 | 外連時洩漏完整網址（含 `?username=`） |
| `Permissions-Policy` | 攝影機、麥克風、定位、付款、USB、藍牙、序列埠全關 | 所有回應 | 頁面或嵌入的廣告 iframe 要求這些權限 |
| `Content-Security-Policy` | `frame-ancestors 'self'; object-src 'none'; base-uri 'self'` | HTML | 別的網站把我們的頁面嵌進去騙點擊、`<object>` 外掛、竄改 `<base>` |
| `X-Frame-Options` | `SAMEORIGIN` | HTML | 同上，給不認得 `frame-ancestors` 的舊瀏覽器 |
| `Cross-Origin-Opener-Policy` | `same-origin-allow-popups` | HTML | 別的視窗透過 `window.opener` 操作我們的頁面；我們自己開的彈窗照常 |
| `Content-Security-Policy-Report-Only` | `default-src 'self'; ...` | HTML | 只報告、不擋 |

## 為什麼腳本政策還不強制

完整的 `script-src` 會擋到 Monetag 廣告、Astro 的行內腳本、Spotify 與 Credly 嵌入。要先收集違規清單（加 `report-to` 端點）再逐項放行，否則會直接讓網站壞掉。強制的那幾項都只管「誰能嵌入我們」與外掛，不碰任何腳本、樣式、廣告。

## 規則

- 路由自己設了同名標頭時以路由為準（middleware 只補沒有的）。
- 沒關 `browsing-topics`：廣告商可能用它，關了會影響收入。
- 參考：朋友的 Vercel 網站（`default-src 'none'`、腳本 SRI、HSTS preload）。HSTS preload 要另外到 hstspreload.org 申請，而且所有子網域都必須是 HTTPS，未做。

```mermaid
flowchart LR
  R[請求] --> M[middleware.ts]
  M -->|舊網域| X[301]
  M --> N[頁面或 API 回應]
  N --> C[所有回應：nosniff、Referrer、Permissions]
  C -->|text/html| H[再加：CSP 三項、X-Frame-Options、COOP、CSP report-only]
  C -->|其他| O[原樣送出]
```
