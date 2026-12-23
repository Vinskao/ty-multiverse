// What the iPhone shortcut shows in its notification after an upload (docs/MY_RUNS.md, 手機捷徑).
const ACTIVITY: Record<string, [string, string]> = { Running: ['跑步', 'run'], Hiking: ['健行', 'hike'], Walking: ['步行', 'walk'], Cycling: ['單車', 'ride'] };
const REFUSED: Record<number, [string, string]> = {
  400: ['讀不懂這個檔案。請在 WorkOutDoors 選 Share TCX file 再試一次。', 'The file could not be read. In WorkOutDoors choose Share TCX file and try again.'],
  401: ['上傳金鑰不對或已停用。請到 tymultiverse.cc/vitality 重新產生，再貼到捷徑。', 'The upload key is wrong or was stopped. Make a new one at tymultiverse.cc/vitality and paste it into the shortcut.'],
  409: ['已經存滿 200 筆。請先到活力頁刪掉不要的。', 'You already have 200 workouts. Delete some on the vitality page first.'],
  413: ['檔案超過 30 MB。', 'The file is over 30 MB.'],
  422: ['這次運動太短，沒有存。', 'This workout is too short and was not saved.'],
  429: ['這一小時傳太多次了，請晚點再傳。', 'Too many uploads this hour. Try again later.'],
};

export function phoneAnswer(status: number, body: string, languages: string | null): string {
  const pick = ([zh, en]: [string, string]) => (/^\s*zh/i.test(languages ?? 'zh') ? zh : en);
  if (status >= 400) return pick(REFUSED[status] ?? ['網站暫時沒有回應，請再試一次。', 'The site did not answer. Please try again.']);
  let saved: { day?: string; activity?: string; km?: number; route?: string } = {};
  try { saved = JSON.parse(body)?.data ?? {}; } catch { /* the workout is saved all the same */ }
  const what = [saved.day, pick(ACTIVITY[saved.activity ?? ''] ?? ['運動', 'workout']), saved.km ? `${saved.km} ${pick(['公里', 'km'])}` : ''].filter(Boolean).join(' ');
  return pick(saved.route === 'none' ? [`已存好：${what}。沒有戶外路線，所以沒有地圖。`, `Saved: ${what}. There is no outdoor route, so no map.`]
    : [`已存好：${what}。打開活力頁看 3D 地圖。`, `Saved: ${what}. Open your vitality page for the 3D map.`]);
}
