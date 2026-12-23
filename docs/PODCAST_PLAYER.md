# 導覽列 Podcast 播放器

```mermaid
flowchart LR
    R[maya-sawa podcast.xml] --> J["/api/podcast.json<br/>中文集數，新到舊"]
    J -->|第一次打開才抓| P[導覽列浮動面板]
    P --> A[播放、上一集、下一集、其他集數]
    A -->|換頁不中斷| A
```

- 元件 `src/components/PodcastPlayer.astro`，行為 `src/scripts/navigation/podcastPlayer.ts`，節目清單解析 `src/services/server/podcastEpisodes.ts`。
- 外觀用全站共用的 liquid glass（`src/styles/liquid-glass.css`），`nav.css` 只管排版；清單高度留出右下圓形按鈕的位置。
- 預設停在最新一集，按播放才出聲。關掉面板聲音繼續，按鈕上的橘點表示播放中。
- `transition:persist` 讓換頁時同一個 `<audio>` 留著，不要在換頁時重建它。

## 開發方法

清單與面板行為由 `tests/home/podcastPlayer.test.ts` 用固定的 RSS 片段驗證；版面用 1440 與 390 px 截圖看過。
