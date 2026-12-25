import { readFileSync, readdirSync } from 'node:fs';
import ts from 'typescript';
import dict from '../../src/storages/literalEn.json';
import i18n from '../../src/storages/i18n.json';
import { compileTemplates, translateLiteral } from '../../src/scripts/lang/literal';

// Finds text a visitor can read that exists in one language only, in every page, component and script. The list of files is
// read from the disk, so a new page or feature is covered the moment it exists; nobody has to register it.
const CJK = /[\u3400-\u9fff]/;
const templates = compileTemplates(dict as Record<string, string>);
const read = (file: string) => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const translated = (text: string) => !CJK.test(translateLiteral(text, dict as Record<string, string>, templates));
/** A `nav.home` style key that i18n.json has in both languages. */
export function hasKey(key: string): boolean {
  const entry = key.split('.').reduce<any>((level, part) => level?.[part], i18n);
  return Boolean(entry?.zh && entry?.en);
}
const squeeze = (text: string) => text.replace(/\s+/g, ' ').trim();

export function sourceFiles(): string[] {
  return ['src/pages', 'src/components', 'src/layouts', 'src/scripts', 'src/services']
    .flatMap((root) => (readdirSync(root, { recursive: true }) as string[]).map((name) => `${root}/${name.replace(/\\/g, '/')}`))
    .filter((file) => /\.(astro|tsx?)$/.test(file) && !/\.d\.ts$/.test(file)).sort();
}

const isText = (node: ts.Node): node is ts.StringLiteralLike | ts.TemplateExpression => ts.isStringLiteralLike(node) || ts.isTemplateExpression(node);
/** `${…}` becomes the figure 1, so "共 ${n} 筆" is looked up the way the page will show it. */
const textOf = (node: ts.StringLiteralLike | ts.TemplateExpression) => (ts.isTemplateExpression(node)
  ? node.head.text + node.templateSpans.map((span) => `${optional(span.expression) ? '' : '1'}${span.literal.text}`).join('') : node.text);
/** `${pending ? ` · 待審` : ''}` may be nothing at all; its own words are looked at separately. */
const optional = (node: ts.Expression) => ts.isConditionalExpression(node) && [node.whenTrue, node.whenFalse].some((side) => ts.isStringLiteralLike(side) && !side.text);

function hasEnglish(node: ts.Node): boolean {
  let found = false;
  const visit = (child: ts.Node) => {
    if (found || ts.isJsxAttribute(child)) return; // class="learn-course" is not a translation
    if (isText(child) && !CJK.test(textOf(child)) && /[A-Za-z]/.test(textOf(child))) found = true;
    else if (ts.isJsxText(child) && !CJK.test(child.text) && /[A-Za-z]{2}/.test(child.text)) found = true;
    else ts.forEachChild(child, visit);
  };
  visit(node);
  return found;
}

