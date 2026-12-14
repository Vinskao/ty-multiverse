// Home card: has the TAIEX turned bull->bear or bear->bull? The backend judges each condition (maya-sawa docs/TREND_TURN.md);
// this module only words and lays it out. Colours follow the site's Taiwan convention: bull red, bear green.
export type Side = 'bull' | 'bear' | 'neutral';
export interface TrendSignal { key: string; name: string; side: Side; detail: string; detailEn?: string; bearRule: string; bullRule: string }
export interface TrendAverage { label: string; level: number; distancePct: number; above: boolean }
export interface TrendMarket { code: string; name: string; nameEn: string; side: Side; date: string; close: number; averages: Record<string, TrendAverage>; order: string; orderEn: string }
export interface TrendTurn {
  state: 'bull' | 'bear' | 'turning' | 'unavailable';
  levels: { date: string; close: number; averages: Record<string, TrendAverage>; high60: { date: string; level: number }; low60: { date: string; level: number } } | null;
  markets?: TrendMarket[];
  night?: { price: number; pct: number; time: string; above: string[]; below: string[] } | null;
  intraday?: { price: number; pct: number; time: string; above: string[]; below: string[] } | null;
  signals: TrendSignal[]; counts: { bear: number; bull: number }; verdictCount?: number; missing?: string[];
}

const STATE = {
  bull: { zh: '多頭', en: 'Bull' }, bear: { zh: '空頭', en: 'Bear' }, turning: { zh: '轉折觀察', en: 'Turning — watch' },
} as const;
const SIDE = { bull: { zh: '偏多', en: 'Bull' }, bear: { zh: '偏空', en: 'Bear' }, neutral: { zh: '中性', en: 'Neutral' } } as const;
const NAME_EN: Record<string, string> = {
  annual: '240-day line', averages: 'Moving averages', volume: 'Price & volume', foreignCash: 'Foreign cash',
  foreignFutures: 'Foreign futures', margin: 'Margin loans',
};
const RULE_EN: Record<string, [string, string]> = {
  annual: ['Close below the 240-day line', 'Close back above it'],
  averages: ['Below the 20, 60 and 240-day lines', 'Above all three'],
  volume: ['Rebounds on shrinking volume', 'Two up days with rising volume'],
  foreignCash: ['Foreign investors keep selling', 'Foreign cash turns to buying'],
  foreignFutures: ['Net short above 10,000 contracts', 'Shorts covered or turned net long'],
  margin: ['Margin rises while the index falls', 'Margin 30%+ off its high and no longer rising'],
};
const AVERAGE_EN: Record<string, string> = { '5': '5-day', '20': '20-day', '60': '60-day', '120': '120-day', '240': '240-day' };
const points = (value: number) => Math.round(value).toLocaleString('en-US');
const day = (date: string) => `${Number(date.slice(5, 7))}/${Number(date.slice(8, 10))}`;

export interface TrendTurnView {
  state: TrendTurn['state']; badge: string; summary: string; asOf: string;
  levels: { label: string; level: string; distance: string; above: boolean; key: boolean }[];
  rows: { side: Side; sideLabel: string; name: string; detail: string; rule: string }[];
  night: { text: string; note: string; up: boolean } | null;
  missing: string;
  marketsTitle: string;
  markets: { side: Side; sideLabel: string; name: string; close: string; order: string; lines: { label: string; level: string; distance: string; above: boolean }[] }[];
}

