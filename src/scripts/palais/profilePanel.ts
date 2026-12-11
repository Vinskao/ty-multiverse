/**
 * 人物檔案面板：點角色開啟，顯示基本資料與「他和資料庫裡所有人的關係」。
 * 任何頁面都能用：import { openProfilePanel } 並傳入人物、全部人物與圖片位址。
 * 關係資料見 relationships.ts（後端 GET /people/relationships/{name}）。
 */
import type { Person } from '../../services/api/peopleService';
import { peopleImageUrl } from './businessImage';
import { setPersonName } from './personName';
import {
  barsOf, fetchRelationships, labelFor, toneOf, strongestRelationships, type Lang, type Relationship, type StatKey,
} from './relationships';

const copy = {
  height: ['Height', '身高'],
  weight: ['Weight', '體重'],
  job: ['Job', '職業'],
  faction: ['Faction', '陣營'],
  relationships: ['Relationships', '人物關係'],
  assignAssistant: ['Assign as Assistant', '指派為服務員'],
  assigningAssistant: ['Uploading image…', '正在上傳圖片…'],
  assistantAssigned: ['Character image uploaded to Google Drive.', '角色圖片已上傳到 Google Drive。'],
  assistantError: ['Could not upload the character image. Try again.', '無法上傳角色圖片，請重試。'],
  assistantPermission: ['Only administrators can assign assistants.', '只有管理員可以指派服務員。'],
  assistantUnavailable: ['Google Drive upload is unavailable.', 'Google Drive 上傳功能目前無法使用。'],
  assistantMissingImage: ['The original character image is missing.', '找不到角色的原始圖片。'],
  loadMore: ['Load more', '載入更多'],
  loading: ['Loading relationships…', '載入關係中…'],
  error: ['Could not load relationships.', '無法載入關係。'],
  retry: ['Try again', '重試'],
  empty: ['No known ties yet.', '目前沒有任何往來。'],
  close: ['Close', '關閉'],
  downloadPortrait: ['Download image', '下載圖片'],
  businessOutfit: ['Business outfit', '商務裝'],
  originalOutfit: ['Original outfit', '原本裝扮'],
  missingBusiness: ['No business outfit image for this character.', '這位人物沒有商務裝圖片。'],
  outfitError: ['Could not load the outfit. Try again.', '無法載入商務裝，請重試。'],
  downloadError: ['Could not download the image. Try again.', '無法下載圖片，請重試。'],
  back: ['Back', '返回'],
  cm: ['cm', '公分'],
  friendship: ['Friendship', '友誼'],
  love: ['Love', '愛'],
  lust: ['Lust', '慾望'],
  hatred: ['Hatred', '反感'],
} as const;
type Key = keyof typeof copy;

export type ProfileOptions = {
  person: Person;
  people: Person[];
  apiBase: string;
  imageBase: string;
  /** 圖片快取參數，與 group 頁一致 */
  timestamp?: string;
  fetcher?: typeof fetch;
  assignAssistant?: (name: string, signal: AbortSignal) => Promise<void>;
};

const ID = 'profile-panel';

function lang(): Lang {
  const l = document.documentElement.lang || localStorage.getItem('site_language') || 'en';
  return l.startsWith('zh') ? 'zh' : 'en';
}
const t = (k: Key) => copy[k][lang() === 'zh' ? 1 : 0];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
}

let disposeProfile: (() => void) | undefined;

export function closeProfilePanel(): void {
  disposeProfile?.();
}

