// Palais Fight: pick up to three characters a side and compare their total power (docs/PALAIS_SYSTEMS.md).
import type { Person } from '../../services/api/peopleService';
import { calculateWeaponDamage, type Weapon } from '../weapon';
import type { MediaUrls } from './media';
import { writeStatus } from '../loading/loading';

export type Side = 'left' | 'right';
export type Slot = 'main' | 'left' | 'right';
const SIDES: Side[] = ['left', 'right'];
const SLOTS: Slot[] = ['main', 'left', 'right'];
export type NamedWeapon = Weapon & { name?: string; weapon?: string; owner?: string; attributes?: string };
export interface Fighter { name: string; person: Partial<Person> | null; power: number; weapons: NamedWeapon[] }

const number = (value: unknown) => Number.parseInt(String(value ?? 0), 10) || 0;
const basePower = (person: Partial<Person> | null) => number(person?.physicPower) + number(person?.magicPower) + number(person?.utilityPower);

/** The figures of everybody on one side together. A character whose total could not be read counts with the plain abilities. */
export function teamSummary(team: Fighter[]) {
  const sum = (pick: (fighter: Fighter) => number) => team.reduce((total, fighter) => total + pick(fighter), 0);
  return {
    names: team.map((fighter) => fighter.name),
    physic: sum((f) => number(f.person?.physicPower)),
    magic: sum((f) => number(f.person?.magicPower)),
    utility: sum((f) => number(f.person?.utilityPower)),
    bonus: sum((f) => Math.max(0, f.power - basePower(f.person))),
    total: sum((f) => Math.max(f.power, basePower(f.person))),
    attributes: [...new Set(team.map((f) => f.person?.attributes).filter((value): value is string => !!value))],
  };
}

export function judge(left: number, right: number) {
  const high = Math.max(left, right), low = Math.min(left, right);
  const difference = (high - low) / Math.max(high, 1);
  return {
    winner: left === right ? null : left > right ? 'left' as Side : 'right' as Side,
    difference,
    intensity: difference > 0.4 ? 'high' : difference > 0.1 ? 'medium' : 'low',
    lossPercent: (difference * 100).toFixed(2),
  };
}

/** Conditions a side's weapons put on the other side; only a weapon whose bonus suits its owner has an effect. */
export const teamStates = (team: Fighter[]) => team.flatMap((fighter) => fighter.weapons.flatMap((weapon) => {
  const { hasBonus, stateAttributes } = calculateWeaponDamage({ ...fighter.person }, weapon);
  return hasBonus ? stateAttributes : [];
}));

/** Weapons per owner from the full list: asking per owner only answers "accepted" (202) and never the weapons. */
export function weaponsByOwner(all: NamedWeapon[]) {
  const map = new Map<string, NamedWeapon[]>();
  for (const weapon of all) if (weapon.owner) map.set(weapon.owner, [...(map.get(weapon.owner) ?? []), weapon]);
  return map;
}

/** Main first, then left, then right; a fourth choice takes the main place. */
export const nextSlot = (team: Partial<Record<Slot, unknown>>): Slot => SLOTS.find((slot) => !team[slot]) ?? 'main';

export interface FightDeps {
  names: () => Promise<string[]>;
  person: (name: string) => Promise<Partial<Person>>;
  power: (name: string) => Promise<number>;
  weapons: (name: string) => Promise<NamedWeapon[]>;
  urls: () => Promise<MediaUrls>;
}
const RESULT_COLOR = { high: ['#00ff00', '#ff0000'], medium: ['#00cc00', '#cc0000'], low: ['#009900', '#990000'] };
const SLOT_LABEL: Record<Slot, string> = { main: '主', left: '左', right: '右' };

