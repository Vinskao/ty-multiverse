// Home card "空頭見底訊號": Taiwan manufacturing PMI jumping off a low while the Fed balance sheet grows again.
// ON RRP is shown for reference only. Rules and data flow: docs/BOTTOM_SIGNAL.md; tests/market/bottomSignal.test.ts.
export const PMI_JUMP = 1.5;     // points gained in one month
export const PMI_LOW_MONTHS = 3; // the month before the jump must be the lowest of this many
export const FED_WEEKS = 13;
export const FED_GROWTH_PCT = 1; // smaller drifts (reserve management purchases) are not "buying bonds"

type Series = { code: string; history?: { period: string; value: string | number }[] };
export interface BottomSignal {
    level: 'strong' | 'partial' | 'none';
    pmi: { met: boolean; period: string; value: number; change: number };
    fed: { met: boolean; period: string; value: number; changePct: number };
    rrp: { period: string; value: number } | null;
}

export function bottomSignal(snapshot: { indicators?: Series[] } | null | undefined): BottomSignal | null {
    const rows = (code: string) => (snapshot?.indicators?.find((s) => s.code === code)?.history ?? [])
        .map((r) => ({ period: r.period, value: Number(r.value) })).filter((r) => Number.isFinite(r.value))
        .sort((a, b) => a.period.localeCompare(b.period));
    const pmi = rows('TW_PMI');
    const walcl = rows('WALCL');
    if (pmi.length < PMI_LOW_MONTHS + 1 || walcl.length < FED_WEEKS + 1) return null;

    const [now, before] = [pmi[pmi.length - 1], pmi[pmi.length - 2]];
    const change = now.value - before.value;
    const low = Math.min(...pmi.slice(-(PMI_LOW_MONTHS + 1), -1).map((r) => r.value));
    const fedNow = walcl[walcl.length - 1];
    const changePct = (fedNow.value / walcl[walcl.length - 1 - FED_WEEKS].value - 1) * 100;
    const pmiMet = change >= PMI_JUMP && before.value === low;
    const fedMet = changePct >= FED_GROWTH_PCT;
    return {
        level: pmiMet && fedMet ? 'strong' : pmiMet || fedMet ? 'partial' : 'none',
        pmi: { met: pmiMet, period: now.period, value: now.value, change },
        fed: { met: fedMet, period: fedNow.period, value: fedNow.value, changePct },
        rrp: rows('RRPONTSYD').at(-1) ?? null,
    };
}

export function bottomSignalView(s: BottomSignal, lang: 'zh' | 'en') {
    const t = (zh: string, en: string) => (lang === 'zh' ? zh : en);
    const signed = (n: number, digits = 1) => `${n > 0 ? '+' : ''}${n.toFixed(digits)}`;
    const side = (met: boolean) => ({ met, sideLabel: met ? t('成立', 'Met') : t('未成立', 'Not met') });
    const rows = [
        { ...side(s.pmi.met), name: t('台灣製造業 PMI', 'Taiwan mfg. PMI'),
            detail: `${s.pmi.value.toFixed(1)}（${signed(s.pmi.change)}）· ${s.pmi.period}`,
            rule: t(`由 ${PMI_LOW_MONTHS} 個月低點單月回升 ${PMI_JUMP} 點以上`, `Up ${PMI_JUMP}+ points in a month from a ${PMI_LOW_MONTHS}-month low`) },
        { ...side(s.fed.met), name: t('聯準會買債', 'Fed bond buying'),
            detail: t(`總資產 ${s.fed.value.toFixed(0)}（十億美元），13 週 ${signed(s.fed.changePct, 2)}% · ${s.fed.period}`,
                `Total assets USD ${s.fed.value.toFixed(0)}bn, ${signed(s.fed.changePct, 2)}% in 13 weeks · ${s.fed.period}`),
            rule: t(`資產負債表 13 週增加 ${FED_GROWTH_PCT}% 以上`, `Balance sheet up ${FED_GROWTH_PCT}%+ over 13 weeks`) },
    ];
    if (s.rrp) rows.push({ met: false, sideLabel: t('參考', 'Info'), name: t('ON RRP 逆回購', 'ON RRP'),
        detail: t(`${s.rrp.value.toFixed(1)}（十億美元）· ${s.rrp.period}`, `USD ${s.rrp.value.toFixed(1)}bn · ${s.rrp.period}`),
        rule: t('接近零代表停在聯準會的閒置資金已用完；不列入判定', 'Near zero means the idle cash parked at the Fed is used up; not scored') });
    const badge = { strong: t('強烈見底訊號', 'Strong bottom signal'), partial: t('僅一項成立', 'One of two met'), none: t('尚未出現', 'No signal') }[s.level];
    return { level: s.level, badge, title: t('空頭見底訊號', 'Bear-market bottom signal'),
        summary: t('PMI 由低檔跳升＋聯準會開始買債', 'PMI jumping off a low + the Fed buying bonds again'), rows };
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
            root.innerHTML = `
                <div class="trend-turn-head">
                    <strong>${esc(view.title)}</strong>
                    <span class="trend-turn-badge">${esc(view.badge)}</span>
                    <span class="trend-turn-summary">${esc(view.summary)}</span>
                </div>
                <ul class="trend-turn-rows">${view.rows.map((r) => `
                    <li data-side="${r.met ? 'bull' : 'neutral'}"><span class="trend-turn-side">${esc(r.sideLabel)}</span><span class="trend-turn-name">${esc(r.name)}</span><span class="trend-turn-detail">${esc(r.detail)}</span><span class="trend-turn-rule">${esc(r.rule)}</span></li>`).join('')}
                </ul>`;
            root.removeAttribute('aria-busy');
        };
        render();
        const off = (window as any).AppLang?.onChange?.(render);
        document.addEventListener('astro:before-swap', () => off?.(), { once: true });
    } catch {
        root.hidden = true;
    }
}
