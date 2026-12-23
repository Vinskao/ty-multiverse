import graph from '../../storages/macroLogicGraph.json';

// Daily readings cite our own analyses as "type:CODE:revision" (maya-sawa daily_maya_sources.py). A reader sees the name and
// can open it. Done when the page is drawn, so articles already published read well too.
type Link = { text: string; href: string };
const MACRO = new Map([...graph.nodes, ...graph.focus].map((node) => [node.id, node.title.zh]));
const COUNTRY: Record<string, string> = { US: '美國', TW: '台灣', JP: '日本', KR: '韓國', EU: '歐洲' };
const REFERENCE = /^(stock|macro|macro-node|outlook):([A-Z0-9-]{1,24}):[1-9]\d*$/;

export function sourceLabel(reference: string, names: Map<string, string>): Link | null {
  const [, kind, code] = REFERENCE.exec(reference) || [];
  if (!kind) return null;
  if (kind === 'macro') return { text: `${COUNTRY[code] ?? ''}總體經濟分析`, href: '/macro/' };
  if (kind === 'outlook') return { text: '年度 AI 長線格局', href: '/reports/#benchmark-outlook' };
  if (kind === 'macro-node') {
    const title = MACRO.get(code.toLowerCase());
    return title ? { text: `總經分析：${title}`, href: `/macro/#macro-node-${code.toLowerCase()}` } : { text: '總經分析', href: '/macro/#macro-chains' };
  }
  const ticker = code.replace(/-(US|JP|KR|HK|EU|GB)$/, '');
  const name = names.get(code) ?? names.get(ticker);
  const query = new URLSearchParams({ stock: code, ...(name ? { name } : {}), tab: 'ai-analysis' });
  return { text: name ? `個股分析：${name}（${ticker}）` : `個股分析：${ticker}`, href: `/stocks/?${query}` };
}

const escape = (text: string) => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export function linkSources(html: string, names: Map<string, string>): string {
  return html.replace(/<li>([a-z-]+:[A-Z0-9-]+:\d+)<\/li>/g, (item, reference) => {
    const link = sourceLabel(reference, names);
    return link ? `<li><a href="${escape(link.href)}">${escape(link.text)}</a></li>` : item;
  });
}
