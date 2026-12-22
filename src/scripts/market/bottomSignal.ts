// Home card "空頭見底訊號": the Fed has stopped hiking, Taiwan's manufacturing PMI turns up (the 2019 pattern) and the
// Taiwan dollar is strengthening (money coming back), plus how today's readings compare with three past bear markets. Rules and data flow: docs/BOTTOM_SIGNAL.md;
// tests/market/bottomSignal.test.ts.
export const PAUSE_DAYS = 100; // no hike for this long means at least two meetings passed without one
export const FX_DAYS = 20; // trading days; about a month, so one day's move does not flip it
export const BUYING_WEEKS = 13;
export const BUYING_USD_BN = 100; // notes, bonds and MBS only: bill purchases are reserve management, not easing

export const YEARS = ['2008', '2018', '2022'] as const;
type Year = (typeof YEARS)[number];
// Readings during each bear market: month-end 2008-09, 2018-12 and 2022-06, from FRED (DFEDTAR/DFEDTARU, CPIAUCNS,
// UNRATE, T10Y2Y, BAA10Y, VIXCLS). Changes are against six months earlier. `scale` is the gap that halves similarity.
export const FACTORS = [
    { zh: '聯準會利率 6 個月變化', en: 'Fed rate, 6-month change', unit: 'pp', scale: 1, past: { 2008: -0.25, 2018: 0.5, 2022: 1.5 } },
    { zh: '美國 CPI 年增率', en: 'U.S. CPI, year over year', unit: '%', scale: 3, past: { 2008: 4.9, 2018: 1.9, 2022: 9.1 } },
    { zh: '美國失業率 6 個月變化', en: 'Unemployment, 6-month change', unit: 'pp', scale: 0.5, past: { 2008: 1.0, 2018: -0.1, 2022: -0.3 } },
    { zh: '美債 10 年減 2 年', en: '10Y minus 2Y', unit: '%', scale: 0.8, past: { 2008: 1.85, 2018: 0.21, 2022: 0.06 } },
    { zh: 'Baa 信用利差', en: 'Baa credit spread', unit: '%', scale: 1, past: { 2008: 4.0, 2018: 2.45, 2022: 2.31 } },
    { zh: 'VIX 恐慌指數', en: 'VIX', unit: '', scale: 10, past: { 2008: 39.39, 2018: 25.42, 2022: 28.71 } },
] as const;

type Series = { code: string; history?: { period: string; value: string | number }[] };
type Row = { period: string; value: number };
export interface BottomSignal {
    level: 'strong' | 'partial' | 'none';
    pmi: { met: boolean; period: string; value: number; change: number };
    fed: { met: boolean; rate: number; lastHike: string | null; daysSince: number | null };
    fx: { met: boolean; period: string; value: number; before: number } | null; // USD/TWD; lower = stronger TWD
    buying: { met: boolean; period: string; change: number } | null; // shown, never scored
    top: { level: 'strong' | 'partial' | 'none'; met: boolean[]; headline: number[]; electronics: number[]; period: string } | null;
    scenarios: { current: number[]; ranking: { year: Year; similarity: number }[] } | null;
    watch: {
        divergence: { flagged: boolean; date: string; indexPct: number; fx: number; fxBefore: number } | null;
        newOrders: { period: string; value: number; change: number } | null;
        leverage: { period: string; ratio: number; percentile: number } | null;
    };
}

const similarityAt = (value: number, past: number, scale: number) => Math.max(0, 1 - Math.abs(value - past) / (2 * scale));

function scenarios(rows: (code: string) => Row[]): BottomSignal['scenarios'] {
    const last = (r: Row[]) => r.at(-1)?.value;
    const sixMonthChange = (r: Row[]) => {
        const end = r.at(-1);
        if (!end) return undefined;
        const limit = new Date(end.period.length === 7 ? `${end.period}-01` : end.period);
        limit.setUTCMonth(limit.getUTCMonth() - 6);
        const start = r.filter((x) => x.period <= limit.toISOString().slice(0, end.period.length)).at(-1);
        return start && end.value - start.value;
    };
    const cpi = rows('CUUR0000SA0');
    const cpiEnd = cpi.at(-1);
    const yearAgo = cpiEnd && cpi.find((x) => x.period === `${Number(cpiEnd.period.slice(0, 4)) - 1}${cpiEnd.period.slice(4)}`);
    const current = [sixMonthChange(rows('DFEDTARU')), yearAgo && (cpiEnd!.value / yearAgo.value - 1) * 100,
        sixMonthChange(rows('LNS14000000')), last(rows('T10Y2Y')), last(rows('BAA10Y')), last(rows('US_VIX'))];
    if (current.some((v) => v === undefined)) return null;
    const ranking = YEARS.map((year) => ({ year, similarity: Math.round(100 / FACTORS.length
        * FACTORS.reduce((sum, f, i) => sum + similarityAt(current[i]!, f.past[year], f.scale), 0)) }))
        .sort((a, b) => b.similarity - a.similarity);
    return { current: current as number[], ranking };
}

