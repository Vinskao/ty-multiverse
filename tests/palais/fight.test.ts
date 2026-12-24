import { beforeEach, describe, expect, it, vi } from 'vitest';
import { judge, mountFight, nextSlot, teamStates, teamSummary, weaponsByOwner, type Fighter, type FightDeps } from '../../src/scripts/palais/fight';
import { mediaUrls } from '../../src/scripts/palais/media';

const fighter = (name: string, power: number, person = {}, weapons: Fighter['weapons'] = []): Fighter => ({ name, power, weapons, person: { physicPower: 10, magicPower: 20, utilityPower: 30, attributes: '光', ...person } as Fighter['person'] });

describe('fight rules', () => {
  it('adds up a side, and falls back to the plain abilities when the total is unknown', () => {
    expect(teamSummary([fighter('A', 100), fighter('B', 0, { attributes: '闇' })])).toEqual({
      names: ['A', 'B'], physic: 20, magic: 40, utility: 60, bonus: 40, total: 160, attributes: ['光', '闇'],
    });
    expect(teamSummary([{ name: 'A', power: 0, person: null, weapons: [] }]).total).toBe(0);
  });
  it('decides the winner and how clear the win was', () => {
    expect(judge(100, 50)).toMatchObject({ winner: 'left', intensity: 'high', lossPercent: '50.00' });
    expect(judge(80, 100)).toMatchObject({ winner: 'right', intensity: 'medium' });
    expect(judge(100, 95)).toMatchObject({ winner: 'left', intensity: 'low' });
    expect(judge(0, 0)).toMatchObject({ winner: null, lossPercent: '0.00' });
  });
  it('only a weapon that suits its owner puts a condition on the other side', () => {
    const fits = { baseDamage: 30, bonusAttributes: ['光'], stateAttributes: ['標記'] }, other = { baseDamage: 30, bonusAttributes: ['闇'], stateAttributes: ['碾壓'] };
    expect(teamStates([fighter('A', 1, {}, [fits, other]), fighter('B', 1, {}, [fits])])).toEqual(['標記', '標記']);
  });
  it('fills main, left, right and then replaces main', () => {
    expect([{}, { main: 1 }, { main: 1, left: 1 }, { main: 1, left: 1, right: 1 }].map(nextSlot)).toEqual(['main', 'left', 'right', 'main']);
  });
  it('groups the full weapon list by owner', () => {
    const map = weaponsByOwner([{ owner: 'A', weapon: 'x' }, { owner: 'B', weapon: 'y' }, { owner: 'A', weapon: 'z' }, { weapon: 'lost' }]);
    expect(map.get('A')!.map((w) => w.weapon)).toEqual(['x', 'z']);
    expect(map.size).toBe(2);
  });
});

const side = (s: string) => `<div class="${s}-container"><div class="image-container"><img id="${s}Image" data-empty="https://x.test/default.png"><i id="${s}Overlay1"></i><i id="${s}Overlay2"></i><i id="${s}Overlay3"></i></div>
<div id="${s}Info"><p id="${s}Name"></p><p id="${s}Result"></p><p id="${s}PhysicPower"></p><p id="${s}MagicPower"></p><p id="${s}UtilityPower"></p><p id="${s}Attributes"></p><p id="${s}TotalPower"></p><div id="${s}WeaponsContainer"></div></div><div id="${s}Buttons"></div></div>`;
const urls = mediaUrls('https://x.test', { images: { Ann: 1, AnnFighting: 1, Bea: 1, BeaRuined: 1, Cat: 1 }, videos: {}, builtAt: 0 });

