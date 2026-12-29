# TY Multiverse Development Guidelines (AGENTS.md)

Group 人物關係的服務員圖片上傳：[流程與開發方法](docs/ASSISTANT_ASSIGNMENT.md)。

首頁 Git commit 數量與 AI token 費用雙軸圖：[流程與開發方法](docs/OPERATIONS_TIMELINE.md)。

首頁完賽預測、每週跑量與校準排程：[流程與開發方法](docs/RUNNING_PREDICTIONS.md)。

LinkedIn 職缺審核面板：[流程與開發方法](docs/LINKEDIN_JOBS.md)。

Benchmark 產業強弱與持股研究圖：[流程與開發方法](docs/BENCHMARK_MONITOR.md)。

User preference: after completing changes and relevant checks, commit and push to the appropriate existing branch by default. Preserve unrelated work and report the commit and branch; this applies to Codex and Claude.

Google 登入與電子郵件驗證流程：[docs/GOOGLE_SIGN_IN.md](docs/GOOGLE_SIGN_IN.md)。

共同研究平台與 AI 機會池的流程、開發方法與測試：[docs/COMMUNITY_RESEARCH_PLATFORM.md](docs/COMMUNITY_RESEARCH_PLATFORM.md)。

北極星指標（每週回訪的研究讀者數）、「公開投資研究的統一入口」定位與首頁搜尋／主題排行的流程：[docs/NORTH_STAR.md](docs/NORTH_STAR.md)。改首頁文案或版面前先讀。

技術 SEO、canonical、索引政策、SSR sitemap 與分享預覽：[docs/SEO.md](docs/SEO.md)。

Cookie 偏好、隱私權說明與廣告載入控制：[docs/COOKIE_CONSENT.md](docs/COOKIE_CONSENT.md)。

## Chart interaction standard

- Every data chart must expose the exact value for each plotted point. Desktop users can hover; touch users can tap; keyboard users can focus point controls. Do not rely only on browser-native SVG `<title>` tooltips.
- Keep a visible readout beside or below the chart. It must identify the date/period or category, series/indicator, formatted value, and unit. Multi-series charts show all series values for the selected x-axis position.
- Give axes clear titles and units, retain useful axis tick labels, and provide accessible names for the chart and individual points. Keep the interaction usable at mobile widths and do not obscure the chart with tooltips.
- Apply this standard consistently to market, macroeconomic, and other dashboard charts; when adding a chart, document any meaningful exception in its feature plan.

### One chart per shape (composite data points) / 同走勢只畫一張圖

- Before adding a chart, check whether its series is derived from, or moves in lockstep with, a series already drawn. If so, do **not** add a second chart: draw one chart and show every related value in the same readout (a composite data point), e.g. `68.84% · 178.52億 股`.
- Typical duplicates: a share and its count (`holding % = shares ÷ shares outstanding`); bounds of one range (Fed target lower/upper); policy rates that move together (CBC rediscount / secured loan / short-term loan); the same quantity in two units or currencies.
- How: in `drawMarketHistoryChart`, plot the primary field and read the other fields in its `tooltip(point, value)` via `historyValue(point, sources, field)`; the TDCC tier charts (`% · shares · holders`) and foreign holding chart are the reference. For macro charts, pass the lockstep series as `comparisons` to `buildMacroTrendChart` and set the group's charts as combined in `renderMacroDashboard`.
- Parallel groups of the same unit also share one chart, one line each: the four TDCC holder groups, Taiwan exports/imports, employed/unemployed, PMI/NMI. If their levels are too far apart for one axis (TDCC: retail ~5% vs. 1,000+ lots ~85%), plot each group's change since the first period (pp) and keep the level in the tiles and readout. Do not go back to one chart per group.
- Separate charts are right only when the shapes differ in a way the reader needs: stock vs. flow (balance vs. daily buy/sell), different measures or units (payrolls vs. unemployment rate, TWD gold vs. USD gold vs. oil), or a near-constant reference that would flatten the series (show it as a KPI tile, like the foreign-ownership legal limit).
- When you merge charts, also remove the old container from `index.astro` and every list that references its id (e.g. the futures "not available" list in `loadMarketHistory`).
- **Growth rates: month with month, year with year — with a toggle.** Never put month-over-month and year-over-year lines in one chart (a 3.7% YoY line next to 0.3% MoM lines on an axis labeled 月增率 is misleading). Any growth-rate comparison (CPI, PPI, retail sales, trade, …) is defined in `MACRO_GROWTH_CHARTS` (`src/scripts/market/macroGrowth.ts`) with the same indicators for both modes and rendered by `buildMacroGrowthChart`, which adds the 月增率比較／年增率比較 toggle (default YoY; the choice survives redraws). Published rates are classified in `PUBLISHED_RATE`; expectation/consensus series appear only in the mode they measure (CPI ones are annual). `tests/market/macroGrowth.test.ts` fails if a mode mixes rates — add new growth charts there, not as one-off code in `index.ts`.
- **Color-match every multi-line chart.** Each series has one color, used by its line, its hover marker, its y-axis labels and its readout entry (a colored dot plus the value), so a reader can tell whose number is whose. Colors come from `MACRO_SERIES_TONES` in `src/scripts/market/macroSeries.ts` and must stay distinct; pass them as the `--tone` CSS variable, because CSS class rules override SVG `stroke`/`fill` attributes. Never render a multi-series readout as one plain text string.
- **Compare related histories in one chart; different units get separate y-axes automatically.** Put related series (gold and oil; USD/TWD, JPY/USD and the dollar index) in one chart via `MACRO_MERGED_CHARTS` in `src/scripts/market/macroLayout.ts` instead of one chart each. `macroChartNeedsSeparateAxes` compares the plotted units (growth formats count as %), and when they differ the chart shares the date axis with up to three colored y-axes (left, right, outer right); same-unit charts keep one axis. Do not keep a hand-written list of separate-axis charts. Daily series on different trading calendars show the latest close on or before the hovered date, with its own date (`macroValueAtOrBefore`).

