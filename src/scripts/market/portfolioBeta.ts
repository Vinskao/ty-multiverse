import { dayText } from '../format/dates';

type Part = { before: number | null; after: number | null; hedgedPercent: number | null; longExposure: number; shortExposure: number; netExposure: number };
/** `beta` of /market/portfolio (maya-sawa docs/PORTFOLIO_BETA.md): Sinopac and IBKR against the TAIEX. */
export type PortfolioBeta = Part & {
  accounts: { taiwan: Part; ibkr: Part | null };
  missing: string[]; indexDate: string; sessions: number; ibkrFetchedAt: string | null;
};

const two = (value: number | null) => value === null ? '—' : value.toFixed(2);
const money = (value: number) => `NT$ ${Math.round(Math.abs(value)).toLocaleString('en-US')}`;

/** The three texts of the card: its name, the line under the number and the details. */
export function betaTexts(beta: PortfolioBeta, zh: boolean): { label: string; value: string; note: string; details: string } {
  const say = (chinese: string, english: string) => zh ? chinese : english;
  const hedged = beta.shortExposure < 0;
  const drop = beta.netExposure / 100;
  const account = (name: string, part: Part) => `${name} ${two(part.before)} → ${two(part.after)}`;
  const day = beta.ibkrFetchedAt ? dayText(beta.ibkrFetchedAt, zh ? 'zh' : 'en') : '';
  return {
    label: hedged ? say('避險後 Beta', 'Beta after hedge')
      : beta.missing.length ? 'Beta'  // what is missing may be the hedge itself
      : say('Beta（沒有避險）', 'Beta (no hedge)'),
    value: two(beta.after),
    note: hedged ? say(`避險前 ${two(beta.before)}，避掉 ${Math.round(beta.hedgedPercent ?? 0)}%`, `${two(beta.before)} before, ${Math.round(beta.hedgedPercent ?? 0)}% hedged`) : '',
    details: [
      drop >= 0 ? say(`大盤跌 1%，約虧 ${money(drop)}`, `TAIEX down 1%: about ${money(drop)} lost`)
        : say(`大盤跌 1%，約賺 ${money(drop)}`, `TAIEX down 1%: about ${money(drop)} gained`),
      account(say('永豐', 'Sinopac'), beta.accounts.taiwan),
      ...(beta.accounts.ibkr ? [account(say(`IB（${day} 的部位）`, `IB (positions of ${day})`), beta.accounts.ibkr)] : []),
      say(`對加權指數，用最近 ${beta.sessions} 個交易日估計`, `Against the TAIEX, estimated from the last ${beta.sessions} sessions`),
      ...(beta.missing.length ? [say(`沒算進去：${beta.missing.join('、')}`, `Not counted: ${beta.missing.join(', ')}`)] : []),
    ].join('\n'),
  };
}

let shown: PortfolioBeta | null = null;
let listening = false;

function draw() {
  const card = document.getElementById('portfolio-beta-card');
  if (!card) return;
  card.hidden = !shown;
  if (!shown) return;
  const texts = betaTexts(shown, (window as any).AppLang?.get?.() === 'zh');
  const put = (id: string, text: string) => { const element = document.getElementById(id); if (element) element.textContent = text; };
  put('portfolio-beta-label', texts.label);
  put('portfolio-beta', texts.value);
  put('portfolio-beta-note', texts.note);
  put('portfolio-beta-tooltip', texts.details);
  document.getElementById('portfolio-beta')?.setAttribute('aria-label', `${texts.value}. ${texts.details}`);
}

/** Hidden when the account is not shown or the server could not measure it. */
export function showPortfolioBeta(beta: PortfolioBeta | null | undefined) {
  shown = beta ?? null;
  if (!listening && (window as any).AppLang?.onChange) { listening = true; (window as any).AppLang.onChange(draw); }
  draw();
}