function longBondBuying(notes: Row[], mbs: Row[]): BottomSignal['buying'] {
    if (notes.length <= BUYING_WEEKS || mbs.length <= BUYING_WEEKS) return null;
    const delta = (r: Row[]) => r[r.length - 1].value - r[r.length - 1 - BUYING_WEEKS].value;
    const change = delta(notes) + delta(mbs);
    return { met: change >= BUYING_USD_BN, period: notes[notes.length - 1].period, change };
}

function twdStrength(rows: Row[]): BottomSignal['fx'] {
    if (rows.length <= FX_DAYS) return null;
    const now = rows[rows.length - 1], before = rows[rows.length - 1 - FX_DAYS];
    return { met: now.value < before.value, period: now.period, value: now.value, before: before.value };
}

export const RALLY_PCT = 1; // an index day this strong with a weaker Taiwan dollar is flagged as a divergence

function watchReadings(rows: (code: string) => Row[]): BottomSignal['watch'] {
    const index = rows('TW_TAIEX'), fx = rows('CBC_USD_TWD');
    const day = index.at(-1);
    const at = day ? fx.findIndex((r) => r.period === day.period) : -1;
    let divergence: BottomSignal['watch']['divergence'] = null;
    if (index.length > 1 && at > 0) {
        const indexPct = (day!.value / index[index.length - 2].value - 1) * 100;
        divergence = { date: day!.period, indexPct, fx: fx[at].value, fxBefore: fx[at - 1].value,
            flagged: indexPct >= RALLY_PCT && fx[at].value > fx[at - 1].value };
    }
    const orders = rows('TW_PMI_NEW_ORDERS');
    const newOrders = orders.length > 1 ? { period: orders[orders.length - 1].period, value: orders[orders.length - 1].value,
        change: Math.round((orders[orders.length - 1].value - orders[orders.length - 2].value) * 10) / 10 } : null;
    // Each month's margin debt over the latest GDP quarter that had started by then.
    const gdp = rows('GDP');
    const ratios = rows('US_MARGIN_DEBT').flatMap((m) => {
        const quarter = gdp.filter((g) => g.period.slice(0, 7) <= m.period).at(-1);
        return quarter ? [{ period: m.period, ratio: (m.value / quarter.value) * 100 }] : [];
    });
    const last = ratios.at(-1);
    const leverage = last ? { ...last, percentile: Math.round((100 * ratios.filter((r) => r.ratio <= last.ratio).length) / ratios.length) } : null;
    return { divergence, newOrders, leverage };
}

// The mirror image: manufacturing losing momentum (headline and electronics/optical PMI) while the Fed is still hiking.
function topSignal(headline: Row[], electronics: Row[], hiking: boolean): BottomSignal['top'] {
    if (headline.length < 3 || electronics.length < 3) return null;
    const recent = (r: Row[]) => r.slice(-3).map((x) => x.value);
    const fellTwice = ([a, b, c]: number[]) => b < a && c < b;
    const met = [fellTwice(recent(headline)), fellTwice(recent(electronics)), hiking];
    const count = met.filter(Boolean).length;
    return { level: count === 3 ? 'strong' : count ? 'partial' : 'none', met, headline: recent(headline),
        electronics: recent(electronics), period: electronics[electronics.length - 1].period };
}

