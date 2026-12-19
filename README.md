# TY Multiverse Frontend

![Astro](https://img.shields.io/badge/Astro-Framework-FF5D01.svg) ![React](https://img.shields.io/badge/React-UI-61DAFB.svg) ![TypeScript](https://img.shields.io/badge/TypeScript-Enabled-3178C6.svg)

> The main frontend application unifying multiple project domains through a modern Astro and React hybrid architecture.

Technical SEO policy and SSR sitemap workflow: [docs/SEO.md](docs/SEO.md).

## Table of Contents

- [Background](#background)
- [Architecture](#architecture)
- [Design Patterns](#design-patterns)
- [Other](#other)

## Background

### 系統概述

TY-Multiverse 前端為多維度管理系統，包含：
- **Frontend (Astro)** - 主前端應用（`astro@6`，需 Node.js >= 22.12.0）
- **Video Service (Node.js)** - 影片合併服務（`video-service/` 目錄）

### 核心技術與架構設計

#### 技術棧
- **前端框架**：Astro + React，靜態生成與動態交互
- **後端服務**：多服務架構（FastAPI、Spring Boot）
- **數據層**：PostgreSQL、MongoDB、Redis
- **即時通訊**：WebSocket + RabbitMQ 事件驅動

#### 權限驗證機制（三層）
- **管理員層**：`manage-users` 角色，訪問管理面板
- **用戶層**：標準 JWT token 驗證
- **訪客層**：基本 token 檢查或公開訪問

#### 系統核心設計模式

##### Producer–Consumer 架構
1. **非同步計數系統**：前端事件 → Redis 佇列 → Consumer 批次更新 MongoDB
2. **AI 問答系統**：三階段管道（查詢預處理 → Embedding → LLM 生成）
3. **即時通知**：事件 → RabbitMQ → WebSocket 推送

#### 多層快取策略
- **Client 層**：localStorage 持久化
- **Server 層**：Redis 高速快取
- **Cache Key 設計**：語言、用戶、查詢條件組合鍵

## Architecture

### 整體架構

```mermaid
graph TD
    Browser["瀏覽器"] --> Pages["Astro SSR 頁面 (src/pages/*.astro)"]
    Browser --> Islands["React islands (src/components/*.tsx)"]
    Browser --> LocalStore["localStorage 快取 (主題、語系、角色資料)"]

    subgraph Frontend["ty-multiverse-frontend (Node standalone, astro.config.mjs)"]
        MW["middleware.ts (舊網址 301、安全標頭)"]
        Pages
        Islands
        Scripts["前端模組 (src/scripts/*)"]
        ApiRoutes["SSR API 路由 (src/pages/api/*)"]
        ClientSvc["前端 API 服務 (src/services/api/*)"]
        ServerSvc["伺服器端服務 (src/services/server/*)"]
        I18n["i18n 字串 (src/storages/i18n.json)"]
    end

    MW --> Pages
    Pages --> Scripts
    Pages --> I18n
    Islands --> ClientSvc
    Scripts --> ClientSvc
    Scripts --> ApiRoutes
    ApiRoutes --> ServerSvc

    ClientSvc -->|"HTTP (PUBLIC_TYMG_URL)"| Gateway["ty-multiverse-gateway"]
    Gateway --> Backend["ty-multiverse-backend"]
    ClientSvc -->|"HTTP /maya-sawa/qa 等"| Maya["maya-sawa (FastAPI)"]
    ServerSvc -->|"HTTP (MAYA_SAWA_INTERNAL_URL)"| Maya
    ApiRoutes -->|"HTTP (TYMG_INTERNAL_URL)"| Gateway
    ClientSvc -->|"登入導向 (PUBLIC_SSO_URL)"| SSO["Keycloak SSO"]
    ServerSvc -->|"上傳服務員圖片"| Drive["Google Drive API"]
    Pages -->|"角色圖片"| Images["People 圖片伺服器 (PUBLIC_PEOPLE_IMAGE_URL)"]
```

### Astro 組件架構（src/pages、src/layouts、src/components）

```mermaid
graph TD
    A["Astro Pages (src/pages/*.astro)"] --> B["BaseLayout.astro"]
    B --> C["Nav.astro / Footer.astro"]
    B --> D["頁面內容 slot"]
    C --> E["ThemeToggle.tsx (React island)"]
    D --> F["React islands (client:load、client:visible 或 createRoot 掛載)"]
    F --> G["AiTokenUsageDashboard.tsx"]
    F --> H["RunpodCostDashboard.tsx"]
    F --> I["ResearchZone (首頁)"]
    F --> J["PeopleManagement.tsx"]
    F --> K["SkillsBubbleChart.tsx (D3)"]
```

### SSR API 路由（src/pages/api）

```mermaid
graph LR
    Client["瀏覽器"] --> Market["/api/market/* (dashboard、reports、portfolio、notifications…)"]
    Client --> Search["/api/search/benchmark"]
    Client --> Runpod["/api/runpod/cost"]
    Client --> People["/api/people/avatar、assistant"]
    Client --> Blog["/api/blog/*"]
    Market --> Reads["homePublicReads.ts 等 (src/services/server)"]
    Search --> Reads
    Blog -->|"blog.ts 代理 /blog"| Maya
    Runpod -->|"/runpod/internal/cost"| Maya["maya-sawa"]
    Reads --> Maya
    People -->|"驗證"| Gateway["ty-multiverse-gateway"]
    People -->|"assistantAssignment.ts"| Drive["Google Drive API"]
```

### API Gateway 路由架構

```mermaid
graph TD
    A["前端請求 (PUBLIC_TYMG_URL/tymg/*)"] --> B{"Spring Cloud Gateway"}
    B --> C["ty-multiverse-backend REST API"]

    subgraph Routes["Gateway Routes (/tymg/**)"]
        D["/people/** People Management"]
        E["/weapons/** Weapon Management"]
        F["/gallery/** Gallery Management"]
        G["/deckofcards/** Game APIs"]
        H["/auth/** 與 /keycloak/** Authentication"]
    end

    B --> D
    B --> E
    B --> F
    B --> G
    B --> H

    D --> C
    E --> C
    F --> C
    G --> C
    H --> C
```

### 問答系統架構（src/components/QABot.astro、src/services/api/qaService.ts）

```mermaid
sequenceDiagram
    participant U as 使用者
    participant Q as QABot.astro
    participant S as qaService.ts
    participant M as maya-sawa
    U->>Q: 輸入問題
    Q->>S: query()
    S->>M: POST /maya-sawa/qa/query
    M-->>S: 回答
    S-->>Q: 顯示回答
```

### CI/CD Pipeline

```mermaid
graph LR
    A["push 到 GitHub"] --> B["GitHub Actions image.yml"]
    B --> C["docker build 與 push 到 ghcr.io"]
    C --> D["Jenkinsfile: Wait for GitHub Actions"]
    D --> E["Jenkinsfile: Deploy to Kubernetes (k8s/)"]
```

## Design Patterns

### 🎯 設計模式 (Design Patterns)

- **外觀模式 (Facade Pattern)**: 透過統一的 Service 層封裝 API 呼叫，對 UI 層隱藏後端與網路請求的複雜度。
- **組件模式 (Component Pattern)**: 透過 Astro 與 React 的混合架構將 UI 劃分為獨立、高重用性的組件。
- **觀察者模式 (Observer Pattern)**: 運用 React 的狀態管理與 Hook 機制，實現組件視圖對底層數據變化的響應。

## Other

### People 模組 API 端點

| API 端點 | 方法 | 描述 |
|---------|------|------|
| `/api/people/names` | GET | 獲取所有角色名稱 |
| `/api/people/get-by-name` | POST | 根據名稱查詢角色 |
| `/api/people/update` | POST | 更新角色資訊 |

### Video Merge Service

影片合併服務位於 `video-service/` 目錄，提供：
- 合併 4 個 480x832 影片為 1920x1080
- 自動去背（偵測黑色/綠色背景）
- 輸出支援透明度的 WebM 格式

服務 URL：`http://localhost:3000`（dev）/ `https://video.tatdvsonorth.com`（prod）

> 啟動指令、API 測試範例、Article Sync 操作、Video Service 部署、Troubleshooting 請見 [AGENTS.md](AGENTS.md)。