## Instrument identity / 標的身分

An instrument is identified by code **and market** (`market`: TW, US, JP, KR…; missing = TW). Overseas IBKR holdings can share digits with Taiwan codes (Tokyo 6857 Advantest vs. Taiwan 6857 宏碁智醫), so never look one up by code alone. Use `src/scripts/market/instrumentIdentity.ts`: Taiwan-only data (history, chips, ownership, fundamentals) only for `isTaiwanInstrument`, and AI analysis records via `analysisRecordCode` (`6857-JP`). Backend: `market_for_currency` in `market_dashboard_db.py` sets the market; `stock_code` in `market_selection.py` keeps overseas codes out of the Taiwan collectors.

## Number display / 數字顯示

Every number shown on a page goes through `src/scripts/format/numbers.ts`; do not hand-write `toFixed` / `toLocaleString` / `Intl.NumberFormat` for display values.

- Pick the kind, not the decimals: `numberKindFor(unit, format)` derives it from the series unit. **count** (persons, jobs, claims, shares, lots, holders) → no decimals, e.g. `199,000 人`; **percent** → two decimals `3.74%`; **pp** → two decimals, signed `+0.10 pp`; **decimal** (prices, FX, index levels) → two decimals `4,208.30`; **millions** → whole `745,021 M USD`.
- Use `formatNumber(value, kind, { signed, digits, locale })`, `formatWithUnit(value, unit, format, unitLabel)` for value + unit, and `formatAxisTick` for axes (one decimal fewer; counts stay whole).
- Published rates keep their source precision via `publishedDigits(...sources)` (two to three decimals): CBC rates move in 1/8 points, so 2.375% and +0.125 pp, never 2.38% / +0.13 pp. Computed MoM/YoY rates stay at two decimals. Dense financial tables may pass `digits: 1`.
- Missing values render `—`; a value that rounds to zero is unsigned (`0.00%`).
- `tests/format/rawFormatting.test.ts` is a ratchet on the hand-written calls still left in `index.ts` (quotes, portfolio, visit stats). It fails if the count grows; when you migrate some, lower its `BASELINE`.

## TDD / 測試驅動開發

Follow the workspace TDD rules (`../AGENTS.md`, "Test-driven development"): failing test first for bugs, test first for new logic, and backfill tests for any untested code you touch, without waiting to be asked.

- Run: `npx vitest run` (or `npx vitest run tests/market`). Tests live in `tests/<area>/*.test.ts`, mirroring `src/`.
- Pure logic does not belong in `src/scripts/index.ts`. Put it in a module under `src/scripts/<area>/` (e.g. `src/scripts/market/macroSeries.ts`, `tdcc.ts`), import it into `index.ts`, and test the module. When you edit a calculation that still lives in `index.ts`, move it out and cover it first.
- Covered so far: macro MoM/YoY/job-change math, history window, `a|b` chart code fallback, release dedupe and ordering (`tests/market/macroSeries.test.ts`); TDCC bucket folding and change series (`tests/market/tdcc.test.ts`); Taiwan portfolio projection.
- Known gaps (backfill when touched): metric tile values in `buildMacroMetric` / `macroMetricForPeriod`, readout formatting per format/unit, foreign-holding composite readout, macro commentary load/save state, market history field mapping.
- Deploy gate: GitHub Actions runs the whole suite before building the image; a red test blocks deployment. There are no accepted pre-existing failures. See [docs/DEPLOY_TEST_GATE.md](docs/DEPLOY_TEST_GATE.md).
- Post-deploy smoke + automatic rollback (Jenkinsfile): before `set image` the running image is recorded (`scripts/rollback_previous.sh record`); stage `Smoke test production` then checks only the SSR home page (`scripts/smoke_check.sh GET https://tymultiverse.cc/ 200 '</html>'`, retried). On failure the previous image is set back and the build stays red. It deliberately does not check maya-sawa/backend routes, so their outages never roll back a good frontend. Drill: run the job with `ROLLBACK_DRILL=true`. Shell tests: `bash scripts/test_smoke_check.sh && bash scripts/test_rollback_previous.sh`. `.gitattributes` keeps `*.sh` LF (CRLF breaks `sh` in the container).

## 1. Internationalization (i18n) / 多國語系

### Source of Truth / 單一來源
- **`window.AppLang`**: Defined in `public/scripts/lang.js`. Use this for all language state management.
- **Methods**: `get()`, `set(code)`, `onChange(callback)`, `getQALang()`.
- **Sync**: Always use `AppLang` to keep the QABot and UI in sync.

