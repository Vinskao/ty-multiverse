// The page system (docs/PAGE_SYSTEM.md). Every page of the site is a station: BaseLayout draws its heading (where am I, what does
// this page answer) and its ending (where next) from this list, so a page cannot look or end differently from the others.
// A page that is missing here fails tests/site/pageSystem.test.ts. Texts are Chinese; the English is in literalEn.json.

export type Zone = 'route' | 'learn' | 'own' | 'site' | 'desk';
export interface Station {
  id: string;
  /** First match by longest path; `/work` also covers `/work/<article>`. */
  path: string;
  zone: Zone;
  /** Short name, used in the route and in "next". */
  name: string;
  title: string;
  /** One sentence: the question this page answers. */
  lead: string;
  /** The station to go to after this one. Working pages of the owner have none. */
  next?: string;
}

/** The one idea of the site: look at the evidence, then decide for yourself. These five steps are how a visitor does that. */
export const ROUTE = ['home', 'reports', 'macro', 'stocks', 'my-assets'] as const;

export const ZONES: Record<Zone, string> = { route: '研究路線', learn: '學習', own: '個人紀錄', site: '關於本站', desk: '工作台' };

export const STATIONS: Station[] = [
  { id: 'home', path: '/', zone: 'route', name: '今天', title: '公開投資研究的統一入口', lead: '今天市場發生什麼？先看訊號和每日精讀。', next: 'reports' },
  { id: 'reports', path: '/reports', zone: 'route', name: '報告', title: '研究報告', lead: '公司和產業說了什麼？每項主張都能翻回原文和頁碼。', next: 'macro' },
  { id: 'macro', path: '/macro', zone: 'route', name: '總體', title: '總體經濟', lead: '現在的環境是順風還是逆風？沿著利率、通膨與資金一步一步看。', next: 'stocks' },
  { id: 'stocks', path: '/stocks', zone: 'route', name: '個股', title: '個股', lead: '這家公司值得再研究嗎？價格、籌碼、財報和同業放在一起看。', next: 'my-assets' },
  { id: 'my-assets', path: '/my-assets', zone: 'route', name: '我的資產', title: '我的資產', lead: '記下自己的持股和現金，每天用收盤價算總值。只有你看得到，不用給券商帳號密碼。', next: 'home' },

  { id: 'learn', path: '/learn', zone: 'learn', name: '學習中心', title: '學習中心', lead: '哪個指標看不懂，就從那一課補起：先看懂，再對照今天的數字，最後考自己。', next: 'macro' },
  { id: 'work', path: '/work', zone: 'learn', name: '部落格', title: '市場研究與工程紀錄', lead: '記錄問題、架構選擇與驗證結果，讓每次開發都成為下一次決策的依據。', next: 'learn' },

  { id: 'vitality', path: '/vitality', zone: 'own', name: '活力', title: '活力', lead: '上傳跑步、健行或其他運動的 TCX 檔，就有自己的 3D 路線、個人紀錄、連續週數與完賽預測。', next: 'home' },
  { id: 'run', path: '/run', zone: 'own', name: '跑步路線', title: '跑步路線', lead: '一次跑步的 3D 路線。', next: 'vitality' },
  { id: 'account-settings', path: '/account-settings', zone: 'own', name: '帳號設定', title: '帳號設定', lead: '申請工作台的使用權，或審核別人的申請。', next: 'home' },

  { id: 'about', path: '/about', zone: 'site', name: '關於', title: '關於', lead: 'TY Multiverse 的旅程：為什麼做這個網站、誰在做。', next: 'home' },
  { id: 'tools', path: '/tools', zone: 'site', name: '單一服務入口', title: '單一服務入口', lead: '一頁一個服務，免費、不用登入。', next: 'home' },
  { id: 'api', path: '/api-reference', zone: 'site', name: '資料 API', title: '資料 API', lead: '行情、總體經濟資料、財報與研究報告的 API 規格文件。', next: 'contact' },
  { id: 'ai-usage', path: '/ai-usage', zone: 'site', name: 'AI 使用紀錄', title: 'AI 使用紀錄', lead: '這個網站用了多少 AI：每日與每月的用量、模型和費用。', next: 'about' },
  { id: 'contact', path: '/contact', zone: 'site', name: '聯絡我們', title: '聯絡我們', lead: '合作、更正內容、隱私或廣告的問題，都寫到同一個信箱。', next: 'about' },
  { id: 'privacy', path: '/privacy', zone: 'site', name: '隱私權', title: '隱私權與 Cookie 說明', lead: '網站存了哪些資料、給誰看、怎麼關掉。', next: 'contact' },
  { id: 'feedback', path: '/feedback', zone: 'site', name: '回饋', title: '回饋', lead: '按一下就好，不用登入。', next: 'home' },
  { id: 'not-found', path: '/404', zone: 'site', name: '找不到頁面', title: '找不到頁面', lead: '這個網址沒有內容。可以從下面的研究路線重新開始。', next: 'home' },

  { id: 'manage', path: '/work/manage', zone: 'desk', name: '文章管理', title: '文章管理', lead: '保存草稿、檢查內容、發布，再更新搜尋索引。' },
  { id: 'palais', path: '/palais', zone: 'desk', name: '皇宮', title: '皇宮', lead: '你的工作台：角色、社群與管理工具。' },
  { id: 'fight', path: '/palais/fight', zone: 'desk', name: '對戰', title: '對戰', lead: '選兩邊的角色和武器，比較戰力。' },
  { id: 'group', path: '/palais/group', zone: 'desk', name: '群組', title: '群組', lead: '依關係排好角色，並合成圖片。' },
  { id: 'dance', path: '/palais/dance', zone: 'desk', name: '舞蹈', title: '舞蹈', lead: '全部角色的舞蹈影片。' },
  { id: 'party', path: '/palais/party', zone: 'desk', name: '派對', title: '派對', lead: '把角色排上舞台，再合併預覽。' },
  { id: 'live', path: '/palais/live', zone: 'desk', name: '影片合併', title: '影片合併', lead: '選幾段影片，合併後下載。' },
  { id: 'levels', path: '/palais/levels', zone: 'desk', name: '力表', title: '力表', lead: '全部角色的三項能力與戰力。' },
  { id: 'character-fit', path: '/palais/character-fit', zone: 'desk', name: '角色圖規格', title: '角色圖規格與 AI 指令', lead: '新角色的圖片要符合哪些規格，以及交給 AI 的指令。' },
];

const byId = new Map(STATIONS.map((station) => [station.id, station]));
export const station = (id: string): Station => {
  const found = byId.get(id);
  if (!found) throw new Error(`No station ${id}`);
  return found;
};

/** The station an address belongs to: the longest path that contains it. */
export function stationFor(pathname: string): Station | null {
  const path = pathname.replace(/\/(index\.html)?$/, '') || '/';
  const inside = (candidate: Station) => path === candidate.path || (candidate.path !== '/' && path.startsWith(`${candidate.path}/`));
  return STATIONS.filter(inside).sort((a, b) => b.path.length - a.path.length)[0] ?? null;
}

/** Links end with a slash like the ones in the menu, except the two pages whose address has none. */
export const stationHref = ({ path }: Station): string => (path === '/' ? '/' : `${path}/`);

/** Which of the five steps this is, from 1; 0 outside the route. */
export const routeStep = ({ id }: Station): number => (ROUTE as readonly string[]).indexOf(id) + 1;