export function bottomSignal(snapshot: { indicators?: Series[] } | null | undefined): BottomSignal | null {
    const rows = (code: string): Row[] => (snapshot?.indicators?.find((s) => s.code === code)?.history ?? [])
        .map((r) => ({ period: r.period, value: Number(r.value) })).filter((r) => Number.isFinite(r.value))
        .sort((a, b) => a.period.localeCompare(b.period));
    const pmi = rows('TW_PMI');
    const rate = rows('DFEDTARU');
    if (pmi.length < 2 || !rate.length) return null;

    const [now, before] = [pmi[pmi.length - 1], pmi[pmi.length - 2]];
    const change = now.value - before.value;
    const lastHike = rate.filter((r, i) => i > 0 && r.value > rate[i - 1].value).at(-1)?.period ?? null;
    const latest = rate[rate.length - 1];
    const daysSince = lastHike ? Math.round((Date.parse(latest.period) - Date.parse(lastHike)) / 86_400_000) : null;
    const pmiMet = change > 0;
    const fedMet = daysSince === null || daysSince >= PAUSE_DAYS;
    const fx = twdStrength(rows('CBC_USD_TWD'));
    const conditions = [fedMet, pmiMet, fx?.met ?? false];
    return {
        level: conditions.every(Boolean) ? 'strong' : conditions.some(Boolean) ? 'partial' : 'none',
        fx,
        watch: watchReadings(rows),
        pmi: { met: pmiMet, period: now.period, value: now.value, change },
        fed: { met: fedMet, rate: latest.value, lastHike, daysSince },
        buying: longBondBuying(rows('WSHONBNL'), rows('WSHOMCB')),
        scenarios: scenarios(rows),
        top: topSignal(pmi, rows('TW_PMI_ELECTRONICS'), !fedMet),
    };
}

