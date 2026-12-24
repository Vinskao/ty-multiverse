import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { mountFileTools, restoredName, type Zip } from '../../src/scripts/palais/fileTools';

const flush = async () => { for (let i = 0; i < 40; i++) await new Promise((resolve) => setTimeout(resolve, 0)); };
let stop: AbortController, root: HTMLElement, zipped: Record<string, unknown>, save: ReturnType<typeof vi.fn>;
const choose = async (selector: string, files: File[]) => {
  const input = root.querySelector<HTMLInputElement>(selector)!;
  Object.defineProperty(input, 'files', { value: files, configurable: true });
  input.dispatchEvent(new Event('change'));
  await flush();
};

beforeEach(() => {
  stop = new AbortController();
  zipped = {};
  save = vi.fn();
  document.body.innerHTML = '<div><label data-drop><input data-to-text type="file"></label><label data-drop><input data-to-image type="file"></label><p data-status></p></div>';
  root = document.body.firstElementChild as HTMLElement;
  const zip: Zip = { file: (name, data) => { zipped[name] = data; }, generateAsync: async () => new Blob(['zip']) };
  mountFileTools(root, stop.signal, { zip: async () => zip, save });
});
afterEach(() => stop.abort());

it('turns pictures into text files and back, keeping the kind of picture', async () => {
  await choose('[data-to-text]', [new File(['abc'], 'a.jpg', { type: 'image/jpeg' }), new File(['no'], 'b.pdf', { type: 'application/pdf' })]);
  expect(zipped).toEqual({ 'file_1.jpeg.txt': btoa('abc') });
  expect(save).toHaveBeenCalledTimes(1);
  await choose('[data-to-image]', [new File([` ${btoa('abc')}\n`], 'file_1.jpeg.txt', { type: 'text/plain' })]);
  expect(Object.keys(zipped)).toContain('restored_file_1.jpeg');
  expect(root.querySelector('[data-status]')!.textContent).toBe('已轉換 1 個檔案');
});

it('restores to png when the name says nothing', () => {
  expect([restoredName('file_3.webp.txt', 2), restoredName('notes.txt', 0)]).toEqual(['restored_file_3.webp', 'restored_file_1.png']);
});

it('says which file is not a converted picture instead of stopping silently', async () => {
  await choose('[data-to-image]', [new File(['%% not base64'], 'bad.txt', { type: 'text/plain' })]);
  expect(root.querySelector('[data-status]')!.textContent).toBe('無法轉換：bad.txt');
  expect(save).not.toHaveBeenCalled();
});
