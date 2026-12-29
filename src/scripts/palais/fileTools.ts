// Palais "local file conversion": pictures to base64 text files and back. Everything happens in the browser; no file is uploaded.
import { writeWait } from '../loading/loading';
export type Zip = { file: (name: string, data: string | Blob) => unknown; generateAsync: (options: { type: 'blob' }) => Promise<Blob> };
export interface FileToolDeps { zip: () => Promise<Zip>; save: (blob: Blob, name: string) => void }

/** "file_2.jpeg.txt" was a jpeg; anything else is treated as png. */
export const restoredName = (name: string, index: number) => `restored_file_${index + 1}.${/\.(png|jpe?g|webp|gif|avif|bmp)\.txt$/i.exec(name)?.[1].toLowerCase() ?? 'png'}`;

const read = (file: File, how: 'readAsDataURL' | 'readAsText') => new Promise<string>((resolve, reject) => {
  const reader = new FileReader();
  reader.onload = () => resolve(String(reader.result));
  reader.onerror = () => reject(reader.error);
  reader[how](file);
});
const toText = async (file: File, index: number) => [`file_${index + 1}.${file.type.split('/')[1]}.txt`, (await read(file, 'readAsDataURL')).split(',')[1]] as const;
const toImage = async (file: File, index: number) => {
  const bytes = Uint8Array.from(atob((await read(file, 'readAsText')).trim()), (letter) => letter.charCodeAt(0));
  return [restoredName(file.name, index), new Blob([bytes])] as const;
};

export function mountFileTools(root: HTMLElement, signal: AbortSignal, deps: FileToolDeps) {
  const status = root.querySelector<HTMLElement>('[data-status]')!;

  async function convert(files: File[], work: (file: File, index: number) => Promise<readonly [string, string | Blob]>, prefix: string) {
    if (!files.length) { status.textContent = '沒有可以轉換的檔案。'; return; }
    writeWait(status, '轉換中…');
    root.setAttribute('aria-busy', 'true');
    const failed: string[] = [];
    try {
      const zip = await deps.zip();
      let done = 0;
      for (const [index, file] of files.entries()) {
        try { zip.file(...await work(file, index)); done++; } catch { failed.push(file.name); }
      }
      if (done) deps.save(await zip.generateAsync({ type: 'blob' }), `${prefix}_${new Date().toISOString().replace(/[-:.TZ]/g, '')}.zip`);
      status.textContent = failed.length ? `無法轉換：${failed.join('、')}` : `已轉換 ${done} 個檔案`;
    } catch {
      status.textContent = '轉換失敗，請再試一次。';
    } finally {
      root.removeAttribute('aria-busy');
    }
  }

  const bind = (selector: string, start: (files: File[]) => void) => {
    const input = root.querySelector<HTMLInputElement>(selector)!, box = input.closest<HTMLElement>('[data-drop]')!;
    input.addEventListener('change', () => { start(Array.from(input.files ?? [])); }, { signal });
    box.addEventListener('dragover', (event) => { event.preventDefault(); box.classList.add('dragging'); }, { signal });
    box.addEventListener('dragleave', () => box.classList.remove('dragging'), { signal });
    box.addEventListener('drop', (event) => {
      event.preventDefault();
      box.classList.remove('dragging');
      start(Array.from(event.dataTransfer?.files ?? []));
    }, { signal });
  };
  bind('[data-to-text]', (files) => void convert(files.filter((file) => file.type.startsWith('image/')), toText, 'image_files'));
  bind('[data-to-image]', (files) => void convert(files.filter((file) => /\.txt$/i.test(file.name)), toImage, 'restored_files'));
}
