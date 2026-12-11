import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { closeProfilePanel, openProfilePanel } from '../../src/scripts/palais/profilePanel';

const people = [
  { name: 'Wavo', firstName: 'Wavo', lastName: 'Yuropha', job: 'Chef', profession: 'King', heightCm: 177, weightKg: 72 },
  { name: 'Xica', firstName: 'Xica', lastName: 'Yuropha', job: 'Enforcer' },
  { name: 'Stranger', firstName: 'Stranger' },
] as any[];

const body = [
  { name: 'Xica', kind: 'lover', label: '戀人', labelEn: 'Lover', lust: 10, love: 90, friendship: 20, source: 'manual' },
  { name: 'Stranger', kind: 'none', label: '尚無往來', labelEn: 'No known ties', lust: 0, love: 0, friendship: 0, source: 'none' },
];
const ok = (data: unknown) => new Response(JSON.stringify({ data }), { status: 200 });
const flush = () => new Promise((r) => setTimeout(r, 0));

function open(fetcher: any, extra: object = {}) {
  openProfilePanel({ person: people[0], people, apiBase: '/tymb', imageBase: '/img', timestamp: '1', fetcher, ...extra });
}

beforeEach(() => { document.documentElement.lang = 'en'; });
afterEach(() => { closeProfilePanel(); document.body.innerHTML = ''; });