export function bottomSignalView(s: BottomSignal, lang: 'zh' | 'en') {
    const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
    const signed = (n: number, digits = 1) => `${n > 0 ? '+' : ''}${n.toFixed(digits)}`;
    const side = (met: boolean) => ({ met, sideLabel: met ? t('成立', 'Met') : t('未成立', 'Not met') });
    const rows = [
        { ...side(s.fed.met), name: t('聯準會暫停升息', 'Fed stops hiking'),
            detail: t(`利率上限 ${s.fed.rate}%，${s.fed.lastHike ? `上次升息 ${s.fed.lastHike}（${s.fed.daysSince} 天前）` : '期間內沒有升息'}`,
                `Upper target ${s.fed.rate}%, ${s.fed.lastHike ? `last hike ${s.fed.lastHike} (${s.fed.daysSince} days ago)` : 'no hike on record'}`),
            rule: t(`${PAUSE_DAYS} 天以上沒有升息`, `No hike for ${PAUSE_DAYS}+ days`) },
        { ...side(s.pmi.met), name: t('台灣製造業 PMI', 'Taiwan mfg. PMI'),
            detail: `${s.pmi.value.toFixed(1)}（${signed(s.pmi.change)}）· ${s.pmi.period}`,
            rule: t('比上個月上升', 'Higher than the month before') },
        { ...side(s.fx?.met ?? false), name: t('新台幣升值', 'Taiwan dollar strengthening'),
            detail: s.fx ? t(`美元兌台幣 ${s.fx.value}（${FX_DAYS} 個交易日前 ${s.fx.before}）· ${s.fx.period}`,
                `USD/TWD ${s.fx.value} (${s.fx.before} ${FX_DAYS} trading days ago) · ${s.fx.period}`) : t('匯率資料暫缺', 'Exchange rate unavailable'),
            rule: t(`美元兌台幣比 ${FX_DAYS} 個交易日前低`, `USD/TWD below its level ${FX_DAYS} trading days ago`) },
    ];
    if (s.buying) rows.push({ met: s.buying.met, sideLabel: s.buying.met ? t('危機級寬鬆', 'Crisis easing') : t('未出現', 'Not seen'),
        name: t('聯準會大量買長債', 'Fed buying long bonds'),
        detail: t(`中長期公債＋MBS ${BUYING_WEEKS} 週 ${signed(s.buying.change, 0)}（十億美元）· ${s.buying.period}`,
            `Notes, bonds and MBS: USD ${signed(s.buying.change, 0)}bn in ${BUYING_WEEKS} weeks · ${s.buying.period}`),
        rule: t(`增加 ${BUYING_USD_BN}（十億美元）以上；只標示，不列入判定`, `Up USD ${BUYING_USD_BN}bn+; shown only, not scored`) });
    const count = [s.fed.met, s.pmi.met, s.fx?.met].filter(Boolean).length;
    const badge = { strong: t('空頭結束訊號', 'Bear market ending'), partial: t(`3 項中 ${count} 項`, `${count} of 3 met`), none: t('尚未出現', 'No signal') }[s.level];
    const path = (v: number[]) => `${v.map((x) => x.toFixed(1)).join(' → ')} · ${s.top!.period}`;
    const two = t('連續 2 個月下降', 'Down two months in a row');
    const top = s.top && {
        level: s.top.level,
        title: t('多頭見頂訊號', 'Bull-market top signal'),
        summary: t('台灣製造業轉弱＋聯準會升息', 'Taiwan manufacturing weakening + Fed hiking'),
        badge: s.top.level === 'strong' ? t('見頂訊號', 'Top signal') : s.top.level === 'none' ? t('尚未出現', 'No signal')
            : t(`3 項中 ${s.top.met.filter(Boolean).length} 項`, `${s.top.met.filter(Boolean).length} of 3 met`),
        rows: [
            { ...side(s.top.met[0]), name: t('台灣製造業 PMI', 'Taiwan mfg. PMI'), detail: path(s.top.headline), rule: two },
            { ...side(s.top.met[1]), name: t('電子暨光學 PMI', 'Electronics & optical PMI'), detail: path(s.top.electronics), rule: two },
            { ...side(s.top.met[2]), name: t('聯準會升息中', 'Fed still hiking'), detail: rows[0].detail,
                rule: t(`${PAUSE_DAYS} 天內升過息`, `A hike within ${PAUSE_DAYS} days`) },
        ],
    };
    const cmp = s.scenarios;
    const scenarios = cmp && {
        headline: t(`目前較像 ${cmp.ranking[0].year} 年`, `Today looks most like ${cmp.ranking[0].year}`),
        scores: cmp.ranking.map((r) => `${r.year}：${r.similarity}%`).join('　'),
        note: t('比較當時空頭期間（2008-09、2018-12、2022-06）的讀數。相似不代表走勢會相同，也不代表現在一定是空頭。',
            'Compared with readings during each bear market (2008-09, 2018-12, 2022-06). Similar readings do not mean the same outcome, or that this is a bear market.'),
        rows: FACTORS.map((f, i) => {
            const show = (v: number) => `${v.toFixed(2)}${f.unit}`;
            const nearest = YEARS.reduce((best, y) => (Math.abs(cmp.current[i] - f.past[y]) < Math.abs(cmp.current[i] - f.past[best]) ? y : best));
            return { name: t(f.zh, f.en), now: show(cmp.current[i]), past: YEARS.map((y) => ({ value: show(f.past[y]), near: y === nearest })) };
        }),
    };
    const { divergence: d, newOrders: o, leverage: l } = s.watch;
    const watch = {
        title: t('留意事項（不列入判定）', 'Also watching (not scored)'),
        rows: [
            ...(d ? [{ flagged: d.flagged, sideLabel: d.flagged ? t('背離', 'Diverging') : t('無背離', 'No'), name: t('股匯背離', 'Stocks vs currency'),
                detail: t(`加權指數 ${signed(d.indexPct)}%，美元兌台幣 ${d.fxBefore} → ${d.fx} · ${d.date}`,
                    `TAIEX ${signed(d.indexPct)}%, USD/TWD ${d.fxBefore} → ${d.fx} · ${d.date}`),
                rule: t(`指數單日漲 ${RALLY_PCT}% 以上、台幣卻貶`, `Index up ${RALLY_PCT}%+ in a day while TWD weakens`) }] : []),
            ...(o ? [{ flagged: o.change < 0, sideLabel: o.change < 0 ? t('降溫', 'Cooling') : t('升溫', 'Rising'), name: t('PMI 新增訂單', 'PMI new orders'),
                detail: `${o.value.toFixed(1)}（${signed(o.change)}）· ${o.period}`,
                rule: t('50 以上為擴張；比上月低代表動能放緩', 'Above 50 expands; lower than last month means slowing') }] : []),
            ...(l ? [{ flagged: l.percentile >= 90, sideLabel: l.percentile >= 90 ? t('偏高', 'High') : t('一般', 'Normal'), name: t('美股融資餘額／GDP', 'U.S. margin debt / GDP'),
                detail: t(`${l.ratio.toFixed(2)}%，高於 1997 年以來 ${l.percentile}% 的月份 · ${l.period}`,
                    `${l.ratio.toFixed(2)}%, at or above ${l.percentile}% of months since 1997 · ${l.period}`),
                rule: t('90% 以上標示偏高', 'Flagged at the 90th percentile') }] : []),
        ],
    };
    return { level: s.level, badge, watch, title: t('空頭見底訊號', 'Bear-market bottom signal'),
        summary: t('聯準會暫停升息＋台灣 PMI 上升＋新台幣升值', 'Fed stops hiking + Taiwan PMI rising + stronger Taiwan dollar'), rows, scenarios, top,
        labels: { factor: t('指標', 'Indicator'), now: t('目前', 'Now') } };
}

