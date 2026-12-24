# TY Multiverse 廣告處理方案

更新日期：2026-12-24

## 目前狀態（2026-12-24）

- **AdSense 申請的網站是 `tymultiverse.cc`**（舊網域 `tatdvsonorth.com` 不再使用）。所有權已驗證，`/ads.txt` 可讀。
- 2026-11-23 Google 的回覆是「需要處理：低價值內容」。對策是 `/tools/*` 的獨立入口（[STANDALONE_TOOLS.md](STANDALONE_TOOLS.md)）：每頁一個服務、有完整說明與資料來源、免登入、不放其他廣告網路。
- **2026-12-24 已重新送審**（七個入口上線後），後台狀態為 Getting ready／Review requested。結果通常要幾天到數週，Google 寄信通知；再被退回時先看理由，不要連續重送。
- **AdSense 廣告只放在 `/tools/*`**（使用者 2026-12-24 指示）。程式已寫好（`src/scripts/ads/adsense.ts`、`src/components/tools/ToolAd.astro`），`ADSENSE_TOOL_UNIT` 空白時不佔版面、不送出任何請求。
- Monetag 仍在原本的公開頁，不會出現在 `/tools/*`；位置規則見技能 `publisher-ad-placement`。
- 網站沒有付費會員或收費流程，文案不能暗示有客戶或收入。`/about` 履歷不放廣告。

### 核准後要做的事

1. 在 AdSense 後台建立一個「多媒體廣告」單元，把單元編號填進 `ADSENSE_TOOL_UNIT`，跑 `tests/tools/toolAd.test.ts` 後部署。
2. 收款資料、稅務資料只能由使用者本人填。
3. 自己不點廣告，也不請別人點。

## 參考網站觀察：fap-nation.org

2026-10-29 檢視首頁時，頁面可見 Dreemy AI、CrushOn AI 與 AIChatting 等導流連結；Dreemy 的連結帶有 `via=fap-nation` 參數，顯示該入口至少包含合作或推薦導流。這些連結屬於可見的推廣入口，不能因此斷言網站上的所有橫幅、彈出或其他廣告都由同一家網路供應。

目前無法從可索引頁面或 `ads.txt` 確認其顯示型廣告供應商。網站的原始頁面受 Cloudflare 驗證阻擋，故沒有足夠證據將其廣告歸因於某一特定成人廣告網路。廣告商也可能依地區、裝置、時段與使用者狀態改變。

可複核來源：

- [fap-nation.org 首頁](https://fap-nation.org/)：可見推廣入口。
- [Dreemy AI 導流網址](https://www.dreemy.ai/?nsfw=true&via=fap-nation)：包含 `via=fap-nation` 推薦參數。

這類成人網站的廣告模式與 TY Multiverse 的投資研究及求職作品定位不相符，不應照搬彈出視窗、成人廣告、低品質聯盟導流或自動跳轉。

## TY Multiverse 的廣告原則

1. **只在審核通過後上線。** 確認 AdSense 後台顯示網站核准、政策中心沒有待處理問題，再部署廣告程式碼。不得以「已連結網站」或「已送審」對外宣稱廣告已啟用。
2. **保留研究閱讀體驗。** 優先考慮首頁內容之間一個明確標示的原生廣告區，或頁尾附近的單一展示位置。研究圖表、報告清單、表格、登入、上傳及作答介面不放廣告；不使用彈出、插頁、自動播放或誤觸式版位。
3. **廣告要可辨識。** 每個版位標示「廣告」或「贊助」，與研究內容、投資主張、資料來源和個人投資紀錄分開。付費合作不得偽裝成獨立研究結論。
4. **先確認頁面和帳戶政策。** Google 的政策禁止在含有露骨性文字、圖片、影音或遊戲等內容上變現，也會限制其他性暗示內容的廣告需求。投放前確認網站所有廣告頁面和使用者生成內容均符合當期政策，並定期查看 AdSense Policy Center。
5. **控制資料收集。** 採用廣告 Cookie 或個人化廣告前，確認適用的隱私告知、同意管理及地區法規要求；未確認前不自行增加追蹤像素或外部廣告 SDK。
6. **避免干擾和商譽風險。** 不購買灌水流量，不以點擊廣告換取獎勵，不放成人、賭博、加密投機或其他與研究服務不相稱的廣告。
7. **保留可撤回能力。** 版位由單一元件控制，可以在政策警告、效能退化或使用者回饋時快速停用；停用不影響研究資料及主要功能。

Google 官方政策：

- [Google Publisher Policies and Publisher Restrictions](https://support.google.com/adsense/answer/10008391?hl=en)：說明政策違規與限制性內容，以及政策中心的處理方式。
- [Google Publisher Policies](https://support.google.com/publisherpolicies/answer/10502938?hl=en)：發布商內容政策。
- [Sexually explicit content](https://support.google.com/publisherpolicies/answer/10438119?hl=en)：Google 禁止變現的性露骨內容範例。
- [Sexual content](https://support.google.com/publisherpolicies/answer/10400657?hl=en)：受限的性相關內容範圍；可能導致廣告量減少或沒有廣告。

## 設計一致性

網站採用黑／白／螢光萊姆作為共同視覺基礎：黑色或深色作為主要舞台，亮色只用於導覽焦點、重要操作、數據狀態與少量強調。全站沿用一致的字級階層、圓角、細邊框、留白和按鈕語言；圖表與研究資訊維持高密度，但先顯示結論、來源和日期，再展開細節。首頁突出產品與研究流程，`/about` 繼續完整呈現履歷，其他頁面則沿用同一組色彩與互動規則。
