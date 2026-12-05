# 首頁完賽預測與週跑量

展開首頁跑步區塊後，顯示 10 公里、半馬、全馬的估計完賽時間及平均配速。訓練區顯示台北時間週一到今天的純跑步里程、每日里程，以及距離 25 km 參考週目標的差值。六小時全馬的平均配速約為 8:32/km。

```mermaid
flowchart TD
    A[公開健康摘要的跑步紀錄] --> B[按目標距離挑選參考跑]
    A --> C[本週每日跑量與剩餘里程]
    B --> D[10 公里、半馬、全馬預測]
    A --> E[每週回測較長距離的實際耗時]
    E --> F{留出資料的誤差下降至少 5%}
    F -->|通過| G[更新公式參數並部署]
    F -->|資料不足或未通過| H[保留目前公式]
    G --> B
```

## 開發方法

1. 沿用首頁公開摘要的單次跑步資料和既有載入狀態。週跑量以台北時間週一為起點，扣除已跑公里數後最低顯示 0。25 km 是可比較的訓練參考值，取接近 [Hal Higdon 初階全馬計畫](https://www.halhigdon.com/training-programs/marathon-training/novice-1-marathon/) 的起始週里程。
2. Riegel 公式為 `目標秒數 = 參考秒數 × (目標距離 ÷ 參考距離)^指數`，預設 1.06。坡度、配速策略及耐力會影響外推，尤其是全馬。[Riegel 外推的賽事驗證研究](https://pubmed.ncbi.nlm.nih.gov/27570626/)
3. 每週校準用近 180 天有較短歷史跑可比的 10 km 以上跑步。每個日期最多採一筆，以時間順序將最近四筆留作驗證、其餘至少八筆用來選擇 1.02 至 1.20 的候選指數。更新需要對現用和預設指數的驗證誤差均有至少 5% 的改善，且驗證日期均晚於上次採用的驗證日期。實際驗證目標是跑步紀錄耗時，訓練時的跑速也會影響結果。
4. 排程用公開摘要，不需要憑證。先執行 `node --experimental-strip-types scripts/calibrate-running.mjs` 試跑，有通過的候選才加 `--apply` 更新版本控制中的 `src/storages/raceModel.json`，通過測試後提交、推送到 `dev` 並確認部署。每次執行只輸出樣本數與模型參數。
5. （2026-12-06）10 公里優先採用近 90 天 9.5 至未滿 20 km 的紀錄，缺少時回退近 90 天至少 5 km 的紀錄。半馬優先用同期至少 20 km 的紀錄，全馬優先用同期至少 40 km 的紀錄，各範圍內取最佳等效時間。缺少近期長跑時，最多回看 53 週的至少 20 km 紀錄，若其等效時間較慢，可減少用短跑外推長跑的樂觀偏差。每個距離都呈現自己的參考紀錄。每週回測仍調整公式指數。

## 測試

先加入預測、跑量、跨語言呈現及校準驗證測試，再實作。執行 `node node_modules/vitest/vitest.mjs run tests/home/racePrediction.test.ts tests/home/raceCalibration.test.ts tests/home/healthProgress.test.ts tests/home/healthRecord.test.ts tests/lang/literalCoverage.test.ts`。