export function trendTurnView(data: TrendTurn | null | undefined, lang: 'zh' | 'en'): TrendTurnView | null {
  if (!data || data.state === 'unavailable' || !data.levels) return null;
  const zh = lang === 'zh';
  const need = data.verdictCount ?? 4;
  const { bear, bull } = data.counts;
  const summary = data.state === 'turning'
    ? (zh ? `偏空 ${bear}、偏多 ${bull}：同一邊達 ${need} 項才確認轉向` : `${bear} bear, ${bull} bull: ${need} on one side confirms a turn`)
    : (zh ? `${data.state === 'bear' ? '偏空' : '偏多'} ${data.state === 'bear' ? bear : bull} 項（達 ${need} 項確認）` : `${data.state === 'bear' ? bear : bull} of ${data.signals.length} conditions ${data.state}ish (${need} confirm)`);
  const lv = data.levels;
  const levels = Object.entries(lv.averages).map(([window, a]) => ({
    label: zh ? a.label : AVERAGE_EN[window] ?? `${window}-day`, level: points(a.level),
    distance: `${a.distancePct > 0 ? '+' : ''}${a.distancePct.toFixed(1)}%`, above: a.above, key: window === '240',
  }));
  levels.push(
    { label: zh ? `60 日高 ${day(lv.high60.date)}` : `60-day high ${day(lv.high60.date)}`, level: points(lv.high60.level), distance: '', above: lv.close >= lv.high60.level, key: false },
    { label: zh ? `60 日低 ${day(lv.low60.date)}` : `60-day low ${day(lv.low60.date)}`, level: points(lv.low60.level), distance: '', above: lv.close >= lv.low60.level, key: false },
  );
  const rows = data.signals.map((s) => {
    const [bearEn, bullEn] = RULE_EN[s.key] ?? [s.bearRule, s.bullRule];
    const rule = zh ? `轉空：${s.bearRule}｜轉多：${s.bullRule}` : `Bear: ${bearEn} | Bull: ${bullEn}`;
    return { side: s.side, sideLabel: SIDE[s.side][lang], name: zh ? s.name : NAME_EN[s.key] ?? s.name,
             detail: zh ? s.detail : s.detailEn || s.detail, rule };
  });
  const n = data.night;
  const lineEn = (label: string) => {
    const window = Object.entries(lv.averages).find(([, a]) => a.label === label)?.[0];
    return window ? AVERAGE_EN[window] ?? label : label;
  };
  const where = (labels: string[]) => labels.map((l) => (zh ? l : lineEn(l))).join(zh ? '、' : ', ');
  const position = (q: { above: string[]; below: string[] }) => [
    q.above.length ? (zh ? `高於${where(q.above)}` : `Above: ${where(q.above)}`) : '',
    q.below.length ? (zh ? `低於${where(q.below)}` : `Below: ${where(q.below)}`) : ''];
  const signed = (pct: number) => `${pct > 0 ? '+' : ''}${pct.toFixed(2)}%`;
  const i = data.intraday;
  // Today's index replaces an older night session.
  const night = i ? {
    up: i.pct >= 0,
    text: `${i.time.slice(11, 16) < '13:30' ? (zh ? '盤中加權指數' : 'TAIEX intraday') : (zh ? '今日加權指數' : 'TAIEX today')} ${points(i.price)} (${signed(i.pct)}) · ${day(i.time)} ${i.time.slice(11, 16)}`,
    note: [...position(i), zh ? `自動更新；下方判斷仍以 ${day(lv.date)} 收盤為準` : `Updates automatically; the conditions below still use the ${day(lv.date)} close`]
      .filter(Boolean).join(zh ? '；' : '; '),
  } : n ? {
    up: n.pct >= 0,
    text: `${zh ? '台指期夜盤' : 'TAIEX futures night session'} ${points(n.price)} (${signed(n.pct)}) · ${day(n.time)} ${n.time.slice(11, 16)}`,
    note: [...position(n),
      zh ? '期貨價僅供對照，不列入下方判斷' : 'Futures price, for reference only; not used in the conditions below'].filter(Boolean).join(zh ? '；' : '; '),
  } : null;
  return {
    night,
    state: data.state, badge: STATE[data.state][lang], summary,
    asOf: zh ? `加權指數 ${points(lv.close)}（${day(lv.date)} 收盤）` : `TAIEX ${points(lv.close)} (close ${day(lv.date)})`,
    levels, rows,
    marketsTitle: zh ? '各市場均線排列' : 'Moving averages by market',
    markets: (data.markets ?? []).map((m) => ({
      side: m.side, sideLabel: SIDE[m.side][lang], name: zh ? m.name : m.nameEn, order: zh ? m.order : m.orderEn,
      close: zh ? `${points(m.close)}（${day(m.date)}）` : `${points(m.close)} (${day(m.date)})`,
      lines: ['20', '60', '240'].filter((w) => m.averages[w]).map((w) => {
        const a = m.averages[w];
        return { label: zh ? a.label : AVERAGE_EN[w], level: points(a.level), distance: `${a.distancePct > 0 ? '+' : ''}${a.distancePct.toFixed(1)}%`, above: a.above };
      }),
    })),
    missing: data.missing?.length ? (zh ? `未判斷：${data.missing.join('、')}` : 'Not judged: stock breadth, candlestick patterns') : '',
  };
}

