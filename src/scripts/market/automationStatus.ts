// IB session and analysis-routine status for the signed-in owner; covered by tests/market/automationStatus.test.ts.
// maya-sawa POST /market/automation/check re-runs a routine whose scheduled run found stale IBKR bars, once the
// owner has logged in and the bars arrived ("scheduled" = the cron run covered it), so the only manual step left
// is the IB login this notice reminds about.
import { momentText } from '../format/dates';

export type AutomationRun = { key: string; sessionDate: string | null; state: string; sessionUrl?: string };
export type AutomationStatus = { ib: { authenticated: boolean; signedIn?: boolean; lastSeenAt: string | null; loginUrl: string }; runs: AutomationRun[] };
export type AutomationNotice = {
    tone: 'warn' | 'ok'; lines: string[]; loginUrl: string | null; loginHint: string | null;
    links: Array<{ label: string; url: string }>;
};

type Lang = 'zh' | 'en';
const RUN_LABELS: Record<string, Record<Lang, string>> = {
    taiwan: { zh: '台股收盤後', en: 'After the Taiwan close' },
    us: { zh: '美股與總經', en: 'US close and macro' },
};
const STATE_TEXT: Record<string, Record<Lang, string>> = {
    'waiting-ib': { zh: '等 IB 資料', en: 'waiting for IB data' },
    fired: { zh: '已自動觸發 AI 分析', en: 'AI analysis started' },
    'not-configured': { zh: '尚未設定觸發 token', en: 'fire token not set up' },
    error: { zh: '觸發失敗，稍後自動重試', en: 'start failed, will retry' },
};
// Exactly what to type: this is shown as a command to copy, so no explanation may be mixed into it.
const LOGIN_HINT = 'ib-login';
const https = (url: string | undefined) => (url && /^https:\/\//.test(url) ? url : null);

export function automationNotice(status: AutomationStatus, lang: Lang): AutomationNotice | null {
    const runs = status.runs.filter((run) => STATE_TEXT[run.state]);
    if (status.ib.authenticated && !runs.length) return null;
    const seen = status.ib.lastSeenAt && momentText(status.ib.lastSeenAt, lang);
    // Signed in, but IBKR closed the quote session (another device, a restart): maya-sawa reopens it, nothing to do here.
    const reconnecting = !status.ib.authenticated && !!status.ib.signedIn;
    const head = status.ib.authenticated
        ? (lang === 'zh' ? 'IB 已連線' : 'IB is connected')
        : reconnecting
            ? (lang === 'zh' ? `IB 已登入，但行情中斷${seen ? `（最後更新 ${seen}）` : ''}，系統會自動重連`
                : `IB is signed in but its quotes dropped${seen ? ` (last update ${seen})` : ''}; the server reconnects by itself`)
        : lang === 'zh'
            ? `IB 未登入${seen ? `（最後連線 ${seen}）` : ''}，登入後約 5 分鐘會收集日韓美資料並自動觸發 AI 分析`
            : `IB is not signed in${seen ? ` (last seen ${seen})` : ''}; after login, data is collected in about 5 minutes and the AI analysis starts automatically`;
    const label = (key: string) => RUN_LABELS[key]?.[lang] ?? key;
    const loginUrl = status.ib.authenticated || reconnecting ? null : https(status.ib.loginUrl);
    return {
        tone: status.ib.authenticated ? 'ok' : 'warn',
        lines: [head, ...runs.map((run) => `${label(run.key)}${lang === 'zh' ? '：' : ': '}${STATE_TEXT[run.state][lang]}`)],
        loginUrl,
        loginHint: status.ib.authenticated || reconnecting || loginUrl ? null : LOGIN_HINT,
        links: runs.flatMap((run) => (run.state === 'fired' && https(run.sessionUrl) ? [{ label: label(run.key), url: run.sessionUrl! }] : [])),
    };
}