describe('profile panel', () => {
  it('shows basics immediately and a loading state while relationships load', () => {
    open(vi.fn(() => new Promise(() => {})));
    const text = document.getElementById('profile-panel')!.textContent!;
    expect(text).toContain('Wavo Yuropha');
    expect(text).toContain('Chef | King');
    expect(text).toContain('177 cm');
    expect(document.querySelector('.profile-measurements')?.textContent).toContain('Weight72 kg');
    expect(document.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('shows the strongest six then appends ten at a time', async () => {
    const rows = Array.from({ length: 19 }, (_, i) => ({ ...body[1], name: `P${i}`, hatred: i }));
    open(vi.fn().mockResolvedValue(ok(rows)));
    await flush();
    const cards = () => [...document.querySelectorAll<HTMLElement>('.profile-rel-card')];
    expect(cards().map(c => c.dataset.name)).toEqual(['P18', 'P17', 'P16', 'P15', 'P14', 'P13']);
    document.querySelector<HTMLButtonElement>('.profile-more')!.click();
    expect(cards()).toHaveLength(16);
    document.querySelector<HTMLButtonElement>('.profile-more')!.click();
    expect(cards()).toHaveLength(19);
    expect(document.querySelector('.profile-more')).toBeNull();
  });

  it('puts the title beneath the standalone name and above the job', () => {
    const person = {
      name: 'Findy', firstName: 'Findy', lastName: 'Yehno',
      title: 'Findy the Yielder', job: 'Executive Assistant', profession: 'Wife',
    };
    open(vi.fn(() => new Promise(() => {})), { person });
    const heading = document.querySelector('.profile-name');
    expect(heading?.textContent).toBe('Findy Yehno');
    expect(heading?.nextElementSibling?.matches('.profile-title')).toBe(true);
    expect(heading?.nextElementSibling?.textContent).toBe('Findy the Yielder');
    expect(heading?.nextElementSibling?.nextElementSibling?.textContent).toBe('Executive Assistant | Wife');
  });

  it('shows all four values, including zero for a stranger', async () => {
    open(vi.fn().mockResolvedValue(ok(body)));
    await flush();
    const bars = (name: string) => [...document.querySelectorAll<HTMLElement>(`[data-name="${name}"] .profile-bar`)]
      .map(b => `${b.dataset.key}:${b.style.getPropertyValue('--v')}`);
    expect(bars('Xica')).toEqual(['friendship:20', 'love:90', 'lust:10', 'hatred:0']);
    expect(bars('Stranger')).toEqual(['friendship:0', 'love:0', 'lust:0', 'hatred:0']);
  });

  it('uses Chinese labels in zh mode', async () => {
    document.documentElement.lang = 'zh-TW';
    open(vi.fn().mockResolvedValue(ok(body)));
    await flush();
    expect(document.querySelector('.profile-rel-label')!.textContent).toBe('戀人');
  });

  it('opens another person when a relationship card is clicked, and can go back', async () => {
    const fetcher = vi.fn().mockResolvedValue(ok(body));
    open(fetcher);
    await flush();
    document.querySelector<HTMLElement>('.profile-rel-card')!.click();
    expect(document.querySelector('.profile-name')!.textContent).toBe('Xica Yuropha');
    expect(fetcher.mock.calls[1][0]).toBe('/tymb/people/relationships/Xica');
    document.querySelector<HTMLElement>('[aria-label="Back"]')!.click();
    expect(document.querySelector('.profile-name')!.textContent).toBe('Wavo Yuropha');
  });

  it('ignores a slow response that arrives after navigating to someone else', async () => {
    let release!: (r: Response) => void;
    const slow = new Promise<Response>((r) => { release = r; });
    const fetcher = vi.fn().mockReturnValueOnce(Promise.resolve(ok(body))).mockReturnValueOnce(slow);
    open(fetcher);
    await flush();
    document.querySelector<HTMLElement>('.profile-rel-card')!.click(); // → Xica (slow)
    document.querySelector<HTMLElement>('[aria-label="Back"]')!.click(); // → Wavo again (stale Xica pending)
    release(ok([{ name: 'Stranger', kind: 'friend', label: 'late', lust: 0, love: 0, friendship: 5, source: 'manual' }]));
    await flush();
    expect(document.querySelector('.profile-name')!.textContent).toBe('Wavo Yuropha');
    expect(document.body.textContent).not.toContain('late');
  });

  it('shows an error with retry when the request fails', async () => {
    const fetcher = vi.fn().mockRejectedValueOnce(new Error('x')).mockResolvedValueOnce(ok(body));
    open(fetcher);
    await flush();
    expect(document.getElementById('profile-panel')!.textContent).toContain('Could not load relationships.');
    document.querySelector<HTMLElement>('.profile-state .profile-toggle')!.click();
    await flush();
    expect(document.querySelectorAll('.profile-rel-card')).toHaveLength(2);
  });

  it('loads small cached thumbnails for the relationship cards, and falls back to the original once', async () => {
    open(vi.fn().mockResolvedValue(ok(body)));
    await flush();
    const avatars = [...document.querySelectorAll<HTMLImageElement>('.profile-avatar')];
    expect(avatars.length).toBeGreaterThan(0);
    const first = avatars[0];
    const name = first.closest('.profile-rel-card')!.getAttribute('data-name')!;
    expect(first.getAttribute('src')).toBe(`/img/thumbs/${name}.webp?t=1`);
    first.dispatchEvent(new Event('error'));
    expect(first.getAttribute('src')).toBe(`/img/${name}.png?t=1`);
    expect(first.classList.contains('is-missing')).toBe(false);
    first.dispatchEvent(new Event('error')); // the original is missing too
    expect(first.classList.contains('is-missing')).toBe(true);
    expect(first.getAttribute('src')).toBe(`/img/${name}.png?t=1`);
  });

  it('says so when there are no ties', async () => {
    open(vi.fn().mockResolvedValue(ok([])));
    await flush();
    expect(document.getElementById('profile-panel')!.textContent).toContain('No known ties yet.');
  });

  it('renders the portrait inline while loading', () => {
    open(vi.fn(() => new Promise(() => {})));
    expect(document.querySelector('.profile-portrait')?.getAttribute('src')).toBe('/img/Wavo.png?t=1');
    expect(document.querySelector('.profile-panel > .profile-picture > .profile-portrait')).not.toBeNull();
    expect(document.querySelector('.profile-panel > .profile-top > .profile-close')).not.toBeNull();
    expect(document.querySelector('.profile-view')).toBeNull();
  });

  it('switches to the business portrait and downloads that exact PNG', async () => {
    const fetcher = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>()
      .mockResolvedValueOnce(ok(body))
      .mockResolvedValueOnce(new Response(null, { status: 200 }))
      .mockResolvedValueOnce(new Response('fixture-png', { headers: { 'Content-Type': 'image/png' } }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    try {
      open(fetcher);
      const business = document.querySelector<HTMLButtonElement>('.profile-business')!;
      business.click();
      expect(business.getAttribute('aria-busy')).toBe('true');
      await flush();
      expect(business.getAttribute('aria-pressed')).toBe('true');
      expect(document.querySelector('.profile-portrait')?.getAttribute('src')).toBe('/img/WavoBusiness.png?t=1');
      document.querySelector<HTMLButtonElement>('.profile-download')!.click();
      await flush();
      expect(fetcher.mock.calls[2][0]).toBe('/img/WavoBusiness.png?t=1');
      expect(click.mock.contexts[0].download).toBe('WavoBusiness.png');
      business.click();
      expect(document.querySelector('.profile-portrait')?.getAttribute('src')).toBe('/img/Wavo.png?t=1');
    } finally { click.mockRestore(); }
  });

  it('keeps the original portrait and explains a missing business outfit in Chinese', async () => {
    document.documentElement.lang = 'zh-TW';
    open(vi.fn().mockResolvedValueOnce(ok([])).mockResolvedValueOnce(new Response(null, { status: 404 })));
    document.querySelector<HTMLButtonElement>('.profile-business')!.click();
    await flush();
    expect(document.querySelector('.profile-portrait')?.getAttribute('src')).toBe('/img/Wavo.png?t=1');
    expect(document.querySelector('.profile-image-status')?.textContent).toBe('這位人物沒有商務裝圖片。');
    expect(document.querySelector('.profile-download')?.textContent).toBe('下載圖片');
  });

  it('aborts the replaced panel without affecting the new panel', () => {
    const fetcher = vi.fn((_url: string, _options: RequestInit) => new Promise<Response>(() => {}));
    open(fetcher);
    const firstSignal = fetcher.mock.calls[0][1].signal!;
    open(fetcher);
    expect(firstSignal.aborted).toBe(true);
    expect(fetcher.mock.calls[1][1].signal!.aborted).toBe(false);
    document.querySelector<HTMLButtonElement>('.profile-close')!.click();
    expect(fetcher.mock.calls[1][1].signal!.aborted).toBe(true);
  });

  it('closes on Escape, the close button and the backdrop, and keeps only one panel', async () => {
    open(vi.fn().mockResolvedValue(ok([])));
    open(vi.fn().mockResolvedValue(ok([])));
    expect(document.querySelectorAll('#profile-panel')).toHaveLength(1);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(document.getElementById('profile-panel')).toBeNull();
    open(vi.fn().mockResolvedValue(ok([])));
    document.querySelector<HTMLElement>('.profile-close')!.click();
    expect(document.getElementById('profile-panel')).toBeNull();
    open(vi.fn().mockResolvedValue(ok([])));
    document.getElementById('profile-panel')!.click();
    expect(document.getElementById('profile-panel')).toBeNull();
    expect(document.body.classList.contains('profile-open')).toBe(false);
  });
});

it('assigns the current relationship profile and keeps feedback while relationships load', async () => {
  document.documentElement.lang = 'zh-TW';
  let finish!: () => void;
  const assignAssistant = vi.fn(() => new Promise<void>((resolve) => { finish = resolve; }));
  const fetcher = vi.fn().mockResolvedValueOnce(ok(body)).mockResolvedValueOnce(ok([]));
  open(fetcher, { assignAssistant });
  await flush();
  document.querySelector<HTMLButtonElement>('.profile-rel-card')!.click();
  const button = () => document.querySelector<HTMLButtonElement>('.profile-assign-assistant')!;
  expect(button().textContent).toBe('指派為服務員');
  button().click();
  expect(assignAssistant).toHaveBeenCalledWith('Xica', expect.any(AbortSignal));
  await flush();
  expect(button().disabled).toBe(true);
  expect(button().getAttribute('aria-busy')).toBe('true');
  finish();
  await flush();
  expect(document.querySelector('.profile-assignment-status')?.textContent).toBe('角色圖片已上傳到 Google Drive。');
});

it('explains a failed upload in English and lets the user retry', async () => {
  const assignAssistant = vi.fn().mockRejectedValueOnce(new Response(null, { status: 503 })).mockResolvedValueOnce(undefined);
  open(vi.fn().mockResolvedValue(ok([])), { assignAssistant });
  await flush();
  const button = document.querySelector<HTMLButtonElement>('.profile-assign-assistant')!;
  expect(button.textContent).toBe('Assign as Assistant');
  button.click();
  await flush();
  expect(document.querySelector('.profile-assignment-status')?.textContent).toBe('Google Drive upload is unavailable.');
  expect(button.disabled).toBe(false);
  button.click();
  await flush();
  expect(document.querySelector('.profile-assignment-status')?.textContent).toBe('Character image uploaded to Google Drive.');
});