export function renderTrendTurn(root: HTMLElement, view: TrendTurnView) {
  const esc = (t: string) => t.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));
  root.dataset.state = view.state;
  root.innerHTML = `
    <div class="trend-turn-head">
      <span class="trend-turn-badge">${esc(view.badge)}</span>
      <span class="trend-turn-summary">${esc(view.summary)}</span>
      <span class="trend-turn-asof">${esc(view.asOf)}</span>
    </div>
    ${view.night ? `<p class="trend-turn-night ${view.night.up ? 'is-up' : 'is-down'}"><strong>${esc(view.night.text)}</strong><span>${esc(view.night.note)}</span></p>` : ''}
    <ul class="trend-turn-levels">${view.levels.map((l) => `
      <li class="${l.above ? 'is-above' : 'is-below'}${l.key ? ' is-key' : ''}"><span>${esc(l.label)}</span><strong>${esc(l.level)}</strong>${l.distance ? `<em>${esc(l.distance)}</em>` : ''}</li>`).join('')}
    </ul>
    <ul class="trend-turn-rows">${view.rows.map((r) => `
      <li data-side="${r.side}"><span class="trend-turn-side">${esc(r.sideLabel)}</span><span class="trend-turn-name">${esc(r.name)}</span><span class="trend-turn-detail">${esc(r.detail)}</span><span class="trend-turn-rule">${esc(r.rule)}</span></li>`).join('')}
    </ul>
    ${view.markets.length ? `<h4 class="trend-turn-subtitle">${esc(view.marketsTitle)}</h4>
    <ul class="trend-turn-markets">${view.markets.map((m) => `
      <li data-side="${m.side}"><span class="trend-turn-side">${esc(m.sideLabel)}</span><span class="trend-turn-name">${esc(m.name)}</span><span class="trend-turn-close">${esc(m.close)}</span><span class="trend-turn-order">${esc(m.order)}</span><span class="trend-turn-lines">${m.lines.map((l) => `<span class="${l.above ? 'is-above' : 'is-below'}">${esc(l.label)} ${esc(l.level)} <em>${esc(l.distance)}</em></span>`).join('')}</span></li>`).join('')}
    </ul>` : ''}
    ${view.missing ? `<p class="trend-turn-missing">${esc(view.missing)}</p>` : ''}`;
}

export const REFRESH_MS = 5 * 60_000;

export async function initTrendTurn(url: string, lang: 'zh' | 'en'): Promise<void> {
  const root = document.getElementById('trend-turn');
  if (!root || root.dataset.bound) return;
  root.dataset.bound = 'true';
  const load = async (first: boolean) => {
    try {
      const response = await fetch(url, { cache: 'no-store' });
      const view = response.ok ? trendTurnView(await response.json(), lang) : null;
      if (view) {
        renderTrendTurn(root, view);
        root.hidden = false;
        root.removeAttribute('aria-busy');
      } else if (first) root.hidden = true;
    } catch {
      if (first) root.hidden = true;   // a failed refresh keeps what is on screen
    }
  };
  // Skipped in a background tab; refreshed as soon as the reader comes back to it.
  let loadedAt = Date.now();
  const refresh = () => {
    if (document.hidden || Date.now() - loadedAt < REFRESH_MS - 1000) return;
    loadedAt = Date.now();
    void load(false);
  };
  const timer = setInterval(refresh, REFRESH_MS);
  document.addEventListener('visibilitychange', refresh);
  document.addEventListener('astro:before-swap', () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', refresh);
  }, { once: true });
  await load(true);
}