describe('fight page', () => {
  let root: HTMLElement;
  let deps: FightDeps;
  const $ = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
  const pick = (s: string, name: string) => root.querySelector<HTMLButtonElement>(`#${s}Buttons [data-fighter="${name}"]`)!.click();
  const settle = () => vi.advanceTimersByTimeAsync(0);
  beforeEach(() => {
    vi.useFakeTimers();
    document.body.innerHTML = `<div id="root"><button id="fightButton"></button><p id="fightMessage"></p>${side('left')}${side('right')}</div>`;
    root = document.getElementById('root')!;
    deps = {
      names: async () => ['Ann', 'Bea', 'Cat', 'NoPicture'],
      person: async (name) => ({ name, physicPower: 1, magicPower: 90, utilityPower: 90, attributes: '光' }) as never,
      power: async (name) => ({ Ann: 500, Bea: 200, Cat: 200 })[name]!,
      weapons: async (name) => (name === 'Ann' ? [{ weapon: 'Lantern', owner: 'Ann', baseDamage: 9, bonusAttributes: ['光'], stateAttributes: ['標記'] }] : []),
      urls: async () => urls,
    };
  });

  it('offers everybody with a picture and leaves no loading text behind', async () => {
    await mountFight(root, new AbortController().signal, deps);
    expect([...root.querySelectorAll('#leftButtons button')].map((b) => b.textContent)).toEqual(['Ann', 'Bea', 'Cat']);
    expect(root.textContent).not.toMatch(/載入|讀取/);
    expect($('leftName').textContent).toBe('尚未選擇角色');
  });

  it('keeps the visitor signed in and shows the fighting picture, the ruined one and the weapon effect', async () => {
    const storage = [vi.spyOn(window.localStorage, 'clear'), vi.spyOn(window.localStorage, 'removeItem')]; // the old page wiped the sign-in here
    await mountFight(root, new AbortController().signal, deps);
    pick('left', 'Ann'); pick('right', 'Bea');
    await settle();
    expect($('leftWeaponsContainer').textContent).toContain('Lantern');
    expect($('rightWeaponsContainer').textContent).toBe('無武器');
    expect($('leftTotalPower').textContent).toBe('總戰力：500');
    $('fightButton').click();
    await settle();
    storage.forEach((call) => expect(call).not.toHaveBeenCalled());
    expect($('leftImage').dataset.file).toBe('AnnFighting');
    expect($('rightImage').dataset.file).toBe('Bea');
    expect($('leftResult').textContent).toBe('勝利');
    expect($('rightResult').textContent).toBe('落敗 60.00%');
    expect(root.querySelector('.right-container .state-overlay')?.textContent).toBe('標記');
    await vi.advanceTimersByTimeAsync(2000);
    expect($('rightImage').dataset.file).toBe('BeaRuined');
    pick('left', 'Cat'); // a new choice starts over
    await settle();
    expect($('leftName').textContent).toBe('Cat');
    expect($('rightName').textContent).toBe('尚未選擇角色');
  });

  it('waits for slow figures, asks for both sides, and says when somebody cannot be read', async () => {
    let answer!: (value: number) => void;
    deps.power = (name) => (name === 'Ann' ? new Promise((resolve) => { answer = resolve; }) : Promise.resolve(200));
    const person = deps.person;
    deps.person = async (name) => { if (name === 'Cat') throw new Error('down'); return person(name); };
    await mountFight(root, new AbortController().signal, deps);
    $('fightButton').click();
    expect($('fightMessage').textContent).toBe('請先在兩邊各選一位角色。');
    pick('left', 'Ann'); pick('right', 'Bea');
    $('fightButton').click();
    await settle();
    expect($('leftResult').textContent).toBe('');
    answer(500);
    await settle();
    expect($('leftResult').textContent).toBe('勝利');
    pick('right', 'Cat');
    await settle();
    expect($('fightMessage').textContent).toBe('讀不到 Cat 的資料，請再選一次。');
    expect($('rightName').textContent).toBe('尚未選擇角色');
  });

  it('says so when the characters cannot be loaded', async () => {
    deps.urls = async () => { throw new Error('down'); };
    await mountFight(root, new AbortController().signal, deps);
    expect($('fightMessage').textContent).toBe('角色載入失敗，請重新整理頁面。');
  });
});
