import { formatNumber } from '../format/numbers';
import { formatDuration, progress, sportsIn, SPORT_LABELS, weeklyRunningGoal, type Sport, type Workout } from './healthProgress';
import { MARATHON_GOAL_SECONDS, MARATHON_KM, predictRaceTimes } from './racePrediction';
import { moduleDrawer } from './healthModules';
import { formatSplitPace, smooth, splitRows, type RunDetail } from './runDetail';

type Lang = 'zh' | 'en';
type Week = { start: string; km: number };
export type HealthSummary = {
  running: { runs: number; totalKm: number; peakDay: { day: string; km: number } | null;
    fastest: { day: string; km: number; secondsPerKm: number } | null;
    thisWeekKm: number; peakWeek: Week | null; weeks: Week[]; lastRun: string | null };
  records?: HealthRecords;
  other?: HealthOther;
  workouts?: Workout[];
  /** The newest runs with kilometre splits and 100 m curves (TCX uploads only). */
  runDetails?: RunDetail[];
};
type Effort = { value: number; day: string };
export type HealthRecords = {
  prs: (Effort & { key: string; longest?: Effort; fastest?: Effort | null })[];
  weekStreaks: { km: number; current: number; best: number }[];
  dayStreak: number; bestDayStreak: number;
  months: { month: string; runKm: number; hikeKm: number }[];
};
/** Other activities and the daily activity totals; public together with the running statistics. */
export type HealthOther = {
  activities: { activity: string; sessions: number; km: number; hours: number }[];
  metrics: { metric: string; unit: string; last_day: string; latest: number | null; peak: number | null; peak_day: string; average30: number | null }[];
  series: { metric: string; day: string; value: number }[];
};
export type Tile = { label: string; value: string; note: string; detail?: string; status?: string };

function monthlyDistanceTicks(peakKm: number): number[] {
  const target = Math.max(peakKm / 6, 1);
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const step = [1, 2, 5, 10].map(n => n * magnitude).find(n => n >= target)!;
  return Array.from({ length: Math.ceil(peakKm / step) + 1 }, (_, i) => i * step);
}

const METRICS: Record<string, [string, string]> = {
  StepCount: ['步數', 'Steps'], DistanceWalkingRunning: ['步行＋跑步距離', 'Walking + running distance'],
  DistanceCycling: ['單車距離', 'Cycling distance'], FlightsClimbed: ['爬樓層數', 'Flights climbed'],
  AppleExerciseTime: ['運動時間', 'Exercise time'], ActiveEnergyBurned: ['活動熱量', 'Active energy'],
};
const COUNTS = new Set(['StepCount', 'FlightsClimbed', 'AppleExerciseTime', 'ActiveEnergyBurned']);

export function formatPace(secondsPerKm: number): string {
  const total = Math.round(secondsPerKm);
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')} /km`;
}

const km = (value: number) => `${formatNumber(value, 'decimal')} km`;
const day = (value: string | null) => String(value ?? '').slice(0, 10);

export type Hero = { label: string; value: string; note: string; trend: 'up' | 'down' | 'flat' | 'none' };

/** This week's running + hiking distance against last week, the first thing a visitor wants to know. */
export function thisWeek({ running: r }: HealthSummary, lang: Lang): Hero {
  const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
  const last = r.weeks.length >= 2 ? r.weeks[r.weeks.length - 2].km : null;
  const label = t('本週（跑步＋健行）', 'This week (running + hiking)');
  if (last === null) return { label, value: km(r.thisWeekKm), note: t('週一起算', 'Counted from Monday'), trend: 'none' };
  const diff = r.thisWeekKm - last;
  const trend = Math.abs(diff) < 0.05 ? 'flat' : diff > 0 ? 'up' : 'down';
  const compare = trend === 'flat' ? t('與上週相同', 'Same as last week')
    : t(`比上週${diff > 0 ? '多' : '少'} ${km(Math.abs(diff))}`, `${km(Math.abs(diff))} ${diff > 0 ? 'more' : 'less'} than last week`);
  return { label, value: km(r.thisWeekKm), note: `${t(`上週 ${km(last)}`, `Last week ${km(last)}`)} · ${compare}`, trend };
}

const readable = (name: string) => name.replace(/([a-z0-9])([A-Z])/g, '$1 $2');

