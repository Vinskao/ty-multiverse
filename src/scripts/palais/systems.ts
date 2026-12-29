// What already runs as a system, and what should become one next (docs/PAGE_SYSTEM.md, "系統總覽"). Shown on /palais by SystemsBoard.astro.
// A system has one list everything is made from, and a check that finds an omission by itself. Without the check it belongs in NEXT.
// Figures come from those lists, so they cannot go stale; the measured ones are kept by tests/site/systemDebt.test.ts.
import { STATIONS } from '../site/stations';
import { lessonPaths } from '../learn/catalog';
import { TOOL_IDS } from '../tools/catalog';
import { PROMOS } from '../tools/promos';
import { CHANNELS, KINDS } from '../feedback/feedback';
import { KINDS as OUTAGES } from '../notice/problem';
import dictionary from '../../storages/literalEn.json';
import wall from '../../storages/featureWall.json';
import team from '../../storages/researchers.json';
import debt from '../../storages/systemDebt.json';

export interface System { id: string; name: string; unifies: string; figure: number | null; unit: string; check: string; href?: string; /** Read in the browser: the newest date of the thing. */ live?: 'reading' | 'cards' }
export interface Candidate { id: string; name: string; now: string; figure: number; unit: string; then: string }

export const SYSTEMS: System[] = [
  { id: 'pages', name: '頁面', unifies: '每一頁同樣的標題區和「下一步」，都由一份清單產生。', figure: STATIONS.length, unit: '種頁面', check: '推送時檢查，每天再看一次正式站', href: '/' },
  { id: 'lessons', name: '學習課程', unifies: '每一課都是三步：看懂、對照今天的數字、考自己。', figure: lessonPaths.length, unit: '堂課', check: '推送時檢查內容、英文與連結', href: '/learn/' },
  { id: 'language', name: '中英文', unifies: '同一份字典，切換語言時整站一起換。', figure: Object.keys(dictionary).length, unit: '條翻譯', check: '推送時檢查，每天 07:47 看正式站' },
  { id: 'tools', name: '單一服務入口', unifies: '一頁一個服務，同一套版面、預覽圖和分享。', figure: TOOL_IDS.length, unit: '個服務', check: '推送時檢查說明、圖片和英文', href: '/tools/' },
  { id: 'promos', name: '服務推廣', unifies: '每個服務至少三個角度，每天自動發一篇。', figure: Object.values(PROMOS).reduce((sum, posts) => sum + posts.length, 0), unit: '篇貼文', check: '推送時檢查；成效在下面的推廣表' },
  { id: 'cards', name: '資料卡', unifies: '一張表講一件事，每一期存成不再改的快照。', figure: null, unit: '種資料卡', check: '每種卡有自己的更新日', href: '/tools/cards', live: 'cards' },
  { id: 'reading', name: '每日精讀', unifies: '撰稿、審核、錄音、Podcast 與 YouTube 走同一條流程。', figure: team.people.length, unit: '位研究員', check: '每天一集，日期寫在右邊', href: '/learn/#reading', live: 'reading' },
  { id: 'feedback', name: '回饋', unifies: '報告、錄音、影片看完，都用同樣的三個按鈕問。', figure: KINDS.length - 1, unit: '種內容', check: `${CHANNELS.length} 個管道，可以按「測試能不能寫入」` },
  { id: 'problems', name: '服務說明與回報', unifies: '資料讀不到時，全站用同樣幾句話說明，按一下就寄信給你。', figure: OUTAGES.length - 1, unit: '種狀況', check: '推送時檢查；新功能不用登記就會套用' },
  { id: 'loading', name: '載入提示', unifies: '等資料、圖表和按鈕都用同一種提示，太久會說明，不會一直轉。', figure: null, unit: '一種寫法', check: '推送時檢查，漏掉提示的新功能會被擋下' },
  { id: 'wall', name: '功能牆', unifies: '首頁的功能格子都來自同一份清單。', figure: wall.flat().length, unit: '格', check: '每天 07:17 逐格點過', href: '/' },
  { id: 'notices', name: '手機通知', unifies: '每則訊息只屬於一類：要你處理、市場即時、定時閱讀、工作回報。', figure: 4, unit: '類', check: '推送時檢查分類' },
  { id: 'delivery', name: '上線流程', unifies: '測試通過才上線，上線後自動檢查，失敗就退回前一版。', figure: 5, unit: '個服務', check: '每次上線' },
  { id: 'skills', name: '工作技能', unifies: 'Claude 和 Codex 讀同一份做事方法。', figure: null, unit: '每週一次', check: '每週日 03:30 稽核' },
  { id: 'dates', name: '日期與時間', unifies: '日期只由一個地方排：台北時間、24 小時制，不是今年才寫年份。', figure: null, unit: '一種寫法', check: '推送時檢查，自己排格式會被擋下' },
  { id: 'schedules', name: '排程總表', unifies: '五個地方的排程列在同一張表，沒跑好的排在最前面。', figure: null, unit: '每輪回報', check: '推送時檢查有沒有漏登記，每晚 22:40 寫進工作回報' },
];

/** Most useful first. */
export const NEXT: Candidate[] = [
  { id: 'freshness', name: '資料時間', now: '有的寫「資料到」，有的寫更新時間，有的沒寫，看不出哪一塊過期。', figure: 3, unit: '種寫法', then: '每塊資料用同一個標示，過期時自動提醒。' },
  { id: 'buttons', name: '按鈕', now: '同樣的按鈕在不同頁面用不同樣式名稱，大小與圓角慢慢走樣。', figure: debt.buttons, unit: '個樣式名稱', then: '全部改用頁面系統的主要與外框兩種。' },
  { id: 'type', name: '字級', now: '規範只有標題三級、內文和註解，實際多很多。', figure: debt.fontSizes, unit: '種寫法', then: '收成六級，新的寫法直接擋下。' },
  { id: 'radius', name: '圓角', now: '規範只有卡片和膠囊兩種。', figure: debt.radii, unit: '種寫法', then: '只留兩種，浮動視窗例外。' },
  { id: 'panels', name: '皇宮面板', now: '每個面板各自處理登入、載入和失敗，新面板都要重寫一次。', figure: debt.ownerPanels, unit: '個面板', then: '一個面板外框，新面板只寫自己的內容。' },
  { id: 'members', name: '會員頁', now: '活力和我的資產各做了一套登入提示、範例和說明。', figure: 2, unit: '套', then: '同一套會員頁外框，下一個會員功能直接套用。' },
  { id: 'documents', name: '開發文件', now: '沒有目錄，也看不出哪些已經過時。', figure: debt.documents, unit: '份', then: '一份目錄，加上最後核對日期，過期的列出來。' },
];
