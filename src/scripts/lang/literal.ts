// Pages whose copy is written in Chinese (Learn, API, QA bot chrome, …) get an English layer from a reviewed dictionary
// instead of per-string data-i18n attributes: exact strings, plus templates with {name} placeholders for built-up text.
// Unknown text is left alone, so user content (reports, analyses, notifications) is never rewritten.
export type LiteralDict = Record<string, string>;
type Template = { pattern: RegExp; names: string[]; english: string };

const CJK = /[一-鿿]/;
const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function compileTemplates(dict: LiteralDict): Template[] {
  // the most specific wording first, so "未知 {n}（{total} 項）" is tried before "未知 {n}"
  const fixed = (zh: string) => zh.replace(/\{\w+\}/g, '').length;
  return Object.entries(dict).filter(([zh]) => /\{\w+\}/.test(zh)).sort(([a], [b]) => fixed(b) - fixed(a)).map(([zh, english]) => {
    const names: string[] = [];
    const source = zh.split(/(\{\w+\})/).map((part) => {
      const slot = part.match(/^\{(\w+)\}$/);
      if (slot) { names.push(slot[1]); return '(.+?)'; }
      return escapeRegExp(part);
    }).join('');
    return { pattern: new RegExp(`^${source}$`, 's'), names, english };
  });
}

/** A company beside its stock code ("2301 光寶科", "光寶科 2301") or its futures ("小型台積電期貨01"); undefined when it is not known. */
function companyName(text: string, dict: LiteralDict): string | undefined {
  const known = (name: string) => (Object.prototype.hasOwnProperty.call(dict, name) ? dict[name] : undefined);
  const futures = text.match(/^(小型)?(\S+)期貨(\d{2})$/);
  if (futures) { const name = known(futures[2]); return name && `${name} ${futures[1] ? 'mini ' : ''}futures ${futures[3]}`; }
  const coded = text.match(/^([A-Z0-9][A-Z0-9.-]{1,9}) (\S+)$/) ?? text.match(/^(\S+) ([A-Z0-9][A-Z0-9.-]{1,9})$/);
  if (!coded) return undefined;
  const name = CJK.test(coded[1]) ? coded[1] : coded[2];
  const english = known(name) ?? companyName(name, dict);
  return english && text.replace(name, () => english);
}

export function translateLiteral(text: string, dict: LiteralDict, templates: Template[] = compileTemplates(dict)): string {
  const trimmed = text.trim();
  if (!trimmed || !CJK.test(trimmed)) return text;
  const start = text.indexOf(trimmed);
  const lead = text.slice(0, start), tail = text.slice(start + trimmed.length);
  const exact = Object.prototype.hasOwnProperty.call(dict, trimmed) ? dict[trimmed] : undefined;
  if (exact !== undefined && !/\{\w+\}/.test(trimmed)) return lead + exact + tail;
  const company = companyName(trimmed, dict);
  if (company) return lead + company + tail;
  let partly: string | undefined; // a template fits, but a {slot} still holds Chinese
  for (const template of templates) {
    const match = trimmed.match(template.pattern);
    if (!match) continue;
    // a captured value may itself be Chinese that has an entry (e.g. a difficulty label)
    const values = Object.fromEntries(template.names.map((name, index) => [name, translateLiteral(match[index + 1], dict, templates)]));
    const english = lead + template.english.replace(/\{(\w+)\}/g, (_, name: string) => values[name] ?? '') + tail;
    if (!CJK.test(english)) return english;
    partly ??= english;
  }
  // a list or a sentence in clauses: only when every part is known, never half a sentence.
  for (const [mark, english] of [['；', '; '], ['、', ', ']]) {
    if (!trimmed.includes(mark)) continue;
    const parts = trimmed.split(mark).map((part) => translateLiteral(part, dict, templates));
    if (!parts.some((part) => CJK.test(part))) return lead + parts.join(english) + tail;
  }
  if (partly !== undefined) return partly;
  // a label that already carries both languages, "發布 / Publish": keep the English half
  const both = trimmed.match(/^(.*[\u3400-\u9fff].*?) \/ ([^\u3400-\u9fff]*[A-Za-z][^\u3400-\u9fff]*)$/);
  if (both) return lead + both[2] + tail;
  // built-up text such as "已完成 3 輪｜上次 17/20" or "發布 12/03 · 3 項主張": translate each part on its own
  for (const [mark, english] of [['｜', ' | '], [' | ', ' | '], [' · ', ' · '], ['・', ' · ']]) {
    if (!trimmed.includes(mark)) continue;
    const parts = trimmed.split(mark).map((part) => translateLiteral(part, dict, templates));
    if (parts.join(mark) !== trimmed) return lead + parts.join(english) + tail;
  }
  return text;
}

const ATTRIBUTES = ['aria-label', 'placeholder', 'title', 'alt'];
const SKIP = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'CODE', 'PRE']);

/** Translates a subtree in place and keeps the original Chinese so switching back restores it exactly. */
export function createLiteralTranslator(reviewed: LiteralDict) {
  const templates = compileTemplates(reviewed);
  let dict = reviewed;
  const originals = new WeakMap<Node, string>();
  const shown = new WeakMap<Node, string>();
  const attributeOriginals = new WeakMap<Element, Record<string, string>>();

  function text(node: Text, lang: 'zh' | 'en') {
    const current = node.textContent ?? '';
    if (shown.get(node) !== current) originals.set(node, current); // the page wrote new text: that is the new original
    const original = originals.get(node) ?? current;
    const next = lang === 'en' ? translateLiteral(original, dict, templates) : original;
    if (next !== current) node.textContent = next;
    shown.set(node, next);
  }

  function attributes(element: Element, lang: 'zh' | 'en') {
    const saved = attributeOriginals.get(element) ?? {};
    for (const name of ATTRIBUTES) {
      const current = element.getAttribute(name);
      if (current === null) continue;
      if (saved[`shown:${name}`] !== current) saved[name] = current;
      const next = lang === 'en' ? translateLiteral(saved[name], dict, templates) : saved[name];
      if (next !== current) element.setAttribute(name, next);
      saved[`shown:${name}`] = next;
    }
    attributeOriginals.set(element, saved);
  }

  function apply(root: Node, lang: 'zh' | 'en') {
    const visit = (node: Node) => {
      if (node.nodeType === Node.ELEMENT_NODE) {
        const element = node as Element;
        if (SKIP.has(element.tagName)) return;
        attributes(element, lang);
        node.childNodes.forEach(visit);
      } else if (node.nodeType === Node.TEXT_NODE) {
        text(node as Text, lang);
      }
    };
    visit(root);
  }

  /** More exact strings that arrive later (company names); the reviewed dictionary wins when both know a word. */
  const learn = (more: LiteralDict) => { dict = { ...more, ...reviewed }; };

  return { apply, learn };
}
