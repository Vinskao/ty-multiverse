import { readFileSync } from 'node:fs';
import { expect, it, vi } from 'vitest';
import { loadSelectorAvatar } from '../../src/scripts/qabot/selectorAvatar';

const fallback = 'data:image/svg+xml,placeholder';

it('only returns character portraits which decode', async () => {
  const image = document.createElement('img');
  const decode = vi.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('corrupt image'));
  image.decode = decode;
  const createImage = () => image;

  expect(await loadSelectorAvatar(fallback, fallback, createImage)).toBeNull();
  expect(decode).not.toHaveBeenCalled();
  expect(await loadSelectorAvatar('blob:portrait', fallback, createImage)).toBe(image);
  expect(await loadSelectorAvatar('blob:broken', fallback, createImage)).toBeNull();
});

it('renders selector cards only after an actual portrait is ready', () => {
  const component = readFileSync('src/components/QABot.astro', 'utf8');
  const selector = component.split('private async showAvatarSelector(')[1]?.split('private selectBot(')[0] ?? '';
  expect(selector).toContain('await loadSelectorAvatar');
  expect(selector).toContain('if (!avatarImg');
  expect(selector).not.toContain('avatarImg.onerror');
});
