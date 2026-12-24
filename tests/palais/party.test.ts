import { beforeEach, expect, it, vi } from 'vitest';

const people = [{ name: 'Ann', armyName: 'Red' }, { name: 'Bob', armyName: 'Blue' }, { name: 'NoPicture', armyName: 'Blue' }];
vi.mock('../../src/services/api/characterService', () => ({ default: { getInstance: () => ({ getCharacters: async () => people }) }, CharacterService: { getInstance: () => ({ getCharacters: async () => people }) } }));
const loadMedia = vi.fn(async () => ({ images: { Ann: 1, AnnFighting: 2, Bob: 3 }, videos: {}, builtAt: 1 }));
vi.mock('../../src/scripts/palais/media', async (original) => ({ ...(await original<object>()), loadMedia: () => loadMedia() }));

const show = async () => {
  document.body.innerHTML = `<div id="loading-spinner"></div><div id="choir-stage"></div><div id="party-controls"></div><div id="merged-party-controls"></div>
    <div id="selection-status"></div><div id="merged-selection-status"></div><select id="active-row-select"><option value="5">5</option></select>`;
  document.dispatchEvent(new Event('astro:page-load'));
  await vi.waitFor(() => expect(document.querySelectorAll('#merged-party-controls input').length).toBeGreaterThan(0));
};
const pick = (id: string) => {
  const box = document.querySelector<HTMLInputElement>(`#party-controls input[data-row="5"][value="${id}"]`)!;
  box.checked = true;
  box.dispatchEvent(new Event('change'));
};

beforeEach(async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response('', { status: 404 })));
  await import('../../src/scripts/party');
});

it('offers the pictures in the shared list without asking the image host about each one', async () => {
  await show();
  const offered = [...document.querySelectorAll<HTMLInputElement>('#merged-party-controls input')].map((box) => box.value);
  expect(offered.sort()).toEqual(['Ann', 'AnnFighting', 'Bob']);
  expect(fetch).not.toHaveBeenCalled();
});

it('a pick for the stage stays available in the merged picker, and only leaves the other rows', async () => {
  await show();
  pick('Ann');
  const label = (selector: string) => document.querySelector<HTMLInputElement>(selector)!.closest<HTMLElement>('.char-checkbox')!;
  expect(label('#merged-party-controls input[value="Ann"]').style.display).not.toBe('none');
  expect(label('#party-controls input[data-row="1"][value="Ann"]').style.display).toBe('none');
});

it('coming back to the page starts with an empty stage, like its unticked boxes', async () => {
  await show();
  pick('Bob');
  expect(document.querySelectorAll('#choir-stage .choir-member')).toHaveLength(1);
  await show();
  pick('AnnFighting');
  expect([...document.querySelectorAll('#choir-stage img')].map((img) => img.getAttribute('alt'))).toEqual(['AnnFighting']);
});