export function openProfilePanel(opts: ProfileOptions): void {
  closeProfilePanel();
  const fetcher = opts.fetcher ?? fetch;
  const byName = new Map(opts.people.map((p) => [p.name, p]));
  const history: Person[] = [];
  const abort = new AbortController();
  const initialLimit = 6;
  let limit = initialLimit;
  let current = opts.person;
  let relationships: Relationship[] | null = null;
  let failed = false;
  let requestId = 0;
  let portraitRequest: AbortController | undefined;
  const assignments = new Map<string, Key>();

  const root = el('dialog');
  root.id = ID;
  root.className = 'profile-backdrop';
  const dialog = el('aside', 'profile-panel');
  const top = el('div', 'profile-top');
  const content = el('div', 'profile-content');
  const picture = el('div', 'profile-picture');
  const imageActions = el('div', 'profile-image-actions');
  dialog.append(top, picture, imageActions, content);
  root.setAttribute('aria-modal', 'true');
  root.append(dialog);
  document.body.append(root);
  document.body.classList.add('profile-open');

  const stamp = opts.timestamp ? `?t=${opts.timestamp}` : '';
  const imageUrl = (name: string) => `${opts.imageBase}/${encodeURIComponent(name)}.png${stamp}`;
  // The cards are ~150 px wide, but the originals are 2+ MB PNGs. A 320 px WebP (about 20 KB) lives in thumbs/ and is cached by
  // the browser (the stamp in the URL is stable); a person without one falls back to the original.
  const thumbUrl = (name: string) => `${opts.imageBase}/thumbs/${encodeURIComponent(name)}.webp${stamp}`;

  function close() {
    abort.abort();
    portraitRequest?.abort();
    document.removeEventListener('keydown', onKey);
    if (typeof root.close === 'function') root.close();
    root.remove();
    document.body.classList.remove('profile-open');
    disposeProfile = undefined;
  }
  function onKey(e: KeyboardEvent) {
    if (e.key === 'Escape') close();
  }
  disposeProfile = close;
  root.addEventListener('cancel', (event) => { event.preventDefault(); close(); });
  document.addEventListener('keydown', onKey);
  root.addEventListener('click', (e) => { if (e.target === root) close(); });

  function go(person: Person) {
    history.push(current);
    current = person;
    load();
    render();
  }

  function load() {
    limit = initialLimit;
    relationships = null;
    failed = false;
    const mine = ++requestId;
    fetchRelationships(current.name, opts.apiBase, fetcher, abort.signal)
      .then((list) => { if (mine === requestId && !abort.signal.aborted) { relationships = list; render(); } })
      .catch(() => { if (mine === requestId && !abort.signal.aborted) { failed = true; render(); } });
  }

  function infoRow(label: string, value: string): HTMLElement {
    const row = el('div', 'profile-row');
    row.append(el('span', 'profile-key', label), el('span', 'profile-value', value));
    return row;
  }

  function assignmentControls(assign: NonNullable<ProfileOptions['assignAssistant']>) {
    const name = current.name;
    const controls = el('div', 'profile-assignment');
    const button = el('button', 'profile-toggle profile-assign-assistant', t('assignAssistant'));
    const status = el('p', 'profile-assignment-status');
    const spinner = el('span', 'profile-spinner');
    spinner.setAttribute('aria-hidden', 'true');
    status.setAttribute('role', 'status');
    button.type = 'button';
    controls.append(button, status);

    function update(controls: HTMLElement) {
      const state = assignments.get(name);
      const busy = state === 'assigningAssistant';
      const activeButton = controls.querySelector<HTMLButtonElement>('.profile-assign-assistant')!;
      activeButton.disabled = busy || state === 'assistantAssigned';
      activeButton.setAttribute('aria-busy', String(busy));
      if (busy && !activeButton.querySelector('.profile-spinner')) activeButton.prepend(spinner);
      if (!busy) activeButton.querySelector('.profile-spinner')?.remove();
      controls.querySelector('.profile-assignment-status')!.textContent = state ? t(state) : '';
    }

    button.addEventListener('click', async () => {
      assignments.set(name, 'assigningAssistant');
      update(controls);
      try {
        await assign(name, AbortSignal.timeout(40000));
        assignments.set(name, 'assistantAssigned');
      } catch (error) {
        const code = error instanceof Response ? error.status : 0;
        if (code === 401 || code === 403) assignments.set(name, 'assistantPermission');
        else if (code === 404) assignments.set(name, 'assistantMissingImage');
        else if (code === 503) assignments.set(name, 'assistantUnavailable');
        else assignments.set(name, 'assistantError');
      }
      const visible = content.querySelector<HTMLElement>('.profile-assignment');
      if (current.name === name && visible) update(visible);
    });
    update(controls);
    return controls;
  }

  function relationshipsSection(): HTMLElement {
    const section = el('section', 'profile-rel');
    const head = el('div', 'profile-rel-head');
    head.append(el('h3', 'profile-rel-title', t('relationships')));
    section.append(head);
    if (opts.assignAssistant) section.append(assignmentControls(opts.assignAssistant));

    if (failed) {
      const box = el('div', 'profile-state');
      box.append(el('span', undefined, t('error')));
      const retry = el('button', 'profile-toggle', t('retry'));
      retry.type = 'button';
      retry.addEventListener('click', () => { load(); render(); });
      box.append(retry);
      section.append(box);
      return section;
    }
    if (!relationships) {
      const box = el('div', 'profile-state');
      box.setAttribute('aria-busy', 'true');
      box.append(el('span', 'profile-spinner'), el('span', undefined, t('loading')));
      section.append(box);
      return section;
    }
    const shown = strongestRelationships(relationships, limit);
    if (!shown.length) {
      section.append(el('div', 'profile-state', t('empty')));
      return section;
    }
    const strip = el('div', 'profile-strip');
    for (const r of shown) {
      const target = byName.get(r.name);
      const card = el('button', `profile-rel-card tone-${toneOf(r)}`);
      card.type = 'button';
      card.dataset.name = r.name;
      card.disabled = !target;
      const img = el('img', 'profile-avatar');
      img.alt = r.name;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.src = thumbUrl(r.name);
      img.addEventListener('error', () => {
        if (img.dataset.original) img.classList.add('is-missing');
        else { img.dataset.original = 'true'; img.src = imageUrl(r.name); }
      });
      card.append(img, el('span', 'profile-rel-name', target?.name ?? r.name), el('span', 'profile-rel-label', labelFor(r, lang())));
      const bars = barsOf(r);
      const meter = el('span', 'profile-bars');
      for (const b of bars) {
        const line = el('span', 'profile-stat');
        const bar = el('span', 'profile-bar');
        bar.dataset.key = b.key;
        bar.style.setProperty('--v', String(b.value));
        bar.title = `${t(b.key as StatKey)} ${b.value}`;
        line.append(el('span', undefined, t(b.key)), el('span', undefined, String(b.value)), bar);
        meter.append(line);
      }
      card.append(meter);
      if (target) card.addEventListener('click', () => go(target));
      strip.append(card);
    }
    section.append(strip);
    if (relationships.length > limit) {
      const more = el('button', 'profile-toggle profile-more', t('loadMore'));
      more.type = 'button';
      more.addEventListener('click', () => {
        const firstAdded = limit;
        limit += 10;
        render();
        const cards = dialog.querySelectorAll<HTMLButtonElement>('.profile-rel-card');
        (cards[firstAdded]?.disabled ? dialog.querySelector<HTMLButtonElement>('.profile-more') : cards[firstAdded])?.focus();
      });
      section.append(more);
    }
    return section;
  }

  function renderPortrait() {
    portraitRequest?.abort();
    portraitRequest = new AbortController();
    const signal = portraitRequest.signal;
    const name = current.name;
    const original = imageUrl(name);
    const business = peopleImageUrl(opts.imageBase, name, opts.timestamp ?? '', 'business');
    let usingBusiness = false;

    const portrait = el('img', 'profile-portrait');
    portrait.dataset.person = current.name;
    setPersonName(portrait, current);
    portrait.src = original;
    portrait.addEventListener('error', () => { portrait.hidden = true; });

    picture.replaceChildren(portrait);
    const buttons = el('div', 'profile-image-buttons');
    const outfit = el('button', 'profile-toggle profile-business', t('businessOutfit'));
    const download = el('button', 'profile-toggle profile-download', t('downloadPortrait'));
    const status = el('p', 'profile-image-status');
    status.setAttribute('role', 'status');
    outfit.type = download.type = 'button';
    outfit.setAttribute('aria-pressed', 'false');

    async function run(button: HTMLButtonElement, failure: Key, action: (signal: AbortSignal) => Promise<void>) {
      const spinner = el('span', 'profile-spinner');
      spinner.setAttribute('aria-hidden', 'true');
      button.prepend(spinner);
      button.setAttribute('aria-busy', 'true');
      outfit.disabled = download.disabled = true;
      status.textContent = '';
      try {
        await action(AbortSignal.any([signal, AbortSignal.timeout(15000)]));
      } catch {
        if (!signal.aborted) status.textContent = t(failure);
      } finally {
        spinner.remove();
        button.removeAttribute('aria-busy');
        outfit.disabled = download.disabled = false;
      }
    }

    function showOutfit(useBusiness: boolean) {
      usingBusiness = useBusiness;
      portrait.hidden = false;
      portrait.src = useBusiness ? business : original;
      outfit.setAttribute('aria-pressed', String(useBusiness));
      outfit.textContent = t(useBusiness ? 'originalOutfit' : 'businessOutfit');
      status.textContent = '';
    }

    outfit.addEventListener('click', () => {
      if (usingBusiness) {
        showOutfit(false);
        return;
      }
      void run(outfit, 'outfitError', async (requestSignal) => {
        const response = await fetcher(business, { method: 'HEAD', signal: requestSignal });
        if (requestSignal.aborted) return;
        if (response.status === 404) status.textContent = t('missingBusiness');
        else if (!response.ok) throw new Error('Outfit request failed');
        else showOutfit(true);
      });
    });

    download.addEventListener('click', () => {
      void run(download, 'downloadError', async (requestSignal) => {
        const response = await fetcher(usingBusiness ? business : original, { signal: requestSignal });
        if (!response.ok) throw new Error('Portrait request failed');
        const blob = await response.blob();
        if (requestSignal.aborted) return;
        const href = URL.createObjectURL(blob);
        const link = el('a');
        link.href = href;
        link.download = `${name}${usingBusiness ? 'Business' : ''}.png`;
        link.click();
        setTimeout(() => URL.revokeObjectURL(href), 10000);
      });
    });

    buttons.append(download, outfit);
    imageActions.replaceChildren(buttons, status);
  }

  function render() {
    const wasClosing = document.activeElement?.classList.contains('profile-close');
    const scroll = content.dataset.person === current.name ? content.scrollTop : 0;
    top.replaceChildren();
    content.replaceChildren();
    content.dataset.person = current.name;
    if (history.length) {
      const back = el('button', 'profile-icon', '←');
      back.type = 'button';
      back.setAttribute('aria-label', t('back'));
      back.addEventListener('click', () => { current = history.pop()!; load(); render(); });
      top.append(back);
    }
    const closeBtn = el('button', 'profile-icon profile-close', '×');
    closeBtn.type = 'button';
    closeBtn.setAttribute('aria-label', t('close'));
    closeBtn.addEventListener('click', close);
    top.append(closeBtn);

    const heading = el('h2', 'profile-name');
    heading.id = `${ID}-name`;
    setPersonName(heading, { ...current, title: null });
    root.setAttribute('aria-labelledby', heading.id);
    const title = current.title?.trim();
    const subtitle = [current.job, current.profession].filter(Boolean).join(' | ');

    const rows = el('div', 'profile-rows');
    const measurements = el('div', 'profile-measurements');
    if (current.heightCm != null) measurements.append(infoRow(t('height'), `${current.heightCm} ${t('cm')}`));
    if (current.weightKg != null) measurements.append(infoRow(t('weight'), `${current.weightKg} ${lang() === 'zh' ? '公斤' : 'kg'}`));
    if (measurements.childElementCount) rows.append(measurements);
    if (current.job) rows.append(infoRow(t('job'), current.job));
    const group = current.faction || current.armyName || current.deptName;
    if (group) rows.append(infoRow(t('faction'), group));

    if (picture.firstElementChild?.getAttribute('data-person') !== current.name) renderPortrait();
    content.append(heading);
    if (title) content.append(el('p', 'profile-title', title));
    if (subtitle) content.append(el('p', 'profile-subtitle', subtitle));
    content.append(rows);
    if (current.personality) content.append(el('p', 'profile-desc', current.personality));
    content.append(relationshipsSection());
    content.scrollTop = scroll;
    if (wasClosing) closeBtn.focus({ preventScroll: true });
  }

  load();
  render();
  if (typeof root.showModal === 'function') root.showModal();
  else root.setAttribute('open', '');
  dialog.querySelector<HTMLElement>('.profile-close')?.focus({ preventScroll: true });
}