const clock = (seconds: number) => {
  const total = Math.round(seconds);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const sec = String(total % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${sec}` : `${m}:${sec}`;
};

const PR_LABELS: Record<string, [string, string]> = {
  fastest1kS: ['最快 1 公里', 'Fastest 1 km'], fastest5kS: ['最快 5 公里', 'Fastest 5 km'],
  fastest10kPace: ['10 公里以上最快均速', 'Fastest pace, 10 km+'], fastestHalfPace: ['半馬以上最快均速', 'Fastest pace, half marathon+'],
  longestRunKm: ['最長跑步', 'Longest run'], longestHikeKm: ['最長健行', 'Longest hike'],
  lowestAvgHr: ['最低平均心率（跑步）', 'Lowest average heart rate (running)'],
  fewestBeatsPerKm: ['最省心跳（每公里）', 'Most efficient (beats per km)'],
  mostAscentM: ['單次最大爬升', 'Biggest single climb'], bestWeekKm: ['單週最多（跑步＋健行）', 'Best week (running + hiking)'],
  bestMonthKm: ['單月最多（跑步＋健行）', 'Best month (running + hiking)'],
};
const PR_ORDER = ['fastest1kS', 'fastest5kS', 'fastest10kPace', 'fastestHalfPace', 'longestRunKm', 'longestHikeKm', 'lowestAvgHr', 'fewestBeatsPerKm', 'mostAscentM', 'bestWeekKm', 'bestMonthKm'];

function prValue(key: string, value: number): string {
  if (key === 'fastest1kS' || key === 'fastest5kS') return clock(value);
  if (key.endsWith('Pace')) return formatPace(value);
  if (key === 'fewestBeatsPerKm') return `${formatNumber(value, 'count')} ${'beats/km'}`;
  if (key === 'lowestAvgHr') return `${formatNumber(value, 'decimal')} bpm`;
  if (key === 'mostAscentM') return `${formatNumber(value, 'count')} m`;
  return km(value);
}

const PR_GROUPS: { title: [string, string]; keys: string[] }[] = [
  { title: ['速度與心率', 'Speed and heart rate'], keys: ['fastest1kS', 'fastest5kS', 'fastest10kPace', 'fastestHalfPace', 'lowestAvgHr', 'fewestBeatsPerKm'] },
  { title: ['單次距離與爬升', 'Single outings'], keys: ['longestRunKm', 'longestHikeKm', 'mostAscentM'] },
  { title: ['累積', 'Volume'], keys: ['bestWeekKm', 'bestMonthKm'] },
];

/** Records under three headings (speed, single outings, volume), each in a fixed order so the page does not jump around. */
export function recordGroups(records: HealthRecords, lang: Lang): { title: string; tiles: Tile[] }[] {
  return PR_GROUPS.map(g => ({ title: g.title[lang === 'zh' ? 0 : 1], tiles: recordTiles(records, lang, g.keys) })).filter(g => g.tiles.length);
}

/** Best single efforts, in a fixed order so the page does not jump around as records appear. */
export function recordTiles({ prs }: HealthRecords, lang: Lang, order: string[] = PR_ORDER): Tile[] {
  const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
  return order.flatMap(key => {
    const pr = prs.find(p => p.key === key && p.value > 0);
    if (!pr) return [];

    const label = '🏆 ' + PR_LABELS[key][lang === 'zh' ? 0 : 1];
    const tile: Tile = { label, value: prValue(key, pr.value), note: day(pr.day) };
    if (pr.longest) {
      const eff = key === 'fewestBeatsPerKm';
      const hr = eff && pr.fastest ? Math.round(pr.value / (pr.fastest.value / 60)) : null;
      tile.note = (hr ? `${hr} bpm · ` : '') + t(eff ? '距離' : '最長距離', eff ? 'Distance' : 'Longest distance') + ' ' + km(pr.longest.value) + ' · ' + day(pr.longest.day);
      tile.detail = t(eff ? '配速' : '最快配速', eff ? 'Pace' : 'Fastest pace') + ' ' + (pr.fastest ? formatPace(pr.fastest.value) + (eff ? '' : ' · ' + day(pr.fastest.day)) : '—');
    }
    return [tile];
  });
}

/** Consecutive weeks above a distance (current and best) and consecutive active days. */
export function streakTiles({ weekStreaks, dayStreak, bestDayStreak }: HealthRecords, lang: Lang): Tile[] {
  const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
  const weeks = (n: number) => t(`${formatNumber(n, 'count')} 週`, `${formatNumber(n, 'count')} wk`);
  const days = (n: number) => t(`${formatNumber(n, 'count')} 天`, `${formatNumber(n, 'count')} d`);
  const status = t('連續中', 'On streak');
  return [
    ...weekStreaks.filter(s => s.current > 0).map(s => ({ label: t(`🔥 連續每週 ${s.km} km 以上`, `🔥 Weeks in a row of ${s.km} km+`),
      value: weeks(s.current), status, note: t(`歷史最佳 ${weeks(s.best)}`, `Best ${weeks(s.best)}`) })),
    ...(dayStreak > 0 ? [{ label: t('🔥 連續運動天數', '🔥 Active days in a row'), value: days(dayStreak), status, note: t(`歷史最佳 ${days(bestDayStreak)}`, `Best ${days(bestDayStreak)}`) }] : []),
  ];
}

export type MetricChart = { label: string; value: string; note: string; days: { day: string; value: number; text: string; h: number }[] };
export type ActivityBar = { label: string; text: string; h: number };

/** One chart per daily metric (the last 30 days) with its latest value, average and peak. */
export function metricCharts({ metrics, series }: HealthOther, lang: Lang): MetricChart[] {
  const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
  return metrics.map(m => {
    const kind = COUNTS.has(m.metric) ? 'count' : 'decimal';
    const unit = !m.unit || m.unit === 'count' ? '' : ` ${m.unit}`;
    const show = (value: number | null) => (value === null ? '—' : formatNumber(value, kind) + unit);
    const label = METRICS[m.metric]?.[lang === 'zh' ? 0 : 1] ?? readable(m.metric);
    const rows = series.filter(r => r.metric === m.metric);
    const max = Math.max(...rows.map(r => r.value), 1);
    return { label, value: show(m.latest),
      note: t(`${day(m.last_day)}；近 30 天平均 ${show(m.average30)}；最高 ${show(m.peak)}（${day(m.peak_day)}）`,
        `${day(m.last_day)}; 30-day average ${show(m.average30)}; peak ${show(m.peak)} (${day(m.peak_day)})`),
      days: rows.map(r => ({ day: r.day, value: r.value, text: `${day(r.day)}：${label} ${show(r.value)}`, h: (r.value / max) * 100 })) };
  });
}

const SPORTS: Record<string, [string, string]> = { Hiking: ['健行', 'Hiking'], Cycling: ['單車', 'Cycling'], Walking: ['走路', 'Walking'], Swimming: ['游泳', 'Swimming'], CoreTraining: ['核心訓練', 'Core Training'],
  FunctionalStrengthTraining: ['功能性肌力訓練', 'Functional Strength Training'], TraditionalStrengthTraining: ['重量訓練', 'Strength Training'], HighIntensityIntervalTraining: ['高強度間歇訓練', 'High Intensity Interval Training'],
  Yoga: ['瑜伽', 'Yoga'], Pilates: ['皮拉提斯', 'Pilates'], Elliptical: ['橢圓機', 'Elliptical'], Rowing: ['划船', 'Rowing'], StairClimbing: ['爬樓梯', 'Stair Climbing'], Flexibility: ['伸展', 'Flexibility'], Cooldown: ['緩和運動', 'Cooldown'], Dance: ['舞蹈', 'Dance'], Badminton: ['羽球', 'Badminton'], Basketball: ['籃球', 'Basketball'], Tennis: ['網球', 'Tennis'], Other: ['其他運動', 'Other'] };
/** Other sports as horizontal bars sized by time spent. */
export function activityBars({ activities }: HealthOther, lang: Lang): ActivityBar[] {
  const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
  const rows = activities.filter(a => a.activity !== 'Running');
  const max = Math.max(...rows.map(a => a.hours), 0.01);
  return rows.map(a => ({ label: SPORTS[a.activity]?.[lang === 'zh' ? 0 : 1] ?? readable(a.activity),
    text: [t(`${formatNumber(a.sessions, 'count')} 次`, `${formatNumber(a.sessions, 'count')} sessions`), a.km > 0 ? km(a.km) : '',
      `${formatNumber(a.hours, 'decimal')} h`].filter(Boolean).join(' · '),
    h: (a.hours / max) * 100 }));
}

type AreaChart = { values: (number | null)[]; background: (number | null)[]; yMin: number; yMax: number; step: number; invert?: boolean;
  format: (value: number) => string; unit: string; kmUnit: string; cls: string; label: string };

/** Filled line chart over distance with the altitude as a grey backdrop, like the watch app's pace and heart rate charts. */
function areaChart(o: AreaChart): SVGElement {
  const ns = 'http://www.w3.org/2000/svg';
  const [left, right, top, bottom] = [40, 332, 8, 120];
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 340 146');
  svg.setAttribute('class', `hr-svg ${o.cls}`);
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', o.label);
  const add = (tag: string, attrs: Record<string, string | number>, text?: string) => {
    const el = document.createElementNS(ns, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    if (text) el.textContent = text;
    svg.append(el);
    return el;
  };
  const n = o.values.length;
  const x = (i: number) => left + (n > 1 ? (i / (n - 1)) * (right - left) : 0);
  const fraction = (v: number) => Math.min(1, Math.max(0, (v - o.yMin) / (o.yMax - o.yMin)));
  const y = (v: number) => (o.invert ? top + fraction(v) * (bottom - top) : bottom - fraction(v) * (bottom - top));
  for (let v = o.yMin; v <= o.yMax; v += o.step) {
    add('line', { x1: left, x2: right, y1: y(v), y2: y(v), class: 'hr-grid' });
    add('text', { x: left - 4, y: y(v) + 3, class: 'hr-axis', 'text-anchor': 'end' }, o.format(v));
  }
  add('text', { x: left - 4, y: bottom + 14, class: 'hr-axis', 'text-anchor': 'end' }, o.unit);
  const km = n / 10;
  for (let k = 2; k < km; k += 2) {
    add('text', { x: x(k * 10), y: bottom + 14, class: 'hr-axis', 'text-anchor': 'middle' }, `${k} ${o.kmUnit}`);
    add('line', { x1: x(k * 10), x2: x(k * 10), y1: top, y2: bottom, class: 'hr-grid' });
  }
  const area = (series: (number | null)[], place: (v: number) => number, cls: string) => {
    const pts = series.flatMap((v, i) => (v === null ? [] : [`${x(i).toFixed(1)},${place(v).toFixed(1)}`]));
    if (pts.length < 2) return;
    add('polygon', { points: `${pts[0].split(',')[0]},${bottom} ${pts.join(' ')} ${pts[pts.length - 1].split(',')[0]},${bottom}`, class: cls });
  };
  const known = o.background.filter((v): v is number => v !== null);
  if (known.length) {
    const lo = Math.min(...known);
    const span = Math.max(Math.max(...known) - lo, 10); // flat ground stays a low strip
    area(o.background, v => bottom - ((v - lo) / span) * (bottom - top) * 0.45, 'hr-backdrop');
  }
  area(o.values, y, 'hr-area');
  return svg;
}

type Deps = { fetch: typeof fetch; lang: () => Lang; onLang: (callback: () => void) => void };
const appLang = () => (window as any).AppLang;
const defaults: Deps = {
  fetch: (...args) => fetch(...args),
  lang: () => (appLang()?.get() === 'zh' ? 'zh' : 'en'),
  onLang: callback => { appLang()?.onChange(callback); },
};

function element(tag: string, className: string, text = ''): HTMLElement {
  const el = document.createElement(tag);
  el.className = className;
  el.textContent = text;
  return el;
}

/** Where the figures come from: the founder's public summary, or a member's own (`personal` hides the founder's training goal). */
export type HealthSource = { get: () => Promise<HealthSummary>; personal: boolean };

/**
 * Loads the public summary directly, or when a surrounding disclosure opens. A section with data-health-hold waits for the
 * returned function to say whose figures to show; it may be called again when the person signs in or uploads.
 */
export function initHealthRecord(root: ParentNode = document, deps: Deps = defaults, base: string = import.meta.env.PUBLIC_TYMB_URL): ((source: HealthSource) => void) | undefined {
  const section = root.querySelector<HTMLElement>('[data-health-record]');
  const details = section?.closest('details');
  const status = section?.querySelector<HTMLElement>('[data-health-status]');
  const body = section?.querySelector<HTMLElement>('[data-health-body]');
  if (!section || !status || !body || !base || section.dataset.bound) return;
  section.dataset.bound = 'true';
  let source: HealthSource = { personal: false, get: async () => {
    const response = await deps.fetch(`${base}/health-data/summary`, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    return (await response.json()).data;
  } };
  const publicSource = source;
  let turn = 0;
  let data: HealthSummary | undefined;
  let state: 'idle' | 'loading' | 'done' = 'idle';
  let failed = false;
  let sport: Sport = 'all';
  const drawModule = moduleDrawer();

  const tiles = (rows: Tile[]) => {
    const list = element('dl', 'health-tiles');
    for (const row of rows) {
      const item = element('div', 'health-tile');
      item.append(element('dt', '', row.label), element('dd', 'health-value', row.value), element('dd', 'health-note', row.note));
      if (row.detail) item.append(element('dd', 'health-note', row.detail));
      if (row.status) item.append(element('dd', 'health-streak-status', row.status));
      list.append(item);
    }
    return list;
  };
  const axisFor = (peak: number) => {
    const axis = element('div', 'health-month-axis');
    axis.append(element('span', 'health-axis-unit', 'km'));
    const ticks = monthlyDistanceTicks(peak);
    const max = ticks[ticks.length - 1];
    for (const value of ticks) {
      const tick = element('span', 'health-axis-tick', formatNumber(value, 'count'));
      tick.style.bottom = String((value / max) * 100) + '%';
      axis.append(tick);
    }
    return { axis, max };
  };
  const chart = (weeks: Week[], lang: Lang) => {
    const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
    const box = element('figure', 'health-chart');
    const plot = element('div', 'health-month-plot');
    const bars = element('div', 'health-bars health-month-bars');
    const readout = element('p', 'health-readout');
    const peak = Math.max(...weeks.map(w => w.km), 0);
    const { axis, max } = axisFor(peak);
    const text = (w: Week) => t(`${w.start} 當週：跑步＋健行 ${km(w.km)}`, `Week of ${w.start}: running + hiking ${km(w.km)}`);
    for (const week of weeks) {
      const bar = element('button', week === weeks[weeks.length - 1] ? 'health-bar is-current' : 'health-bar') as HTMLButtonElement;
      bar.type = 'button';
      bar.setAttribute('aria-label', text(week));
      bar.style.setProperty('--h', `${(week.km / max) * 100}%`);
      bar.append(element('span', 'health-fill'), element('small', '', week.start.slice(5).replace('-', '/')));
      for (const event of ['mouseenter', 'focus', 'click']) bar.addEventListener(event, () => { readout.textContent = text(week); });
      bars.append(bar);
    }
    readout.textContent = weeks.length ? text(weeks[weeks.length - 1]) : '';
    readout.setAttribute('aria-live', 'polite');
    plot.append(axis, bars);
    box.append(element('figcaption', '', t(`近 12 週，最右邊亮色是本週`, `Last 12 weeks; the bright bar on the right is this week`)), plot, readout);
    return box;
  };
  const activities = (other: HealthOther, lang: Lang) => {
    const list = element('div', 'health-activities');
    for (const row of activityBars(other, lang)) {
      const item = element('div', 'health-activity');
      const track = element('span', 'health-activity-track');
      const fill = element('span', 'health-activity-fill');
      fill.style.setProperty('--w', `${Math.max(row.h, 2)}%`);
      track.append(fill);
      item.append(element('span', 'health-activity-name', row.label), track, element('small', 'health-note', row.text));
      list.append(item);
    }
    return list;
  };
  const sparks = (other: HealthOther, lang: Lang) => {
    const grid = element('div', 'health-sparks');
    for (const m of metricCharts(other, lang)) {
      const card = element('figure', 'health-spark-card');
      const bars = element('div', 'health-spark');
      const readout = element('p', 'health-readout', m.value);
      for (const d of m.days) {
        const bar = element('button', 'health-spark-bar') as HTMLButtonElement;
        bar.type = 'button';
        bar.setAttribute('aria-label', d.text);
        bar.title = d.text;
        bar.style.setProperty('--h', `${Math.max(d.h, 3)}%`);
        for (const event of ['mouseenter', 'focus', 'click']) bar.addEventListener(event, () => { readout.textContent = d.text; });
        bars.append(bar);
      }
      readout.setAttribute('aria-live', 'polite');
      card.append(element('figcaption', 'health-spark-title', m.label), element('p', 'health-value', m.value), bars, readout, element('small', 'health-note', m.note));
      grid.append(card);
    }
    return grid;
  };
  const monthChart = (months: HealthRecords['months'], lang: Lang) => {
    const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
    const box = element('figure', 'health-chart');
    const plot = element('div', 'health-month-plot');
    const bars = element('div', 'health-bars health-month-bars');
    const axis = element('div', 'health-month-axis');
    axis.append(element('span', 'health-axis-unit', 'km'));
    const readout = element('p', 'health-readout');
    const peak = Math.max(...months.map(m => m.runKm + m.hikeKm));
    const ticks = monthlyDistanceTicks(peak);
    const max = ticks[ticks.length - 1];
    for (const value of ticks) {
      const tick = element('span', 'health-axis-tick', formatNumber(value, 'count'));
      tick.style.bottom = String((value / max) * 100) + '%';
      axis.append(tick);
    }
    const text = (m: HealthRecords['months'][number]) => t(`${m.month}：跑步 ${km(m.runKm)}，健行 ${km(m.hikeKm)}`, `${m.month}: running ${km(m.runKm)}, hiking ${km(m.hikeKm)}`);
    for (const m of months) {
      const bar = element('button', 'health-bar health-month') as HTMLButtonElement;
      bar.type = 'button';
      bar.setAttribute('aria-label', text(m));
      bar.style.setProperty('--h', `${((m.runKm + m.hikeKm) / max) * 100}%`);
      bar.style.setProperty('--run', `${(m.runKm / Math.max(m.runKm + m.hikeKm, 0.01)) * 100}%`);
      const stack = element('span', 'health-fill health-stack');
      stack.append(element('span', 'health-stack-hike'), element('span', 'health-stack-run'));
      bar.append(stack, element('small', '', m.month.slice(5)));
      for (const event of ['mouseenter', 'focus', 'click']) bar.addEventListener(event, () => { readout.textContent = text(m); });
      bars.append(bar);
    }
    readout.textContent = months.length ? text(months[months.length - 1]) : '';
    readout.setAttribute('aria-live', 'polite');
    plot.append(axis, bars);
    box.append(element('figcaption', '', t(`公里，最高 ${km(peak)}`, `km, peak ${km(peak)}`)), plot, readout);
    return box;
  };
  const block = (title: string, caption: string, ...content: HTMLElement[]) => {
    const wrap = element('section', 'health-block');
    wrap.append(element('h4', 'health-block-title', title), element('p', 'health-caption', caption), ...content);
    return wrap;
  };
  const hero = (summary: HealthSummary, lang: Lang) => {
    const h = thisWeek(summary, lang);
    const card = element('div', `health-hero health-hero-${h.trend}`);
    const arrow = h.trend === 'up' ? '▲ ' : h.trend === 'down' ? '▼ ' : '';
    card.append(element('p', 'health-hero-label', h.label), element('p', 'health-hero-value', h.value), element('p', 'health-hero-note', arrow + h.note));
    return card;
  };
  const legend = (items: [string, string][]) => {
    const list = element('p', 'health-legend');
    for (const [cls, text] of items) {
      const item = element('span', 'health-legend-item');
      item.append(element('span', `health-swatch ${cls}`), text);
      list.append(item);
    }
    return list;
  };
  const progressPanel = (workouts: Workout[], lang: Lang) => {
    const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' });
    const sports = sportsIn(workouts);
    if (!sports.includes(sport)) sport = 'all';
    const p = progress(workouts, sport, today);
    const card = element('section', 'hp-card');
    const chips = element('div', 'hp-chips');
    chips.setAttribute('role', 'tablist');
    for (const s of sports) {
      const [zh, en, icon] = SPORT_LABELS[s];
      const chip = element('button', s === sport ? 'hp-chip is-active' : 'hp-chip', `${icon} ${t(zh, en)}`) as HTMLButtonElement;
      chip.type = 'button';
      chip.setAttribute('role', 'tab');
      chip.setAttribute('aria-selected', String(s === sport));
      chip.addEventListener('click', () => { sport = s; render(); });
      chips.append(chip);
    }
    const stats = element('dl', 'hp-stats');
    const heading = element('h4', 'hp-title');
    const show = (index: number) => {
      const w = p.weeks[index];
      const end = new Date(Date.parse(w.start + 'T00:00:00Z') + 6 * 86400000).toISOString().slice(5, 10).replace('-', '/');
      heading.textContent = index === 11 ? t('本週', 'This week') : `${w.start.slice(5).replace('-', '/')}–${end}`;
      stats.replaceChildren();
      for (const [label, value] of [[t('距離', 'Distance'), t(`${formatNumber(w.km, 'decimal')} 公里`, `${formatNumber(w.km, 'decimal')} km`)],
        [t('時間', 'Time'), formatDuration(w.seconds, lang)], [t('爬升海拔', 'Elevation'), t(`${formatNumber(w.ascentM, 'count')} 公尺`, `${formatNumber(w.ascentM, 'count')} m`)]]) {
        const item = element('div', 'hp-stat');
        item.append(element('dt', '', label), element('dd', '', value));
        stats.append(item);
      }
      nowLine?.setAttribute('x1', String(x(index)));
      nowLine?.setAttribute('x2', String(x(index)));
      dots.forEach((d, i) => d.classList.toggle('is-selected', i === index));
    };
    const dots: SVGElement[] = [];
    let nowLine: SVGElement | undefined;
    // 12-week line: plot area 0..300 x 0..100, axis labels on the right.
    const peak = Math.max(...p.weeks.map(w => w.km), 0);
    const step = peak <= 10 ? 5 : peak <= 20 ? 10 : peak <= 60 ? 20 : 50;
    const top = Math.max(step * 2, Math.ceil(peak / step) * step);
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 340 130');
    svg.setAttribute('class', 'hp-chart');
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', t('過去 12 週距離', 'Distance over the last 12 weeks'));
    const x = (i: number) => 8 + (i * 272) / 11;
    const y = (km: number) => 105 - (km / top) * 95;
    const add = (tag: string, attrs: Record<string, string | number>, text?: string) => {
      const el = document.createElementNS(ns, tag);
      for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
      if (text) el.textContent = text;
      svg.append(el);
      return el;
    };
    for (const v of [0, top / 2, top]) {
      add('line', { x1: 0, x2: 284, y1: y(v), y2: y(v), class: 'hp-grid' });
      add('text', { x: 292, y: y(v) + 4, class: 'hp-axis' }, t(`${formatNumber(v, 'count')} 公里`, `${formatNumber(v, 'count')} km`));
    }
    const pts = p.weeks.map((w, i) => `${x(i)},${y(w.km)}`).join(' ');
    add('polygon', { points: `${x(0)},${y(0)} ${pts} ${x(11)},${y(0)}`, class: 'hp-area' });
    add('polyline', { points: pts, class: 'hp-line' });
    nowLine = add('line', { x1: x(11), x2: x(11), y1: 8, y2: y(0), class: 'hp-now' });
    let lastMonth = '';
    p.weeks.forEach((w, i) => {
      const month = w.start.slice(5, 7);
      if (month !== lastMonth && i > 0 && i < 11) add('text', { x: x(i), y: 124, class: 'hp-axis hp-month', 'text-anchor': 'middle' }, t(`${Number(month)} 月`, new Date(w.start).toLocaleString('en', { month: 'short', timeZone: 'UTC' })));
      lastMonth = month;
      dots.push(add('circle', { cx: x(i), cy: y(w.km), r: 4, class: 'hp-dot' }));
    });
    // A full-height invisible column per week, so a point is easy to hit with a finger, a mouse or the keyboard.
    p.weeks.forEach((w, i) => {
      const hit = add('rect', { x: x(i) - 12, y: 0, width: 24, height: 130, class: 'hp-hit', tabindex: 0, role: 'button',
        'aria-label': t(`${w.start} 當週 ${formatNumber(w.km, 'decimal')} 公里`, `Week of ${w.start}: ${formatNumber(w.km, 'decimal')} km`) });
      for (const type of ['mouseenter', 'focus', 'click']) hit.addEventListener(type, () => show(i));
    });
    show(11);
    card.append(chips, heading, stats, element('p', 'hp-sub', t('過去 12 週', 'Past 12 weeks')), svg);

    // Month sheet like Strava's: streak stats, one icon per active day, one flame per week that had activity.
    const streak = element('section', 'hp-card hp-streak');
    const [year, monthNo] = today.split('-').map(Number);
    const monthTitle = element('h4', 'hp-title hp-cal-title', t(`${year} 年 ${monthNo} 月`, new Date(Date.UTC(year, monthNo - 1, 1)).toLocaleString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' })));
    const distance = (km: number) => `${formatNumber(km, 'decimal')} ${t('公里', 'km')}`;
    const calStats = element('dl', 'hp-cal-stats hp-streak-stats');
    for (const [label, value] of [
      [t('你的連續紀錄', 'Your streak'), t(`${p.streakWeeks} 週`, `${p.streakWeeks} ${p.streakWeeks === 1 ? 'week' : 'weeks'}`)],
      [t('連續紀錄的活動', 'Streak activities'), String(p.streakActivities)],
      [t('連續期間累計', 'Streak distance'), distance(p.streakKm)],
      [t('連續期間週平均', 'Weekly average'), distance(p.streakAverageKm)],
    ]) {
      const item = element('div', 'hp-cal-stat');
      item.append(element('dt', '', label), element('dd', '', value));
      calStats.append(item);
    }
    const readout = element('p', 'hp-day-readout', t('本月尚無紀錄', 'No workouts this month'));
    readout.setAttribute('aria-live', 'polite');
    const cal = element('div', 'hp-cal');
    cal.setAttribute('aria-label', t('本月有運動的日子', 'Active days this month'));
    for (const name of t('一 二 三 四 五 六 日', 'M T W T F S S').split(' ')) cal.append(element('span', 'hp-cal-head', name));
    cal.append(element('span', 'hp-cal-head'));
    p.month.forEach((row, r) => {
      for (const cell of row) {
        if (!cell) { cal.append(element('span', 'hp-cal-day is-blank')); continue; }
        const icon = cell.sport ? SPORT_LABELS[cell.sport][2] : '✓';
        const classes = `hp-cal-day${cell.active ? ' is-active' : ''}${cell.today ? ' is-today' : ''}${cell.future ? ' is-future' : ''}`;
        if (!cell.active) { cal.append(element('span', classes, String(Number(cell.day.slice(8))))); continue; }
        const dayEl = element('button', classes, icon) as HTMLButtonElement;
        dayEl.type = 'button';
        const label = `${cell.day} · ${distance(cell.km)}`;
        dayEl.setAttribute('aria-label', label);
        readout.textContent = label;
        for (const event of ['click', 'focus', 'mouseenter']) dayEl.addEventListener(event, () => { readout.textContent = label; });
        cal.append(dayEl);
      }
      const done = p.monthWeeks[r];
      const flameEl = element('span', done ? 'hp-cal-week is-done' : 'hp-cal-week');
      flameEl.setAttribute('aria-label', done ? t('這週有運動', 'Active week') : t('這週還沒運動', 'No activity this week'));
      cal.append(flameEl);
    });
    const head = element('div', 'hp-streak-head');
    head.append(element('h4', 'hp-title', t('連續紀錄', 'Streak')), element('span', 'hp-sub', t('本月', 'This month')));
    streak.append(head, monthTitle, calStats, cal, readout);
    const wrap = element('div', 'hp-progress');
    wrap.append(card, streak);
    return wrap;
  };
  let runIndex = 0;
  const runPanel = (details: RunDetail[], lang: Lang) => {
    const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
    if (runIndex >= details.length) runIndex = 0;
    const run = details[runIndex];
    const profile = run.profile!;
    const wrap = element('div', 'hr-panel');
    const chips = element('div', 'hp-chips hr-chips');
    details.forEach((d, i) => {
      const chip = element('button', i === runIndex ? 'hp-chip hr-chip is-active' : 'hp-chip hr-chip', `${d.day} · ${formatNumber(d.km, 'decimal')} km`) as HTMLButtonElement;
      chip.type = 'button';
      chip.addEventListener('click', () => { runIndex = i; render(); });
      chips.append(chip);
    });
    wrap.append(chips);

    wrap.append(element('h5', 'health-group-title', t('分段', 'Splits')));
    const table = element('div', 'hr-splits');
    const head = element('div', 'hr-split hr-split-head');
    head.append(element('span', '', 'Km'), element('span', '', t('配速', 'Pace')), element('span', ''), element('span', '', t('海拔', 'Elev')), element('span', '', t('心率', 'HR')));
    table.append(head);
    for (const row of splitRows(profile.splits)) {
      const line = element('div', 'hr-split');
      const bar = element('span', 'hr-split-bar');
      const fill = element('span', 'hr-split-fill');
      fill.style.width = `${row.width}%`;
      bar.append(fill);
      line.append(element('span', '', row.label), element('span', '', row.pace), bar, element('span', '', row.altitude), element('span', '', row.hr));
      table.append(line);
    }
    wrap.append(table);

    const unit = t('公里', 'km');
    const paces = smooth(profile.paceS, 2);
    const sortedPaces = profile.paceS.filter(p => p > 0).sort((a, b) => a - b);
    const lo = sortedPaces[Math.floor(sortedPaces.length * 0.05)] ?? 240;
    const hi = sortedPaces[Math.floor(sortedPaces.length * 0.95)] ?? 600;
    const paceMin = Math.floor(lo / 120) * 120;
    const paceMax = Math.max(Math.ceil(hi / 120) * 120, paceMin + 240);
    const paceBox = element('div', 'hr-chart');
    paceBox.append(element('h5', 'health-group-title', t('配速', 'Pace')),
      areaChart({ values: paces, background: profile.altM, yMin: paceMin, yMax: paceMax, step: 120, invert: true, format: formatSplitPace, unit: '/km',
        kmUnit: unit, cls: 'hr-pace', label: t('每 100 公尺的配速', 'Pace every 100 m') }));
    const hrs = profile.hr.filter((v): v is number => v !== null);
    const charts: HTMLElement[] = [paceBox];
    if (hrs.length) {
      const hrMin = Math.max(0, Math.floor((Math.min(...hrs) - 5) / 20) * 20);
      const hrMax = Math.ceil((Math.max(...hrs, run.maxHr ?? 0) + 5) / 20) * 20;
      const hrBox = element('div', 'hr-chart');
      const stats = element('dl', 'hr-hr-stats');
      for (const [label, value] of [[t('平均心率', 'Average heart rate'), run.avgHr], [t('最大心率', 'Maximum heart rate'), run.maxHr]] as const) {
        if (value === null) continue;
        const item = element('div', 'hr-hr-stat');
        item.append(element('dt', '', label), element('dd', '', `${Math.round(value)} ${t('每分鐘心跳', 'bpm')}`));
        stats.append(item);
      }
      hrBox.append(element('h5', 'health-group-title', t('心率', 'Heart rate')),
        areaChart({ values: smooth(profile.hr, 1), background: profile.altM, yMin: hrMin, yMax: hrMax, step: 20, format: v => String(v), unit: t('每分鐘心跳', 'bpm'),
          kmUnit: unit, cls: 'hr-heart', label: t('每 100 公尺的心率', 'Heart rate every 100 m') }), stats);
      charts.push(hrBox);
    }
    const grid = element('div', 'hr-charts');
    grid.append(...charts);
    wrap.append(grid);
    return drawModule({ id: 'runs', title: t('最近的跑步', 'Recent runs'), figure: `${run.day} · ${km(run.km)}`,
      caption: t('每公里配速、海拔與心率', 'Pace, elevation and heart rate of each kilometre'), content: [wrap] });
  };
  const render = () => {
    if (state === 'loading') status.textContent = deps.lang() === 'zh' ? '載入中…' : 'Loading…';
    if (failed && !details) status.textContent = deps.lang() === 'zh' ? '活動紀錄暫時無法載入。' : 'Activity records could not be loaded.';
    if (!data) return;
    const lang = deps.lang();
    const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
    const records = data.records;
    const groups = records ? recordGroups(records, lang) : [];
    const streaks = records ? streakTiles(records, lang) : [];
    const hasMonths = !!records && records.months.some(m => m.runKm + m.hikeKm > 0);
    const blocks: HTMLElement[] = [];
    const pair: HTMLElement[] = []; // the weekly and monthly charts sit side by side
    if (data.workouts?.length) {
      blocks.push(progressPanel(data.workouts, lang));
      const details = (data.runDetails ?? []).filter(d => d.profile?.splits.length);
      if (details.length) blocks.push(runPanel(details, lang));
    } else if (data.running.runs || data.running.weeks.some(w => w.km > 0)) {
      pair.push(block(t('本週', 'This week'), t('跑步加健行，週一起算，和上週比較', 'Running plus hiking from Monday, compared with last week'),
        hero(data, lang), chart(data.running.weeks, lang)));
    }
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Taipei' });
    if (data.workouts) {
      const prediction = predictRaceTimes(data.workouts, today, undefined, data.runDetails);
      const raceTitle = t('完賽預測', 'Race predictions');
      if (prediction) {
        const labels = [t('10 公里', '10 km'), t('半馬', 'Half marathon'), t('全馬', 'Full marathon')];
        blocks.push(drawModule({ id: 'race', title: raceTitle, figure: `${labels[0]} ${clock(prediction.races[0].seconds)}`,
          caption: t('優先使用近期相近距離的跑步紀錄；10 公里也會比較每次跑步中最快的連續 5 公里，不讓走走停停的起跑拖慢預估。半馬與全馬也會參考較早的長跑，全馬為粗估。', 'Estimates favor recent runs of a similar distance; the 10 km also weighs the fastest 5 km inside each run so a walk-and-stop start does not slow it. Half and full marathon estimates also consider older long runs. The full marathon estimate is approximate.'),
          content: [tiles(prediction.races.map((race, i) => ({
            label: labels[i], value: clock(race.seconds), note: formatPace(race.secondsPerKm),
            detail: `${race.reference.segment ? t('參考：最快連續 5 公里', 'Reference: fastest 5 km') : t('參考跑步', 'Reference run')} · ${race.reference.day} · ${km(race.reference.km)} · ${clock(race.reference.seconds)}`,
          }))), element('p', 'health-note hr-fade-note', prediction.exponent.personal === null
            ? t('沒有帶分段的近期長跑，使用一般模型（指數 ', 'No recent long run with splits, so the general model is used (exponent ') + formatNumber(prediction.exponent.used, 'decimal') + ')'
            : t(`已用最近 ${prediction.exponent.runs} 次跑步的每公里分段量出你的配速衰退（你的指數 ${formatNumber(prediction.exponent.personal, 'decimal')}，與一般模型平均後 ${formatNumber(prediction.exponent.used, 'decimal')}）`,
              `Pace fade measured from the kilometre splits of your last ${prediction.exponent.runs} run(s): your exponent ${formatNumber(prediction.exponent.personal, 'decimal')}, ${formatNumber(prediction.exponent.used, 'decimal')} after averaging with the general model`))] }));
      } else {
        blocks.push(drawModule({ id: 'race', title: raceTitle, figure: t('資料不足', 'Not enough data'), caption: t('近 90 天需要一筆至少 5 公里且有時間的跑步紀錄。', 'A timed run of at least 5 km in the past 90 days is needed.'), content: [] }));
      }
    }
    if (data.workouts) {
      const week = weeklyRunningGoal(data.workouts, today);
      const weekdays = t('一 二 三 四 五 六 日', 'Mon Tue Wed Thu Fri Sat Sun').split(' ');
      const daily = element('dl', 'health-running-days');
      const maxDistance = Math.max(...week.days.map(distance => distance ?? 0));
      for (const [i, distance] of week.days.entries()) {
        const cell = element('div', 'health-running-day');
        const readout = element('dd', '');
        const plot = element('span', 'health-running-bubble-slot');
        plot.setAttribute('aria-hidden', 'true');
        if (distance !== null && distance > 0) {
          const bubble = element('span', 'health-running-bubble');
          bubble.style.setProperty('--bubble-size', `${Math.sqrt(distance / maxDistance) * 100}%`);
          plot.append(bubble);
        }
        readout.append(plot, distance === null ? '—' : formatNumber(distance, 'decimal'));
        cell.append(element('dt', '', weekdays[i]), readout);
        daily.append(cell);
      }
      const goalPace = formatPace(MARATHON_GOAL_SECONDS / MARATHON_KM);
      blocks.push(drawModule({ id: 'training', title: t('本週跑步訓練', 'Running this week'), figure: source.personal ? km(week.totalKm) : `${km(week.totalKm)} / ${km(week.targetKm)}`,
        caption: source.personal ? t('週一起算，只計跑步', 'From Monday, running only') : t(`全馬 6 小時平均配速約 ${goalPace}。週跑量為訓練參考。`, `A six-hour marathon averages about ${goalPace}. Weekly mileage is a training benchmark.`),
        content: [tiles([
          { label: t('已累積', 'Run so far'), value: km(week.totalKm), note: t('週一起算，只計跑步', 'From Monday, running only') },
          ...(source.personal ? [] : [{ label: t('週跑量目標', 'Weekly mileage goal'), value: km(week.targetKm), note: t('訓練參考', 'Training benchmark') },
          { label: t('距週目標還差', 'Left to weekly goal'), value: km(week.remainingKm), note: week.remainingKm === 0 ? t('已達週目標', 'Weekly goal reached') : '' }]),
        ]),
        element('p', 'health-caption', t('每日跑量（公里）', 'Daily running distance (km)')), daily] }));
    }
    if (hasMonths) {
      const [title, caption] = [t('每月距離', 'Distance by month'), t('近 12 個月，跑步與健行分開看', 'The last 12 months, running and hiking apart')];
      const content = [legend([['health-swatch-run', t('跑步', 'Running')], ['health-swatch-hike', t('健行', 'Hiking')]]), monthChart(records!.months, lang)];
      const last = records!.months[records!.months.length - 1];
      const name = t(`${Number(last.month.slice(5))} 月`, new Date(`${last.month}-01T00:00:00Z`).toLocaleString('en', { month: 'short', timeZone: 'UTC' }));
      if (data.workouts?.length) blocks.splice(1, 0, drawModule({ id: 'months', title, figure: `${name} ${km(last.runKm + last.hikeKm)}`, caption, content }));
      else pair.push(block(title, caption, ...content));
    }
    if (groups.length) {
      const count = groups.reduce((sum, g) => sum + g.tiles.length, 0);
      blocks.push(drawModule({ id: 'records', title: t('個人紀錄', 'Personal records'), figure: t(`${count} 項`, `${count} records`),
        caption: t('歷史最佳的單次表現，日期是創下紀錄的那天', 'Best single performances; the date is the day it was set'),
        content: groups.flatMap(g => [element('h5', 'health-group-title', g.title), tiles(g.tiles)]) }));
    }
    if (streaks.length) {
      blocks.push(drawModule({ id: 'streaks', title: t('連續紀錄', 'Streaks'), figure: streaks[0].value, caption: t('目前正在持續中的紀錄，附歷史最佳', 'Streaks still going, with the best ever'), content: [tiles(streaks)] }));
    }
    if (data.other && (data.other.metrics.length || data.other.activities.length)) {
      const steps = data.other.metrics.length ? metricCharts({ ...data.other, metrics: data.other.metrics.filter(m => m.metric === 'StepCount') }, lang)[0] : undefined;
      blocks.push(drawModule({ id: 'daily', title: t('日常活動', 'Daily activity'), figure: steps ? `${steps.label} ${steps.value}` : '', caption: data.other.metrics.length ? t('其他運動的時間，以及近 30 天每天的步數、距離、爬樓、運動時間與熱量', 'Time spent in other sports, and the last 30 days of steps, distance, flights, exercise and energy') : t('跑步以外的運動時間', 'Time spent in sports other than running'),
        content: [activities(data.other, lang), sparks(data.other, lang)] }));
    }
    if (pair.length) { const row = element('div', 'health-pair'); row.append(...pair); blocks.unshift(row); }
    body.replaceChildren(...blocks);
  };
  const load = async () => {
    if ((details && !details.open) || state !== 'idle') return;
    state = 'loading';
    const mine = ++turn;
    failed = false;
    section.hidden = false;
    status.hidden = false;
    status.setAttribute('aria-busy', 'true');
    render();
    try {
      const answer = await source.get();
      if (mine !== turn) return;
      data = answer;
      state = 'done';
      section.hidden = !data.running.runs && !data.records?.prs.length && !data.other?.metrics.length && !data.workouts?.length;
      render();
    } catch {
      if (mine !== turn) return;
      // Closing and reopening the block tries again.
      data = undefined;
      state = 'idle';
      section.hidden = Boolean(details);
      failed = true;
    } finally {
      if (mine === turn) {
      status.hidden = !failed || Boolean(details);
      if (failed && !details) status.textContent = deps.lang() === 'zh' ? '活動紀錄暫時無法載入。' : 'Activity records could not be loaded.';
      status.removeAttribute('aria-busy');
      }
    }
  };
  details?.addEventListener('toggle', event => { if (event.target === details) void load(); });
  deps.onLang(render);
  if (!section.dataset.healthHold) void load();
  return next => {
    source = next.personal ? next : publicSource;
    turn++;
    state = 'idle';
    data = undefined;
    body.replaceChildren();
    void load();
  };
}
