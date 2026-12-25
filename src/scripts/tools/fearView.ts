import { fearReading, isEstimate, LEVEL_TEXT, withLive, type Close, type Fear, type Live } from './fear';

const SHOWN = 120;
const LIVE_MS = 60_000;
const NAMES = { tw: { zh: '台灣 VIX', en: 'Taiwan VIX', live: 'TW_VIX' }, us: { zh: '美國 VIX', en: 'U.S. VIX', live: 'US_VIX' } } as const;
const el = <K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = '') => { const node = document.createElement(tag); if (className) node.className = className; if (text) node.textContent = text; return node; };
const svg = (tag: string, attributes: Record<string, string | number>) => { const node = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const [k, v] of Object.entries(attributes)) node.setAttribute(k, String(v)); return node; };

/** One line, the levels 20 and 30 as guides, the value under the finger, and the same numbers as a table. */
function chart(closes: Close[], name: string, zh: boolean): HTMLElement[] {
  const rows = closes.slice(-SHOWN);
  const values = rows.map(r => r.value);
  const [low, high] = [Math.min(...values, 15), Math.max(...values, 32)];
  const x = (i: number) => (i / (rows.length - 1)) * 100;
  const y = (v: number) => (1 - (v - low) / (high - low)) * 100;
  const box = el('div', 'fear-chart');
  const plot = svg('svg', { viewBox: '0 0 100 100', preserveAspectRatio: 'none', role: 'img', 'aria-label': zh ? `${name} 近 ${rows.length} 個交易日，最低 ${Math.min(...values).toFixed(1)}，最高 ${Math.max(...values).toFixed(1)}` : `${name}, last ${rows.length} trading days, low ${Math.min(...values).toFixed(1)}, high ${Math.max(...values).toFixed(1)}` });
  box.append(plot);
  for (const guide of [20, 30]) {
    plot.append(svg('line', { x1: 0, x2: 100, y1: y(guide), y2: y(guide), class: 'fear-guide' }));
    const label = el('span', 'fear-axis', String(guide));
    label.style.top = `${y(guide)}%`;
    box.append(label);
  }
  plot.append(svg('polyline', { points: rows.map((r, i) => `${x(i).toFixed(2)},${y(r.value).toFixed(2)}`).join(' '), class: 'fear-line' }));
  const cross = svg('line', { y1: 0, y2: 100, class: 'fear-cross' });
  const [tip, dot] = [el('span', 'fear-tip'), el('span', 'fear-dot')];
  tip.hidden = true;
  const place = (i: number) => { dot.style.left = `${x(i)}%`; dot.style.top = `${y(rows[i].value)}%`; };
  place(rows.length - 1);
  const show = (event: PointerEvent) => {
    const area = plot.getBoundingClientRect();
    const i = Math.max(0, Math.min(rows.length - 1, Math.round(((event.clientX - area.left) / area.width) * (rows.length - 1))));
    cross.setAttribute('x1', String(x(i))); cross.setAttribute('x2', String(x(i)));
    if (!cross.isConnected) plot.append(cross);
    place(i);
    tip.hidden = false;
    tip.textContent = `${rows[i].date}　${rows[i].value.toFixed(2)}`;
    tip.style.left = x(i) < 50 ? `calc(${x(i)}% + .6rem)` : 'auto';
    tip.style.right = x(i) < 50 ? 'auto' : `calc(${100 - x(i)}% + .6rem)`;
  };
  plot.addEventListener('pointermove', event => show(event as PointerEvent));
  plot.addEventListener('pointerdown', event => show(event as PointerEvent));
  box.addEventListener('pointerleave', () => { cross.remove(); tip.hidden = true; place(rows.length - 1); });
  box.append(dot, tip);
  const ends = el('div', 'fear-ends');
  ends.append(el('span', '', rows[0].date), el('span', '', rows[rows.length - 1].date));
  const table = el('details', 'fear-table');
  table.append(el('summary', '', zh ? '看每天的數字' : 'See the daily numbers'));
  table.addEventListener('toggle', () => {
    if (!table.open || table.querySelector('table')) return;
    const [scroll, grid, body] = [el('div'), el('table', 'tool-table'), el('tbody')];
    body.append(...[...rows].reverse().map(r => { const row = el('tr'); row.append(el('td', '', r.date), el('td', '', r.value.toFixed(2))); return row; }));
    grid.append(body); scroll.append(grid); table.append(scroll);
  });
  return [box, ends, table];
}

function card(market: 'tw' | 'us', closes: Close[], zh: boolean): HTMLElement {
  const now = fearReading(closes);
  const name = NAMES[market][zh ? 'zh' : 'en'] + (isEstimate(market, now.date) ? (zh ? '（估算）' : ' (estimated)') : '');
  const box = el('section', 'fear-market');
  const line = el('div', 'fear-now');
  const level = el('span', 'fear-level', LEVEL_TEXT[now.level][zh ? 'zh' : 'en']);
  level.dataset.level = now.level;
  line.append(el('strong', '', now.value.toFixed(1)), level);
  const sign = now.changePct > 0 ? '+' : '';
  box.append(el('h2', '', name), line,
    el('p', 'fear-say', zh ? `比過去 ${now.days} 個交易日裡的 ${now.calmer}% 更恐慌` : `More fear than on ${now.calmer}% of the past ${now.days} trading days`),
    el('p', 'tool-note', zh ? `${now.date}，較前一日 ${sign}${now.changePct.toFixed(1)}%。相當於市場預期一天漲跌約 ${now.dailyMove.toFixed(1)}%。`
      : `${now.date}, ${sign}${now.changePct.toFixed(1)}% from the day before. It stands for moves of about ${now.dailyMove.toFixed(1)}% a day.`),
    ...chart(closes, name, zh));
  return box;
}

export async function initFear(root: HTMLElement, zh: boolean): Promise<void> {
  const get = async <T>(url: string): Promise<T | null> => { try { const answer = await fetch(url, { cache: 'no-store' }); return answer.ok ? await answer.json() as T : null; } catch { return null; } };
  const stored = await get<Fear>('/api/tools/fear');
  root.removeAttribute('aria-busy');
  if (!stored?.tw && !stored?.us) { root.replaceChildren(el('p', 'tool-note', zh ? '現在讀不到資料，請過幾分鐘再試。' : 'The data cannot be read right now. Please try again in a few minutes.')); return; }
  const draw = (live: Live | null) => {
    if (root.querySelector('details[open]')) return;   // somebody is reading the table
    root.replaceChildren(...(['tw', 'us'] as const).flatMap(market => {
      const closes = stored[market];
      return closes ? [card(market, live ? withLive(closes, live[NAMES[market].live]) : closes, zh)] : [];
    }));
  };
  draw(null);
  const refresh = async () => { const live = await get<Live>('/api/market/dashboard/volatility/live'); if (live) draw(live); };
  void refresh();
  setInterval(() => { if (!document.hidden) void refresh(); }, LIVE_MS);
}