const esc = (text: string) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]!));

export async function initBottomSignal(url: string): Promise<void> {
    const root = document.getElementById('bottom-signal');
    if (!root || root.dataset.bound) return;
    root.dataset.bound = 'true';
    try {
        const response = await fetch(url);
        const data: BottomSignal | null = response.ok ? await response.json() : null;
        if (!data?.level) { root.hidden = true; return; }
        const render = () => {
            const view = bottomSignalView(data, (window as any).AppLang?.get?.() === 'en' ? 'en' : 'zh');
            // Reuses the trend-turn card styles; a strong signal borrows its "bull" colour, a partial one "turning".
            root.dataset.state = { strong: 'bull', partial: 'turning', none: 'neutral' }[view.level];
            const list = (items: typeof view.rows) => `
                <ul class="trend-turn-rows">${items.map((r) => `
                    <li data-side="${r.met ? 'bull' : 'neutral'}"><span class="trend-turn-side">${esc(r.sideLabel)}</span><span class="trend-turn-name">${esc(r.name)}</span><span class="trend-turn-detail">${esc(r.detail)}</span><span class="trend-turn-rule">${esc(r.rule)}</span></li>`).join('')}
                </ul>`;
            const open = root.querySelector('details.signal-more')?.hasAttribute('open') ? ' open' : '';
            const en = (window as any).AppLang?.get?.() === 'en';
            root.innerHTML = `
                <div class="trend-turn-head">
                    <strong>${esc(view.title)}</strong>
                    <span class="trend-turn-badge">${esc(view.badge)}</span>
                    <span class="trend-turn-summary">${esc(view.summary)}</span>
                </div>
                ${view.top ? `
                <div class="trend-turn-head">
                    <strong>${esc(view.top.title)}</strong>
                    <span class="trend-turn-badge">${esc(view.top.badge)}</span>
                    <span class="trend-turn-summary">${esc(view.top.summary)}</span>
                </div>
` : ''}
                <details class="signal-more"${open}><summary>${en ? 'See the evidence' : '看判斷依據'}</summary>
                ${list(view.rows)}${view.watch.rows.length ? `
                <h4 class="trend-turn-subtitle">${esc(view.watch.title)}</h4>
                <ul class="trend-turn-rows">${view.watch.rows.map((r) => `
                    <li data-side="${r.flagged ? 'bear' : 'neutral'}"><span class="trend-turn-side">${esc(r.sideLabel)}</span><span class="trend-turn-name">${esc(r.name)}</span><span class="trend-turn-detail">${esc(r.detail)}</span><span class="trend-turn-rule">${esc(r.rule)}</span></li>`).join('')}
                </ul>` : ''}${view.top ? `
                <h4 class="trend-turn-subtitle">${esc(view.top.title)}</h4>
                ${list(view.top.rows)}` : ''}${view.scenarios ? `
                <h4 class="trend-turn-subtitle">${esc(view.scenarios.headline)}<small> · ${esc(view.scenarios.scores)}</small></h4>
                <div class="bear-compare"><table>
                    <thead><tr><th>${esc(view.labels.factor)}</th><th>${esc(view.labels.now)}</th>${YEARS.map((y) => `<th>${y}</th>`).join('')}</tr></thead>
                    <tbody>${view.scenarios.rows.map((r) => `
                        <tr><th>${esc(r.name)}</th><td>${esc(r.now)}</td>${r.past.map((p) => `<td${p.near ? ' class="is-near"' : ''}>${esc(p.value)}</td>`).join('')}</tr>`).join('')}
                    </tbody>
                </table></div>
                <p class="trend-turn-missing">${esc(view.scenarios.note)}</p>` : ''}</details>`;
            root.removeAttribute('aria-busy');
        };
        render();
        const off = (window as any).AppLang?.onChange?.(render);
        document.addEventListener('astro:before-swap', () => off?.(), { once: true });
    } catch {
        root.hidden = true;
    }
}