### Storage / 字串存放
- **`src/storages/i18n.json`**
  - **Structure**: `section.key.en` and `section.key.zh`
  - **Example**: `"home": { "heroTitle": { "en": "...", "zh": "..." } }`
  - **Placeholders**: Supports `{count}` via `data-i18n-count`

### Implementation Strategies / 實作策略
- **Client-side (Home/Work)**
  - Use `data-i18n="section.key"` attributes
  - `Nav.astro` contains the global script that translates these elements on `astro:page-load` and `AppLang.onChange`
- **Server-side / SSR (About)**
  - Reads `?lang=` search parameter
  - Initial rendering reads `?lang=`. Language toggles fetch the matching SSR variant and replace the About profile in place; do not reload the document.
  - The page script must re-run or rebind after Astro view transitions, and should preserve the shared `AppLang` source of truth.
- **Cleanup**
  - In module scripts, always keep the `onChange` cleanup function to avoid listener accumulation during View Transitions navigation
  ```javascript
  let _langCleanup = null;
  function init() {
    if (_langCleanup) _langCleanup();
    _langCleanup = AppLang.onChange(...);
  }
  ```

---

## 2. Theme & View Transitions / 主題與轉場

### Theme Persistence / 主題持久化
- **`astro:after-swap`**: In `BaseLayout.astro`, restore the `theme-dark` or `theme-light` class on `<html>` after DOM swap but before React hydration
- **FOUC Prevention**: Use an `is:inline` script in `<head>` for initial theme application

### Script Execution / 腳本執行
- **`is:inline`**: Runs on every navigation. Use for critical initialization such as `lang.js`
- **Module scripts**: Run once per session. Use `astro:page-load` to re-initialize UI logic

### Astro Island Hydration Trap / Astro Island Hydration 陷阱
- **Never place client islands inside `<noscript>`**
  - Do not put components like `<ThemeToggle client:load />` inside fallback-only `<noscript>` markup
  - In this repo, Astro may emit the island hydration runtime into that same `<noscript>` block
  - Browsers do not execute scripts in `<noscript>` during normal JS-enabled rendering, so island hydration can fail globally
- **Real failure seen in this project**
  - `SkillsBubbleChart.tsx` server-rendered the title and empty `<svg>`, but React never hydrated
  - Because hydration never started, D3 `useEffect()` did not run, so no bubbles or treemap content appeared
  - The bug looked like a D3 rendering problem, but the root cause was upstream Astro runtime placement in `Nav.astro`
- **Concrete repo example**
  - Problematic pattern was previously in `src/components/Nav.astro`
  - `ThemeToggle client:load` inside the noscript footer caused Astro hydration runtime code such as `Astro.load` and `customElements.define('astro-island', ...)` to land inside `<noscript>`
  - Fix: keep noscript content static-only, and render interactive client islands only in the normal DOM path
- **Symptoms to watch for**
  - SSR HTML is visible, but interactive island behavior never starts
  - `customElements.get('astro-island')` returns `undefined`
  - `typeof self.Astro` returns `undefined`
  - Island elements keep their `ssr` attribute after load
  - D3 or React components show shell markup only, with no client-rendered nodes
- **Debug checklist**
  1. Inspect raw page HTML, not only the post-hydration browser DOM
  2. Check whether Astro runtime snippets were emitted inside a `<noscript>` block
  3. Confirm whether the island root still has `ssr` after load
  4. If a D3 component looks empty, verify hydration before changing D3 logic
  5. Re-test with `npm run build` and a real browser load after the fix

---

## 3. UI Layout & Components / 版面與元件

- **畫面一致性（必讀）**：任何版面、樣式或文案改動先讀技能 `ui-consistency`。區塊填滿容器、卡片最多一層、左選右看、指令框只放指令、About 不寫產品代號；交付前 `node scripts/ui-audit.mjs <網址>` 在桌機與手機寬度都要 ok。
- **Release number / 版本號**：頁尾顯示 `package.json` 的版本（1.6.0 顯示「1.6」）。使用者看得到的改版把 minor +1，單純修 bug 把 patch +1；提交代碼只在滑鼠提示。

### Navbar / 導覽列
- **Controls Placement**: Place the language toggle and theme toggle inside `.menu-footer` to avoid overlapping with social icons
- **Hero Component**: Supports `title` and `tagline` slots. Wrap translatable text in elements with `data-i18n`

### CSS Tokens
- Use standard CSS variables defined in `src/styles/global.css`
- Support both `.theme-light` and `.theme-dark`

---

## 4. Development Workflow / 開發流程
1. Update `i18n.json` with new strings
2. Apply `data-i18n` attributes to HTML elements
3. If the component is dynamic, use the `getI18n` helper pattern to update text in scripts
4. Verify persistence across page navigations
5. **Every text a visitor can read exists in Chinese and English.** `tests/lang/everyText.test.ts` reads every page, component and script from the disk, so new files are covered without registering them; a missing language blocks the deploy. Write Chinese and add the English to `src/storages/literalEn.json`; text that is meant to stay in one language goes into `tests/lang/oneLanguage.json` with a reason. Every morning `.github/workflows/language-check.yml` opens the live site in both languages. Slow server: wrap refetches in `AppLang.busy(...)` for the spinner. Full checklist: skill `frontend-feature-polish`.
6. **Everything that waits says so.** Data, charts, late components, pictures and pressed buttons use `src/scripts/loading/loading.ts` or class `wait`; no spinner of its own. `tests/site/loadingSystem.test.ts` finds every new `fetch`, `import()` and island by itself and blocks the deploy until it shows the wait or `tests/site/waits.json` says why not. See [docs/LOADING.md](docs/LOADING.md).