/** The writer already gave both languages: t('中', 'en'), zh ? '中' : 'en', { zh, en }, { name, nameEn }, ['en', '中']. */
function hasPair(node: ts.Node): boolean {
  let steps = 0;
  for (let child = node, up = node.parent; up; child = up, up = up.parent) {
    if (ts.isConditionalExpression(up) && child !== up.condition && /\b(zh|en|lang|language|locale)\b/i.test(up.condition.getText())) return true;
    if (ts.isConditionalExpression(up) && child !== up.condition && hasEnglish(child === up.whenTrue ? up.whenFalse : up.whenTrue)) return true;
    if (ts.isIfStatement(up) && /\b(zh|en|lang|language|locale)\b/i.test(up.expression.getText())) return true;
    if (ts.isPropertyAssignment(up) && ts.isObjectLiteralExpression(up.parent)) {
      const key = up.name.getText().replace(/['"]/g, ''), names = up.parent.properties.map((p) => p.name?.getText().replace(/['"]/g, '') ?? '');
      const label = up.parent.properties.find((p) => p.name?.getText() === 'key');
      if (label && ts.isPropertyAssignment(label) && isText(label.initializer) && hasKey(textOf(label.initializer))) return true;
      if ((/^zh/i.test(key) && names.some((n) => /^en/i.test(n))) || names.includes(`${key}En`) || names.includes(`${key.replace(/Zh$/, '')}En`)) return true;
    }
    if (ts.isVariableDeclaration(up) && /zh/i.test(up.name.getText())) return true;
    if (ts.isCallExpression(up) && /^(t|both|say|marketText)$/.test(up.expression.getText()) && up.arguments.length > 1) return true;
    if ((ts.isCallExpression(up) || ts.isArrayLiteralExpression(up)) && steps < 2) {
      const siblings = ts.isCallExpression(up) ? up.arguments : up.elements;
      if (siblings.length > 1 && siblings.some((other) => other !== child && isText(other) && hasEnglish(other))) return true;
    }
    steps += 1;
  }
  return false;
}

/** Not for visitors: the developer console, errors that are only logged, comparisons, look-ups and object keys. */
function isInternal(node: ts.Node): boolean {
  for (let child = node, up = node.parent; up && !ts.isBlock(up); child = up, up = up.parent) {
    if (ts.isCallExpression(up)) {
      const name = up.expression.getText();
      if (/^super$|^console\.|^log|\.(includes|startsWith|endsWith|indexOf|split|replace|replaceAll|test|match|has|get|getItem|localeCompare)$/.test(name) && child !== up.expression) return true;
    }
    if (ts.isBinaryExpression(up) && /^(===|!==|==|!=)$/.test(up.operatorToken.getText())) return true;
    if (ts.isElementAccessExpression(up) || ts.isCaseClause(up) || (ts.isPropertyAssignment(up) && up.name === child) || ts.isTypeNode(up)) return true;
    if (ts.isNewExpression(up) && up.expression.getText() === 'RegExp') return true;
  }
  return false;
}

const holdsChinese = (node: ts.Node): boolean => (isText(node) || ts.isJsxText(node)) && CJK.test(node.getText()) || Boolean(ts.forEachChild(node, (child) => holdsChinese(child) || undefined));

/** An English sentence in a script with its Chinese beside it: t(zh, en), zh ? … : …, { zh, en }, or a key of i18n.json. */
function hasChinese(node: ts.Node): boolean {
  let steps = 0;
  for (let child = node, up = node.parent; up; child = up, up = up.parent) {
    if (ts.isConditionalExpression(up) && child !== up.condition && (/\b(zh|en|isZh|isEn|lang|language|locale)\b/i.test(up.condition.getText()) || holdsChinese(child === up.whenTrue ? up.whenFalse : up.whenTrue))) return true;
    if (ts.isIfStatement(up) && /\b(zh|en|lang|language|locale)\b/i.test(up.expression.getText())) return true;
    if (ts.isPropertyAssignment(up)) {
      const key = up.name.getText().replace(/['"]/g, '');
      if (up.parent.properties.some((other) => ts.isPropertyAssignment(other) && isText(other.initializer) && hasKey(`home.${textOf(other.initializer)}`))) return true;
      if (/^en|En$|english/i.test(key) || up.parent.properties.some((other) => /^zh|Zh$/.test(other.name?.getText() ?? ''))) return true;
    }
    // if (lang === 'zh') return '中文'; … the rest of the function is the English half
    if (ts.isBlock(up) && up.statements.some((one) => one.pos < child.pos && ts.isIfStatement(one) && /\b(zh|en|lang|language)\b/i.test(one.expression.getText()) && holdsChinese(one.thenStatement))) return true;
    if (ts.isVariableDeclaration(up) && /en$|english|^en/i.test(up.name.getText())) return true;
    if (ts.isCallExpression(up)) {
      if (/^(t|both|say|marketText)$/.test(up.expression.getText()) && up.arguments.length > 1) return true;
      if (up.arguments.some((other) => isText(other) && hasKey(`home.${textOf(other)}`))) return true; // marketI18n('key', 'English')
    }
    if ((ts.isCallExpression(up) || ts.isArrayLiteralExpression(up)) && steps < 2 && (ts.isCallExpression(up) ? up.arguments : up.elements).some((other) => other !== child && isText(other) && holdsChinese(other))) return true;
    steps += 1;
  }
  return false;
}

/** Sentences only: "Loading prices now", not class names, SQL, addresses or product names. */
function englishInCode(code: string, name: string): string[] {
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (isText(node) && !ts.isImportDeclaration(node.parent) && !isInternal(node) && !(ts.isNewExpression(node.parent) && /Error$/.test(node.parent.expression.getText())) && !hasChinese(node)) {
      for (const text of pieces(textOf(node))) if (/^[A-Z][a-z]+ /.test(text) && !CJK.test(text) && (text.match(/[A-Za-z][A-Za-z'’-]+/g) ?? []).length >= 3) found.push(text);
    }
    ts.forEachChild(node, visit);
  };
  visit(ts.createSourceFile(name, code, ts.ScriptTarget.Latest, true, name.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS));
  return found;
}

/** The element says which text it shows (data-i18n) or that its text is in this language on purpose (lang). */
const isLabelled = (element: ts.Node) => ts.isJsxElement(element) && /data-i18n=|lang="(zh|en)/.test(element.openingElement.getText());

/** HTML written inside a string is read piece by piece, the way the browser splits it into text nodes. */
const pieces = (text: string) => (/<\/?[a-z]/i.test(text)
  ? [...text.replace(/<[^>]*?(?:aria-label|title|placeholder|alt)="([^"]*)"[^>]*>/g, '<x>$1<x>').split(/<[^>]*>/)] : [text]).map(squeeze).filter(Boolean);

function inCode(code: string, name: string, jsx = false): string[] {
  const source = ts.createSourceFile(jsx ? 'x.tsx' : name, code, ts.ScriptTarget.Latest, true, jsx ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
  const found: string[] = [];
  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node) && CJK.test(node.text) && !isLabelled(node.parent) && !hasPair(node)) found.push(squeeze(node.text));
    if (isText(node) && CJK.test(textOf(node)) && !isInternal(node) && !hasPair(node)) found.push(...pieces(textOf(node)));
    ts.forEachChild(node, visit);
  };
  visit(source);
  return found;
}

function split(file: string, source: string) {
  if (!file.endsWith('.astro')) return { code: [source], markup: '' };
  const front = source.match(/^---\n([\s\S]*?)\n---/)?.[1] ?? '';
  const body = source.replace(/^---\n[\s\S]*?\n---/, '').replace(/<script\b[^\n]*set:html=[^\n]*\/>/g, '');
  const scripts = [...body.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/g)].map((match) => match[1]);
  const markup = body.replace(/<script[^>]*>[\s\S]*?<\/script>/g, '').replace(/<style[^>]*>[\s\S]*?<\/style>/g, '').replace(/<!--[\s\S]*?-->/g, '').replace(/\{?\/\*[\s\S]*?\*\/\}?/g, '');
  return { code: [front, ...scripts], markup };
}

/** Astro markup = plain HTML with {expressions}: returns both, so the expressions can be parsed as code. */
function expressions(markup: string): { html: string; code: string[] } {
  let html = '', depth = 0, start = 0;
  const code: string[] = [];
  for (let at = 0; at < markup.length; at += 1) {
    if (markup[at] === '{') { if (!depth) start = at + 1; depth += 1; }
    else if (markup[at] === '}' && depth) { depth -= 1; if (!depth) { code.push(markup.slice(start, at)); html += '{}'; } }
    else if (!depth) html += markup[at];
  }
  return { html, code };
}

const ATTRIBUTE = /\b(?:aria-label|title|placeholder|alt|label)="([^"]*)"/g;

/** Chinese text with no English. */
export function missingEnglish(file: string, source = read(file)): string[] {
  const { code, markup: whole } = split(file, source);
  const { html, code: inline } = expressions(whole);
  const markup = html.replace(/(<[a-zA-Z][^<>]*(?:data-i18n=|lang="zh)[^<>]*>)[^<]*/g, '$1');
  const found = [...code.flatMap((part) => inCode(part, 'x.ts', file.endsWith('.tsx'))), ...inline.filter((part) => CJK.test(part)).flatMap((part) => inCode(`(${part}\n)`, 'x.tsx', true))];
  for (const [, text] of markup.matchAll(/(?<=[>}])([^<>{}]*[\u3400-\u9fff][^<>{}]*)(?=[<{])/g)) found.push(squeeze(text));
  for (const [, text] of markup.replace(/<BaseLayout[^>]*>/g, (tag) => tag.replace(/\sdescription="[^"]*"/, '')) /* the browser tab is read by visitors, the description by search engines */.matchAll(ATTRIBUTE)) if (CJK.test(text)) found.push(squeeze(text));
  return [...new Set(found)].filter((text) => CJK.test(text) && !translated(text));
}

/** English sentences in markup that stay English in Chinese mode: no data-i18n and no choice by language around them. */
export function missingChinese(file: string, source = read(file)): string[] {
  const { code, markup } = split(file, source);
  const { html, code: inline } = expressions(markup);
  const found: string[] = [];
  const add = (raw: string) => {
    const text = squeeze(raw), words = text.match(/[A-Za-z][A-Za-z'’-]+/g) ?? [];
    if (words.length >= 3 && text.includes(' ') && !CJK.test(text) && text !== text.toUpperCase()) found.push(text); // capitals only = a decorative line
  };
  for (const [, tag, attributes, text] of html.matchAll(/<([a-zA-Z][\w-]*)((?:\s[^<>]*)?)>([^<>{}]*)(?=<)/g)) if (!/^(code|pre|kbd)$/.test(tag) && !/data-i18n|lang="en/.test(attributes)) add(text);
  for (const [, name, text] of html.matchAll(/\s(aria-label|title|placeholder|alt)="([^"{}]+)"/g)) if (name) add(text);
  for (const part of [...inline.map((expression) => `(${expression}\n)`), ...(file.endsWith('.tsx') ? code : [])]) {
    const visit = (node: ts.Node) => {
      if (ts.isJsxText(node) && !isLabelled(node.parent) && !hasPairFor(node)) add(node.text);
      ts.forEachChild(node, visit);
    };
    visit(ts.createSourceFile('x.tsx', part, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX));
  }
  // what a server answers to a program is not page text
  if (!/\/api\/|^src\/services\/|\.(json|xml|txt)\.ts$/.test(file)) for (const part of code) found.push(...englishInCode(part, file.endsWith('.tsx') ? 'x.tsx' : 'x.ts'));
  return [...new Set(found)];
}

/** Chosen by a condition about the language. */
function hasPairFor(node: ts.Node): boolean {
  for (let up = node.parent; up; up = up.parent) if (ts.isConditionalExpression(up) && /\b(zh|en|lang|language)\b/i.test(up.condition.getText())) return true;
  return false;
}

/** data-i18n keys used in markup or scripts that i18n.json does not have in both languages. */
export const brokenKeys = (file: string): string[] => [...new Set([...read(file).matchAll(/data-i18n="([\w.]+)"/g)].map((match) => match[1]))].filter((key) => !hasKey(key));