export async function mountFight(root: HTMLElement, signal: AbortSignal, deps: FightDeps) {
  const $ = <T extends HTMLElement = HTMLElement>(id: string) => root.querySelector<T>(`#${id}`)!;
  const make = (tag: string, className: string, text = '') => Object.assign(document.createElement(tag), { className, textContent: text });
  const message = $('fightMessage'), fightButton = $<HTMLButtonElement>('fightButton');
  const teams: Record<Side, Partial<Record<Slot, Fighter>>> = { left: {}, right: {} };
  const pending = new Set<Promise<unknown>>();
  let finished = false;
  const later = (work: () => void, ms: number) => { const timer = setTimeout(work, ms); signal.addEventListener('abort', () => clearTimeout(timer), { once: true }); };
  const say = (text: string, waiting = false) => writeStatus(message, text, waiting);
  const team = (side: Side) => SLOTS.map((slot) => teams[side][slot]).filter((fighter): fighter is Fighter => !!fighter);

  const pictures = {} as Record<Side, Record<Slot, HTMLImageElement>>;
  for (const side of SIDES) {
    const partner = (slot: 'left' | 'right') => {
      const box = make('div', `side-container ${side}-side-container ${slot}-side`);
      const img = Object.assign(document.createElement('img'), { className: 'imagefighter side-image', alt: '', hidden: true });
      box.append(img);
      root.querySelector(`.${side}-container .image-container`)!.append(box);
      return img;
    };
    pictures[side] = { main: $<HTMLImageElement>(`${side}Image`), left: partner('left'), right: partner('right') };
  }

  let urls: MediaUrls;
  /** The small picture at once, the full one when it has arrived and is still wanted. */
  function show(img: HTMLImageElement, file: string) {
    img.dataset.file = file;
    img.hidden = false;
    img.src = urls.thumb(file);
    const full = new Image();
    full.onload = () => { if (img.dataset.file === file && !signal.aborted) img.src = full.src; };
    full.src = urls.original(file);
  }

  function render(side: Side) {
    const members = team(side), sum = teamSummary(members), any = members.length > 0;
    const loading = members.some((fighter) => !fighter.person);
    const write = (id: string, text: string) => { $(`${side}${id}`).textContent = text; };
    $(`${side}Info`).toggleAttribute('aria-busy', loading);
    write('Name', any ? sum.names.join('、') : '尚未選擇角色');
    write('PhysicPower', any ? `物理：${sum.physic}` : '');
    write('MagicPower', any ? `魔法：${sum.magic}` : '');
    write('UtilityPower', any ? `武器：${sum.utility}${sum.bonus ? `（+${sum.bonus}）` : ''}` : '');
    write('Attributes', any ? `屬性：${sum.attributes.join('、') || '—'}` : '');
    writeStatus($(`${side}TotalPower`), any ? loading ? '讀取戰力中…' : `總戰力：${sum.total}` : '', any && loading);
    const box = $(`${side}WeaponsContainer`);
    box.replaceChildren();
    for (const slot of SLOTS) for (const weapon of teams[side][slot]?.weapons ?? []) {
      const item = make('div', `weapon-item fighter-${slot}`);
      const head = make('div', 'weapon-header');
      head.append(make('span', 'weapon-name', weapon.weapon || weapon.name || '未知武器'), make('span', 'weapon-owner', `(${weapon.owner ?? teams[side][slot]!.name})`), make('span', 'fighter-type', SLOT_LABEL[slot]));
      const stats = make('div', 'weapon-stats');
      stats.append(make('div', 'base-damage', `基礎傷害：${weapon.baseDamage || 0}`), make('div', 'bonus-damage', `加成傷害：${weapon.bonusDamage || 0}`), make('div', 'main-attribute', `主屬性：${weapon.attributes || '無'}`));
      if (weapon.bonusAttributes?.length) stats.append(make('div', 'bonus-attributes', `副屬性：${weapon.bonusAttributes.join('、')}`));
      if (weapon.stateAttributes?.length) stats.append(make('div', 'state-effects', `狀態效果：${weapon.stateAttributes.join('、')}`));
      item.append(head, stats);
      box.append(item);
    }
    if (any && !loading && !box.childElementCount) box.append(make('div', 'no-weapons', '無武器'));
    const chosen = new Set(SIDES.flatMap((s) => team(s).map((fighter) => fighter.name)));
    root.querySelectorAll<HTMLButtonElement>('button[data-fighter]').forEach((button) => button.classList.toggle('disabled', chosen.has(button.dataset.fighter!)));
  }

  function clearEffects() {
    for (const side of SIDES) {
      Object.values(pictures[side]).forEach((img) => img.classList.remove('victory-jump', 'defeat-shake', 'ruined-effect'));
      [1, 2, 3].forEach((n) => $(`${side}Overlay${n}`).classList.remove('active', 'slide-in-left', 'slide-in-right', 'scale-in'));
      $(`${side}Result`).textContent = '';
      $(`${side}TotalPower`).classList.remove('win', 'defeated');
    }
  }

  function reset() {
    for (const side of SIDES) {
      teams[side] = {};
      pictures[side].main.dataset.file = '';
      pictures[side].main.src = pictures[side].main.dataset.empty!;
      for (const slot of ['left', 'right'] as const) { pictures[side][slot].hidden = true; pictures[side][slot].dataset.file = ''; }
    }
    finished = false;
    fightButton.disabled = false;
    SIDES.forEach(render);
  }

  function choose(side: Side, name: string) {
    if (finished) reset();
    if (SIDES.some((s) => team(s).some((fighter) => fighter.name === name))) return;
    clearEffects();
    say('');
    const slot = nextSlot(teams[side]);
    const fighter: Fighter = { name, person: null, power: 0, weapons: [] };
    teams[side][slot] = fighter;
    show(pictures[side][slot], name);
    render(side);
    const load = Promise.all([deps.person(name), deps.power(name).catch(() => 0), deps.weapons(name).catch(() => [])]).then(([person, power, weapons]) => {
      Object.assign(fighter, { person, power, weapons: Array.isArray(weapons) ? weapons : [] });
    }).catch(() => {
      if (teams[side][slot] !== fighter) return;
      delete teams[side][slot];
      if (slot === 'main') pictures[side].main.src = pictures[side].main.dataset.empty!; else pictures[side][slot].hidden = true;
      say(`讀不到 ${name} 的資料，請再選一次。`);
    }).finally(() => { pending.delete(load); if (!signal.aborted) render(side); });
    pending.add(load);
  }

  function effects(side: Side, states: string[]) {
    states.forEach((state, index) => later(() => {
      const overlay = make('div', 'state-overlay', state);
      pictures[side].main.parentElement!.append(overlay);
      later(() => overlay.remove(), 1000);
    }, index * 1000));
  }

  const variant = (side: Side, kind: 'Fighting' | 'Ruined') => SLOTS.forEach((slot) => {
    const fighter = teams[side][slot];
    if (fighter && urls.has(`${fighter.name}${kind}`)) show(pictures[side][slot], `${fighter.name}${kind}`);
  });

  async function fight() {
    if (!team('left').length || !team('right').length) { say('請先在兩邊各選一位角色。'); return; }
    fightButton.disabled = true;
    say(pending.size ? '讀取戰力中…' : '', true);
    await Promise.all(pending);
    if (signal.aborted) return;
    say('');
    if (!team('left').length || !team('right').length) { fightButton.disabled = false; say('請先在兩邊各選一位角色。'); return; }
    clearEffects();
    SIDES.forEach((side) => variant(side, 'Fighting'));
    effects('right', teamStates(team('left')));
    effects('left', teamStates(team('right')));
    const result = judge(teamSummary(team('left')).total, teamSummary(team('right')).total);
    finished = true; // the next choice starts a new fight
    if (!result.winner) { SIDES.forEach((side) => { $(`${side}Result`).textContent = '平手'; }); return; }
    const winner = result.winner, loser: Side = winner === 'left' ? 'right' : 'left';
    for (const side of SIDES) {
      const won = side === winner, total = $(`${side}TotalPower`);
      total.classList.add(won ? 'win' : 'defeated');
      total.dataset.intensity = result.intensity;
      $(`${side}Result`).textContent = won ? '勝利' : `落敗 ${result.lossPercent}%`;
      const label = make('span', 'result', won ? 'Destroying' : 'Fucked Up');
      label.style.color = RESULT_COLOR[result.intensity as keyof typeof RESULT_COLOR][won ? 0 : 1];
      $(`${side}Name`).append(document.createElement('br'), label);
      Object.values(pictures[side]).forEach((img) => img.classList.add(won ? 'victory-jump' : 'defeat-shake'));
    }
    $(`${loser}Overlay2`).classList.add('active', 'slide-in-left');
    later(() => $(`${loser}Overlay1`).classList.add('active', 'slide-in-right'), 250);
    later(() => $(`${loser}Overlay3`).classList.add('active', 'scale-in'), 500);
    later(() => { if (finished) { variant(loser, 'Ruined'); Object.values(pictures[loser]).forEach((img) => img.classList.replace('defeat-shake', 'ruined-effect')); } }, 2000);
  }

  SIDES.forEach(render);
  fightButton.disabled = true;
  say('正在載入角色…', true);
  try {
    const [names, found] = await Promise.all([deps.names(), deps.urls()]);
    if (signal.aborted) return;
    urls = found;
    const usable = names.filter((name) => urls.has(name));
    if (!usable.length) throw new Error('no characters');
    for (const side of SIDES) {
      $(`${side}Buttons`).replaceChildren(...usable.map((name) => {
        const button = Object.assign(document.createElement('button'), { type: 'button', className: 'button', textContent: name });
        button.dataset.fighter = name;
        button.addEventListener('click', () => choose(side, name), { signal });
        return button;
      }));
    }
    fightButton.addEventListener('click', () => void fight(), { signal });
    fightButton.disabled = false;
    say('');
  } catch {
    if (!signal.aborted) say('角色載入失敗，請重新整理頁面。');
  }
}
