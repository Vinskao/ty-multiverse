import { FULL_KM, HALF_KM, marathonSplits, raceTimes, readTime, showTime } from './raceTimes';
import { toolUsed } from './start';

const cells = (tag: 'td' | 'th', ...texts: string[]) => texts.map((text, i) => { const cell = document.createElement(i ? 'td' : tag); cell.textContent = text; return cell; });
const distance = (km: number, zh: boolean) => (km === FULL_KM ? (zh ? '全馬' : 'Marathon') : km === HALF_KM ? (zh ? '半馬' : 'Half') : zh ? `${km} 公里` : `${km}K`);

export function initRace(root: HTMLElement, zh: boolean): void {
  const find = <T extends Element>(selector: string) => root.querySelector<T>(selector)!;
  const [input, hint, rows, splits] = [find<HTMLInputElement>('[data-race-time]'), find<HTMLElement>('[data-race-hint]'), find<HTMLElement>('[data-race-rows]'), find<HTMLElement>('[data-race-splits]')];
  const chips = [...root.querySelectorAll<HTMLButtonElement>('[data-km]')];
  const help = hint.textContent ?? '';
  let km = 10;
  const draw = () => {
    chips.forEach(chip => chip.setAttribute('aria-pressed', String(Number(chip.dataset.km) === km)));
    const seconds = readTime(input.value);
    const times = seconds === null ? null : raceTimes(km, seconds);
    input.setAttribute('aria-invalid', String(!times));
    // The last good table stays while somebody is still typing.
    hint.textContent = times ? help : seconds === null ? help : (zh ? '這個時間和距離對不起來，請再檢查一次。' : 'This time does not fit the distance. Please check it.');
    if (!times) return;
    rows.replaceChildren(...times.map(row => {
      const line = document.createElement('tr');
      if (row.km === FULL_KM) line.className = 'is-main';
      line.append(...cells('th', distance(row.km, zh), showTime(row.seconds), showTime(row.paceS)));
      return line;
    }));
    splits.replaceChildren(...marathonSplits(times[times.length - 1].seconds).map(split => { const line = document.createElement('tr'); line.append(...cells('th', distance(split.km, zh), showTime(split.seconds))); return line; }));
  };
  input.addEventListener('input', () => { draw(); toolUsed('race'); });
  root.addEventListener('submit', event => event.preventDefault());
  root.addEventListener('click', event => {
    const chip = (event.target as Element).closest<HTMLButtonElement>('[data-km], [data-goal-km]');
    if (!chip) return;
    km = Number(chip.dataset.km ?? chip.dataset.goalKm);
    if (chip.dataset.goalTime) input.value = chip.dataset.goalTime;
    toolUsed('race');
    draw();
  });
  draw();
}