### Build Environment / 建置環境
- This frontend requires Node.js `>= 22.12.0` for `astro build`.
- The local shell may still default to Node 20, so use the bundled workspace Node when building or testing if the runtime check fails.
- If you see `Node.js v20.x is not supported by Astro!`, rerun with the bundled executable from the workspace dependencies instead of changing app code.

---

## 5. Astro CSS Loading / Astro CSS 載入規則

### SSR CSS Rule / SSR 模式現象
- **Current project context**: `astro.config.mjs` uses `output: 'server'`, `base: '/'` (site root of https://tymultiverse.cc since 2026-10-31), and `ClientRouter` view transitions
- **Observed behavior in this repo**: under Astro v5 SSR dev mode, CSS imported only inside sub-components or page scripts, and even scoped inline `<style>` blocks inside sub-components, may not be collected into the server-rendered `<head>` on hard reload
- **Symptom**: HTML renders, but the page looks unstyled or partially styled. Some styles may appear only after HMR, while hard reload loses them

### Current Global Fix / 目前全域方案
- **Single source of stylesheet loading**: `src/layouts/BaseLayout.astro` is the root stylesheet manifest for this project
- **Preferred strategy**: import external files from `src/styles/*.css` in `BaseLayout.astro` via `?url`, then emit explicit `<link rel="stylesheet">` tags there
- **Why this is preferred**
  - works in Astro v5 SSR dev mode
  - survives hard reload
  - avoids page-by-page drift
  - avoids relying on sub-component CSS collection

### Rules / 使用規則
- Do not rely on `import '../styles/foo.css';` inside components for critical page styling
- Do not rely on scoped inline `<style>` blocks inside sub-components for critical page styling under the current SSR setup
- Do not spread page-level `?url` stylesheet links everywhere unless a page truly needs an isolated one-off stylesheet
- When adding a new external stylesheet, register it in `BaseLayout.astro` first
- `BaseLayout.astro` still keeps `<slot name="head" />` for real one-off head entries, but stylesheet loading should default to the layout manifest

### Component Style Extraction Rules / 元件樣式抽離規範
- If a reusable Astro component needs non-trivial styling, prefer extracting its `<style>` block into `src/styles/<component-name>.css`
- Register the extracted stylesheet in `BaseLayout.astro` instead of depending on Astro scoped-style collection
- When moving scoped styles into global CSS, add a stable component root class if selectors are too generic
  - Good examples:
    - `class="portfolio-preview card"`
    - `class="contact-cta"` on `<aside>`
    - `class="call-to-action"` on `<a>`
- Prefer tightening selectors over adding extra wrapper elements unless structure truly requires a wrapper
- Avoid bare selectors like `.title`, `.group`, `.start`, `a`, `h2`, or `img` in extracted global component CSS
  - Prefer component-scoped selectors such as:
    - `.hero .title`
    - `footer .group`
    - `.portfolio-preview img`
    - `.contact-cta h2`
    - `.call-to-action`
- When converting from Astro scoped CSS to global CSS, keep behavior identical first and only refine behavior after verification
- After extraction, remove the original inline `<style>` block so the project keeps one styling source of truth

### Do Not Use / 避免做法
- Do not use raw dev-only paths like:
  - `href="/src/styles/dance.css"`
  - `href="/src/styles/party.css"`
- Do not assume CSS imported in `MainHead.astro`, `Nav.astro`, `Fight.astro`, `Levellist.astro`, `Galwall.astro`, `Briefing.astro`, `PeopleGallery.astro`, or other sub-components will always be present in SSR HTML
- Do not assume scoped inline `<style>` blocks in sub-components such as `Footer.astro`, `Hero.astro`, `Grid.astro`, `PortfolioPreview.astro`, `ContactCTA.astro`, `Pill.astro`, or `CallToAction.astro` will always be present in SSR HTML
- Do not mix these patterns on the same feature without a reason:
  - component `import '../styles/foo.css'`
  - page-level `?url` links
  - layout-level manifest links

### Current Baseline / 目前已掛載的外部樣式
- `global.css`
- `base-layout.css`
- `theme-toggle.css`
- `nav.css`
- `footer.css`
- `hero.css`
- `grid.css`
- `portfolio-preview.css`
- `contact-cta.css`
- `pill.css`
- `call-to-action.css`
- `index.css`
- `about.css`
- `briefing.css`
- `dance.css`
- `fight.css`
- `galwall.css`
- `group.css`
- `levellist.css`
- `palais.css`
- `party.css`
- `people-gallery.css`
- `qabot.css`
- `qaplatform.css`
- `qabotv2.css`
- `table-ajax.css`

### Current Extracted Components / 目前已抽離的元件樣式
- `Footer.astro` -> `footer.css`
- `Hero.astro` -> `hero.css`
- `Grid.astro` -> `grid.css`
- `PortfolioPreview.astro` -> `portfolio-preview.css`
- `ContactCTA.astro` -> `contact-cta.css`
- `Pill.astro` -> `pill.css`
- `CallToAction.astro` -> `call-to-action.css`

### Debug Checklist / 排查清單
1. Inspect actual server HTML, not just the browser DOM after HMR
2. Check whether `<head>` contains the expected `<link rel="stylesheet">` tags
3. If a page is unstyled, identify:
   - a stylesheet missing from the `BaseLayout` manifest
   - inline component styles being overridden unexpectedly
   - a newly added external stylesheet that was never registered in the layout
   - a selector that became too generic after extracting scoped component CSS
4. Verify with hard reload (`Ctrl+Shift+R`) and `npm run build`

### Migration Note / 遷移備註
- Earlier fixes used page-level `<Fragment slot="head">` links as an intermediate workaround
- The current preferred solution is broader: keep stylesheet registration centralized in `BaseLayout.astro`, and remove redundant external CSS imports from pages/components when touching related files

---

## 6. Mac Disk Space Maintenance / 磁碟空間維護

### Home Directory Git Repo (`~/.git`) — 已刪除
- `/Users/vinskao` 本身是一個意外的 git repo（14 commits, 無 remote），追蹤 3325 個 `001-project/EC/` 檔案
- **2026-05-15 完全清理**：
  1. 刪除 37 個 `tmp_pack_*` 暫存檔案（釋放約 215 GB）
  2. 刪除整個 `~/.git` 目錄（釋放額外 35 GB）
  3. **總計釋放約 250 GB**
- **指令參考**（如果再遇到）：
  ```bash
  # 確認情況
  du -sh ~/.git/
  git -C ~/ log --oneline | wc -l
  
  # 清理暫存檔
  rm ~/.git/objects/pack/tmp_pack_*
  
  # 完全刪除
  rm /path/to/gc.log 2>/dev/null
  rmdir ~/.git
  ```

### 其他可定期清理的目標
| 路徑 | 說明 |
|---|---|
| `EC/BFF_Extention/logs/` | log 檔，可視需要清除 |
| `EC/UI_Workspace_lite_v20260407/node_modules/` | 可 `npm install` 重裝 |
| `EC/UI_Workspace_lite_v20260407/dist/` | build 產出，可重 build |

---

## 7. 503 Service Availability Flag / 服務不可用標記

### 用途
當任何 API 回傳 503 時，自動隱藏對應 UI 區塊，並每 24 小時 ping 一次嘗試自動恢復。Flag 持久化至 localStorage，頁面重整後仍有效。

### 模組位置
- Manager: `src/services/core/serviceAvailabilityManager.ts`
- Keys 常數: `src/common/constants/serviceKeys.ts`

### 服務 Key 對應

| Key | 使用服務 | Health Endpoint |
|-----|---------|-----------------|
| `backend` | damageService, galleryService, peopleService, weaponService | `{BACKEND_URL}/actuator/health` |
| `gateway` | auth.ts（admin/user/keycloak） | `{GATEWAY_URL}/tymg/actuator/health` |
| `maya-sawa` | auth.ts（voyeur）, qaService | `{MAYA_SAWA_URL}/health` |
| `leetcode-stats` | index.ts `fetchLeetCodeStats()` | `{API_BASE_URL}/maya-sawa/proxy/leetcode-stats/Vinskao` |

### 接入新服務（三步驟）

1. **透過 `apiService`（推薦）**：在 `apiRequest()`/`makeRequest()` 的 options 中加入 `serviceKey: SERVICE_KEYS.XXX`，503 會自動被攔截
2. **UI 層**：呼叫 `serviceAvailabilityManager.onChange(key, visible => { element.style.display = visible ? '' : 'none'; })`，並保存回傳的 cleanup 函式
3. **頁面載入**：呼叫 `serviceAvailabilityManager.checkRecovery(key)` 嘗試自動恢復（24h 節流）

---

## PeopleSystem Google Sheet 資料維護 / 人物與武器資料

### 工作表結構
- `memberMain` 是人物主資料表；第 1 列是欄名，`email`、`pp` 是刻意保留的欄位，不要因為批次補值而覆寫。
- `weaponMain` 是武器關聯表，透過 `owner` 對應 `memberMain` 的 `name`／角色代號。
- 人物敘事欄位 `personality`、`interest`、`likes`、`dislikes` 位於 `memberMain` 的 `U:X`，新增內容時要維持既有的「他人認知／自我認知」句型與中英混用風格。

### 編輯規則
- 補資料前先以精確範圍讀取欄名與目標列；不要以整張工作表的猜測欄位位置直接寫入。
- 只更新明確缺漏的儲存格，使用 Google Sheets `updateCells` 的精確 `sheetId`／列欄索引，保留既有公式、格式、驗證與其他欄位內容。
- `email`、`pp` 以及低填充率的系統／選填欄位（例如 `HRRatio`、`physicsFallout4`）不要擅自以 `0` 或空泛文字填滿；除非需求明確要求，應保留其原本的空值語意。
- 若新增或修改人物列的武器設定，要在 `weaponMain` 增加對應 `owner` 資料，並沿用既有欄位格式：`owner`、`weapon`、`attributes`、`baseDamage`、`bonusDamage`、`bonusAttributes`、`stateAttributes`。
- 完成寫入後重新讀取目標範圍驗證值是否落在正確列欄；不要只依賴批次更新成功回應。

### 內容設計基準
- 人物描述應從既有的 `race`、`profession`、`combat`、`physics`、`title` 延伸，避免與角色能力或陣營矛盾。
- `interest` 使用簡短英文標籤；`likes`／`dislikes` 使用逗號或頓號分隔的短語，與相鄰資料列一致。
- 武器的 `attributes` 與 `bonusAttributes` 應呼應人物的屬性／職業；`stateAttributes` 描述可在遊戲或劇情中觸發的效果，不要加入無關欄位。

```typescript
// 範例：接入新服務
import { serviceAvailabilityManager } from '../services/core/serviceAvailabilityManager';
import { SERVICE_KEYS } from '../common/constants/serviceKeys';

## 8. 這次排查的經驗

### Astro base path API 路徑
- 2026-10-31 起網站在 `https://tymultiverse.cc/` 根路徑，`base` 是 `/`。舊網址（舊網域、`/tymultiverse/...`）由 `src/middleware.ts` 301 到新網域；不要再寫死 `/tymultiverse` 或舊網域，`tests/site/rootBase.test.ts` 會擋。
- 當時 base 還是 `/tymultiverse`，`Account Portfolio` 顯示舊資料，是因為前端打到站台根路徑的 `/api/market/portfolio`，實際回 `404`，然後 UI 走 localStorage fallback。
- 在 client script 內打本站自己的 Astro API，仍請用下列方式，日後 base 再變也不用改：
  - `import.meta.env.BASE_URL`
  - 或集中成一個像 `astroApiPath()` 的 helper

### 快取與部署
- Astro build 產出的 client bundle 檔名帶 hash，且靜態資源通常是 `cache-control: immutable`。
- 若修正只改到 bundle，但 HTML 還指向舊檔名，Chrome 可能長時間沿用舊 JS。
- 驗證頁面時，除了看 API `200`，也要確認：
  - HTML 指到的新 bundle 檔名
  - 瀏覽器實際載入的 JS 是否已包含新路徑
  - localStorage 是否還殘留舊的 `market:portfolio`

### Portfolio fallback
- `fetchPortfolio()` 失敗時會退回 localStorage，這是設計如此，不是一定代表 API 還沒修好。
- 若畫面顯示 `Offline` 但 API 已正常，請先懷疑：
  - client bundle 還是舊版
  - 路徑 base 沒帶對
  - 或瀏覽器快取 / localStorage 還沒被新資料覆蓋

// Step 1（service 層）
await apiService.request({ url, serviceKey: SERVICE_KEYS.BACKEND });

// Step 2 & 3（UI 層）
serviceAvailabilityManager.register(SERVICE_KEYS.BACKEND, `${backendUrl}/actuator/health`);
const el = document.querySelector('.my-section') as HTMLElement;
let cleanup: (() => void) | null = null;
if (serviceAvailabilityManager.isBlocked(SERVICE_KEYS.BACKEND)) {
  el.style.display = 'none';
  serviceAvailabilityManager.checkRecovery(SERVICE_KEYS.BACKEND);
}
if (cleanup) cleanup();
cleanup = serviceAvailabilityManager.onChange(SERVICE_KEYS.BACKEND, v => { el.style.display = v ? '' : 'none'; });
```

### 注意事項
- `syncService.ts` 呼叫 local Astro API route，不接入 503 管理
- `characterService.ts` 委派給 `peopleService`，無需重複登記
- Recovery 節流：同一 key 24h 內只 ping 一次
- localStorage key 格式：`svc_block_{serviceKey}`
- `onChange()` 回傳 cleanup 函式，View Transitions 環境下必須在重新初始化前呼叫清除，防止監聽器累積（參考 `§1 i18n` 的 `_langCleanup` 模式）

---

## 本地啟動

Node.js 版本要求 >= 22.12.0（`astro@6`）：

```bash
nvm use        # 或 nvm install 22.12.0 && nvm use 22.12.0
npm install
npm run dev
```

## Docker 建置

正式映像由 GitHub Actions（`.github/workflows/image.yml`，push 到 `dev` 觸發）建置，推到 `ghcr.io/vinskao/ty-multiverse-frontend:sha-<12 碼>`。Jenkins 只等它成功（`scripts/deploy_wait.py`）再部署同一個 commit，不在叢集上建置。建置用的 `PUBLIC_*` 值放在 GitHub repository variables。

```mermaid
flowchart LR
  P[push dev] --> A[GitHub Actions 建置 arm64 映像]
  P --> J[Jenkins 等待該 commit]
  A --> R[ghcr.io]
  J --> D[kubectl set image]
  R --> D
```

本機試建：

```bash
# 建置
docker build --no-cache -t papakao/ty-multiverse-frontend .
docker run -p 4321:4321 ty-multiverse-frontend

# ARM64 多平台
docker build --build-arg PLATFORM=linux/arm64 -t papakao/ty-multiverse-frontend .
docker push papakao/ty-multiverse-frontend:latest
```

## Kubernetes CronJob（文章同步）

```bash
# 查看 CronJob 狀態
kubectl get cronjobs -n default

# 手動觸發
kubectl create job --from=cronjob/ty-multiverse-article-sync manual-sync-$(date +%s) -n default

# 查看日誌
kubectl logs job/manual-sync-$(date +%s) -n default
kubectl get jobs -n default | grep ty-multiverse-article-sync
```

## Market Overview 503 排查指令

```bash
# 確認 secret 不是空的（應為 48 bytes）
kubectl describe secret market-internal-secret

# 從 maya-sawa pod 測試 internal 端點
kubectl exec <maya-pod> -- python3 -c 'import os,urllib.request; \
  r=urllib.request.urlopen(urllib.request.Request("http://localhost:8000/maya-sawa/market/internal/usage", \
  headers={"X-Internal-Secret":os.getenv("MARKET_INTERNAL_SECRET","")})); print(r.status, r.read()[:200])'

# 從前端 pod 確認 server route
kubectl exec <frontend-pod> -- node -e 'fetch("http://localhost:4321/api/market/usage").then(r=>r.text()).then(console.log)'
```

**重點教訓**：前端 server route 機密一律用 `process.env`，不要用 `import.meta.env`（build 階段會被 inline 成 undefined）。叢集內呼叫服務務必對齊 Service 實際 port（maya-sawa service port 80，非 8000）。

## Vite 7 / Astro 6 相容性問題

若 dev server 出現 `TypeError: Cannot read properties of undefined (reading 'call')`：

```bash
npm install astro@^6.4.7 @astrojs/react@^5.0.7 @astrojs/mdx@latest
```

---

## Security Hardening: Token URL Removal (2026-06-19)

### #4 Remove JWT/Token from URL Query Parameters (P1–P3 Completed)

**問題**：access/refresh token 原透過 URL query param 在整站導覽傳遞
- Nav.astro、palais、~15 SSR 頁把 token 掛在連結（`?username=...&token=...&refresh_token=...`）
- 導致 token 殘留在瀏覽器歷史、伺服器日誌、Referer header
- Gateway 回呼也把 token 串進 302 redirect URL、甚至 log 出明文

**修正** (P1–P3 已完成、前端 build 通過)：

1. **P1 移除導覽接力** ([Nav.astro](src/components/Nav.astro), [NavScript.ts](src/scripts/NavScript.ts))
   - Nav.astro 連結：移除 `&token=...&refresh_token=...`，只留 `?username=...`（非機密）
   - NavScript.ts updateNavLinks()：工作/控制/Wildland/Palais 連結不再帶 token
   - `username` 保留（非機密、用於 SSR 判斷登入狀態）

2. **P2 落地洗網址** (NavScript.ts getUrlParams)
   - URL token 捕獲並存進 localStorage 後，立刻 `history.replaceState` 洗掉 query param 中的 token/refresh_token/id_token
   - 避免留在瀏覽器歷史與後續請求的 Referer

3. **P3 SSR gate 改讀 storage** (~15 pages + components)
   - palais/* 等：改 `isLoggedIn = !!username` （從原本 `!!username && !!token`）
   - [CKEditor.astro](src/components/CKEditor.astro), [Briefing.astro](src/components/Briefing.astro)：不再從 URL 讀 token，改讀 localStorage
   - [index.ts](src/scripts/index.ts) marketAuthHeaders()：只從 localStorage 取 token（不再 fallback URL）

**部署注意**：
- 前端 build 通過（`npx astro build`），型別檢查無誤
- 瀏覽器 admin 寫入仍正常（localStorage 內有 JWT）
- 測試流程：登入後確認 URL 只有 username 無 token；refresh_token 不再進任何 URL

**P4b 待做**（已排獨立 task）：refresh_token/id_token 改 httpOnly cookie（涉 Gateway/auth.ts 改動，需可實測的 token 過期場景）。

版本要求：`astro` >= 6.4.7、`@astrojs/react` >= 5.0.7、`vite` >= 7.3.5。

---

## 9. Git 紀錄驅動的 About 更新流程

### 目標

將工作專案最近的 Git commit 整理成可公開、可驗證、適合履歷閱讀的工程成果，更新 About 頁面。Git Commit Ingest 僅負責建立可搜尋知識，不會直接修改 `about.astro`；頁面更新必須走本節流程。

### 目前流程：本機 Agent

1. 在來源 repository 執行唯讀擷取：
   ```bash
   echo "REPO: $(git remote get-url origin)"
   git log -n 50 --stat --date=iso-strict \
     --pretty=format:'===COMMIT===%nHASH: %H%nDATE: %cI%nMSG: %s%n%b%n---FILES---'
   ```
2. 將 commit 依主題分群，例如：功能交付、架構改善、整合／Rehosting、可靠性、測試與文件。
3. 排除履歷噪音：merge commit、純格式調整、產物檔、大量搬檔、沒有可說明工程價值的 trivial change。
4. 將保留項目改寫成成果導向文案；只陳述 commit 可支持的事實，不推測商業成效、效能數字或個人歸屬。
5. 去除內部機密：內網 URL、token、帳密、客戶資料、環境名稱與不適合公開的識別碼不得出現在公開頁面。
6. 同步產出英文與繁體中文，優先整合進 `src/storages/about.json` 既有且語意相符的欄位（例如對應職務的 `projectExperience` 或 `responsibilities`）。不得為單次匯入任意新增 `recentDelivery`、`latestCommits` 等平行資料模型；只有既有模型確實無法表達產品需求時，才能先設計並審核新 schema。`src/pages/about.astro` 只負責 SSR 呈現與既有版面結構。
7. 執行 `npm run build`，並以 `?lang=en`、`?lang=zh` 分別檢查頁面內容與版面。
8. 人工確認後才 commit、push 或部署。不要讓分析流程自動發布。

### 未來流程：AI API Adapter

AI API 接通後，保留相同的輸入、輸出與驗證邊界，只替換第 2–4 步的分析器：

```text
GitLogCollector (local, read-only)
  -> CommitSanitizer (remove secrets/noise)
  -> CommitAnalyzer (LocalAgent | AiApiClient)
  -> AboutDraftValidator (schema + bilingual + evidence checks)
  -> about.json
  -> Astro build + human review
```

建議 AI API 回傳固定 JSON，不要直接回傳或覆寫 Astro 原始碼：

```json
{
  "source": { "repo": "redacted", "commitCount": 50 },
  "themes": [
    {
      "id": "customer-maintenance",
      "evidence": ["<commit-hash>"],
      "en": "Outcome-focused public summary",
      "zh": "成果導向的公開摘要"
    }
  ],
  "excluded": [
    { "commit": "<commit-hash>", "reason": "merge-or-trivial" }
  ]
}
```

### AI API 接入規則

- API key 只能從 server-side `process.env` 讀取，不可進入 client bundle、URL、Git log 或瀏覽器 localStorage。
- 送出前先由 `CommitSanitizer` 過濾 remote URL、疑似 secret、個資與內部環境資訊。
- `evidence` 至少保留一個 commit hash，讓每條文案可追溯；hash 僅供內部驗證，不必顯示在公開頁面。
- 對 API 回傳做 schema validation、字數限制、雙語欄位與重複內容檢查。
- AI API 失敗、逾時或輸出不合法時，回退本機 Agent／人工整理，不得清空既有 About 內容。
- AI 僅產生草稿；寫檔、建置、視覺檢查與發布仍是獨立且可審核的步驟。

## Design continuity

Before changing product-facing pages, read [`docs/DESIGN_PRINCIPLES.md`](docs/DESIGN_PRINCIPLES.md) and keep its product and visual judgment intact. It records why the site uses restrained black/white/gray surfaces, when semantic color must remain, how to preserve information while reducing clutter, and the current About hierarchy. Treat it as design guidance, not a mandate to make every data visualization monochrome.

For the current screen-by-screen scope, see [`docs/MONOCHROME_WORKSPACE_REDESIGN.md`](docs/MONOCHROME_WORKSPACE_REDESIGN.md). For the intended social publishing workflow, see [`docs/THREADS_LINKEDIN_AUTOMATION.md`](docs/THREADS_LINKEDIN_AUTOMATION.md).

**頁面系統（新增或修改任何頁面前先讀）：** 每一頁的標題區和「下一步」由 `src/scripts/site/stations.ts` 產生，頁面不寫自己的 `<h1>`；/palais 的系統總覽也在這份：[docs/PAGE_SYSTEM.md](docs/PAGE_SYSTEM.md)。

學習中心的課程、多益與每日精讀：[docs/LEARNING_CATALOG.md](docs/LEARNING_CATALOG.md)。

首頁各資料來源、服務端快取與正式站計時：[docs/HOME_CACHE.md](docs/HOME_CACHE.md)。

市場狀態條流程見 [MARKET_HEAT.md](docs/MARKET_HEAT.md)。

看完報告或影片自動詢問的回饋按鈕（新的報告、錄音、影片都要取名）：[docs/FEEDBACK.md](docs/FEEDBACK.md)。

**載入提示（任何要等的功能都要用；不要自己寫轉圈，漏掉會被測試擋下）：** [docs/LOADING.md](docs/LOADING.md)。

資料讀不到時全站共用的說明與「回報問題」寄信（新功能不用登記；不要把伺服器原文或錯誤編號給訪客看）：[docs/SERVICE_NOTICE.md](docs/SERVICE_NOTICE.md)。

首頁「空頭見底訊號」卡片（聯準會暫停升息＋PMI 上升、空頭情境比較）：[docs/BOTTOM_SIGNAL.md](docs/BOTTOM_SIGNAL.md)。

## 沒用的檔案不留（2026-12-24）

- `tests/site/unusedFiles.test.ts` 從每個頁面往下找：沒有任何頁面用到的元件、程式、樣式會讓測試失敗。不用了就刪，歷史在 Git。
- 只有排程或手動腳本使用的檔案，由 `scripts/` 的 import 認得。
- 套件也一樣：移除時用 `npm uninstall --package-lock-only --legacy-peer-deps`，再確認其他套件版本沒有變。 測試與建置都有開發套件，抓不到「正式環境少一個套件」（2026-12-24 差點發生）；映像建置最後的 `server/smoke.mjs` 會只用正式套件啟動伺服器，起不來就不出映像。
- 同一份資料只在一個頁面完整顯示，其他地方放連結（例：AI 使用紀錄只在 `/ai-usage/`）。
