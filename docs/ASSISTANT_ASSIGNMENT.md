# Group 服務員指派

在 /palais/group 開啟角色後，點人物關係內的「指派為服務員」。目的地是 Google Drive 的 [assistants 資料夾](https://drive.google.com/drive/folders/1GgSBrRyYQ-ggI7R4KZ6cA-KkH4rnCD7R)。角色以原始立繪的檔名上傳，例如 Wavo.png。

```mermaid
flowchart TD
    A[人物關係的指派按鈕] --> B[Astro 上傳端點]
    B --> C[既有管理員授權]
    C --> D[Google Drive 查詢同名 PNG]
    D -->|已存在| H[回傳 Drive 檔案 ID]
    D -->|尚無檔案| E[圖片服務讀取角色原圖]
    E --> F[Drive 可續傳上傳]
    F --> H
```

```mermaid
stateDiagram-v2
    [*] --> Ready
    Ready --> Uploading: 點擊
    Uploading --> Assigned: Drive 回傳檔案 ID
    Uploading --> Failed: 權限、來源或上傳失敗
    Failed --> Uploading: 再試一次
```

## 憑證

以可在目的資料夾新增檔案的 Google 帳號授權 Drive API。OAuth scope 須能讀取該資料夾的現有檔案並新增檔案。將離線使用者授權的 OAuth client ID、client secret 及 refresh token 分別透過部署 Secret 注入 Astro 執行環境，鍵名為 ASSISTANT_DRIVE_CLIENT_ID、ASSISTANT_DRIVE_CLIENT_SECRET、ASSISTANT_DRIVE_REFRESH_TOKEN。

## 測試

執行 `npx vitest run tests/palais/assistantAssignment.test.ts tests/palais/profilePanel.test.ts`。測試涵蓋權限、原圖和固定目的地、重試查重，以及切到關係角色後的上傳回饋。正式 Google 授權與實際寫入需在部署 Secret 備妥後驗證。

## 開發方法

1. 先測試關係卡切換角色後傳入的角色名稱，確保慢速載入結束時仍顯示同一筆指派進度。
2. 沿用 /auth/admin 驗證 Keycloak 的 manage-users 角色，並沿用 avatar 端點的圖片來源配置。瀏覽器只送角色名稱，讓伺服器固定選取原始 PNG 和目的地。
3. Drive 上傳開始前查詢同名 PNG，保留資料夾裡既有的角色圖。同一個 Astro 程序合併同角色的並行上傳。
4. 部署前用模擬 Drive 授權及上傳回應驗證。完成環境授權後，用首次指派的角色端到端確認檔名與目錄，再按一次驗證沒有新增重複檔案。
