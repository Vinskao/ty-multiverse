# 分享一次跑步

```mermaid
flowchart TD
    A[卡片「分享」] --> B{要分享什麼}
    B -->|限時動態影片| C[瀏覽器內逐格畫 1080×1920]
    P[(跑步照片<br/>maya-sawa site-photo/run)] --> C
    N[創辦人影片截圖<br/>沒上傳照片時的預設] --> C
    N --> G
    C --> D[MediaRecorder 錄成 MP4，約 11 秒]
    D --> E[系統分享選單，或下載]
    B -->|連結| F["/run/路線 id"]
    F --> G[社群抓預覽圖<br/>/api/run-image/id.png]
    P --> G
    F --> H[訪客看到這次的 3D 路線]
    O[擁有者「更換背景照片」] -->|PUT，管理員權限| P
```

- **連結**：`/run/<id>` 有自己的標題與預覽圖。舊的 `/#run-<id>` 仍可開啟。隱藏或不存在的路線導回首頁。
- **貼文要會動，一定要傳影片檔。** Facebook 等平台對外部連結只顯示靜態預覽圖（2026-12-23 使用者實測），選單上直接寫明。
- **影片**：在分享者的瀏覽器產生，不上傳、不佔伺服器。錄影時先暫停 3D 重播，否則手機會卡住；中途切走頁面，進度會停下來等。
- **時間**：影片中途只算移動時間，再依正式時間等比例換算，結尾等於紀錄上的時間。
- **預設照片**：`/about` 創辦人影片第 2 秒，直式 `public/assets/run-photo-story.jpg`、橫式 `src/assets/run-photo-card.jpg`；上傳的照片會蓋掉它。
- **照片**：存 maya-sawa 資料庫一張，換了就覆蓋。上傳前縮到 1920 px，伺服器會刪掉拍攝地點等附加資訊。照片和預覽圖都是公開的。

## 檔案

| 檔案 | 內容 |
|---|---|
| `src/scripts/home/runShare.ts` | 網址、路線在畫面上的位置、每一格的數字 |
| `src/scripts/home/runVideo.ts` | 錄影、照片縮圖 |
| `src/scripts/home/runFlyoverPanel.ts` | 分享選單（`makeStory`）與 3D 重試 |
| `src/services/server/runImage.ts` | 預覽圖；數字用 `runImageGlyphs.json` 的外框畫，因為正式映像沒有字型 |
| `src/pages/run/[id].astro` | 單次頁面 |

## 開發方法

1. 位置與數字是純函式，先寫 `tests/home/runShare.test.ts`，座標用虛構的。
2. 錄影要用真瀏覽器驗：錄完用 `ffprobe` 看是不是 h264、1080×1920，再抽幾格看畫面。軟體繪圖的無頭瀏覽器太慢，會錄不完。
3. 預覽圖直接開 `/api/run-image/<id>.png`；社群會快取，換照片後舊貼文不會變。
